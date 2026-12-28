import json
from collections import Counter

import pytest

from bss import cli, combos, db, fetch, render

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
