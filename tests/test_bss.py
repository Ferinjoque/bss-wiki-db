import base64
import json
import shutil
import sqlite3
import subprocess
from collections import Counter
from urllib.parse import quote

import pytest

from bss import beequips, changes, check, cli, combos, db, fetch, guides, layout, player, render, robo, server

KNOWN = {"Lion Bee", "Vector Bee", "Diamond Bee", "Basic Bee", "Baby Bee", "Stubborn Bee", "Demo Bee"}
HEAD = '{| class="x"\n!Name\n!Image\n!Bees Required\n!Mutation\n!Reward\n!Bonus\n'


def row(name, bees, req="No"):
    return f"|-\n|{name}\n|[[File:{name}.png|thumb|center|100px]]\n|{bees}\n|{req}\n|{{{{Cost|Glue|2}}}}\n| +10% Pollen<br>x2 Honey\n"


def parse(*rows):
    return combos.parse(HEAD + "".join(rows) + "|}", KNOWN)


def html(body):
    return render.convert(f'<div class="mw-parser-output">{body}</div>')


@pytest.mark.parametrize("bees", ["2 Lion Bees<br>Vector Bee", "Lion, Lion, Vector", "2 Lion Bee, Vector Bee"])
def test_every_way_editors_write_bees(bees):
    c = parse(row("A", bees))[0]
    assert sorted(c["bees"]) == [("Lion Bee", False, 2), ("Vector Bee", False, 1)]
    assert c["reward"] == "2 Glue" and c["bonus"] == "+10% Pollen; x2 Honey" and c["notes"] == []


def test_requirement_column():
    a, b, c, d = parse(row("A", "3 Lion Bees", "Gifted and Movespeed"),
                       row("B", "3 Lion Bees", ""),
                       row("C", "Demo, Baby, Stubborn", "Only the Stubborn Bee needs to be gifted"),
                       row("D", "3 Lion Bees", "Attack "))
    assert a["bees"] == [("Lion Bee", True, 3)] and a["mutation"] == "Movespeed"
    assert "not filled in" in b["notes"][0]
    assert ("Stubborn Bee", True, 1) in c["bees"] and ("Demo Bee", False, 1) in c["bees"]
    assert d["mutation"] == "Attack"


def test_typo_and_unknown_bee_are_reported():
    a, b = parse(row("A", "Diamon Bee, 3 Basic Bees, Baby Bee"), row("B", "Zzz Bee, 2 Lion Bees"))
    assert ("Diamond Bee", False, 1) in a["bees"] and "Diamon" in a["notes"][0]
    assert "unknown bee 'Zzz Bee'" in b["notes"]


def test_gifted_bee_fills_normal_slot_but_not_the_reverse():
    combo = {"bees": [("Lion Bee", False, 1), ("Lion Bee", True, 1)]}
    assert combos.missing(combo, Counter({("Lion Bee", True): 2})) == []
    assert combos.missing(combo, Counter({("Lion Bee", False): 2})) == [("Lion Bee", True, 1)]
    assert combos.missing(combo, Counter({("Lion Bee", True): 1})) == [("Lion Bee", False, 1)]


def test_table_spans_and_icons():
    text, tables = html('<h2>Drops</h2><table><tr><th rowspan="2">A</th><th colspan="2">B</th></tr>'
                        '<tr><td>1<br>2</td><td><img alt="Honey" width="25"/></td></tr></table>')
    assert tables == [("Drops", [["A", "B", "B"], ["A", "1 / 2", "[Honey]"]])]
    assert "## Drops" in text


def test_nested_lists_keep_their_text():
    text, _ = html("<ul><li>one<ul><li>two</li></ul></li><li>three</li></ul>")
    assert text == "- one\n  - two\n- three\n"


def test_file_names_are_unique_on_windows():
    pages = {"1": {"ns": 0, "title": "Hive Skin"}, "2": {"ns": 0, "title": "Hive skin"},
             "3": {"ns": 0, "title": "Gift Boxes/2026"}, "4": {"ns": 10, "title": "Template:A?"}}
    fetch.assign_files(pages)
    files = [p["file"] for p in pages.values()]
    assert files == ["articles/Hive_Skin", "articles/Hive_skin~2", "articles/Gift_Boxes%2F2026", "templates/A%3F"]


@pytest.fixture
def fake_wiki(tmp_path, monkeypatch):
    """A two-page wiki that answers by what was asked, so sync runs end to end offline."""
    wiki = {"1": ["Lion Bee", 0, 10, "{{Bee|energy=5}}\nroars"],
            "2": ["Template:Bee", 10, 11, "x"]}
    calls = []

    def api(**q):
        calls.append(q)
        if q.get("generator") == "allpages":
            return {"query": {"pages": [{"pageid": int(i), "title": t, "lastrevid": r}
                                        for i, (t, ns, r, _) in wiki.items() if ns == q["gapnamespace"]]}}
        if q.get("list") == "allpages":
            return {"query": {"allpages": [{"title": "Lions"}]}}
        if q.get("redirects"):
            return {"query": {"redirects": [{"from": "Lions", "to": "Lion Bee"}]}}
        if q.get("prop") == "revisions":
            return {"query": {"pages": [{"pageid": int(i), "revisions": [{
                "revid": wiki[i][2], "timestamp": "2026-12-27T00:00:00Z",
                "slots": {"main": {"content": wiki[i][3]}}}]} for i in q["pageids"].split("|")]}}
        if q["action"] == "parse":
            t, _, r, s = wiki[q["pageid"]]
            return {"parse": {"revid": r, "categories": [], "text": f'<div class="mw-parser-output"><p>{s}</p></div>',
                              "templates": [{"title": "Template:Bee", "exists": True}]}}
        raise AssertionError(q)

    monkeypatch.setattr(fetch, "api", api)
    for mod in (fetch, db):
        monkeypatch.setattr(mod, "WIKI", tmp_path / "wiki")
        monkeypatch.setattr(mod, "CACHE", tmp_path / "cache")
    monkeypatch.setattr(fetch, "INDEX", tmp_path / "wiki" / "index.json")
    monkeypatch.setattr(db, "DB", tmp_path / "bss.sqlite")
    monkeypatch.setattr(fetch, "fetch_combo_site", lambda: None)
    monkeypatch.setattr(db, "COMBO_FILE", tmp_path / "none.json")
    monkeypatch.setattr(guides, "SHARED", tmp_path / "shared")
    monkeypatch.setattr(guides, "LOCAL", tmp_path / "guides")
    return wiki, calls, tmp_path


def rendered(calls):
    n = sum(q["action"] == "parse" for q in calls)
    calls.clear()
    return n


def run(monkeypatch, capsys, *args):
    monkeypatch.setattr("sys.argv", ["bss", *args])
    monkeypatch.setattr("sys.stdout.reconfigure", lambda **k: None, raising=False)
    cli.main()
    return capsys.readouterr().out


def test_sync_only_downloads_changes(fake_wiki, monkeypatch, capsys):
    wiki, calls, tmp = fake_wiki
    run(monkeypatch, capsys, "sync")
    assert rendered(calls) == 1
    run(monkeypatch, capsys, "sync")
    assert rendered(calls) == 0
    wiki["2"][2] = 12  # template edited: the article using it is rendered again
    run(monkeypatch, capsys, "sync")
    assert rendered(calls) == 1
    wiki["1"][2:] = [13, "{{Bee|energy=6}}\npurrs"]
    out = run(monkeypatch, capsys, "sync")
    assert rendered(calls) == 1 and "changed: Lion Bee" in out
    assert "purrs" in run(monkeypatch, capsys, "show", "lions")
    assert "Lion Bee" in run(monkeypatch, capsys, "search", "purrs")
    assert "6" in run(monkeypatch, capsys, "sql", "select value from facts where key='energy'")


def test_interrupted_sync_resumes(fake_wiki, monkeypatch, capsys):
    wiki, calls, tmp = fake_wiki
    monkeypatch.setattr(fetch, "fetch_html", lambda *a: (_ for _ in ()).throw(OSError("offline")))
    with pytest.raises(OSError):
        fetch.sync()
    monkeypatch.undo()
    assert not json.loads((tmp / "wiki/index.json").read_text())["pages"]["1"].get("html_revid")


def test_removed_page_goes_and_mass_removal_is_refused(fake_wiki, monkeypatch, capsys):
    wiki, calls, tmp = fake_wiki
    for i in range(3, 13):
        wiki[str(i)] = [f"Page {i}", 0, i, "text"]
    fetch.sync()
    del wiki["5"]
    fetch.sync()
    assert not (tmp / "wiki/source/articles/Page_5.wiki").exists()
    for i in range(6, 13):
        del wiki[str(i)]
    with pytest.raises(SystemExit):
        fetch.sync()
    assert (tmp / "wiki/source/articles/Page_6.wiki").exists()


def test_site_combos_are_checked_against_the_wiki():
    slots = [{"gifted": True, "bee": "Lion", "c": 3, "r": 2}, {"gifted": False, "bee": "Vector", "c": 4, "r": 1},
             {"gifted": False, "bee": "Demo", "c": 5, "r": 1}]
    site = lambda mutation="Attack": combos.from_site([{"name": '"A!"', "effect": "x\ny", "slots": slots, "mutation": mutation,
                                     "reward": {"Type": "WhiteBalloon", "Amount": 2}}], KNOWN)
    a = site()[0]
    assert site("Convert Rate")[0]["mutation"] == "Convert Amount"
    assert a["slots"] == [("Lion Bee", True, 0, 2), ("Vector Bee", False, 1, 1), ("Demo Bee", False, 2, 0)]
    assert a["reward"] == "2 White Balloon" and a["bonus"] == "x; y"
    assert [line.split() for line in combos.draw(a["slots"]).splitlines()] == [["Lion*"], ["Vector"], ["Demo"]]
    same, other, extra = parse(row("A", "Gifted Lion, Vector, Demo", "Attack"), row("A", "Lion, Lion, Demo"),
                               row("B", "3 Lion Bees"))
    assert combos.merge(site(), [same])[0]["notes"] == []
    merged = combos.merge(site(), [other, extra])
    assert merged[0]["notes"] == ["the wiki lists 1 Demo Bee, 2 Lion Bee"]
    assert merged[1]["name"] == "B" and merged[1]["slots"] == []


def test_amounts_read_every_way_the_wiki_writes_prices():
    assert player.amounts("7.5 Trillion Honey, 500 Coconuts, 1500 Tropical Drinks, 200 Hard Wax") == {
        "honey": 7_500_000_000_000, "coconut": 500, "tropical drink": 1500, "hard wax": 200}
    assert player.amounts("77 Honey, 1 Micro-Converter, and 7 7-Pronged Cogs.") == {
        "honey": 77, "micro-converter": 1, "7-pronged cog": 7}
    assert player.amounts("(Needs 250 quests) 1,500 Blue Extracts, 50 Super Smoothies, 2.5T") == {
        "blue extract": 1500, "super smoothy": 50, "honey": 2_500_000_000_000}
    assert player.amounts("100B Honey; 25 Star Jellies; and 1 Vial") == player.amounts("1 vial, 25 star jelly and 100b honey")
    assert player.amounts("Free") == {}


@pytest.fixture
def con():
    con = sqlite3.connect(":memory:")
    con.row_factory = sqlite3.Row
    con.executescript(db.SCHEMA)
    for bee, color, rarity in (("Lion Bee", "Colorless", "Legendary"), ("Buoyant Bee", "Blue", "Mythic"), ("Rad Bee", "Red", "Rare")):
        con.executemany("insert into facts values(1,?,'Bee',?,?)", [(bee, "color", color), (bee, "rarity", rarity)])
    con.execute("insert into facts values(1,'The Red Hat','Accessory','cost','2T Honey, 10 Oils')")
    rows = [["Stat", "", "", "", "", "", "Range"], ["+Convert Amount%", "100%", "", "1", "", "20", "+20% - +70%"],
            ["+Convert Amount", "100%", "", "1", "", "20", "+5 - +10"],
            ["+Energy%", "100%", "", "-", "-", "-", "+25% - +35%"], ["+Energy%", "-", "-", "1", "", "20", "0% - +40%"],
            ["Hive Bonus", "", "", "", "", "", ""], ["+Convert Amount%", "-", "-", "1", "", "5", "0% - +5%"],
            ["+Capacity%", "-", "-", "1", "", "10", "0% - +10%"]]
    con.execute("insert into tables(title,section,rows) values('Pinecone','Possible Stats > General',?)", (json.dumps(rows),))
    return con


def test_report_works_for_any_hive(con, tmp_path):
    for name, text in {"hive.txt": "2 gifted lion bee\n3 buoyant bee  # new\n1 rad bee\n4 zzz bee",
                       "items.txt": "500B honey\n1.2T honey\n12 oil", "goals.txt": "red hat\nSlot: 1T honey\nMoon",
                       "beequips.txt": "pinecone: convert amount 45%, convert amount 10, luck 3%"}.items():
        (tmp_path / name).write_text(text)
    combo = {"name": "Trio", "size": 3, "bonus": "+1", "mutation": None,
             "bees": [("Lion Bee", False, 1), ("Buoyant Bee", False, 1), ("Rad Bee", True, 1)]}
    out = "\n".join(player.report(con, [combo], tmp_path))
    assert "6 bees, 3 blue, 2 colorless, 1 red." in out and "Could not read: 4 zzz bee." in out
    assert "Star Treats go to: 3 Buoyant." in out and "from jellies: 1 Rad." in out
    assert "Gifted Rad Bee opens 1: Trio" in out
    assert "convert amount% 45, possible 20 to 70, 50% of the way" in out and "convert amount 10," in out
    assert "no stat called 'luck%'" in out
    assert "The Red Hat: still 300B Honey\n" in out and "Slot: still 1T honey\n  - Before the goals above it, you can afford it" in out and "Moon: no price" in out


def test_hive_bonus_and_split_rows_have_their_own_range(con):
    [(_, rows, problems)] = player.beequips(
        con, ["pinecone: convert amount 45%, hive bonus convert amount 2%, energy 30%, capacity 4%"])
    assert problems == []
    assert rows == [("convert amount%", 45, 20, 70), ("hive bonus convert amount%", 2, 0, 5),
                    ("energy%", 30, 25, 75), ("hive bonus capacity%", 4, 0, 10)]


def test_goal_shows_the_quests_written_in_the_article(con):
    con.execute("insert into sections(title, body) values('The Red Hat', "
                "'It requires the player to complete 150 Gifted Bucko Bee quests for it to be unlocked.')")
    assert list(player.goals(con, ["red hat"], player.amounts("3T honey, 10 oil"))) == [
        ("The Red Hat", {}, "Needs 150 Gifted Bucko Bee quests completed", {})]


def test_start_never_overwrites(tmp_path):
    (tmp_path / "hive.txt").write_text("mine")
    assert "hive.txt" not in player.start(tmp_path) and (tmp_path / "hive.txt").read_text() == "mine"
    assert player.start(tmp_path) == []


def test_missing_hive_file_is_explained(fake_wiki, monkeypatch, capsys):
    run(monkeypatch, capsys, "sync")
    with pytest.raises(SystemExit, match="does not exist"):
        run(monkeypatch, capsys, "combos", "--hive", str(fake_wiki[2] / "none.txt"))


def test_guides_are_listed_downloaded_and_searchable(fake_wiki, monkeypatch, capsys):
    tmp = fake_wiki[2]
    (tmp / "GUIDES.md").write_text("| [Red one](https://a.example/x) | Ann | Red |\n| [Clip](https://www.youtube.com/watch?v=1) | Bo | Video |\n")
    monkeypatch.setattr(guides, "LIST", tmp / "GUIDES.md")
    monkeypatch.setattr(fetch, "_open", lambda url: b"<main><h2>Start</h2><p>Use peppers</p><script>no</script></main>")
    run(monkeypatch, capsys, "sync")
    out = run(monkeypatch, capsys, "guides")
    assert "saved         Red one" in out and "video         Clip" in out
    assert "Red one" in run(monkeypatch, capsys, "search", "peppers")
    shown = run(monkeypatch, capsys, "show", "red one")
    assert "https://a.example/x" in shown and "By: Ann" in shown and "(saved " in shown and "no" not in shown.split("peppers")[1]


LUA = """local data = {}
--[[ data.Old = { Rarity = "x" } ]]
data["Tin Hat"] = {
    Rarity = 'Common', -- worn
    OldRNG = true,
    Modifiers = { { Stat = "ConvertMul", Value = { 1.1, 1.2 }, Resolution = 0.01, Chance = 1 } },
    HiveBonuses = { { Type = "Goo", Op = "Add", Value = 0.01, Chance = { Linear = true, Value = { 0.1, 1 } } } },
    Upgrades = {
        { BeeStat = "ConvertMul", Max = 20, Value = { Value = { 0.01, 0.02 }, Bias = { 2, 1 }, Resolution = 0.01 } },
        { HiveBonusStat = "Convert", Op = "Mul", Max = 1, Value = 1.01, CausticOnly = true, Chance = 0.5 },
    }
}
for id, beequip in pairs(data) do os.exit() end"""
SHOWN = [["Stat / Caustic Req.", "Base", "Base", "Upgrades", "Upgrades", "Upgrades", "Range"],
         ["+Convert Amount%", "100%", "A random value between +10%-+20%", "1", "", "20", "+10% - +60%"],
         ["Hive Bonus", "", "", "", "", "", ""], ["+Honey Per Goo%", "", "+1%", "-", "-", "-", "0% - +1%"],
         ["xConvert Rate / Caustic Points Only", "-", "-", "0.5", "+0.01", "1", "x1 - x1.01"]]


def test_beequip_data_is_read_without_running_it():
    raw = beequips.read_module(LUA)
    assert list(raw) == ["Tin Hat"] and raw["Tin Hat"]["Rarity"] == "Common"
    amount, goo, rate = beequips.convert(raw["Tin Hat"], SHOWN)["stats"]
    assert (amount["name"], amount["unit"], amount["less"], amount["base"]["v"]) == ("Convert Amount", "%", 1, [1.1, 1.2])
    assert (goo["kind"], goo["base"]["c"]) == ("hive", {"l": True, "v": [0.1, 1]}) and "up" not in goo
    assert (rate["start"], rate["up"]["v"], rate["up"]["caustic"]) == (1, 0.01, True)
    with pytest.raises(ValueError, match="cannot read"):
        beequips.read_module('data.X = { Value = @ }')
    with pytest.raises(ValueError, match="starts at"):
        beequips.convert(raw["Tin Hat"], [SHOWN[0], ["+Convert Amount%", "", "+30%", "", "", "", ""]] + SHOWN[2:])


def test_stored_beequip_data_matches_the_wiki(tmp_path, monkeypatch):
    monkeypatch.setattr(beequips, "OUT", tmp_path / "data.js")
    beequips.write()
    assert (tmp_path / "data.js").read_text(encoding="utf-8") == (fetch.ROOT / "trackers/beequips-data.js").read_text(encoding="utf-8")


def test_stored_robo_bear_data_matches_the_wiki(tmp_path, monkeypatch):
    monkeypatch.setattr(robo, "OUT", tmp_path / "data.js")
    robo.write()
    assert (tmp_path / "data.js").read_text(encoding="utf-8") == (fetch.ROOT / "trackers/robo-data.js").read_text(encoding="utf-8")
    with pytest.raises(ValueError, match="no table of Rare"):
        robo.read_upgrades([["Common Upgrades", [["Upgrade Name", "Cap", "Effects", ""], ["A", "1", "x", ""]]]])


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node")
@pytest.mark.parametrize("file", ["judge", "wax-plan", "robo-luck"])
def test_beequip_judge(file):
    done = subprocess.run(["node", "--test", f"tests/{file}.test.cjs"], cwd=fetch.ROOT, capture_output=True, encoding="utf-8")
    assert done.returncode == 0, done.stdout


OLD = """The following content has been removed from the game.

## Drops

| Level | Reward |
| --- | --- |
| 3 | 1 Oil / 1 Glue |
| 4 | TBA |
| 5 | Slot Swapper |

- From a ladybug.

## Trivia

- Old joke.
"""


def test_changes_between_two_versions():
    new = (OLD.split("\n\n", 1)[1].replace("1 Oil / 1 Glue", "[Glue] 1 Glue / 2 Oils").replace("TBA", "3 Ant Passes")
           .replace("Slot Swapper", "Slot-Swapper").replace("| 5 |", "| 6 | |\n| 5 |").replace("Old joke", "New joke"))
    assert changes.compare(OLD, new) == ["Marked as back in the game", "Drops: 3, reward: added 2 Oils; removed 1 Oil",
                                         "Drops: 4, reward: TBA -> 3 Ant Passes"]
    assert any("New joke" in x for x in changes.compare(OLD, new, everything=True))
    assert changes.compare(OLD, OLD) == []


@pytest.fixture
def snapshots(tmp_path, monkeypatch):
    """(page, commit): one article in a repository of its own, and a way to save it on a given day."""
    page = tmp_path / changes.FOLDER / "Elf_Cap.md"
    page.parent.mkdir(parents=True)
    monkeypatch.setattr(fetch, "ROOT", tmp_path)

    def commit(text, day):
        page.write_text(text, encoding="utf-8")
        monkeypatch.setenv("GIT_COMMITTER_DATE", f"{day}T12:00:00")
        for args in (["add", "wiki"], ["-c", "user.name=a", "-c", "user.email=a@b.c", "commit", "-qm", "x", "--no-gpg-sign"]):
            subprocess.run(["git", *args], cwd=tmp_path, check=True)

    subprocess.run(["git", "init", "-q"], cwd=tmp_path, check=True)
    return page, commit


def test_changes_compares_the_right_snapshots(snapshots, monkeypatch, capsys):
    page, commit = snapshots
    commit("Costs 1 Oil.", "2026-12-01")
    with pytest.raises(SystemExit, match="only one snapshot"):
        list(changes.report())
    commit("Costs 2 Glue now.", "2026-12-10")
    assert "Costs 2 Glue now." in "\n".join(changes.report())
    commit("Sells for 9 Tickets.", "2026-12-20")
    seen = "\n".join(changes.report("2026-12-05"))
    assert "snapshot of 2026-12-01" in seen and "9 Tickets" in seen and "no longer says: Costs 1 Oil" in seen
    page.write_text("Free for all.", encoding="utf-8")
    (page.parent / "New_Hat.md").write_text("A hat of tin.", encoding="utf-8")
    out = run(monkeypatch, capsys, "changes")
    assert "Free for all." in out and "## New Hat" in out and "A hat of tin." in out


def test_news_leaves_out_rewording():
    table = "## Drops\n\n| Level | Reward |\n| --- | --- |\n| 3 | {} |\n\n{}\n"
    tell = lambda a, b: changes.news(table.format(*a), table.format(*b))
    plain = ("1 Oil", "Costs 5 Glue in the shop.")
    assert tell(plain, ("4 Oils", plain[1])) == ["", ["Drops: 3, reward: 1 Oil -> 4 Oils"], 0]
    assert tell(plain, (plain[0], "Costs 9 Glue in the shop.")) == ["", ["Drops: Costs 9 Glue in the shop. (was: Costs 5 Glue in the shop.)"], 0]
    assert tell(plain, (plain[0], "It costs 5 Glue in the shop.")) is None
    assert tell(plain, ("TBA", plain[1])) is None
    assert tell(("+5 Blue Pollen / 1 Oil", ""), ("+5% Blue Pollen / 1 Oil", "")) is None
    assert changes.news(OLD, OLD.split("\n\n", 1)[1])[0] == "back"
    assert changes.news("", table.format("1 Oil", ""))[0] == "new"


def test_news_groups_a_day_and_survives_no_history(snapshots, tmp_path, monkeypatch, capsys):
    page, commit = snapshots
    out = tmp_path / "news.js"
    monkeypatch.setattr(changes, "OUT", out)
    out.write_text("kept", encoding="utf-8")
    commit("Costs 1 Oil.", "2026-12-01")
    changes.write()
    assert out.read_text(encoding="utf-8") == "kept"
    commit("Costs 2 Oils.", "2026-12-10")
    commit("Costs 3 Oils.", "2026-12-10")
    commit("Costs 7 Oils.", "2026-12-20")
    changes.write()
    told = out.read_text(encoding="utf-8")
    assert told.index("2026-12-20") < told.index("2026-12-10") and "2026-12-01" not in told
    assert "Costs 3 Oils. (was: Costs 1 Oil.)" in told and "Costs 2 Oils" not in told
    page.write_text("Costs 9 Oils.", encoding="utf-8")
    changes.write()
    assert "Costs 9 Oils. (was: Costs 7 Oils.)" in out.read_text(encoding="utf-8")
    monkeypatch.setattr(fetch, "ROOT", tmp_path / "wiki" / "nowhere")
    before = out.read_text(encoding="utf-8")
    changes.write()
    assert out.read_text(encoding="utf-8") == before and "keeping the stored copy" in capsys.readouterr().out


def test_goals_share_one_budget(con, tmp_path):
    rows = [["Result", "Ingredients"], ["Oil", "[Royal Jelly] 10 Royal Jellies / 1,050 Sunflower Seeds"]]
    con.execute("insert into tables(title,section,rows) values('Blender','Crafting',?)", (json.dumps(rows),))
    for name, text in {"hive.txt": "1 rad bee", "items.txt": "3T honey\n12 oil\n30 royal jelly",
                       "goals.txt": "red hat\nSlot: 2T honey, 7 oils"}.items():
        (tmp_path / name).write_text(text)
    out = "\n".join(player.report(con, [], tmp_path))
    assert "The Red Hat: you can afford it" in out and "Slot: still 1T honey, 5 oils" in out
    assert "All of them together: 1T honey, 5 oils." in out
    assert "collect 5,250 Sunflower Seeds, 20 Royal Jellies." in out


KNOWN = {b + " Bee" for b in layout.BEES}
TRIO = {"name": "Trio", "mutation": "Energy", "bonus": "+1",
        "slots": [("Cool Bee", False, 0, 1), ("Rad Bee", True, 1, 0), ("Cool Bee", False, 2, 1)]}


def test_hive_codes_keep_the_place_of_each_bee():
    # Slot 1 is column 1, row 1 and slot 7 is column 2, row 2.
    cells = ["Cool/Energy~Elf Cap!%7B%22lv%22%3A12%2C%22mv%22%3A1%7D"] + [""] * 5 + ["Rad*/Convert Rate"] + [""] * 43
    expected = {(1, 2): ("Cool Bee", False, "Energy"), (2, 5): ("Rad Bee", True, "Convert Amount")}
    code = "HIVE1:" + ",".join(cells)
    assert layout.read(code + "|deco", KNOWN) == expected
    assert layout.read("https://a.example/#h=" + quote(code), KNOWN) == expected
    data = bytearray(81)
    data[0] = 1
    data[3:6] = (5 | 1 << 7 | 5 << 8).to_bytes(3, "little")
    data[12:15] = (8 | 1 << 6 | 1 << 7 | 3 << 8).to_bytes(3, "little")
    code = "BSS1:" + base64.urlsafe_b64encode(data).decode().rstrip("=")
    assert layout.read(code, KNOWN) == {(1, 2): ("Cool Bee", False, "Energy"), (2, 5): ("Rad Bee", True, "Convert Amount")}


@pytest.mark.parametrize("bad", ["", "hello", "HIVE1:Cool", "HIVE1:Evil" + "," * 49, "HIVE1:Cool/Evil" + "," * 49,
                                 "BSS1:AAAA", "BSS1:%%%", "BSS1:" + "_" * 120])
def test_damaged_hive_codes_are_refused(bad):
    with pytest.raises(ValueError):
        layout.read(bad, KNOWN)


def test_combo_counts_only_where_the_bees_sit():
    cool, rad = ("Cool Bee", True, "Energy"), ("Rad Bee", True, "Energy")
    # Column 2 sits half a slot higher, so its row 1 is height 3.
    hive = {(2, 5): cool, (3, 4): rad, (4, 5): cool}
    assert [p for _, p in layout.match(TRIO, hive)] == [[]]
    assert list(layout.match(TRIO, hive | {(3, 4): cool})) == []
    assert list(layout.match(TRIO, {(1, 4): cool, (2, 5): rad, (3, 4): cool})) == []
    [(_, problems)] = layout.match(TRIO, hive | {(3, 4): ("Rad Bee", False, None)})
    assert problems == ["Rad Bee at (3,2) needs to be gifted and the Energy mutation"]
    out = "\n".join(layout.report([TRIO], hive))
    assert "3 bees" in out and "2 gifted cool bee" in out and "- Trio: +1" in out


def test_import_keeps_the_hive_that_was_there(tmp_path):
    path = tmp_path / "hive.txt"
    path.write_text("first")
    hive = {(1, 2): ("Cool Bee", True, None)}
    layout.save(hive, path)
    layout.save(hive, path)
    assert (tmp_path / "hive-old-1.txt").read_text() == "first" and (tmp_path / "hive-old-2.txt").exists()
    assert combos.read_hive(path.read_text(), KNOWN) == (Counter({("Cool Bee", True): 1}), [])


def test_tracker_prices_match_the_wiki_and_a_change_is_noticed():
    costs = check.tracker_costs(check.CRAFTING.read_text(encoding="utf-8"))
    assert len(costs) == 7 and costs["Tide Popper"]["Honey"] == 25 * 10**11
    wiki = player.amounts("2 oils, 5 glue")
    assert list(check.differences({"Oil": 2, "Glue": 5}, wiki)) == []
    assert list(check.differences({"Oil": 3}, wiki)) == [
        "glue is 0 in the tracker and 5 on the wiki", "oil is 3 in the tracker and 2 on the wiki"]


def test_assistant_tools_answer_in_text(fake_wiki, monkeypatch, capsys):
    run(monkeypatch, capsys, "sync")
    assert "no page called" in server.show("Nowhere")
    assert server.search('" OR * (') and "combos" in server.combos("zzz")
