"""Turn the game's beequip data on the wiki into the file the Beequips tracker reads."""
import json
import re

from bss import fetch

MODULE = "modules/Beequip_Stats%2Fdata"
OUT = fetch.ROOT / "trackers" / "beequips-data.js"
TOKEN = re.compile(r"""\s+|--\[\[.*?\]\]-*|--[^\n]*|(?P<str>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(?P<num>-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?)"""
                   r"""|(?P<word>[A-Za-z_]\w*)|(?P<sign>[{}\[\]=,;.])""", re.S)
WORDS = {"true": True, "false": False, "nil": None}
SHORT = {"Value": "v", "Bias": "b", "Resolution": "r", "Linear": "l", "ScalingPower": "p", "Chance": "c"}


def tokens(source):
    at = 0
    while at < len(source):
        m = TOKEN.match(source, at)
        if not m:
            raise ValueError(f"cannot read the beequip data at {source[at:at + 40]!r}")
        if m.lastgroup:
            yield m.lastgroup, m[0]
        at = m.end()


def read_value(toks, i):
    """One literal starting at token i, and the index after it. Nothing in the file is executed."""
    kind, text = toks[i]
    if kind == "str":
        return re.sub(r"\\(.)", r"\1", text[1:-1]), i + 1
    if kind == "num":
        return float(text) if re.search(r"[.e]", text) else int(text), i + 1
    if text in WORDS:
        return WORDS[text], i + 1
    if text != "{":
        raise ValueError(f"expected a value, found {text!r}")
    items, fields, i = [], {}, i + 1
    while toks[i][1] != "}":
        if toks[i][0] == "word" and toks[i + 1][1] == "=":
            fields[toks[i][1]], i = read_value(toks, i + 2)
        else:
            value, i = read_value(toks, i)
            items.append(value)
        if toks[i][1] in (",", ";"):
            i += 1
    if items and fields:
        raise ValueError("a table mixes a list with named fields")
    return fields or items, i + 1


def read_module(source):
    """Every `data.Name = {...}` in the module."""
    toks, found = list(tokens(source.split("\nfor id, beequip")[0])), {}
    i = 0
    while i < len(toks):
        if toks[i][1] == "data" and i + 1 < len(toks) and toks[i + 1][1] in (".", "["):
            name = toks[i + 2][1].strip('"')
            i += 4 if toks[i + 1][1] == "." else 5
            found[name], i = read_value(toks, i)
        else:
            i += 1
    return found


def spec(value):
    """A roll with short keys, or a plain number."""
    if isinstance(value, dict):
        return {SHORT[k]: spec(v) for k, v in value.items() if k in SHORT}
    return value


def tag(kind, name, entry):
    return kind, name, entry.get("Op"), json.dumps(entry.get("Params"), sort_keys=True)


def rolls(raw):
    """Stats in the order the wiki lists them, each with its first roll and its wax upgrade."""
    found = {}
    for kind, field, names in (("bee", "Modifiers", ("Stat",)), ("hive", "HiveBonuses", ("Type",)),
                               ("ability", "Abilities", ("Name", "PoolId"))):
        for e in raw.get(field) or []:
            name = next(e[n] for n in names if n in e)
            found.setdefault(tag(kind, name, e), {})["base"] = {
                "v": 1 if kind == "ability" else spec(e.get("Value", 0)), "c": spec(e.get("Chance", 1)), "r": e.get("Resolution")}
    for e in raw.get("Upgrades") or []:
        field, kind = next((f, k) for f, k in (("BeeStat", "bee"), ("HiveBonusStat", "hive"), ("BeeAbility", "ability"),
                                               ("BeeAbilityPoolId", "ability")) if f in e)
        value = 1 if kind == "ability" else spec(e["Value"])
        if e.get("Resolution") and isinstance(value, (dict, list)):
            value = {"r": e["Resolution"]} | (value if isinstance(value, dict) else {"v": value})
        found.setdefault(tag(kind, e[field], e), {})["up"] = {
            "v": value, "w": spec(e.get("Chance", 1)), "max": 1 if kind == "ability" else e.get("Max", 20),
            "caustic": bool(e.get("CausticOnly"))}
    return found


def lowest(value):
    while isinstance(value, dict):
        value = value["v"]
    return value[0] if isinstance(value, list) else value


def numbers(text):
    return [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", re.sub(r"(?<=\d)-|[,+]", lambda m: " " if m[0] == "-" else "", text))]


def shown(rows):
    """The wiki's own stat table, split the same way as rolls()."""
    group, found = "bee", {"bee": [], "ability": [], "hive": []}
    for row in rows:
        if len(row) != 7 or row[0].startswith(("Stat /", "This beequip")):
            continue
        if not any(row[1:]):
            group = {"Hive Bonus": "hive", "Ability": "ability"}[row[0]]
        else:
            found[group].append(row)
    return found


def convert(raw, rows):
    """Stats of one beequip with the names and units the game shows."""
    table, out = shown(rows), []
    for (kind, name, op, _), roll in rolls(raw).items():
        if not table[kind]:
            raise ValueError(f"the wiki table has no row for {name}")
        row = table[kind].pop(0)
        label = row[0].split(" / ")[0].strip()
        times, percent = label.startswith("x"), label.endswith("%")
        stat = {"name": label.lstrip("+x-").removesuffix("%").removeprefix("Ability: ").strip(), "kind": kind,
                "unit": "x" if times else "%" if percent else ""}
        scale = 100 if percent else 1
        if "base" in roll:
            base = {k: v for k, v in roll["base"].items() if v is not None}
            low = lowest(base["v"])
            # The game stores +25% as 1.25 in some stats and as 0.25 in others.
            if kind != "ability":
                text = numbers(row[2])
                near = [o for o in (0, 1) if text and abs((low - o) * scale - text[0]) < 0.51]
                if not near:
                    raise ValueError(f"{name} starts at {low}, the wiki shows {row[2]!r}")
                if near[0]:
                    stat["less"] = 1
            stat["base"] = base
        if times:
            stat["start"] = 1
        if "up" in roll:
            stat["up"] = roll["up"]
            if times and isinstance(stat["up"]["v"], (int, float)) and stat["up"]["v"] > 1:
                stat["up"]["v"] = round(stat["up"]["v"] - 1, 6)
        # Two entries with one name show up as a single line in the game.
        same = next((s for s in out if (s["name"], s["kind"], s["unit"]) == (stat["name"], kind, stat["unit"])), None)
        if same and "up" in stat and "base" in same and "up" not in same:
            same["up"] = stat["up"]
        elif same:
            raise ValueError(f"{label} is listed twice")
        else:
            out.append(stat)
    if any(table.values()):
        raise ValueError(f"the wiki table has extra rows: {[r[0] for g in table.values() for r in g]}")
    return {"old": bool(raw.get("OldRNG")), "stats": out}


def read_all():
    raw = read_module((fetch.WIKI / "source" / (MODULE + ".wiki")).read_text(encoding="utf-8"))
    found = {}
    for name, entry in raw.items():
        path = fetch.WIKI / "text" / "articles" / (fetch.slug(name) + ".tables.json")
        rows = next((r for title, r in json.loads(path.read_text(encoding="utf-8")) if title.startswith("Possible Stats > General")), None)
        if rows is None:
            raise ValueError(f"no stat table for {name}")
        try:
            found[name] = convert(entry, rows)
        except ValueError as e:
            raise ValueError(f"{name}: {e}") from e
    return found


def write():
    """Refresh the tracker's data, keeping the stored copy when the wiki's format changed."""
    if not (fetch.WIKI / "source" / (MODULE + ".wiki")).exists():
        return
    try:
        found = read_all()
    except (ValueError, KeyError, IndexError, StopIteration, OSError) as e:
        print(f"warning: beequip rolls not updated, keeping the stored copy ({e})")
        return
    lines = ",\n".join(f"  {json.dumps(n)}: {json.dumps(b, separators=(',', ':'))}" for n, b in sorted(found.items()))
    fetch.write(OUT, "// Made by bss/beequips.py from the wiki's Module:Beequip Stats/data, CC BY-SA. Edits here are overwritten.\n"
                     f"const BEEQUIPS = {{\n{lines}\n}};\n")
