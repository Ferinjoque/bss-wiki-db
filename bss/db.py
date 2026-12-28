"""Build bss.sqlite from the files in wiki/."""
import json
import re
import sqlite3
from pathlib import Path

import mwparserfromhell

from bss import combos, guides, render
from bss.fetch import CACHE, COMBO_FILE, COMBO_PAGE, ROOT, WIKI, load_index, write

DB = ROOT / "bss.sqlite"
URL = "https://bee-swarm-simulator.fandom.com/wiki/"
SCHEMA = """
create table pages(id integer primary key, ns text, title text, revid int, updated text, url text,
                   file text, text text);
create table sections(id integer primary key, page_id int, title text, heading text, body text);
create virtual table search using fts5(title, heading, body, content=sections, content_rowid=id,
                                       tokenize='porter unicode61');
create table redirects(name text primary key collate nocase, target text);
create table categories(page_id int, category text);
create table facts(page_id int, title text, template text, key text, value text);
create table tables(id integer primary key, page_id int, title text, section text, rows text);
create table combos(id integer primary key, name text, mutation text, reward text, bonus text,
                    size int, shape text, notes text);
create table combo_bees(combo_id int, bee text, gifted int, count int);
create table combo_slots(combo_id int, bee text, gifted int, x int, y int);
create index facts_title on facts(title);
create index categories_name on categories(category);
create index combo_bees_bee on combo_bees(bee);
"""


def sections(text):
    """Split Markdown on headings, keeping the full heading path."""
    path, body = [], []
    for line in text.splitlines():
        m = re.match(r"(#{2,6}) (.+)", line)
        if not m:
            body.append(line)
            continue
        if "".join(body).strip():
            yield " > ".join(filter(None, path)), "\n".join(body).strip()
        level = len(m[1]) - 2
        path, body = path[:level] + [""] * (level - len(path)) + [m[2]], []
    if "".join(body).strip() or path:
        yield " > ".join(filter(None, path)), "\n".join(body).strip()


def template_facts(source):
    """Named parameters of the templates on a page, such as {{Bee|energy=25}}."""
    for t in mwparserfromhell.parse(source).filter_templates(recursive=False):
        name = str(t.name).strip()
        for p in t.params:
            key, value = str(p.name).strip(), combos.clean(str(p.value).strip())
            if p.showkey and value and not key.isdigit():
                yield name, key, value


def pieces(text, size=1500):
    """Cut a guide into parts of whole lines, so search points at the right place."""
    for heading, body in sections(text):
        part = ""
        for line in body.splitlines():
            if part and len(part) + len(line) > size:
                yield heading, part.strip()
                part = ""
            part += line + "\n"
        if part.strip():
            yield heading, part.strip()


def known_bees(index):
    names = set()
    for p in index["pages"].values():
        if p["ns"] == 0 and p["title"].endswith(" Bee"):
            source = (WIKI / "source" / (p["file"] + ".wiki")).read_text(encoding="utf-8")
            if re.search(r"\{\{\s*Bee\s*[|\n]", source):
                names.add(p["title"])
    return names


def fresh(stored, cached):
    """True when the text was made after both the download and the converter last changed."""
    made_from = max(cached.stat().st_mtime_ns, Path(render.__file__).stat().st_mtime_ns)
    return stored.exists() and stored.stat().st_mtime_ns > made_from


def build():
    index = load_index()
    tmp = DB.with_suffix(".sqlite-new")
    tmp.unlink(missing_ok=True)
    con = sqlite3.connect(tmp)
    con.executescript(SCHEMA)
    for pid, p in index["pages"].items():
        source = (WIKI / "source" / (p["file"] + ".wiki")).read_text(encoding="utf-8")
        text = source
        if p["ns"] == 0:
            cached, stored = CACHE / f"{pid}.html", WIKI / "text" / (p["file"] + ".md")
            tables_file = stored.with_suffix(".tables.json")
            if cached.exists() and not fresh(stored, cached):
                text, tables = render.convert(cached.read_text(encoding="utf-8"))
                if tables:
                    write(tables_file, json.dumps(tables, ensure_ascii=False, indent=0) + "\n")
                else:
                    tables_file.unlink(missing_ok=True)
                write(stored, text)  # last, because its date marks the page as done
            elif stored.exists():
                text = stored.read_text(encoding="utf-8")
                tables = json.loads(tables_file.read_text(encoding="utf-8")) if tables_file.exists() else []
            else:
                print("no text for", p["title"])
                text, tables = "", []
            con.executemany("insert into tables(page_id,title,section,rows) values(?,?,?,?)",
                            [(pid, p["title"], s, json.dumps(r, ensure_ascii=False)) for s, r in tables])
            con.executemany("insert into sections(page_id,title,heading,body) values(?,?,?,?)",
                            [(pid, p["title"], h, b) for h, b in sections(text)])
            con.executemany("insert into facts values(?,?,?,?,?)",
                            [(pid, p["title"], *f) for f in template_facts(source)])
            con.executemany("insert into categories values(?,?)",
                            [(pid, c) for c in p.get("categories", [])])
        ns = p["file"].split("/")[0]
        con.execute("insert into pages values(?,?,?,?,?,?,?,?)",
                    (pid, ns, p["title"], p["revid"], p.get("timestamp"),
                     URL + p["title"].replace(" ", "_").replace("?", "%3F"), p["file"], text))
    for n, (title, author, url, saved, text) in enumerate(guides.saved(), 1):
        con.execute("insert into pages values(?,?,?,?,?,?,?,?)",
                    (-n, "guides", title, None, saved, url, None, f"By: {author}\n\n{text}"))
        con.executemany("insert into sections(page_id,title,heading,body) values(?,?,?,?)",
                        [(-n, title, h, b) for h, b in pieces(text)])
    con.executemany("insert or ignore into redirects values(?,?)", index["redirects"].items())
    con.execute("insert into search(search) values('rebuild')")
    known = known_bees(index)
    page = next((p for p in index["pages"].values() if p["title"] == COMBO_PAGE), None)
    wiki, site = [], []
    if page:
        source = (WIKI / "source" / (page["file"] + ".wiki")).read_text(encoding="utf-8")
        wiki = combos.parse(source, known)
    else:
        print(f"warning: page {COMBO_PAGE!r} not found")
    if COMBO_FILE.exists():
        site = combos.from_site(json.loads(COMBO_FILE.read_text(encoding="utf-8")), known)
    for c in combos.merge(site, wiki):
        shape = " ".join(f"{x},{y}" for x, y in sorted((x, y) for *_, x, y in c["slots"]))
        cur = con.execute("insert into combos(name,mutation,reward,bonus,size,shape,notes) "
                          "values(?,?,?,?,?,?,?)",
                          (c["name"], c["mutation"], c["reward"], c["bonus"], sum(b[2] for b in c["bees"]),
                           shape, "; ".join(c["notes"])))
        con.executemany("insert into combo_bees values(?,?,?,?)", [(cur.lastrowid, *b) for b in c["bees"]])
        con.executemany("insert into combo_slots values(?,?,?,?,?)", [(cur.lastrowid, *s) for s in c["slots"]])
    con.commit()
    counts = {t: con.execute(f"select count(*) from {t}").fetchone()[0]
              for t in ("pages", "sections", "tables", "facts", "redirects", "combos")}
    con.close()
    tmp.replace(DB)
    print("built bss.sqlite: " + ", ".join(f"{n} {t}" for t, n in counts.items()))


def connect():
    if not DB.exists():
        build()
    con = sqlite3.connect(f"file:{DB.as_posix()}?mode=ro", uri=True)
    con.row_factory = sqlite3.Row
    return con
