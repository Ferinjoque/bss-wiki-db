"""Download the text of the guides listed in GUIDES.md for offline reading and search."""
import re
import time
import urllib.error
from datetime import date

from bs4 import BeautifulSoup

from bss import fetch, render

LIST = fetch.ROOT / "GUIDES.md"
SHARED = fetch.ROOT / "sources" / "guides"
LOCAL = fetch.ROOT / "guides"
ROW = re.compile(r"^\| \[([^\]]+)\]\((https?://[^)]+)\)[^|]*\| ([^|]*) \|", re.M)


def listed():
    return ROW.findall(LIST.read_text(encoding="utf-8"))


def read(path):
    """(title, author, url, date, text) of a saved guide."""
    text = path.read_text(encoding="utf-8")
    head, _, body = text.partition("\n\n")
    title, *rest = [x.strip() for x in head.splitlines()]
    facts = dict(x.split(": ", 1) for x in rest if ": " in x)
    saved = re.search(r"\d{4}-\d\d-\d\d", head)
    return title.lstrip("# "), facts.get("By", ""), facts.get("Original", ""), saved[0] if saved else "", body


def shared():
    return [p for p in sorted(SHARED.glob("*")) if p.suffix in (".md", ".txt")]


def saved():
    """Every guide on disk, shared copies first, one per link."""
    found = {}
    for path in [*shared(), *sorted(LOCAL.glob("*.md"))]:
        guide = read(path)
        if guide[2]:
            found.setdefault(guide[2], guide)
    return list(found.values())


def page_text(html):
    """The article of a web page as Markdown."""
    soup = BeautifulSoup(html, "lxml")
    body = soup.find("article") or soup.find("main") or soup.body or soup
    for t in body.find_all(["script", "style", "nav", "aside", "article", "svg", "form", "footer", "button"]):
        t.decompose()
    for t in body.find_all(["span", "strong", "b", "small", "em"]):
        t.append(" ")
    return render.convert(f'<div class="mw-parser-output">{body}</div>')[0]


def download(url):
    doc = re.match(r"https://docs\.google\.com/document/d/([^/]+)", url)
    if doc:
        raw = fetch._open(f"https://docs.google.com/document/d/{doc[1]}/export?format=txt")
        return raw.decode("utf-8-sig").replace("\r\n", "\n")
    return page_text(fetch._open(url).decode("utf-8"))


def fetch_all():
    here = {read(p)[2] for p in shared()}
    for title, url, author in listed():
        if url in here:
            print(f"in the repo   {title}")
        elif "youtube.com" in url:
            print(f"video         {title} {url}")
        else:
            time.sleep(1)
            try:
                text = download(url)
            except (urllib.error.URLError, TimeoutError, UnicodeDecodeError) as e:
                print(f"not available {title} {url} ({e})")
                continue
            name = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
            fetch.write(LOCAL / f"{name}.md", f"# {title}\nBy: {author}\nOriginal: {url}\n"
                                              f"Saved on {date.today()} for personal reading. It belongs to its author.\n\n{text}")
            print(f"saved         {title}")
