// Eggs from cheap to precious, so "any egg" lists what is easiest to print first.
const EGG_WORTH = [1, 2, 4, 10, 50, 50, 20, 40, 60, 100];
const bestEgg = odds => Object.keys(odds).sort((a, b) => odds[a] * EGG_WORTH[a] - odds[b] * EGG_WORTH[b])[0];
const STICKERS = STICKER_LIST.map(([name, boost, reward, from, odds]) => ({ name, boost, reward, from, odds, best: bestEgg(odds),
  type: /capacity/i.test(boost) ? "Capacity" : /convers|convert/i.test(boost) ? "Convert" : /honey/i.test(boost) ? "Honey" : /attack|crit/i.test(boost) ? "Attack" : /pollen/i.test(boost) ? "Pollen" : "Other" }));
// Stickers the Beesmas quests have asked people for.
const KEEP = { "Yellow Coffee Mug": "dapper", "Traffic Light": "science", "Simple Sun": "science", "Waxing Crescent Moon": "science", "Lightning": "science", "Petal Wand": "spirit", "Shrugging Heart": "spirit", "Pale Heart": "spirit",
  "Barcode": "robo", "Pink Cupcake": "robo", "Shining Star": "onett", "Black Star": "onett", "Cyan Star": "onett", "Honey Bee Bear": "honey", "Walking Stick Nymph": "stick" };
const TINT = { Capacity: "soft", Honey: "soft", Convert: "swirled", Attack: "swirled", Pollen: "caustic", Other: "other" };
const look = { q: "", type: "All", show: "left", egg: "", all: false };
const stickers = {
  id: "stickers", name: "Stickers", key: "bss-stickers",
  fresh: () => ({ v: 1, have: [], stacked: [], count: 0 }),
  read(text) {
    const s = JSON.parse(text), names = new Set(STICKERS.map(x => x.name));
    if (s?.v !== 1 || !Array.isArray(s.have) || !Array.isArray(s.stacked)) throw new Error("not sticker data");
    const only = l => [...new Set(l.filter(x => names.has(x)))], stacked = only(s.stacked);
    return { v: 1, have: only(s.have), stacked, count: Math.max(whole(s.count), stacked.length) };
  },
  badge: () => 0,
  view(s) {
    const has = new Set(s.have), put = new Set(s.stacked), keep = x => KEEP[x.name] && !store.beesmas.done.includes(KEEP[x.name]);
    const now = STICKERS.filter(x => has.has(x.name) && !put.has(x.name)), free = now.filter(x => !keep(x));
    const cost = x => look.egg ? x.odds[look.egg] : x.best ? x.odds[x.best] * EGG_WORTH[x.best] : Infinity;
    const rows = settle("stickers", [look.q, look.type, look.show, look.egg].join("|"), STICKERS.filter(x => (look.show === "all" || (look.show === "done") === put.has(x.name)) && (!look.egg || x.odds[look.egg]) && (look.type === "All" || x.type === look.type)
      && `${x.name} ${x.boost} ${x.from}`.toLowerCase().includes(look.q.toLowerCase()))
      .sort((a, b) => (has.has(b.name) - has.has(a.name)) || cost(a) - cost(b) || a.name.localeCompare(b.name)), x => x.name);
    const egg = x => look.egg || x.best;
    const cut = look.all ? rows : rows.slice(0, 40), secs = Math.min(3600, 900 + s.count * 10);
    const seg = (k, v, text) => `<button data-act="look" data-k="${k}" data-v="${v}" aria-pressed="${look[k] === v}">${text}</button>`;
    return `<section class="now"><div class="head"><div><h1>${free.length ? `Stack ${free.length === 1 ? "this one" : `these ${free.length}`} now` : "Find new stickers to stack"}</h1><p class="sub">Each kind works once and its bonus stays. ${free.length ? "Press one once it is on the stack." : "The menu in the game only offers the ones you have not stacked."}</p></div></div>
      ${free.length ? `<div class="chips">${free.map(x => `<button class="spot ${TINT[x.type]}" data-act="stack" data-id="${x.name}">${x.name}<small>${x.boost}</small></button>`).join("")}</div>` : `<p>Mark the stickers you own below and they show up here.</p>`}
      <div class="goals two gap"><div class="goal soft"><div><b>Stickers stacked</b><br><span class="sub">Boost lasts ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}</span></div>
        <div class="count"><input class="wide" type="number" min="${put.size}" data-count="1" aria-label="Stickers stacked" value="${s.count}"><span class="of">of 150</span></div><div class="meter"><i style="transform:scaleX(${Math.min(1, s.count / 150)})"></i></div></div></div></section>
    <section><div class="head"><h2>All stickers</h2><input type="search" data-q="1" placeholder="Search name or bonus" aria-label="Search stickers" value="${look.q.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></div>
      <div class="filters"><div class="seg" role="group" aria-label="Show">${seg("show", "left", "Not stacked")}${seg("show", "done", "Stacked")}${seg("show", "all", "All")}</div>
        <label class="egg">Printing with <select data-egg="1"><option value="">Any egg</option>${EGGS.map((e, i) => `<option value="${i}"${look.egg === String(i) ? " selected" : ""}>${e}</option>`).join("")}</select></label>
        <div class="seg" role="group" aria-label="Bonus">${["All", "Capacity", "Pollen", "Honey", "Convert", "Attack", "Other"].map(x => seg("type", x, x)).join("")}</div></div>
      <ul class="panel rows shop">${cut.map(x => `<li class="${TINT[x.type]}"><span class="what"><b>${x.name}</b><span class="wax">${x.boost}</span>${x.from ? `<small>${x.from}</small>` : ""}${keep(x) ? `<small class="keep">${QUESTS.find(q => q.id === KEEP[x.name]).name}'s quest may ask for it</small>` : ""}</span>
        <span class="price">${egg(x) ? `1 in ${x.odds[egg(x)].toLocaleString("en")}<small>${EGGS[egg(x)]}</small>` : "<small>Not in the printer</small>"}</span><span class="btns"><button class="tog" data-act="have" data-id="${x.name}" aria-pressed="${has.has(x.name)}">Have it</button><button class="tog" data-act="stack" data-id="${x.name}" aria-pressed="${put.has(x.name)}">Stacked</button></span></li>`).join("") || `<li class="sub">No sticker matches.</li>`}</ul>
      ${rows.length > cut.length ? `<p class="note"><button data-act="look" data-k="all" data-v="1">Show all ${rows.length}</button></p>` : ""}</section>`;
  },
  act(s, d, t, change) {
    if (d.act === "look") { look[d.k] = d.k === "all" ? true : d.v; if (d.k !== "all") look.all = false; change("", () => {}); }
    if (d.act === "have") change("", () => { s.have = flip(s.have, d.id); });
    if (d.act === "stack") {
      const was = s.stacked.includes(d.id);
      change(was ? `${d.id} unmarked.` : `${d.id} stacked.`, () => { s.stacked = flip(s.stacked, d.id); s.have = s.have.filter(x => x !== d.id); s.count = Math.max(s.stacked.length, s.count + (was ? -1 : 1)); });
    }
  },
  input(s, el, change) {
    if (el.dataset.q) { look.q = el.value; look.all = false; change("", () => {}); }
    if (el.dataset.egg) { look.egg = el.value; look.all = false; change("", () => {}); }
    if (el.dataset.count) change("", () => { s.count = Math.max(whole(el.value), s.stacked.length); });
  },
};
