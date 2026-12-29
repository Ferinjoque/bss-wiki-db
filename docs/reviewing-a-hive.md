# Reviewing a hive

These are the steps I follow with my own hive. They work for any color, because every number comes from your files and the wiki.

1. Run `uv run bss sync`. Prices, combos and event items change often.
2. Run `uv run bss start` once, then fill in the files in `my` from the game. `hive.txt` is the only one you need. The others add their own part to the report.
3. Run `uv run bss report`.
4. Read the guides for your color and stage in [GUIDES.md](../GUIDES.md). `uv run bss search` looks through the wiki and the guides at once.
5. Write what you decide in `my/notes.md`, with the date. The next review starts there.

## Reading the report

**Hive.** A gifted bee gives a bonus to the whole hive, and the bonus counts once per kind, so a first gifted bee of a new kind is worth more than a second one. Star Treats make the bee you feed them to gifted, so they go to mythic and event bees. Jellies change a bee into a random one, so use them on a bee you can lose.

**Combos.** The report compares the bees you own with the bees each combo needs. It can't see where they sit, which mutations they have, or whether two combos want the same slot. `bss import` can, if you have drawn your hive in [HiveUtils](https://hiveutils.github.io/) or [BSS Combo Util](https://github.com/volligator/beeswarm-combo-util) and give it the code. Check the drawing with `uv run bss combos "name"` before you move anything.

**Beequips.** Each stat shows its place between the lowest and highest value the game can roll, waxes included. A fresh beequip with no wax sits low, so compare it with others you own. The Beequips tab of the trackers tells you how often a reroll would beat it and which wax to use next.

**Goals.** Your items pay for the goals in the order you wrote them, so what the first one uses is gone for the second. When a goal would be cheaper or already paid if it went first, the report says so under it. The last lines add everything up and list the ingredients you would need to blend what is missing. Anything you get from a quest or a drop takes its share off that list.

## Before you replace a bee

Check which combos it is part of, whether it is your only gifted one of its kind, and whether a guide for your color keeps it. A mythic or a gifted event bee takes weeks to get back.

## Which source to trust

The wiki's tables are the first choice for numbers. A guide is better for what to do with them. When they disagree, look at the dates, because `bss show` prints the last edit and most guides print theirs. Wiki pages marked as a stub, TBA or datamined can still change.
