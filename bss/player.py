"""Compare one player's hive, items, beequips and goals with the wiki data."""
import difflib
import json
import re
import shutil
from collections import Counter

from bss import combos
from bss.fetch import ROOT

FOLDER = ROOT / "my"
TEMPLATES = ROOT / "templates"
UNITS = {"k": 1e3, "m": 1e6, "b": 1e9, "t": 1e12, "q": 1e15, "thousand": 1e3, "million": 1e6,
         "billion": 1e9, "trillion": 1e12, "quadrillion": 1e15}
AMOUNT = re.compile(r"(?<![\w.])(\d[\d,]*(?:\.\d+)?)\s*(thousand|million|billion|trillion|quadrillion|[kmbtq])?"
                    r"(?![\w-])\s*([A-Za-z0-9][A-Za-z0-9' -]*)?", re.I)
QUESTS = re.compile(r"\bcompleted?\b[^.\n]*?(\d+ Gifted \w+ Bee) quests")


def start(folder=FOLDER):
    """Copy the templates, leaving files that already exist alone."""
    folder.mkdir(parents=True, exist_ok=True)
    made = []
    for source in sorted(TEMPLATES.iterdir()):
        if not (folder / source.name).exists():
            shutil.copy(source, folder / source.name)
            made.append(source.name)
    return made


def lines(path):
    if not path.exists():
        return []
    text = path.read_text(encoding="utf-8-sig")
    return [x for x in (line.split("#")[0].strip() for line in text.splitlines()) if x]


def item_key(name):
    """'Soft Waxes' and 'soft wax' are the same item."""
    word = re.sub(r"\s+", " ", name.lower()).strip(" .-")
    if word.endswith("s") and not word.endswith("ss"):
        word = word[:-1]
    word = re.sub(r"xe$", "x", word)
    return re.sub(r"ie$", "y", word)


def priced(text):
    """'2.5T Honey, 75 Swirled Waxes and 1 Turpentine' as (item as written, number) pairs."""
    for part in re.split(r"[,;](?!\d{3})|\band\b", re.sub(r"\([^)]*\)", "", text)):
        m = AMOUNT.search(part)
        if m:
            number = float(m[1].replace(",", "")) * UNITS.get((m[2] or "").lower(), 1)
            yield (m[3] or "Honey").strip(), round(number)


def amounts(text):
    found = Counter()
    for name, number in priced(text):
        found[item_key(name)] += number
    return found


def short(number):
    for unit, size in (("Q", 1e15), ("T", 1e12), ("B", 1e9), ("M", 1e6)):
        if number >= size:
            return f"{int(number / size * 100) / 100:g}{unit}"
    return f"{number:,}"


def prices(con):
    """Every price the wiki gives in an infobox, by item name."""
    found = {}
    for r in con.execute("select title, value from facts where key in ('cost','price')"):
        if amounts(r["value"]):
            found.setdefault(r["title"].lower().removeprefix("the "), (r["title"], r["value"]))
    return found


def quest_gate(con, name):
    """Quests the article asks for before the item can be bought."""
    for r in con.execute("select body from sections where title=? collate nocase", (name,)):
        m = QUESTS.search(r["body"])
        if m:
            return f"Needs {m[1]} quests completed"
    return ""


def recipes(con):
    """What the Blender needs for one of each item."""
    found = {}
    for r in con.execute("select rows from tables where title='Blender' and section='Crafting'"):
        for row in json.loads(r["rows"])[1:]:
            parts = re.sub(r"\[[^\]]*\]", "", row[1]).replace(" / ", ";")
            found[item_key(row[0])] = list(priced(parts))
    return found


def blend(book, need, left):
    """Ingredients still to collect if the Blender makes everything it can. Ingredients are not blended themselves."""
    total, names = Counter(), {}
    for item, n in need.items():
        for part, each in book.get(item_key(item), ()):
            total[item_key(part)] += each * n
            names.setdefault(item_key(part), part)
    return Counter({names[k]: n - left[k] for k, n in total.items() if n > left[k]})


def goals(con, wanted, have):
    """(name, missing items, quests, missing items if it went first) for each line of goals.txt.

    Goals are paid in order, so an item set aside for one is not offered to the next. `have` ends with what is left.
    """
    known, start = prices(con), Counter(have)
    for line in wanted:
        name, _, price = line.partition(":")
        if not price:
            close = difflib.get_close_matches(name.lower().removeprefix("the "), known, 1, 0.8)
            if not close:
                yield name, None, "", None
                continue
            name, price = known[close[0]]
        need = {}
        first = {i: n - start[item_key(i)] for i, n in priced(price) if start[item_key(i)] < n}
        for item, n in priced(price):
            used = min(n, have[item_key(item)])
            have[item_key(item)] -= used
            if used < n:
                need[item] = need.get(item, 0) + n - used
        extra = re.search(r"\(([^)]*)\)", price)
        yield name, need, extra[1] if extra else quest_gate(con, name), first


def ranges(con):
    """Lowest and highest value of each beequip stat, waxes included.

    A hive bonus can share its name with a bee stat, so its key starts with 'hive bonus'.
    """
    found = {}
    for r in con.execute("select title, rows from tables where section like 'Possible Stats > General%'"):
        stats, group = found.setdefault(r["title"], {}), ""
        for row in json.loads(r["rows"]):
            if not any(row[1:]):
                group = "hive bonus " if row[0] == "Hive Bonus" else ""
            values = re.findall(r"-?\d+(?:\.\d+)?", row[-1].replace(",", ""))
            if len(row) == 7 and len(values) == 2:
                stat = group + row[0].split(" / ")[0].strip().lstrip("+x-").lower()
                # Some tables give the first roll and the waxes in separate rows.
                low, high = stats.get(stat, (0, 0))
                stats[stat] = (low + float(values[0]), high + float(values[1]))
    return found


def beequips(con, owned):
    """(beequip, [(stat, value, low, high)], [problems]) for each line of beequips.txt."""
    known = ranges(con)
    names = {n.lower(): n for n in known}
    for line in owned:
        name, _, stats = line.partition(":")
        close = difflib.get_close_matches(name.strip().lower(), names, 1, 0.8)
        if not close:
            yield name.strip(), [], ["no stat table on the wiki"]
            continue
        title, rows, problems = names[close[0]], [], []
        for stat in filter(None, (s.strip() for s in stats.split(","))):
            m = re.fullmatch(r"(.+?)\s*[+x]?\s*(-?\d+(?:\.\d+)?)\s*(%?)", stat)
            key = m[1].lower().strip("+: ") + m[3] if m else stat
            if key not in known[title] and f"hive bonus {key}" in known[title]:
                key = f"hive bonus {key}"
            if not m or key not in known[title]:
                problems.append(f"no stat called {key!r}, it has {', '.join(known[title])}")
                continue
            rows.append((key, float(m[2]), *known[title][key]))
        yield title, rows, problems


def bee_facts(con):
    """Color and rarity of every bee."""
    found = {}
    for r in con.execute("select title, key, value from facts where template='Bee' and key in ('color','rarity')"):
        found.setdefault(r["title"], {}).setdefault(r["key"], r["value"].title())
    return found


def count(n, word):
    return f"{n} {word}" + ("" if n == 1 else "s")


def costs(items):
    return ", ".join(f"{short(n)} {i}" for i, n in Counter(items).most_common())


def listed(counter):
    return ", ".join(f"{n} {b.removesuffix(' Bee')}" for b, n in counter.most_common())


def report(con, everything, folder=FOLDER):
    """The whole review as Markdown lines."""
    facts = bee_facts(con)
    hive, unread = combos.read_hive("\n".join(lines(folder / "hive.txt")), list(facts))
    total = sum(hive.values())
    if not total:
        yield f"Write your bees in {folder / 'hive.txt'} first. `bss start` makes the files."
        return
    gifted = Counter({b: n for (b, g), n in hive.items() if g})
    plain = Counter({b: n for (b, g), n in hive.items() if not g})
    colors = Counter()
    for (b, _), n in hive.items():
        colors[facts[b].get("color", "Unknown")] += n
    yield "# Hive\n"
    yield f"{count(total, 'bee')}, {', '.join(f'{n} {c.lower()}' for c, n in colors.most_common())}."
    yield f"{sum(gifted.values())} gifted, covering {len(gifted)} of {len(facts)} kinds."
    if unread:
        yield f"Could not read: {', '.join(unread)}."
    rare = Counter({b: n for b, n in plain.items() if facts[b].get("rarity") in ("Mythic", "Event")})
    if rare:
        yield f"Star Treats go to: {listed(rare)}."
    if plain - rare:
        yield f"Not gifted yet, get these from jellies: {listed(plain - rare)}."
    no_gift = sorted(b.removesuffix(" Bee") for b in {b for b, _ in hive} - set(gifted))
    if no_gift:
        yield f"No gifted one yet, so no hive bonus from: {', '.join(no_gift)}."

    checked = [(c, combos.missing(c, hive)) for c in everything if c["size"] >= 3]
    done = [c for c, need in checked if not need]
    near = [(c, need[0]) for c, need in checked if sum(n for *_, n in need) == 1]
    yield f"\n# Hive combos\n\nYour bees cover {len(done)} of {len(checked)}."
    for c in done:
        yield f"- {c['name']}: {c['bonus']}" + (f" (needs the {c['mutation']} mutation)" if c["mutation"] else "")
    if near:
        yield f"\nOne bee away from {len(near)} more."
        by_bee = Counter((bee, g) for _, (bee, g, _) in near)
        for (bee, g), n in by_bee.most_common(8):
            names = [c["name"] for c, need in near if need[:2] == (bee, g)]
            yield f"- {'Gifted ' if g else ''}{bee} opens {n}: {', '.join(names[:4])}" + (" and more" if n > 4 else "")

    owned = lines(folder / "beequips.txt")
    if owned:
        yield "\n# Beequips\n"
        for title, rows, problems in beequips(con, owned):
            yield f"- {title}"
            for stat, value, low, high in rows:
                place = f"{(value - low) / (high - low):.0%} of the way" if high > low else "fixed"
                yield f"  - {stat} {value:g}, possible {low:g} to {high:g}, {place}"
            for p in problems:
                yield f"  - {p}"

    wanted = lines(folder / "goals.txt")
    if wanted:
        have = sum((amounts(x) for x in lines(folder / "items.txt")), Counter())
        yield "\n# Goals\n\nPaid in this order. What one goal uses is gone for the next.\n"
        total, names = Counter(), {}
        for name, need, extra, first in goals(con, wanted, have):
            if need is None:
                yield f"- {name}: no price on the wiki, write one after a colon"
            elif need:
                yield f"- {name}: still {', '.join(f'{short(n)} {i}' for i, n in need.items())}"
            else:
                yield f"- {name}: you can afford it"
            if need != first:
                yield "  - Before the goals above it, " + (f"still {costs(first)}" if first else "you can afford it")
            if extra:
                yield f"  - {extra}"
            for item, n in (need or {}).items():
                total[names.setdefault(item_key(item), item)] += n
        if total:
            yield f"\nAll of them together: {costs(total)}."
            collect = blend(recipes(con), total, have)
            if collect:
                yield f"\nTo blend those, you would still collect {costs(collect)}."
