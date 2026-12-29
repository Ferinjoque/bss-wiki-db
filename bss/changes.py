"""Say what an edit to the wiki changed in the game, from two versions of the article text."""
import datetime
import difflib
import json
import re
import subprocess
import urllib.parse

from bss import fetch

FOLDER = "wiki/text/articles"
SKIP = {"trivia", "gallery", "see also", "references", "navigation", "dialogue", "history"}
GONE = ("goes bye bye", "has been removed from the game", "unobtainable or inaccessible", "can no longer be obtained or accessed")
LONGEST = 220
OUT = fetch.ROOT / "trackers" / "news-data.js"
# Pages about the wiki itself or the sounds and faces in the game.
ASIDE = {"Bee Swarm Simulator Wiki", "System Page", "Emoticons", "Items", "Mechanics", "Coconut Belt"}
NOTICE = re.compile(r"This piece of content|catching up to the game|To be confirmed|\bTBA\b|\.ogg|not confirmed|★|new Potential|no longer lists|Grid View|^Probabilities|may be displayed as"
                    r"|^(audio|tips|outdated ways|beesmas 20(1\d|2[0-5])): ", re.I)
MOST = 8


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
            # A bare number says nothing without the name of its column.
            named = [f"{header[i].lower()} {c}" if i < len(header) and re.fullmatch(r"[\d.,]+", c) else c for i, c in enumerate(cells)]
            rest = [tidy(c) for c in named[1:] if plain(c) not in ("", "tba", "none")]
            if header and re.fullmatch(r"\d+", name):
                name = f"{header[0].lower()} {name}"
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


def title_of(name):
    return urllib.parse.unquote(name.rsplit("/", 1)[1][:-3]).replace("_", " ")


def worth_telling(line):
    """False for spelling fixes and rewordings, which keep the same numbers and names."""
    if line.startswith("no longer") or NOTICE.search(line) or line.endswith(("-> empty", "-> No", ":")):
        return False
    told = re.fullmatch(r"(.*) \(was: (.*)\)", line)
    if told:
        # A long sentence is cut short, so its end cannot be compared.
        a, b = (x.split(": ", 1)[-1].removesuffix(" ...") for x in told.groups())
        return not any(x.endswith(" ...") for x in told.groups()) and sorted(re.findall(r"\d[\d,.]*", a)) != sorted(re.findall(r"\d[\d,.]*", b))
    turned = re.search(r": ~?([\d.]+)(%?) -> ~?([\d.]+)\2$", line)
    if turned and abs(float(turned[1]) - float(turned[3])) < 0.01 * float(turned[1]):
        return False
    parts = re.search(r"added (.*); removed (.*)$", line)
    # A percent sign or a letter alone is a typing fix.
    letters = lambda s: re.sub(r"[^a-z0-9]", "", re.sub(r"s\b", "", s.lower()))
    return not (parts and difflib.SequenceMatcher(None, letters(parts[1]), letters(parts[2])).ratio() > 0.97
                and re.findall(r"\d+", parts[1]) == re.findall(r"\d+", parts[2]))


def news(old, new):
    """[tag, lines, how many were cut] for one page, or None when a player would not care."""
    found = compare(old, new)
    tag = "back" if "Marked as back in the game" in found else "gone" if "Marked as removed from the game" in found else "" if old else "new"
    lines = [x for x in found if not x.startswith("Marked as") and worth_telling(x)]
    # Tables show what changed better than sentences do.
    lines.sort(key=lambda x: not re.search(r" -> |: new |added |removed ", x))
    return [tag, lines[:MOST], max(0, len(lines) - MOST)] if tag or lines else None


def days():
    """(day, commit before it, last commit of it) for every day with a new snapshot."""
    if git("rev-parse", "--is-shallow-repository").strip() == "true":
        raise SystemExit("this copy of the project has no history")
    log = [x.split() for x in git("log", "--reverse", "--format=%H %cs", "--", FOLDER).splitlines()]
    out = []
    for (before, _), (commit, day) in zip(log, log[1:]):
        out = [*out[:-1], (day, out[-1][1], commit)] if out and out[-1][0] == day else [*out, (day, before, commit)]
    if log and git("status", "--porcelain", "--", FOLDER).strip():
        day = datetime.date.today().isoformat()
        out = [*out[:-1], (day, out[-1][1], None)] if out and out[-1][0] == day else [*out, (day, log[-1][0], None)]
    return out


def write():
    """Refresh the News tab, keeping the stored copy where there is no history to read."""
    try:
        found = []
        for day, before, after in days():
            names = git("diff", "--name-only", "--diff-filter=AM", "-z", before, *([after] if after else []), "--", FOLDER).split("\0")
            if not after:
                names += git("ls-files", "--others", "--exclude-standard", "-z", "--", FOLDER).split("\0")
            known, pages = set(git("ls-tree", "--name-only", "-z", before, FOLDER + "/").split("\0")), []
            for name in sorted({n for n in names if n.endswith(".md")}):
                old = git("show", f"{before}:{name}") if name in known else ""
                new = git("show", f"{after}:{name}") if after else (fetch.ROOT / name).read_text(encoding="utf-8")
                told = None if title_of(name) in ASIDE else news(old, new)
                if told:
                    pages.append([title_of(name), *told])
            if pages:
                found.append([day, pages])
    except (SystemExit, OSError) as e:
        print(f"warning: news not updated, keeping the stored copy ({e})")
        return
    if not found:
        return
    lines = ",\n".join(f"  [{json.dumps(d)}, [\n" + ",\n".join("    " + json.dumps(p, ensure_ascii=False) for p in pages) + "\n  ]]" for d, pages in reversed(found))
    fetch.write(OUT, "// Made by bss/changes.py from the wiki's history, CC BY-SA. Edits here are overwritten.\n"
                     f"// Each page is [title, tag, lines, how many more].\nconst NEWS = [\n{lines}\n];\n")


def report(since=None, everything=False):
    base = starting_point(since)
    names = [n for n in git("diff", "--name-only", "-z", base, "--", FOLDER).split("\0") if n.endswith(".md")]
    fresh = [n for n in git("ls-files", "--others", "--exclude-standard", "-z", "--", FOLDER).split("\0") if n.endswith(".md")]
    shown, quiet = [], []
    for name in sorted(set(names + fresh)):
        title = title_of(name)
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
