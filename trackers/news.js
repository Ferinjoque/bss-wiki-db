// What changed in the game, from the edits to the wiki. news-data.js is written by bss sync.
const TAGS = { back: "Back in the game", gone: "Removed from the game", new: "New" };
const esc = text => text.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const wikiPage = title => `https://bee-swarm-simulator.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, "_")).replace(/%2F/g, "/")}`;
const dayName = (day, form) => new Date(`${day}T12:00`).toLocaleDateString("en", form || { weekday: "long", month: "long", day: "numeric" });
const newsLook = { q: "", tag: "" };
const news = {
  id: "news", name: "News", key: "bss-news",
  fresh: () => ({ v: 1 }), read: () => ({ v: 1 }), badge: () => 0,
  view() {
    const q = newsLook.q.trim().toLowerCase(), match = ([title, tag, lines]) => (!newsLook.tag || tag === newsLook.tag) && `${title} ${lines.join(" ")}`.toLowerCase().includes(q);
    // The biggest changes first. Items that only came back or left need no card of their own.
    const all = NEWS.flatMap(([day, pages]) => pages.filter(match).filter(p => p[2].length).sort((a, b) => (b[1] === "new") - (a[1] === "new") || b[2].length + b[3] - a[2].length - a[3]).map(p => [day, p]));
    const brief = tag => NEWS.filter(([day]) => new Date(NEWS[0][0]) - new Date(day) < 30 * 864e5).flatMap(([, pages]) => pages.filter(match).filter(p => p[1] === tag && !p[2].length));
    const [cut, more] = pager("news", newsLook.tag + "|" + q, all, 8), shown = groupBy(cut, x => x[0]);
    // Lines come as "Section: text". One heading covers the lines that share it.
    const list = lines => { let last = null, out = ""; for (const line of lines) {
      const m = line.match(/^([^:]{2,40}): (.+)$/), head = m ? m[1] : "";
      if (head !== last) out += `${last === null ? "" : "</ul>"}${head ? `<h4>${esc(head)}</h4>` : ""}<ul class="lines">`;
      last = head; out += `<li>${esc(m ? m[2] : line).replace(/^empty -&gt; /, "Now ").replace(/^new /, "New: ").replace(/ -&gt; /g, " → ").replace(/ \| /g, ": ").replace(/:? \/ /g, ", ").replace(/^\w/, c => c.toUpperCase())}</li>`;
    } return out + (last === null ? "" : "</ul>"); };
    const page = (day, [title, tag, lines, more]) => `<li><div><h3><a href="${wikiPage(title)}">${esc(title.replace("/", " "))}</a></h3>${tag ? `<p class="state ${tag}">${TAGS[tag]}</p>` : ""}</div>
      <div>${list(lines.slice(0, 4))}${lines.length > 4 ? `<details class="rest" data-keep="${esc(day + title)}"><summary><span>Show ${lines.length - 4 + more} more</span><span>Show less</span></summary>${list(lines.slice(4))}${more ? `<p class="sub">The other ${more} are on the wiki page.</p>` : ""}</details>` : ""}</div></li>`;
    return `<section class="now"><div class="head"><div><h1>What changed in the game</h1><p class="sub">New prices, rewards and drops, read from the wiki up to ${dayName(NEWS[0][0], { month: "long", day: "numeric" })}. People write the wiki, so check a number before you spend on it.</p></div></div></section>
      <section><div class="filters"><div class="seg" role="group" aria-label="Show">${[["", "All"], ["new", "New"], ["back", "Back"], ["gone", "Removed"]].map(([k, text]) => `<button data-act="tag" data-k="${k}" aria-pressed="${newsLook.tag === k}">${text}</button>`).join("")}</div>
        <input type="search" data-news="1" placeholder="Search an item or a bear" aria-label="Search the news" value="${esc(newsLook.q)}"></div>
      ${["back", "gone"].map(tag => { const list = brief(tag); return list.length ? `<h2 class="next">${TAGS[tag]}</h2><ul class="chips names">${list.map(([title]) => `<li><a href="${wikiPage(title)}">${esc(title.replace("/", " "))}</a></li>`).join("")}</ul>` : ""; }).join("")}
      <div data-pages="news">${[...shown].map(([day, list]) => `<h2 class="next">${dayName(day)}</h2><ul class="told">${list.map(x => page(day, x[1])).join("")}</ul>`).join("")}</div>${more}
      ${all.length + brief("back").length + brief("gone").length ? "" : `<p class="note">Nothing matches. Try another word.</p>`}</section>`;
  },
  act(s, d, t, change) { if (d.act === "tag") { newsLook.tag = d.k; change("", () => {}); } },
  input(s, el, change) { if (el.dataset.news) { newsLook.q = el.value; change("", () => {}); } },
};
