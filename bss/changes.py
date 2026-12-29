"""Say what an edit to the wiki changed in the game, from two versions of the article text."""
import difflib
import re
import subprocess
import urllib.parse

from bss import fetch

FOLDER = "wiki/text/articles"
SKIP = {"trivia", "gallery", "see also", "references", "navigation", "dialogue", "history"}
GONE = ("goes bye bye", "has been removed from the game", "unobtainable or inaccessible", "can no longer be obtained or accessed")
LONGEST = 220


def git(*args, text=None):
    done = subprocess.run(["git", "-c", "core.quotepath=off", *args], cwd=fetch.ROOT, input=text, capture_output=True, encoding="utf-8")
    if done.returncode:
        raise SystemExit(f"git could not compare the wiki: {done.stderr.strip()}")
    return done.stdout


def starting_point(since):
    """The commit to compare with. Without a date it is the last snapshot that differs from the files."""
    if since:
        found = subprocess.run(["git", "rev-parse", "--verify", "--quiet", "--end-of-options", since + "^{commit}"],
                               cwd=fetch.ROOT, capture_output=True, encoding="utf-8").stdout.strip()
        found = found or git("rev-list", "-1", f"--before={since}", "HEAD").strip()
        if not found:
            raise SystemExit(f"There is no snapshot from before {since}.")
        return found
    if git("status", "--porcelain", "--", FOLDER).strip():
        return "HEAD"
    last = git("log", "-2", "--format=%H", "--", FOLDER).split()
    if len(last) < 2:
        raise SystemExit("There is only one snapshot of the wiki, so there is nothing to compare.")
    return last[1]


def plain(text):
    """Text without icons, links and spacing, so a reformatted cell counts as unchanged."""
    text = re.sub(r"\[[^\]]*\]|https?://\S+|\*\*|\\", " ", text)
    text = re.sub(r"\s*[,/;]\s*", " / ", re.sub(r"(?<=\w)-(?=\w)", " ", text.lower()))
    text = re.sub(r"(?<=\w) bees?\b", "", text)
    return re.sub(r"\s+", " ", text).strip(" /-:.")


def tidy(text, longest=LONGEST):
    text = re.sub(r"\s+", " ", re.sub(r"\*\*|\[[^\]]*\]", "", text)).strip(" /")
    return text if len(text) <= longest else text[:longest].rsplit(" ", 1)[0] + " ..."


def parse(text):
    """(rows, lines): table rows by section, first cell and repeat, and every other line with its section."""
    rows, lines, trail, header = {}, [], [], None
    source = text.splitlines()
    for i, line in enumerate(source):
        m = re.match(r"(#+) (.+)", line)
        bold = re.fullmatch(r"\*\*(.+)\*\*", line.strip())
        if m:
            trail, header = [t for t in trail if t[0] < len(m[1])] + [(len(m[1]), m[2])], None
        elif bold:
            trail = [t for t in trail if t[0] < 9] + [(9, bold[1])]
        elif line.startswith("| "):
            cells = [c.strip() for c in line.strip().strip("|").split(" | ")]
            if set(line) <= set("|- "):
                continue
            if i + 1 < len(source) and source[i + 1].startswith("| ---"):
                header = cells
                continue
            place, n = tuple(t[1] for t in trail), 0
            while (place, plain(cells[0]), n) in rows:
                n += 1
            rows[place, plain(cells[0]), n] = (header or [], cells)
        elif line.strip():
            header = None
            lines.append((tuple(t[1] for t in trail), line.strip().lstrip("- ")))
    return rows, lines


def cell_change(old, new):
    """The parts of a cell that differ, since many cells hold a list."""
    a, b = [x.strip() for x in old.split(" / ")], [x.strip() for x in new.split(" / ")]
    if len(a) < 2 and len(b) < 2 or not plain(old):
        return f"{tidy(old) or 'empty'} -> {tidy(new) or 'empty'}"
    before, after = {plain(x) for x in a}, {plain(x) for x in b}
    out = [f"added {tidy(', '.join(x for x in b if plain(x) and plain(x) not in before))}"] if after - before - {""} else []
    if before - after - {""}:
        out.append(f"removed {tidy(', '.join(x for x in a if plain(x) and plain(x) not in after))}")
    return "; ".join(out)


def compare(old, new, everything=False):
    """What changed between two versions of one article, most telling lines first."""
    was, now = (any(g in t for g in GONE) for t in (old, new))
    out = ["Marked as back in the game"] if was and not now else ["Marked as removed from the game"] if now and not was else []
    (rows0, lines0), (rows1, lines1) = parse(old), parse(new)
    hide = lambda place: not everything and any(p.lower() in SKIP for p in place)
    where = lambda place: f"{place[-1]}: " if place else ""
    for key, (header, cells) in rows1.items():
        if hide(key[0]):
            continue
        name = tidy(cells[0], 60) or "row"
        if key not in rows0:
            rest = [tidy(c) for c in cells[1:] if plain(c) not in ("", "tba", "none")]
            out += [f"{where(key[0])}new {name}, {' | '.join(rest)}"] if rest else []
            continue
        before = rows0[key][1]
        if len(before) != len(cells):
            continue
        for i, (a, b) in enumerate(zip(before, cells)):
            if plain(a) != plain(b) and set(plain(a).split(" / ")) != set(plain(b).split(" / ")):
                label = header[i] if i < len(header) and header[i] else ""
                if label.lower() in SKIP and not everything:
                    continue
                out.append(f"{where(key[0])}{name}{', ' + label.lower() if label else ''}: {cell_change(a, b)}")
    out += [f"{where(k[0])}no longer lists {tidy(c[0], 60) or 'a row'}" for k, (_, c) in rows0.items() if k not in rows1 and not hide(k[0]) and plain(c[0])]
    texts0, texts1 = {plain(t) for _, t in lines0}, {plain(t) for _, t in lines1}
    lost = [t for p, t in lines0 if plain(t) not in texts1 and not hide(p)]
    for place, line in lines1:
        if hide(place) or len(plain(line)) < 4 or plain(line) in texts0 or any(g in line for g in GONE):
            continue
        near = difflib.get_close_matches(line, lost, 1, 0.7)
        if near:
            lost.remove(near[0])
            out.append(f"{where(place)}{tidy(line)} (was: {tidy(near[0])})")
        else:
            out.append(f"{where(place)}{tidy(line)}")
    out += [f"no longer says: {tidy(t)}" for t in lost if len(plain(t)) >= 4 and not any(g in t for g in GONE)]
    return list(dict.fromkeys(out))


def report(since=None, everything=False):
    base = starting_point(since)
    names = [n for n in git("diff", "--name-only", "-z", base, "--", FOLDER).split("\0") if n.endswith(".md")]
    fresh = [n for n in git("ls-files", "--others", "--exclude-standard", "-z", "--", FOLDER).split("\0") if n.endswith(".md")]
    shown, quiet = [], []
    for name in sorted(set(names + fresh)):
        title = urllib.parse.unquote(name.rsplit("/", 1)[1][:-3]).replace("_", " ")
        path = fetch.ROOT / name
        if not path.exists():
            shown.append((title, ["The page was deleted"]))
            continue
        old = git("show", f"{base}:{name}") if name not in fresh and git("ls-tree", base, "--", name) else ""
        new = path.read_text(encoding="utf-8")
        found = compare(old, new, everything) if old else ["New page"] + compare("", new, everything)
        (shown.append((title, found)) if found else quiet.append(title))
    day = git("log", "-1", "--format=%cs", base).strip()
    yield f"# Wiki changes since the snapshot of {day}\n\n{len(shown)} articles say something new, {len(quiet)} only changed their format or trivia."
    for title, found in shown:
        cut = found if everything else found[:6]
        yield f"\n## {title}\n"
        yield from (f"- {x}" for x in cut)
        if len(found) > len(cut):
            yield f"- and {len(found) - len(cut)} more, see them with --all"
