let boxPicked = null;
const helped = s => QUESTS.filter(q => s.done.includes(q.id)).length;
// How many of Bee Bear's entries are done. A later one means the earlier ones are too.
const beeDone = s => BEE_BEAR.findLastIndex(q => s.done.includes(q.id)) + 1;
const openable = s => BOXES.filter(([n]) => helped(s) >= n && !s.boxes.includes(n));
const flip = (list, x) => list.includes(x) ? list.filter(y => y !== x) : [...list, x];

function boxCell([n, name], s, picked) {
  const got = s.boxes.includes(n), ready = !got && helped(s) >= n;
  return `<li><button class="hexbox ${got ? "got" : ready ? "ready" : ""}" data-act="box" data-n="${n}" aria-pressed="${picked === n}" aria-label="${name} Gift Box, ${got ? "opened" : ready ? "ready to open" : `after ${n} characters`}">
    <svg viewBox="-2 -2 324 284" aria-hidden="true"><path class="edge" d="${HEX}" transform="translate(0 4)"/><path class="fill" d="${HEX}"/><path class="base" d="${HEX}"/>${got || ready ? `<path class="ring" d="${HEX}"/>` : ""}
    ${got ? `<path d="M105 142l38 38 74-80" fill="none" stroke="var(--ink)" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="160" y="180" text-anchor="middle">${n}</text>`}</svg>${name}</button></li>`;
}
// All of them share one spot, so the panel is always as tall as the longest and never moves the page.
function boxInfo([n, name, place, items], s, count, on) {
  const act = on ? ` data-act="open" data-n="${n}"` : "";
  return `<div class="boxinfo"${on ? "" : " inert"}><div><h2>${name} Gift Box</h2><p>${place}</p><p class="sub">${items}</p></div>
    ${s.boxes.includes(n) ? `<button${act}>Not opened yet</button>` : count >= n ? `<button class="main"${act}>Opened it</button>` : `<p class="sub">After ${n} characters</p>`}</div>`;
}
function questRow(q, s, keep = q.id, back = "") {
  const done = s.done.includes(q.id), n = done ? q.needs.length : q.needs.filter((_, i) => s.steps.includes(q.id + i)).length;
  return `<li><details data-keep="q-${keep}" class="quest${done ? " done" : ""}"><summary><b>${q.name}</b><span class="sub">${q.title}</span>
      <span class="meter small"><i style="transform:scaleX(${n / q.needs.length})"></i></span><span class="num">${done ? "Finished" : `${n} of ${q.needs.length}`}</span></summary>
    <div class="body"><ul class="checks">${q.needs.map((x, i) => `<li><label><input type="checkbox" data-step="${q.id + i}"${done || s.steps.includes(q.id + i) ? " checked" : ""}${done ? " disabled" : ""}>${x}</label></li>`).join("")}</ul>
      <div class="gain"><p><b>Reward</b> ${q.reward}</p>${q.unlocks ? `<p><b>Unlocks</b> ${q.unlocks}</p>` : ""}
      <button class="${done ? "" : "main"}" data-act="quest" data-id="${q.id}">${done ? "Not finished yet" : "Quest finished"}</button>${back}</div></div></details></li>`;
}
// One row for all of Bee Bear's quests. It shows the one he is on and moves to the next when it is finished.
function beeRow(s) {
  const n = beeDone(s), last = BEE_BEAR[n - 1];
  return questRow(BEE_BEAR[n] || last, s, "bee", n && n < BEE_BEAR.length ? `<button data-act="quest" data-id="${last.id}">Back to ${last.title.split(":")[0].toLowerCase()}</button>` : "");
}
const BEESMAS_VIEWS = [["quests", "Quests"], ["presents", "Presents"], ["catalog", "Catalog"]];
const CATALOG_VIEWS = [["all", "All"], ["can", "Can buy now"], ["list", "My list"], ["bought", "Bought"]];
const beesmas = {
  id: "beesmas", name: "Beesmas", key: "bss-beesmas",
  fresh: () => ({ v: 1, done: [], steps: [], boxes: [], hive: "blue", given: [], want: [], bought: [], bears: 0, flakes: 0 }),
  read(text) {
    const s = JSON.parse(text), base = this.fresh();
    if (s?.v !== 1 || !["done", "steps", "boxes", "given", "want", "bought"].every(k => Array.isArray(s[k]))) throw new Error("not Beesmas data");
    const items = CATALOG.map(c => c[0]), only = (list, ok) => [...new Set(list.filter(x => ok.includes(x)))];
    return { ...base, done: only(s.done, [...BEE_BEAR, ...QUESTS].map(q => q.id)), steps: only(s.steps, [...BEE_BEAR, ...QUESTS].flatMap(q => q.needs.map((_, i) => q.id + i))),
      boxes: only(s.boxes, BOXES.map(b => b[0])), given: only(s.given, Object.keys(ORNAMENTS)), want: only(s.want, items), bought: only(s.bought, items),
      hive: Object.hasOwn(GIVE_FIRST, s.hive) ? s.hive : "blue", bears: whole(s.bears), flakes: whole(s.flakes) };
  },
  badge: s => openable(s).length,
  view(s, t) {
    const n = helped(s), ready = openable(s), next = BOXES.find(b => b[0] > n), days = Math.ceil((BEESMAS_END - t) / 864e5);
    const pick = BOXES.find(b => b[0] === boxPicked) || ready[0] || next || BOXES.at(-1);
    const title = ready.length ? (ready.length === 1 ? `Open the ${ready[0][1]} Gift Box` : `${ready.length} gift boxes to open`) : next ? `${next[0] - n} more to the ${next[1]} Gift Box` : "Every gift box is yours";
    const order = [...GIVE_FIRST[s.hive], ...Object.keys(ORNAMENTS).filter(x => !GIVE_FIRST[s.hive].includes(x))];
    const list = settle("catalog", s.hive, CATALOG.map(c => ({ c, want: s.want.includes(c[0]), bought: s.bought.includes(c[0]) })).sort((a, b) => (a.bought - b.bought) || (b.want - a.want) || BUY_FIRST[s.hive].indexOf(a.c[0]) - BUY_FIRST[s.hive].indexOf(b.c[0])), x => x.c[0]);
    const shelf = viewOf("catalog", CATALOG_VIEWS), can = x => !x.bought && x.c[3] <= s.bears && x.c[2] <= s.flakes;
    const [items, more] = pager("catalog", shelf, list.filter({ all: () => true, list: x => x.want && !x.bought, can, bought: x => x.bought }[shelf]), 10);
    const now = viewOf("beesmas", BEESMAS_VIEWS), ended = id => id === "bee" ? beeDone(s) === BEE_BEAR.length : s.done.includes(id);
    const sum = i => list.filter(x => x.want && !x.bought).reduce((x, y) => x + y.c[i], 0), needB = sum(3), needF = sum(2);
    const color = `<div class="seg" role="group" aria-label="Hive color">${["blue", "red", "white"].map(h => `<button data-act="hive" data-v="${h}" aria-pressed="${s.hive === h}">${h[0].toUpperCase() + h.slice(1)} hive</button>`).join("")}</div>`;
    const purse = (k, name, need) => `<div class="goal other"><div><b>${name}</b><br><span class="sub">${need ? (s[k] >= need ? "Enough for your list" : `${(need - s[k]).toLocaleString("en")} more for your list`) : "Nothing on your list"}</span></div>
      <div class="count"><input class="wide" type="number" min="0" data-num="${k}" aria-label="${name} you have" value="${s[k]}"></div><div class="meter"><i style="transform:scaleX(${need ? Math.min(1, s[k] / need) : 0})"></i></div></div>`;
    return `<section class="now"><div class="head"><div><h1>${title}</h1><p class="sub">${n} of ${QUESTS.length} characters helped.</p></div>
        <p class="left">${days > 1 ? `<b>${days}</b> days left` : days === 1 ? "<b>Last</b> day" : "Beesmas is over"}</p></div>
      <ol class="path">${BOXES.map(b => boxCell(b, s, pick[0])).join("")}</ol>
      <div class="panel boxes">${BOXES.map(b => boxInfo(b, s, n, b === pick)).join("")}</div></section>
    <section><div class="head">${tabs("beesmas", BEESMAS_VIEWS, "Show")}${now === "quests" ? '<p class="sub">Press one to see what it needs.</p>' : now === "catalog" ? `<p class="sub">Each item sells once. Aged Gingerbread Bears don't count.</p>` : ""}</div>
      ${now === "quests" ? `<div class="head"><p class="sub">In the order the guides suggest for your hive.</p>${color}</div><ol class="panel rows">${settle("quests", s.hive, ["bee", ...QUEST_FIRST[s.hive]].sort((a, b) => ended(a) - ended(b)), x => x).map(x => x === "bee" ? beeRow(s) : questRow(QUESTS.find(q => q.id === x), s)).join("")}</ol>` : now === "presents" ? `<div class="head"><p class="sub">Best one first for your hive. Press a character once you give it a Present.</p>${color}</div>
      <ol class="gifts">${order.map((x, i) => `<li><button data-act="give" data-id="${x}" aria-pressed="${s.given.includes(x)}"><span class="rank">${s.given.includes(x) ? "✓" : i + 1}</span><span><b>${x}</b><small>${ORNAMENTS[x]}</small></span></button></li>`).join("")}</ol>` : `
      <div class="head"><p class="sub">Best buys first for your hive, after what is on your list.</p>${color}</div>
      <div class="goals two">${purse("bears", "Gingerbread Bears", needB)}${purse("flakes", "Snowflakes", needF)}</div>
      <div class="filters">${tabs("catalog", CATALOG_VIEWS, "Items")}</div>
      ${items.length ? "" : `<p class="panel wait">${{ list: "Your list is empty. Tick On my list next to what you want.", can: "Type how many bears and snowflakes you have above.", bought: "Nothing bought yet." }[shelf]}</p>`}<ul class="panel rows shop" data-pages="catalog"${items.length ? "" : " hidden"}>${items.map(({ c, want, bought }) => `<li class="${bought ? "done" : ""}"><span class="what"><b>${c[0]}</b><small>${c[1]}</small></span>
        <span class="price">${[c[3] ? `${c[3]} bears` : "", c[2] ? `${c[2].toLocaleString("en")} snowflakes` : ""].filter(Boolean).join("<br>")}</span>
        <span class="btns"><button class="tog" data-act="want" data-id="${c[0]}" aria-pressed="${want}"${bought ? " disabled" : ""}>On my list</button><button class="tog" data-act="buy" data-id="${c[0]}" aria-pressed="${bought}">Bought</button></span></li>`).join("")}</ul>${more}`}</section>`;
  },
  act(s, d, t, change) {
    const q = [...BEE_BEAR, ...QUESTS].find(x => x.id === d.id), bee = BEE_BEAR.includes(q), n = +d.n;
    ({
      box: () => { boxPicked = n; change("", () => {}); },
      open: () => change(s.boxes.includes(n) ? "Marked as not opened." : `${BOXES.find(b => b[0] === n)[1]} Gift Box opened.`, () => { s.boxes = flip(s.boxes, n); boxPicked = null; }),
      quest: () => change(`${bee ? `Bee Bear's ${q.title.split(":")[0].toLowerCase()}` : q.name} ${s.done.includes(q.id) ? "open again" : "finished"}.`, () => {
        s.done = flip(s.done, q.id); boxPicked = null;
        // Bee Bear's row stays open for his next quest.
        if (!bee || q === BEE_BEAR.at(-1)) document.querySelector(`[data-keep=q-${bee ? "bee" : q.id}]`).classList.add("shutting");
      }),
      hive: () => change("", () => { s.hive = d.v; }),
      give: () => change(s.given.includes(d.id) ? `${d.id} unmarked.` : `Present given to ${d.id}.`, () => { s.given = flip(s.given, d.id); }),
      want: () => change("", () => { s.want = flip(s.want, d.id); }),
      buy: () => change(s.bought.includes(d.id) ? `${d.id} unmarked.` : `${d.id} bought.`, () => {
        const c = CATALOG.find(x => x[0] === d.id), back = s.bought.includes(d.id) ? 1 : -1;
        s.bears = Math.max(0, s.bears + back * c[3]); s.flakes = Math.max(0, s.flakes + back * c[2]); s.bought = flip(s.bought, d.id);
      }),
    })[d.act]?.();
  },
  input(s, el, change) {
    const { step, num } = el.dataset;
    if (step) change("", () => { s.steps = flip(s.steps, step); });
    if (num) change("", () => { s[num] = whole(el.value); });
  },
};
