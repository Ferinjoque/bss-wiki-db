<div align="center">

<img src="docs/logo.svg" width="84" alt="">

# Hive Almanac

Trackers and wiki search for Bee Swarm Simulator. Know what to plant, what is ready and which wax to use next.

[![Open Hive Almanac](https://img.shields.io/badge/open%20Hive%20Almanac-fbbc24?style=for-the-badge)](https://ferinjoque.github.io/bss-wiki-db/)

[![Site](https://github.com/Ferinjoque/bss-wiki-db/actions/workflows/pages.yml/badge.svg)](https://github.com/Ferinjoque/bss-wiki-db/actions/workflows/pages.yml)
[![Last commit](https://img.shields.io/github/last-commit/Ferinjoque/bss-wiki-db)](https://github.com/Ferinjoque/bss-wiki-db/commits/main)
![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-3776ab?logo=python&logoColor=white)
[![Code MIT](https://img.shields.io/badge/code-MIT-2ea44f)](LICENSE)
[![Wiki text CC BY-SA](https://img.shields.io/badge/wiki%20text-CC%20BY--SA-f59e0b)](https://www.fandom.com/licensing)

[Trackers](#use-the-trackers) · [Wiki search](#search-the-wiki) · [Hive review](#review-your-own-hive) · [Guides](#read-the-guides) · [Commands](#commands) · [Credits](#credits-and-licences)

![Harvesting a planter, marking two timers as done and opening the wax plan of a beequip](docs/trackers.gif)

</div>

Bee Swarm Simulator is a Roblox game about running a beehive. You hatch up to 50 bees, send them to flower fields for pollen, and turn the pollen into honey that pays for better bees and gear. Then you find out that there are 46 kinds of bee, 204 bonuses for placing certain bees side by side, and items that cost trillions of honey and weeks of collecting.

The answers are spread over 706 wiki articles and 29 community guides. I keep a copy of both here that you can search offline. On top of it sit a web page for what you do every day and a command that reviews your own hive.

## Use the trackers

Open [ferinjoque.github.io/bss-wiki-db](https://ferinjoque.github.io/bss-wiki-db/) on a computer or a phone. There is no account, and your progress stays in that browser. The text under Backup moves it to another one. To use the trackers offline, [download the project](https://github.com/Ferinjoque/bss-wiki-db/archive/refs/heads/main.zip), unzip it and open `trackers/index.html`.

| Tab | What it answers |
| --- | --- |
| Planters | Which planter goes in which field next, and when to harvest it |
| Timers | What is ready to use, when the rest comes back, and a calendar reminder for your phone |
| Beesmas | Which quests, gift boxes and Presents of the 2026 winter event are left |
| Stickers | Which of the 293 stickers you own, and which egg prints the ones you lack |
| Crafting | What you still need for the seven most expensive items, and what you can spend without touching it |
| Beequips | How often a reroll beats the beequip you have, and which wax to use next |
| Robo Bear | Goes through each round of a Robo Bear Challenge with you. It says which quest and which bees to take, and which upgrades to buy, lock or skip |
| Luck | How your waxes and Puffshrooms compare with the real odds |
| News | Which prices, rewards and items changed in the game |

<table>
<tr>
<td width="50%"><img src="docs/beequips.png" alt="The wax plan of an Elf Cap, which says to use a Hard Wax next and gets there 72 times in 100"></td>
<td width="50%"><img src="docs/timers.png" alt="The Timers tab, with bosses and machines that are ready in two columns"></td>
</tr>
<tr>
<td width="50%"><img src="docs/beesmas.png" alt="The Beesmas tab, with gift boxes in a honeycomb row and the quest list below"></td>
<td width="50%"><img src="docs/stickers.png" alt="The Stickers tab, with six stickers to stack now and the full list with its odds"></td>
</tr>
</table>

### Plan your waxes

A beequip is a piece of gear a bee wears, and its stats are random. The Beequips tab rolls yours 4,000 times with the same stars and waxes, using the ranges from the game data on the wiki, and shows how many of those rolls are better.

The wax plan goes further. Type the numbers you would be happy with and the waxes you own, and it picks the next wax, says how often you get there and tells you when to stop. It leaves Caustic Wax out until you allow it, because three times in four that wax destroys the beequip.

### See what changed

The News tab compares saved copies of the wiki and lists the prices, rewards and drops that are different. It is as recent as the last `bss sync` I pushed.

## Search the wiki

This part runs in a terminal and needs [git](https://git-scm.com) and [uv](https://docs.astral.sh/uv/), which installs Python for you. The wiki text comes with the project, so the first build takes seconds and searches work offline.

```
git clone https://github.com/Ferinjoque/bss-wiki-db.git
cd bss-wiki-db
uv run bss build
uv run bss search pinecone beequip
uv run bss combos "blue team"
```

The last command draws where each bee goes.

```
Blue Team Go!: 1 Bucko Bee, 1 Bumble Bee, 1 Cool Bee
  bonus: +15% Blue Pollen
  reward: 3 Blue Extract
              Bumble
   Bucko                  Cool
```

## Review your own hive

```
uv run bss start
```

This makes a folder called `my` with short text files for your bees, items, beequips and goals. Each one starts with an example. A hive looks like this.

```
4 gifted spicy bee
2 vector bee
1 gifted music bee
```

Fill in what you know and run `uv run bss report`. It works for any color and size of hive, and prints a review like this one.

```
# Goals

- Hydroponic Planter: still 141 Soft Waxes, 13 Caustic Waxes, 1 Turpentine
- Gummy Boots: still 78 Glue
```

Goals are paid in order, and the last lines add up what all of them need and what that means in Blender ingredients.

It also lists the bees left to gift, the combos you can already make, the bees that would open more of them, and where each beequip falls between the worst and best roll. Prices and ranges come from the wiki, so a sync updates them. [Reviewing a hive](docs/reviewing-a-hive.md) explains how to turn the report into a plan.

Git ignores the `my` folder, so your account never ends up in a commit. To review a friend's hive, put their files in another folder and add `--folder`.

## Read the guides

[GUIDES.md](GUIDES.md) lists 29 community guides by hive color, with their authors. Each has a text copy here, and `bss search` covers them together with the wiki.

## Commands

Put `uv run` in front of each one.

| Command | What it does |
| --- | --- |
| `bss search WORDS` | Searches every article and saved guide |
| `bss show "Gift Boxes/2026"` | Prints one article or guide |
| `bss recent` | Lists the articles edited last |
| `bss changes` | Lists new rewards, prices and drops since the last snapshot |
| `bss changes "3 days ago"` | The same since a date or a commit |
| `bss combos "spicy bee"` | Finds combos by bee, name or bonus |
| `bss combos --hive --missing 1` | Lists the combos your hive can make, and those one bee away |
| `bss combos --shape "Blue Team Go!"` | Finds combos with the same shape |
| `bss start` | Makes the `my` folder |
| `bss report` | Reviews the hive in it |
| `bss import "CODE"` | Reads a hive code from HiveUtils or BSS Combo Util, and lists the combos in place and those that only lack a gifted bee or a mutation |
| `bss import "CODE" --save` | The same, and writes the bees to `my/hive.txt` |
| `bss check` | Lists the numbers that two sources disagree on |
| `bss guides` | Downloads any guide in the list that has no copy here |
| `bss sync` | Downloads what changed on the wiki and rebuilds the database |
| `bss build` | Rebuilds the database from the files on disk |
| `bss sql "select ..."` | Runs a read-only query |

The first `bss sync` on a new clone takes over 12 minutes, because it asks the wiki for one page per second. Later ones only fetch the edits.

## Ask an AI assistant

Assistants that speak the [Model Context Protocol](https://modelcontextprotocol.io) can search this copy themselves. Give yours this command, with the path to your clone.

```
uv run --directory PATH/TO/bss-wiki-db --with "mcp>=2,<3" bss mcp
```

It gets four tools, which search, open an article, find combos and review the hive in `my`. None of them can change a file. The review sends your bees, items and goals to the assistant you connect, so leave `my` empty if you don't want that.

## What is inside

| Path | Content |
| --- | --- |
| `trackers` | The nine tabs, in plain HTML and JavaScript with no build step |
| `wiki/text` | Articles as Markdown, with their tables as JSON next to them |
| `wiki/source` | Original wikitext of articles, templates, categories and Lua modules |
| `wiki/index.json` | Revision, last edit and categories of every page |
| `sources/mixante` | Where each bee of a combo sits, from mixante's site |
| `sources/guides` | Text copies of the 29 guides |
| `templates` | The files `bss start` copies |
| `bss` | The code, with the database tables defined at the top of `bss/db.py` |
| `tests` | Run them offline with `uv run pytest` |

## Credits and licences

The wiki text is the work of the [Bee Swarm Simulator Wiki](https://bee-swarm-simulator.fandom.com) contributors, shared under [CC BY-SA](https://www.fandom.com/licensing). I converted it to Markdown, and everything in `wiki` stays under that licence. The sticker list in `trackers/stickers-data.js` is made from it, so the same licence applies there, to `trackers/beequips-data.js` and to `trackers/news-data.js`. `bss show` prints the link to the original page, where you can see its history and authors.

The combo positions in `sources/mixante` come from mixante's [hive combo site](https://hive-combos.mixante.workers.dev/). The site states no licence, so the MIT licence here does not cover that file.

The Beesmas quest list comes from [bssmeta](https://bssmeta.org/guides/beesmas) and the wiki. The guides belong to the authors named in [GUIDES.md](GUIDES.md), and the MIT licence does not cover the copies in `sources/guides`.

The code is under the [MIT licence](LICENSE). The trackers include the Nunito font, which has its own [SIL Open Font License](https://github.com/googlefonts/nunito/blob/main/OFL.txt).

Bee Swarm Simulator is made by Onett. This is a fan project with no connection to Onett or Roblox.
