"""Turn the Robo Bear Challenge data on the wiki and the tiers in two guides into the file the Robo Bear tracker reads."""
import json
import re

from bss import beequips, fetch

MODULE = "modules/Robo_Bear_Challenge%2Fdata"
OUT = fetch.ROOT / "trackers" / "robo-data.js"
RARITIES = ("Common", "Rare", "Epic", "Legendary")
# Only the tier letters are taken from these. The first is for blue hives, the second for red and white ones.
GUIDES = ("the-official-blue-rbc-guide.txt", "proper-rbc-guide.txt")


def read_rules(source):
    """The numbers the game uses. The module is one Lua table after a return."""
    toks = list(beequips.tokens(source))
    start = next(i for i, t in enumerate(toks) if t == ("word", "return"))
    raw = beequips.read_value(toks, start + 1)[0]
    return {
        "rounds": raw["MAX_ROUND"],
        "cogs": raw["STARTING_COGS"],
        "rise": raw["MAX_INFLATION"],
        "first": [raw["RARITY_CHANCES_MIN"][r] for r in RARITIES],
        "last": [raw["RARITY_CHANCES_MAX"][r] for r in RARITIES],
        "price": [raw["RARITY_TO_COST"][r] for r in RARITIES],
    }


def read_upgrades(tables):
    """[name, rarity number, cap, effects, effects at the cap] for each row of the four upgrade tables."""
    def clean(text):
        return re.sub(r"\s+", " ", text).strip().rstrip(".")

    found = []
    for n, rarity in enumerate(RARITIES):
        rows = next((r for title, r in tables if title.endswith(f"{rarity} Upgrades")), None)
        if not rows or rows[0][:3] != ["Upgrade Name", "Cap", "Effects"]:
            raise ValueError(f"no table of {rarity} upgrades")
        for name, cap, effects, top, *_ in rows[1:]:
            found.append([name, n, int(cap), clean(effects), clean(top) if int(cap) > 1 else ""])
    if len({x[0] for x in found}) != len(found):
        raise ValueError("an upgrade is listed twice")
    return found


def plain(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


def read_tiers(text, names):
    """{upgrade: S, A, B or C} from the first set of tier lists in a guide."""
    known, tier, found = {plain(n): n for n in names}, None, {}
    for line in text.splitlines():
        head = re.match(r"([SABC])-tier \| ", line)
        if head and tier and head[1] == "S":
            break
        if head:
            tier = head[1]
        elif tier and re.match(r"([SABC]-tier|_{5,}|5\.1b|Bee Priority)", line):
            break
        elif tier and line.startswith("\t") and plain(line) in known:
            found.setdefault(known[plain(line)], tier)
    if len(found) < 30:
        raise ValueError(f"only {len(found)} upgrades with a tier")
    return found


def read_bees(tables):
    """[name, color, abilities] for every bee."""
    rows = next(r for title, r in tables if title.endswith("Bee Stats Table"))
    name, color, tokens, passive = (rows[1].index(x) for x in ("Name", "Color", "Tokens", "Passive Abilities"))
    return [[r[name].removesuffix(" Bee"), r[color],
             ", ".join(x for x in re.sub(r"\[[^]]*\] ?", "", f"{r[tokens]} / {r[passive]}").split(" / ") if x.strip(" -"))] for r in rows[2:]]


def write():
    """Refresh the tracker's data, keeping the stored copy when the wiki's format changed."""
    source = fetch.WIKI / "source" / (MODULE + ".wiki")
    if not source.exists():
        return
    try:
        rules = read_rules(source.read_text(encoding="utf-8"))
        articles = fetch.WIKI / "text" / "articles"
        upgrades = read_upgrades(json.loads((articles / "Robo_Bear_Challenge.tables.json").read_text(encoding="utf-8")))
        bees = read_bees(json.loads((articles / "Bees.tables.json").read_text(encoding="utf-8")))
        tiers = [read_tiers((fetch.ROOT / "sources" / "guides" / g).read_text(encoding="utf-8"), [u[0] for u in upgrades]) for g in GUIDES]
        for u in upgrades:
            u.append("".join(t.get(u[0], "-") for t in tiers))
    except (ValueError, KeyError, IndexError, StopIteration, OSError) as e:
        print(f"warning: Robo Bear upgrades not updated, keeping the stored copy ({e})")
        return
    rows = [",\n".join("  " + json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in part) for part in (upgrades, bees)]
    fetch.write(OUT, "// Made by bss/robo.py from the wiki's Robo Bear Challenge and Bees pages, CC BY-SA. Edits here are overwritten.\n"
                     f"const ROBO = {json.dumps(rules, separators=(',', ':'))};\n"
                     "// Name, rarity from 0 Common to 3 Legendary, how many times it can be bought, what it does, what it does at the most,\n"
                     "// and its tier for a blue hive and for a red or white one, from The Official Blue RBC Guide and the Proper RBC Guide.\n"
                     f"const UPGRADES = [\n{rows[0]},\n];\n// Name, color, abilities.\nconst ROBO_BEES = [\n{rows[1]},\n];\n")
