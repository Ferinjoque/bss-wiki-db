"""Read hive combos from the wiki table and from mixante's site, and compare them with a hive."""
import difflib
import re
from collections import Counter

MUTATIONS = {"attack": "Attack", "convert amount": "Convert Amount", "gather amount": "Gather Amount",
             "energy": "Energy", "energy mutations": "Energy", "movespeed": "Movespeed",
             "ability rate": "Ability Rate", "critical chance": "Critical Chance",
             "instant conversion": "Instant Conversion"}


def clean(text):
    text = re.sub(r"\{\{Cost\|([^|}]+)\|(\d+)[^}]*\}\}", r"\2 \1", text)
    text = re.sub(r"\{\{\w+\|([^|}]+)[^}]*\}\}", r"\1", text)
    text = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", text)
    lines = re.split(r"<br\s*/?>|\n", text)
    return "; ".join(re.sub(r"\s+", " ", x).strip() for x in lines if x.strip())


def parse_bee(text, known):
    """'2 Gifted Vector Bees' -> (2, True, 'Vector Bee', note)"""
    m = re.fullmatch(r"\s*(?:(\d+)\s*x?\s+)?(gifted\s+)?(.+?)(?:\s+bees?)?\s*", text, re.I)
    if not m:
        return None
    name = m[3].strip().title() + " Bee"
    note = ""
    if name not in known:
        close = difflib.get_close_matches(name, known, 1, 0.85)
        if not close:
            return None
        note, name = f"read {m[3].strip()!r} as {close[0]}", close[0]
    return int(m[1] or 1), bool(m[2]), name, note


def parse(source, known):
    source = re.sub(r"<!--.*?-->", "", source, flags=re.S)
    table = source[source.index("{|") : source.rindex("\n|}")]
    combos = []
    for row in re.split(r"\n\|-+[^\n]*", table)[1:]:
        cells = [c.strip() for c in re.split(r"\n\|", row)[1:]]
        if len(cells) != 6:
            if cells:
                combos.append({"name": clean(cells[0]), "bees": [], "mutation": None,
                               "requirement": "", "reward": "", "bonus": "",
                               "notes": [f"row has {len(cells)} cells, expected 6"]})
            continue
        name, _, bees_raw, req, reward, bonus = cells
        bees, notes = Counter(), []
        for part in filter(str.strip, re.split(r"<br\s*/?>|,|\n", bees_raw)):
            bee = parse_bee(part, known)
            if not bee:
                notes.append(f"unknown bee {part.strip()!r}")
                continue
            bees[bee[2], bee[1]] += bee[0]
            if bee[3]:
                notes.append(bee[3])
        req = clean(req)
        mutation = None
        if not req:
            notes.append("gifted or mutation requirement not filled in on the wiki")
        elif req.lower() != "no":
            only = [b for b in known if b.removesuffix(" Bee").lower() in req.lower().split()]
            if "only" in req.lower() and only:
                bees = Counter({(b, g or b in only): n for (b, g), n in bees.items()})
            else:
                rest = req.lower()
                if rest.startswith("gifted"):
                    bees = Counter({(b, True): n for (b, _), n in bees.items()})
                    rest = rest.removeprefix("gifted").removeprefix(" and ").strip()
                if rest:
                    mutation = MUTATIONS.get(rest)
                    if not mutation:
                        notes.append(f"requirement not understood: {req!r}")
        if sum(bees.values()) < 3:
            notes.append("fewer than 3 bees listed on the wiki")
        combos.append({"name": clean(name), "bees": [(b, g, n) for (b, g), n in bees.items()],
                       "mutation": mutation, "requirement": req, "reward": clean(reward),
                       "bonus": clean(bonus), "notes": notes})
    return combos


def key(name):
    return re.sub(r"[^a-z0-9]", "", name.lower())


def from_site(found, known):
    """Combos from the mixante site, with each slot as (bee, gifted, x, y).

    Hive slots are hexagons. Even columns sit half a slot higher, so y counts half slots
    and two slots touch when they are (0, 2) or (1, 1) apart.
    """
    out = []
    for c in found:
        slots, notes = [], []
        for s in c["slots"]:
            bee = parse_bee(s["bee"], known)
            if not bee:
                notes.append(f"unknown bee {s['bee']!r}")
            slots.append((bee[2] if bee else s["bee"], s["gifted"], s["c"], 2 * s["r"] + (s["c"] % 2 == 0)))
        left, low = min(s[2] for s in slots), min(s[3] for s in slots)
        slots = [(b, g, x - left, y - low) for b, g, x, y in slots]
        bees = Counter((b, g) for b, g, *_ in slots)
        r = c.get("reward") or {}
        item = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", r.get("Type", ""))
        out.append({"name": c["name"].strip('"'), "bees": [(b, g, n) for (b, g), n in bees.items()],
                    "slots": slots,
                    # The game files group this one as "Convert Rate" but show "Convert Amount".
                    "mutation": {"Convert Rate": "Convert Amount"}.get(c.get("mutation"), c.get("mutation")),
                    "reward": f"{r['Amount']} {item}" if item and "Amount" in r else item,
                    "bonus": "; ".join(c["effect"].splitlines()), "notes": notes})
    return out


def merge(site, wiki):
    """Site data first, with a note wherever the wiki says something else."""
    by_name = {key(c["name"]): c for c in wiki}
    for c in site:
        w = by_name.pop(key(c["name"]), None)
        if not w:
            c["notes"].append("not listed on the wiki")
            continue
        count = lambda bees: Counter({b: sum(n for x, _, n in bees if x == b) for b, *_ in bees})
        text = lambda bees: ", ".join(f"{n} {b}" for b, n in sorted(count(bees).items()))
        if count(w["bees"]) != count(c["bees"]):
            c["notes"].append(f"the wiki lists {text(w['bees'])}")
        elif w["requirement"]:
            if set(w["bees"]) != set(c["bees"]):
                gifted = ", ".join(sorted(b for b, g, _ in w["bees"] if g)) or "none"
                c["notes"].append(f"gifted bees according to the wiki: {gifted}")
            if w["mutation"] != c["mutation"]:
                c["notes"].append(f"mutation according to the wiki: {w['mutation'] or 'none'}")
    for w in by_name.values():
        w["notes"].append("only on the wiki, no slot positions")
        site.append(w | {"slots": []})
    return site


def draw(slots):
    """Text picture of a combo. '*' marks a bee that has to be gifted."""
    at = {(x, y): b.removesuffix(" Bee") + ("*" if g else "") for b, g, x, y in slots}
    xs, ys = [x for x, _ in at], [y for _, y in at]
    return "\n".join("".join(at.get((x, y), "").center(11) for x in range(max(xs) + 1)).rstrip()
                     for y in range(max(ys), -1, -1))


def missing(combo, hive):
    """Bees still needed for a combo. `hive` counts (bee, gifted) pairs.

    A gifted bee can fill a normal slot, never the other way round.
    """
    need = []
    left = Counter(hive)
    for bee, gifted, n in sorted(combo["bees"], key=lambda b: not b[1]):
        for g in ((True,) if gifted else (False, True)):
            take = min(n, left[bee, g])
            left[bee, g] -= take
            n -= take
        if n:
            need.append((bee, gifted, n))
    return need


def read_hive(text, known):
    """One bee per line: '4 gifted spicy bee'. Lines starting with # are ignored."""
    hive, bad = Counter(), []
    for line in text.splitlines():
        line = line.split("#")[0].strip()
        if line:
            bee = parse_bee(line, known)
            if bee:
                hive[bee[2], bee[1]] += bee[0]
            else:
                bad.append(line)
    return hive, bad
