import argparse
import re
import sys
from pathlib import Path

from bss import beequips, changes, combos, db, fetch, guides, player


def find_page(con, name):
    target = con.execute("select target from redirects where name=?", (name,)).fetchone()
    title = target["target"].split("#")[0] if target else name
    return con.execute("select * from pages where title=? collate nocase "
                       "order by ns='articles' desc", (title,)).fetchone()


def cmd_search(con, a):
    words = " ".join('"' + w.replace('"', "") + '"' for w in a.words)
    rows = con.execute(
        "select title, heading, snippet(search,2,'[',']',' ... ',30) s from search "
        "where search match ? order by bm25(search,10,4,1) limit ?", (words, a.limit)).fetchall()
    for r in rows:
        print(f"## {r['title']}" + (f" > {r['heading']}" if r["heading"] else ""))
        print(re.sub(r"\s+", " ", r["s"]) + "\n")
    if not rows:
        print("nothing found")


def cmd_show(con, a):
    page = find_page(con, a.title)
    if not page:
        sys.exit(f"no page called {a.title!r}, try: bss search {a.title}")
    print(f"# {page['title']}\n{page['url']} ({'saved' if page['ns'] == 'guides' else 'edited'} {page['updated'][:10]})\n")
    print(page["text"])


def cmd_recent(con, a):
    for r in con.execute("select title, updated from pages where ns='articles' "
                         "order by updated desc limit ?", (a.limit,)):
        print(r["updated"][:16].replace("T", " "), r["title"])


def load_combos(con):
    for c in con.execute("select * from combos order by id"):
        bees = [tuple(b) for b in con.execute(
            "select bee, gifted, count from combo_bees where combo_id=?", (c["id"],))]
        slots = [tuple(s) for s in con.execute(
            "select bee, gifted, x, y from combo_slots where combo_id=?", (c["id"],))]
        yield dict(c) | {"bees": bees, "slots": slots}


def bees_text(bees):
    return ", ".join(f"{n} {'gifted ' if g else ''}{b}" for b, g, n in bees)


def cmd_combos(con, a):
    everything = list(load_combos(con))
    hive = None
    if a.hive:
        if not Path(a.hive).exists():
            sys.exit(f"{a.hive} does not exist. `bss start` makes the files.")
        known = {r["title"] for r in con.execute("select distinct title from facts where template='Bee'")}
        hive, bad = combos.read_hive(Path(a.hive).read_text(encoding="utf-8-sig"), known)
        if bad:
            sys.exit("could not read these lines: " + ", ".join(bad))
    shape = None
    if a.shape:
        shape = next((c["shape"] for c in everything if combos.key(c["name"]) == combos.key(a.shape)), None)
        if not shape:
            sys.exit(f"no combo called {a.shape!r} with a known shape. "
                     "Slot positions come from `bss sync --combos`.")
    shown = 0
    for c in everything:
        hay = " ".join([c["name"], c["bonus"], bees_text(c["bees"])]).lower()
        if a.find and a.find.lower() not in hay:
            continue
        if shape and c["shape"] != shape:
            continue
        need = combos.missing(c, hive) if hive is not None else []
        # A row with missing bees on the wiki would look easier than it is.
        if hive is not None and (c["size"] < 3 or sum(n for *_, n in need) > a.missing):
            continue
        shown += 1
        print(f"{c['name']}: {bees_text(c['bees'])}")
        if need:
            print(f"  you need: {bees_text(need)}")
        if c["mutation"]:
            print(f"  mutation: {c['mutation']}")
        print(f"  bonus: {c['bonus']}\n  reward: {c['reward'] or 'unknown'}")
        if c["slots"]:
            print(combos.draw(c["slots"]))
        if c["notes"]:
            print(f"  note: {c['notes']}")
        print()
    print(f"{shown} of {len(everything)} combos")


def cmd_report(con, a):
    for line in player.report(con, list(load_combos(con)), Path(a.folder)):
        print(line)


def cmd_changes(a):
    for line in changes.report(a.since, a.all):
        print(line)


def cmd_sql(con, a):
    for r in con.execute(a.query):
        print(" | ".join(str(v) for v in r))


def main():
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8", errors="replace")
    p = argparse.ArgumentParser(prog="bss", description="Local Bee Swarm Simulator wiki")
    sub = p.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("sync", help="download what changed on the wiki, then rebuild the database")
    s.add_argument("--full", action="store_true", help="refresh the text of every article")
    s.add_argument("--combos", action="store_true", help="only download the combo slot positions")
    sub.add_parser("build", help="rebuild the database from the files on disk")
    s = sub.add_parser("search", help="full-text search")
    s.add_argument("words", nargs="+")
    s.add_argument("-n", "--limit", type=int, default=8)
    s = sub.add_parser("show", help="print one article")
    s.add_argument("title")
    s = sub.add_parser("recent", help="articles by last edit")
    s.add_argument("-n", "--limit", type=int, default=30)
    s = sub.add_parser("changes", help="what is different in the articles since the last commit, or since a date")
    s.add_argument("since", nargs="?", help='a commit or a date, like "3 days ago" or 2026-12-25')
    s.add_argument("--all", action="store_true", help="every line, trivia included")
    s = sub.add_parser("combos", help="list hive combos, optionally against your own hive")
    s.add_argument("find", nargs="?", help="bee, combo name or bonus text")
    s.add_argument("--hive", nargs="?", const=player.FOLDER / "hive.txt",
                   help="compare with a file that has one bee per line, my/hive.txt by default")
    s.add_argument("--missing", type=int, default=0, help="also show combos this many bees away")
    s.add_argument("--shape", metavar="COMBO", help="only combos shaped like this one, to match a rune")
    sub.add_parser("start", help="make the my folder, where your own hive, items and goals go")
    s = sub.add_parser("report", help="review the hive in the my folder")
    s.add_argument("--folder", default=player.FOLDER, help="review another player's folder")
    sub.add_parser("guides", help="download the text of the guides in GUIDES.md")
    s = sub.add_parser("sql", help="run a read-only query")
    s.add_argument("query")
    a = p.parse_args()
    if a.cmd == "sync":
        fetch.fetch_combo_site() if a.combos else fetch.sync(a.full)
        db.build()
        beequips.write()
    elif a.cmd == "build":
        db.build()
        beequips.write()
    elif a.cmd == "changes":
        cmd_changes(a)
    elif a.cmd == "guides":
        guides.fetch_all()
        db.build()
    elif a.cmd == "start":
        made = player.start()
        print(f"{player.FOLDER}: " + (", ".join(made) + " added" if made else "everything is already there"))
    else:
        con = db.connect()
        globals()["cmd_" + a.cmd](con, a)
        con.close()


if __name__ == "__main__":
    main()
