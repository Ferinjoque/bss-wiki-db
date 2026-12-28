# bss-wiki-db

![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-3776ab) ![Code MIT](https://img.shields.io/badge/code-MIT-2ea44f) ![Wiki text CC BY-SA](https://img.shields.io/badge/wiki%20text-CC%20BY--SA-f59e0b)

Search the whole [Bee Swarm Simulator wiki](https://bee-swarm-simulator.fandom.com) from your terminal, and find out which hive combos your own bees can make.

I built it during Beesmas 2026, when the update brought hive combos and the wiki was changing every day. It keeps all 705 articles as readable text in one SQLite file, so searches work offline. A sync asks the wiki what moved and downloads only that.

```
$ uv run bss combos "blue team"
Blue Team Go!: 1 Bucko Bee, 1 Bumble Bee, 1 Cool Bee
  bonus: +15% Blue Pollen
  reward: 3 Blue Extract
              Bumble
   Bucko                  Cool
```

## Get started

You need [uv](https://docs.astral.sh/uv/) and git. The wiki text comes with the repo, so the first build takes seconds.

```
git clone https://github.com/Ferinjoque/bss-wiki-db.git
cd bss-wiki-db
uv run bss build
uv run bss search pinecone beequip
```

## Check your own hive

Write your bees in a file called `my-hive.txt`, one kind per line.

```
4 gifted spicy bee
2 vector bee
1 gifted music bee
```

Then ask what you can build with them.

```
uv run bss combos --hive my-hive.txt
uv run bss combos --hive my-hive.txt --missing 1
uv run bss combos --shape "Blue Team Go!"
```

The first command lists the combos you already have the bees for, and the second adds those that are one bee away. The third finds every combo with the same shape, which helps when a rune asks for one. A `*` in a drawing marks a bee that must be gifted. The check counts bees and gifted status, so mutations and free slots are up to you.

Git ignores `my-*.txt`, `my-*.md` and the `guides` folder. I keep my hive, inventory and plan there, and yours will stay on your computer too.

## Planter tracker

![Three planters growing in honeycomb cells, with wax goals below](docs/planters.png)

Open `planters.html` in your browser. It picks which planter goes in which field to collect every guaranteed Caustic and Swirled Wax, times the growth, and plans the week around the cooldowns. It covers the six planters from Plastic to Pesticide, and you can turn off the ones you don't own.

Press Planted when you place one in the game. When it is ready, harvest it and press what you got, and the next planter to place appears. Your progress is saved in that browser only.

## Commands

| Command | What it does |
| --- | --- |
| `bss search WORDS` | Full-text search over every article |
| `bss show "Gift Boxes/2026"` | Prints one article |
| `bss recent` | Lists the articles edited last |
| `bss combos "spicy bee"` | Finds combos by bee, name or bonus |
| `bss sync` | Downloads what changed and rebuilds the database |
| `bss sync --combos` | Downloads only the hive combo positions |
| `bss build` | Rebuilds the database from the files on disk |
| `bss sql "select ..."` | Runs a read-only query |

Put `uv run` in front of each one. The first full `bss sync` on a new clone takes over 12 minutes because it renders every article again at one request per second. Later ones only fetch the edits.

## What is inside

| Path | Content |
| --- | --- |
| `wiki/text` | Articles as Markdown, with their tables as JSON next to them |
| `wiki/source` | Original wikitext of articles, templates, categories and Lua modules |
| `wiki/index.json` | Revision, last edit and categories of every page |
| `planters.html` | The planter tracker, in one file |
| `sources/mixante` | Where each bee of a hive combo sits, from mixante's site |
| `sources/guides` | Text copies of three blue hive guides |
| `GUIDES.md` | Community guides, with their authors and links |
| `bss` | The code, with the database tables defined at the top of `bss/db.py` |
| `tests` | Run them offline with `uv run pytest` |

## Credits and licences

The wiki text is the work of the [Bee Swarm Simulator Wiki](https://bee-swarm-simulator.fandom.com) contributors, shared under [CC BY-SA](https://www.fandom.com/licensing). I converted it to Markdown, and everything in `wiki` stays under that licence. `bss show` prints the link to the original page, where you can see its history and authors.

Thanks to mixante, whose [hive combo site](https://hive-combos.mixante.workers.dev/) is where the combo positions in `sources/mixante` come from. The site states no licence, so the MIT licence here does not cover that file.

The guides in [GUIDES.md](GUIDES.md) belong to the authors named there. The three copies in `sources/guides` are shared with their permission, and the MIT licence does not cover them.

The code is under the [MIT licence](LICENSE). The tracker includes the Nunito font, which has its own [SIL Open Font License](https://github.com/googlefonts/nunito/blob/main/OFL.txt).

Bee Swarm Simulator is made by Onett. This is a fan project with no connection to Onett or Roblox.
