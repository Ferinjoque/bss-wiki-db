"""Download the wiki through its public MediaWiki API, one request per second."""
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://bee-swarm-simulator.fandom.com/api.php"
AGENT = "bss-wiki-db/0.1 (personal archive; python-urllib)"
NAMESPACES = {0: "articles", 10: "templates", 14: "categories", 828: "modules"}
COMBO_PAGE = "Hive Combo"
COMBO_SITE = "https://hive-combos.mixante.workers.dev/"
# An edit to a very common template would re-render almost every article.
RERENDER_LIMIT = 150

ROOT = Path(__file__).resolve().parent.parent
WIKI = ROOT / "wiki"
CACHE = ROOT / ".cache" / "html"
INDEX = WIKI / "index.json"
COMBO_FILE = ROOT / "sources" / "mixante" / "combos.json"

_last = 0.0


def _open(url):
    global _last
    for attempt in range(5):
        time.sleep(max(0, _last + 1 - time.monotonic()))
        _last = time.monotonic()
        try:
            req = urllib.request.Request(url, headers={"User-Agent": AGENT})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or attempt == 4:
                raise
            after = e.headers.get("Retry-After", "")
            wait = int(after) if after.isdigit() else 5 * 2**attempt
        except (urllib.error.URLError, TimeoutError):
            if attempt == 4:
                raise
            wait = 5 * 2**attempt
        time.sleep(wait)


def api(**params):
    params |= {"format": "json", "formatversion": 2}
    data = json.loads(_open(API + "?" + urllib.parse.urlencode(params)))
    if "error" in data:
        raise RuntimeError(f"{data['error']['code']}: {data['error']['info']}")
    return data


def query(**params):
    """Yield every response of a query, following continuation."""
    more = {}
    while True:
        data = api(action="query", **params, **more)
        yield data.get("query", {})
        if "continue" not in data:
            return
        more = data["continue"]


def chunks(items, size=50):
    items = list(items)
    for i in range(0, len(items), size):
        yield items[i : i + size]


def slug(title):
    """A file name that is legal on Windows and can be turned back into the title."""
    name = urllib.parse.quote(title.replace(" ", "_"), safe="'(),!+&=@~")
    return name[:-1] + "%2E" if name.endswith(".") else name


def assign_files(pages):
    """Give each page a file stem. Titles that differ only by case get the page id added."""
    seen = {}
    for pid, p in sorted(pages.items(), key=lambda kv: int(kv[0])):
        stem = slug(p["title"].split(":", 1)[1] if p["ns"] else p["title"])
        key = (p["ns"], stem.lower())
        if key in seen:
            stem += f"~{pid}"
        seen[key] = pid
        p["file"] = f"{NAMESPACES[p['ns']]}/{stem}"


def load_index():
    if INDEX.exists():
        return json.loads(INDEX.read_text(encoding="utf-8"))
    return {"pages": {}, "redirects": {}}


def write(path, text):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")


def save_index(index):
    tmp = INDEX.with_suffix(".tmp")
    write(tmp, json.dumps(index, ensure_ascii=False, indent=1, sort_keys=True) + "\n")
    tmp.replace(INDEX)


def list_pages():
    pages = {}
    for ns in NAMESPACES:
        for q in query(generator="allpages", gapnamespace=ns, gaplimit=500,
                       gapfilterredir="nonredirects", prop="info"):
            for p in q.get("pages", []):
                pages[str(p["pageid"])] = {"ns": ns, "title": p["title"], "revid": p["lastrevid"]}
    return pages


def list_redirects():
    titles = [p["title"] for q in query(list="allpages", apnamespace=0, aplimit=500,
                                        apfilterredir="redirects") for p in q["allpages"]]
    found = {}
    for group in chunks(titles):
        for q in query(titles="|".join(group), redirects=1):
            for r in q.get("redirects", []):
                found[r["from"]] = r["to"] + ("#" + r["tofragment"] if r.get("tofragment") else "")
    return found


def fetch_sources(pages, ids):
    done = 0
    for group in chunks(ids):
        for q in query(pageids="|".join(group), prop="revisions",
                       rvprop="content|timestamp|ids", rvslots="main"):
            for p in q.get("pages", []):
                if not p.get("revisions"):
                    continue
                rev, entry = p["revisions"][0], pages[str(p["pageid"])]
                write(WIKI / "source" / (entry["file"] + ".wiki"), rev["slots"]["main"]["content"])
                entry |= {"revid": rev["revid"], "timestamp": rev["timestamp"],
                          "source_revid": rev["revid"]}
                done += 1
    return done


def fetch_html(entry, pid):
    p = api(action="parse", pageid=pid, prop="text|categories|templates|revid",
            disablelimitreport=1)["parse"]
    write(CACHE / f"{pid}.html", p["text"])
    entry["html_revid"] = p["revid"]
    entry["categories"] = sorted(c["category"].replace("_", " ") for c in p["categories"])
    entry["uses"] = sorted(t["title"] for t in p["templates"] if t["exists"])


def fetch_combo_site():
    """Slot positions and gifted flags for each combo, which the wiki does not have."""
    try:
        page = _open(COMBO_SITE).decode("utf-8")
        start = re.search(r"\bCOMBOS\s*=\s*(?=\[)", page).end()
        found, _ = json.JSONDecoder().raw_decode(page[start:])
        if not all({"name", "effect", "slots"} <= c.keys() for c in found) or len(found) < 200:
            raise ValueError(f"unexpected data, {len(found)} combos")
    except (urllib.error.URLError, TimeoutError, AttributeError, ValueError) as e:
        print(f"warning: combo site not updated, keeping the stored copy ({e})")
        return
    write(COMBO_FILE, json.dumps(found, ensure_ascii=False, indent=1) + "\n")
    print(f"{len(found)} combos read from {COMBO_SITE}")


def sync(full=False):
    old = load_index()
    pages = list_pages()
    if len(pages) < 0.8 * len(old["pages"]):
        raise SystemExit(f"The wiki listed {len(pages)} pages but {len(old['pages'])} are stored. "
                         "Nothing was changed.")
    assign_files(pages)
    changed, new = set(), set()
    for pid, p in pages.items():
        prev = old["pages"].get(pid)
        if not prev:
            new.add(pid)
            continue
        kept = {k: prev[k] for k in ("timestamp", "source_revid", "html_revid", "categories", "uses")
                if k in prev}
        moved = prev["file"] != p["file"]
        if prev.get("source_revid") != p["revid"] or moved:
            changed.add(pid)
        p |= kept
    removed = [p for pid, p in old["pages"].items() if pid not in pages]
    keep = {p["file"] for p in pages.values()}
    for p in old["pages"].values():
        if p["file"] not in keep:
            (WIKI / "source" / (p["file"] + ".wiki")).unlink(missing_ok=True)
            (WIKI / "text" / (p["file"] + ".md")).unlink(missing_ok=True)

    index = {"pages": pages, "redirects": list_redirects()}
    print(f"{len(pages)} pages listed, {len(new)} new, {len(changed)} changed, {len(removed)} removed")
    # Keep old revids in the index until the sources are on disk, so an
    # interrupted run picks up where it stopped.
    fetch_sources(pages, sorted(new | changed, key=int))
    save_index(index)

    helpers = {pages[i]["title"] for i in changed if pages[i]["ns"] in (10, 828)}
    articles = {i: p for i, p in pages.items() if p["ns"] == 0}
    stale = {i for i, p in articles.items()
             if full or p.get("html_revid") != p["source_revid"] or not (CACHE / f"{i}.html").exists()}
    affected = {i for i, p in articles.items() if helpers & set(p.get("uses", []))} - stale
    if len(affected) > RERENDER_LIMIT:
        print(f"{len(affected)} unedited articles use a changed template. "
              "Run `bss sync --full` to refresh their text too.")
    else:
        stale |= affected
    for n, pid in enumerate(sorted(stale, key=int), 1):
        fetch_html(pages[pid], pid)
        if n % 25 == 0 or n == len(stale):
            save_index(index)
            print(f"rendered {n}/{len(stale)}", flush=True)
    save_index(index)
    fetch_combo_site()
    for label, ids in (("new", new), ("changed", changed)):
        names = sorted(pages[i]["title"] for i in ids if pages[i]["ns"] == 0)
        if old["pages"] and names:
            print(f"{label}: " + ", ".join(names))
    if old["pages"] and (new or changed):
        print("`bss changes` says what is different in them.")
    if removed:
        print("removed: " + ", ".join(sorted(p["title"] for p in removed)))
