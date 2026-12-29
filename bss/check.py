"""Find places where two sources give different numbers."""
import re

from bss import player
from bss.fetch import ROOT

CRAFTING = ROOT / "trackers" / "crafting.js"


def tracker_costs(text):
    """The costs typed into the Crafting tab, as {item: {ingredient: number}}."""
    block = text[text.index("const GEAR = {"):]
    block = block[:block.index("\n};")]
    return {m[1]: {k: round(float(v)) for k, v in re.findall(r'"([^"]+)": ([\d.e]+)', m[2])}
            for m in re.finditer(r'^  "([^"]+)": \{(.*)\},$', block, re.M)}


def differences(ours, wiki):
    ours = {player.item_key(k): v for k, v in ours.items()}
    for item in sorted(ours.keys() | wiki.keys()):
        if ours.get(item, 0) != wiki.get(item, 0):
            yield f"{item} is {player.short(ours.get(item, 0))} in the tracker and {player.short(wiki.get(item, 0))} on the wiki"


def report(con, everything):
    known = player.prices(con)
    costs = tracker_costs(CRAFTING.read_text(encoding="utf-8"))
    yield f"# Crafting tab against the wiki, {len(costs)} items\n"
    clean = True
    for name, ours in costs.items():
        found = known.get(name.lower())
        for problem in differences(ours, player.amounts(found[1])) if found else ["no price on the wiki"]:
            clean = False
            yield f"- {name}: {problem}"
    if clean:
        yield "They agree."
    noted = [c for c in everything if c["notes"]]
    yield f"\n# Combos, {len(noted)} of {len(everything)} need a second look\n"
    for c in noted:
        yield f"- {c['name']}: {c['notes']}"
