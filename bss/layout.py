"""Read a hive exported from HiveUtils (HIVE1:) or BSS Combo Util (BSS1:), with the place of every bee."""
import base64
import binascii
import re
from collections import Counter
from urllib.parse import unquote

# Bee and mutation numbers in a BSS1 code, from src/data/bees.ts of volligator/beeswarm-combo-util.
BEES = ("Basic Bomber Brave Bumble Cool Hasty Looker Rad Rascal Stubborn Bubble Bucko Commander Demo Exhausted "
        "Fire Frosty Honey Rage Riley Shocked Baby Carpenter Demon Diamond Lion Music Ninja Shy Buoyant Fuzzy "
        "Precise Spicy Tadpole Vector Bear Cobalt Crimson Digital Festive Gummy Photon Puppy Tabby Vicious Windy").split()
MUTATIONS = ["Ability Rate", "Attack", "Convert Amount", "Critical Chance", "Energy", "Gather Amount",
             "Instant Conversion", "Movespeed"]


def place(n):
    """Column and height of slot n, counted from 0 along each row from the bottom. Heights are in half slots."""
    column, row = n % 5 + 1, n // 5 + 1
    return column, 2 * row + (column % 2 == 0)


def spot(column, height):
    return f"({column},{height // 2})"


def read_hiveutils(code):
    cells = code.removeprefix("HIVE1:").split("|")[0].split(",")
    if len(cells) != 50:
        raise ValueError("the code is incomplete, copy all of it")
    for cell in cells:
        bee, _, mutation = cell.split("!")[0].split("~")[0].partition("/")
        mutation = "Convert Amount" if mutation == "Convert Rate" else mutation
        yield (bee.rstrip("*") + " Bee", bee.endswith("*"), mutation or None) if bee else None


def read_comboutil(code):
    text = code.removeprefix("BSS1:")
    try:
        data = base64.b64decode(text + "=" * (-len(text) % 4), altchars=b"-_", validate=True)
    except binascii.Error:
        raise ValueError("the code is damaged, copy it again") from None
    if len(data) < 81 or data[0] != 1:
        raise ValueError("the code is incomplete or from a newer version")
    # Two slots of 12 bits in every 3 bytes, after a header of 3.
    for i in range(3, 78, 3):
        pair = int.from_bytes(data[i:i + 3], "little")
        for slot in (pair & 0xFFF, pair >> 12):
            bee, mutation = slot & 0x3F, slot >> 8
            if bee > len(BEES) or mutation > len(MUTATIONS):
                raise ValueError("the code has a bee or mutation this version does not know")
            yield (BEES[bee - 1] + " Bee", bool(slot >> 6 & 1), MUTATIONS[mutation - 1] if mutation else None) if bee else None


def read(text, known):
    """{(column, height): (bee, gifted, mutation)} from a code or a link that has one."""
    found = re.search(r"(HIVE1|BSS1):\S.*", unquote(text) if "#h=" in text else text.strip(), re.S)
    if not found:
        raise ValueError("a hive code starts with HIVE1: or BSS1:")
    slots = list((read_hiveutils if found[1] == "HIVE1" else read_comboutil)(found[0].strip()))
    for s in slots:
        if s and (s[0] not in known or s[2] not in (None, *MUTATIONS)):
            raise ValueError(f"unknown bee or mutation: {s[0]!r}, {s[2]!r}"[:120])
    return {place(n): s for n, s in enumerate(slots) if s}


def match(combo, hive):
    """(places, problems) wherever the right bees already sit in the shape of a combo."""
    if not combo["slots"]:
        return
    first = combo["slots"][0]
    for column, height in hive:
        dx, dy = column - first[2], height - first[3]
        at = [((x + dx, y + dy), bee, gifted) for bee, gifted, x, y in combo["slots"]]
        if any(p not in hive or hive[p][0] != bee for p, bee, _ in at):
            continue
        problems = []
        for p, bee, gifted in at:
            lacks = ["to be gifted"] if gifted and not hive[p][1] else []
            if combo["mutation"] and hive[p][2] != combo["mutation"]:
                lacks.append(f"the {combo['mutation']} mutation")
            if lacks:
                problems.append(f"{bee} at {spot(*p)} needs {' and '.join(lacks)}")
        yield [p for p, *_ in at], problems


def hive_lines(hive):
    """The bees in the format of hive.txt."""
    return [f"{n} {'gifted ' if g else ''}{b.lower()}" for (b, g), n in
            Counter((b, g) for b, g, _ in hive.values()).most_common()]


def report(everything, hive):
    active, close = [], []
    for c in everything:
        found = sorted(match(c, hive), key=lambda m: len(m[1]))
        if found and not found[0][1]:
            active.append((c, sum(not problems for _, problems in found)))
        elif found and len(found[0][1]) <= 2:
            close.append((c, found[0][1]))
    yield f"# {len(hive)} bees\n"
    yield from hive_lines(hive)
    yield f"\n# {len(active)} combos in place\n"
    for c, times in active:
        yield f"- {c['name']}: {c['bonus']}" + (f" ({times} places, check if it counts twice)" if times > 1 else "")
    if close:
        yield "\n# Bees in place, something missing\n"
        yield "Spots are (column, row), from the bottom left."
        for c, problems in sorted(close, key=lambda x: len(x[1])):
            yield f"- {c['name']}: {'; '.join(problems)}. Gives {c['bonus']}"


def save(hive, path):
    """Write hive.txt and keep the one that was there under a free name."""
    old = None
    if path.exists():
        n = 1
        while (old := path.with_name(f"hive-old-{n}.txt")).exists():
            n += 1
        path.rename(old)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(hive_lines(hive)) + "\n", encoding="utf-8")
    return old
