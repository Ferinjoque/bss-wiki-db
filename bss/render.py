"""Turn the wiki's rendered HTML into plain Markdown with real tables."""
import re

from bs4 import BeautifulSoup, NavigableString, Tag

DROP = ("style, script, noscript, .mw-editsection, .toc, .mw-empty-elt, .NavTable, "
        ".navbox, .staff-template-border, .mw-references-backlink, .mw-cite-backlink")
BLOCKS = {"p", "div", "section", "aside", "table", "ul", "ol", "dl", "figure", "center",
          "blockquote", "h1", "h2", "h3", "h4", "h5", "h6", "pre", "hr"}
ICON_WIDTH = 60


def squash(text):
    return re.sub(r"\s+", " ", text.replace("\u200b", "")).strip()


def prepare(root):
    for node in root.select(DROP):
        node.decompose()
    for img in root.find_all("img"):
        # Icons carry meaning ("10 [Honey]") unless the item name is written next to them.
        name = re.sub(r"\.(png|gif|jpe?g|webp)$", "", img.get("alt") or "", flags=re.I).strip()
        width = str(img.get("width", ""))
        near = img.find_parent(["td", "th", "li", "p"]) or img.parent
        text = squash(near.get_text(" "))
        small = width.isdigit() and int(width) <= ICON_WIDTH
        alone = near.name in ("td", "th") and not text
        keep = name and name.lower() not in text.lower() and (small or alone)
        img.replace_with(f"[{name}] " if keep else "")
    for br in root.find_all("br"):
        br.replace_with("\n")


def inline(node):
    """All text in a node on one line, with breaks and blocks separated by ' / '."""
    out = []

    def walk(n):
        for c in n.children:
            if isinstance(c, NavigableString):
                if type(c) is NavigableString:
                    out.append("\0" if str(c) == "\n" and c.parent.name not in
                               ("table", "tbody", "tr", "ul", "ol", "div", "section") else str(c))
            elif isinstance(c, Tag):
                edge = c.name in BLOCKS or c.name in ("li", "tr", "dt", "dd")
                out.append("\0" if edge else " | " if c.name in ("td", "th") else "")
                walk(c)
                out.append("\0" if edge else "")

    walk(node)
    parts = [squash(p).strip("| ") for p in "".join(out).split("\0")]
    return " / ".join(p for p in parts if p)


def grid(table):
    """Rows of cells with rowspan and colspan filled in."""
    rows, carry = [], {}
    for tr in table.find_all("tr"):
        if tr.find_parent("table") is not table:
            continue
        row, col = [], 0
        cells = iter(tr.find_all(["td", "th"], recursive=False))
        cell = next(cells, None)
        while cell is not None or any(c >= col for c in carry):
            if col in carry:
                text, left = carry.pop(col)
                if left > 1:
                    carry[col] = (text, left - 1)
                row.append(text)
                col += 1
                continue
            if cell is None:
                row.append("")
                col += 1
                continue
            text = inline(cell)
            span = lambda k: min(max(int(re.sub(r"\D", "", str(cell.get(k, 1))) or 1), 1), 200)
            for _ in range(span("colspan")):
                if span("rowspan") > 1:
                    carry[col] = (text, span("rowspan") - 1)
                row.append(text)
                col += 1
            cell = next(cells, None)
        # A cell stretched over the whole row is a heading, so write it once.
        if len(row) > 1 and len(set(row)) == 1 and len(tr.find_all(["td", "th"], recursive=False)) == 1:
            row = [row[0]] + [""] * (len(row) - 1)
        if any(row):
            rows.append(row)
    width = max(map(len, rows), default=0)
    return [r + [""] * (width - len(r)) for r in rows]


def is_data(table):
    return not table.find("table") and any(
        len(tr.find_all(["td", "th"], recursive=False)) > 1 for tr in table.find_all("tr"))


def table_md(rows):
    esc = lambda r: "| " + " | ".join(c.replace("|", "\\|") for c in r) + " |"
    return "\n".join([esc(rows[0]), "|" + " --- |" * len(rows[0])] + [esc(r) for r in rows[1:]])


def list_md(node, depth=0):
    lines = []
    for i, li in enumerate(node.find_all("li", recursive=False), 1):
        subs = [s.extract() for s in li.find_all(["ul", "ol"]) if s.find_parent("li") is li]
        mark = f"{i}." if node.name == "ol" else "-"
        text = inline(li)
        if text:
            lines.append("  " * depth + f"{mark} {text}")
        for s in subs:
            lines += list_md(s, depth + 1)
    return lines


def convert(html):
    """Return (markdown, tables). Each table is (section path, rows)."""
    root = BeautifulSoup(html, "lxml").select_one(".mw-parser-output")
    if root is None:
        return "", []
    prepare(root)
    out, tables, path = [], [], []

    def add(text):
        if text:
            out.append(text)

    def flush(run):
        text = "".join(str(c) if isinstance(c, NavigableString) else c.get_text() for c in run)
        for line in text.split("\n"):
            add(squash(line))
        run.clear()

    def heading(level, text):
        if text:
            del path[level - 2:]
            path.extend([""] * (level - 2 - len(path)) + [text])
            add("#" * level + " " + text)

    def walk(node):
        run = []
        for c in list(node.children):
            if isinstance(c, NavigableString):
                if type(c) is NavigableString:
                    run.append(c)
                continue
            if c.name not in BLOCKS and not c.find(list(BLOCKS)):
                run.append(c)
                continue
            flush(run)
            classes = c.get("class", [])
            if re.fullmatch("h[1-6]", c.name) and "pi-item" not in classes and "pi-data-label" not in classes:
                heading(max(int(c.name[1]), 2), squash(c.get_text()))
            elif "pi-data" in classes and c.select_one(".pi-data-value"):
                label = c.select_one(".pi-data-label")
                value = inline(c.select_one(".pi-data-value"))
                add(f"- {squash(label.get_text())}: {value}" if label else f"- {value}")
            elif "wds-tabs__wrapper" in classes:
                pass  # labels are written with their content below
            elif "wds-tabber" in classes:
                labels = [squash(x.get_text()) for x in c.select(".wds-tabs__tab-label")
                          if x.find_parent(class_="wds-tabber") is c]
                panes = [x for x in c.select(".wds-tab__content") if x.find_parent(class_="wds-tabber") is c]
                for i, pane in enumerate(panes):
                    if not pane.get_text(strip=True):
                        continue
                    label = labels[i] if i < len(labels) else ""
                    add(f"**{label}**" if label else "")
                    path.append(label)
                    mark = len(path)
                    walk(pane)
                    del path[mark - 1:]
            elif c.name == "table":
                if is_data(c):
                    caption = c.find("caption")
                    title = inline(caption) if caption else ""
                    if caption:
                        caption.extract()
                    rows = grid(c)
                    if rows:
                        add(f"**{title}**" if title else "")
                        add(table_md(rows))
                        tables.append((" > ".join(filter(None, [*path, title])), rows))
                else:
                    walk(c)
            elif c.name in ("ul", "ol"):
                add("\n".join(list_md(c)))
            elif c.name == "p":
                flush([c])
            elif c.name == "hr":
                pass
            else:
                walk(c)
        flush(run)

    walk(root)
    return "\n\n".join(out) + "\n", tables
