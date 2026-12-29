// Compares what you got with what the odds say. Only odds that the wiki gives as a number are used:
// Hard and Caustic Wax from their pages, and the Puffshroom chance on each planter's page, read on 2026-12-29.
const WAX_ODDS = { hard: .6, caustic: .25 };
const PUFF_ODDS = { "Plastic": 1 / 7, "Candy": 1 / 7, "Red Clay": 1 / 6, "Blue Clay": 1 / 6, "Tacky": 1 / 5, "Pesticide": 1 / 5 };
const MOST = 2000;

// How likely each number of wins is, for groups of [chance, tries].
function spread(groups) {
  let odds = [1];
  for (const [p, n] of groups) for (let i = 0; i < n; i++) {
    const next = new Array(odds.length + 1).fill(0);
    odds.forEach((x, k) => { next[k] += x * (1 - p); next[k + 1] += x * p; });
    odds = next;
  }
  return odds;
}
function compare(groups, won) {
  const odds = spread(groups), sum = list => list.reduce((a, b) => a + b, 0);
  return { odds, worse: sum(odds.slice(0, won)), better: sum(odds.slice(won + 1)), expected: groups.reduce((x, [p, n]) => x + p * n, 0) };
}
// The odds that fit what was seen, as a 90% Wilson interval. It works for few tries and for none won.
function likely(won, tries) {
  const z = 1.645, p = won / tries, mid = p + z * z / (2 * tries), wide = z * Math.sqrt(p * (1 - p) / tries + z * z / (4 * tries * tries)), all = 1 + z * z / tries;
  return [Math.max(0, (mid - wide) / all), Math.min(1, (mid + wide) / all)];
}
if (typeof module !== "undefined") module.exports = { spread, compare, likely };

const inHundred = x => x < .005 ? "Fewer than 1 in 100" : x > .995 ? "More than 99 in 100" : `About ${Math.round(x * 100)} in 100`;
function luckChart({ odds }, won) {
  const top = Math.max(...odds), from = Math.min(won, odds.findIndex(x => x > top / 200)), to = Math.max(won, odds.findLastIndex(x => x > top / 200));
  const wide = 400 / Math.max(8, to - from + 1), start = (400 - wide * (to - from + 1)) / 2;
  return `<svg class="dist" viewBox="0 0 400 112" aria-hidden="true">${odds.slice(from, to + 1).map((x, i) => {
    const k = from + i, h = Math.max(k === won ? 10 : 2, x / top * 84);
    return `<rect x="${(start + i * wide).toFixed(2)}" y="${(88 - h).toFixed(2)}" width="${Math.max(k === won ? 3 : .8, wide - Math.min(3, wide / 5)).toFixed(2)}" height="${h.toFixed(2)}" rx="${Math.min(3, wide / 5).toFixed(2)}" class="${k === won ? "me" : k < won ? "under" : "over"}"/>`; }).join("")}
    <text x="${Math.min(385, Math.max(15, start + (won - from + .5) * wide)).toFixed(2)}" y="108" text-anchor="middle">${won}</text></svg>`;
}
const count = (s, k) => s[k].map(x => Math.min(MOST, whole(x)));
const luck = {
  id: "luck", name: "Luck", key: "bss-luck",
  fresh: () => ({ v: 1, hard: [0, 0], caustic: [0, 0], chance: [0, 0], puffs: 0, grown: Object.fromEntries(Object.keys(PUFF_ODDS).map(p => [p, 0])) }),
  read(text) {
    const s = JSON.parse(text), base = this.fresh();
    if (s?.v !== 1 || !["hard", "caustic", "chance"].every(k => Array.isArray(s[k]) && s[k].length === 2)) throw new Error("not luck data");
    const pair = k => { const [won, tries] = count(s, k); return [Math.min(won, tries), tries]; };
    const grown = Object.fromEntries(Object.keys(base.grown).map(p => [p, Math.min(MOST, whole(s.grown?.[p]))]));
    return { v: 1, hard: pair("hard"), caustic: pair("caustic"), chance: pair("chance"), grown, puffs: Math.min(whole(s.puffs), this.harvests({ grown })) };
  },
  harvests: s => Object.values(s.grown).reduce((a, b) => a + b, 0),
  // The other tabs call these inside their own change, so Undo takes both back.
  wax(kind, worked) { const c = store.luck[kind]; if (c[1] < MOST) { c[0] += worked ? 1 : 0; c[1]++; } },
  harvest(planter, chance, got) {
    const s = store.luck;
    s.grown[planter] = Math.min(MOST, s.grown[planter] + 1);
    if (chance && s.chance[1] < MOST) { s.chance[0] += got ? 1 : 0; s.chance[1]++; }
  },
  badge: () => 0,
  view(s) {
    const tries = this.harvests(s), puff = Object.entries(PUFF_ODDS).map(([p, x]) => [x, s.grown[p]]);
    const key = JSON.stringify(s);
    if (this.kept?.key !== key) this.kept = { key, hard: compare([[WAX_ODDS.hard, s.hard[1]]], s.hard[0]), caustic: compare([[WAX_ODDS.caustic, s.caustic[1]]], s.caustic[0]), puff: compare(puff, s.puffs) };
    const k = this.kept, groups = [[WAX_ODDS.hard, s.hard[1]], [WAX_ODDS.caustic, s.caustic[1]], ...puff], all = s.hard[1] + s.caustic[1] + tries;
    // All tries together, as how many usual swings they sit from what was expected.
    const off = (s.hard[0] + s.caustic[0] + s.puffs - k.hard.expected - k.caustic.expected - k.puff.expected) / Math.sqrt(groups.reduce((x, [p, n]) => x + n * p * (1 - p), 0) || 1);
    const title = all < 10 ? "Is your luck really that bad?" : off < -1.5 ? "Your luck has been bad" : off < -.5 ? "A bit unlucky so far" : off > 1.5 ? "Your luck has been great" : off > .5 ? "A bit lucky so far" : "Your luck is normal";
    const say = (c, won, n) => !n ? '<p class="sub">Nothing counted yet.</p>' : `<p><b>${c.worse > c.better ? `${inHundred(c.worse)} players would do worse` : `${inHundred(c.better)} players would do better`}</b></p>
      <p class="sub">With ${n} ${n === 1 ? "try" : "tries"} the usual is ${Math.round(c.expected * 10) / 10}, and you got ${won}.</p>`;
    const box = (id, name, value) => `<input type="number" min="0" max="${MOST}" data-luck="${id}" aria-label="${name}" value="${value}">`;
    const waxCard = (id, name, no) => `<li class="panel"><h2>${name}</h2><p class="sub">Works ${WAX_ODDS[id] * 100}% of the time</p>${luckChart(k[id], s[id][0])}<div class="say">${say(k[id], ...s[id])}</div>
      <p class="count">${box(id + "0", `${name} that worked`, s[id][0])}<span>worked of</span>${box(id + "1", `${name} used`, s[id][1])}<span>used</span></p>
      <p class="btns"><button data-act="${id}" data-v="1" aria-label="${name}, it worked">It worked</button><button data-act="${id}" data-v="0" aria-label="${name}, ${no.toLowerCase()}">${no}</button></p></li>`;
    const [low, high] = s.chance[1] ? likely(...s.chance) : [0, 1];
    return `<section class="now"><div class="head"><div><h1>${title}</h1><p class="sub">Harvests and waxes you mark in Planters and Beequips are counted here. You can also type your own numbers.</p></div></div>
      <ul class="lucks">${waxCard("hard", "Hard Wax", "It failed")}${waxCard("caustic", "Caustic Wax", "It broke")}
        <li class="panel"><h2>Puffshrooms</h2><p class="sub">From 1 in 7 to 1 in 5 harvests, by planter</p>${luckChart(k.puff, s.puffs)}<div class="say">${say(k.puff, s.puffs, tries)}</div>
          <p class="count">${box("puffs", "Puffshrooms from planters", s.puffs)}<span>from ${tries} full harvest${tries === 1 ? "" : "s"}</span></p>
          <p class="btns"><button data-act="puff"${s.puffs >= tries ? " disabled" : ""}>A Puffshroom came out</button></p></li></ul></section>
    <section><h2>Odds the wiki does not give</h2><div class="panel adds guess"><div><b>Caustic Wax from a Pesticide Planter</b><p class="sub">In Strawberry, Spider or Bamboo. The wiki only calls it uncommon, so this works it out from your harvests.</p></div>
        <div>${s.chance[1] ? `<p class="odds"><span><b>${percent(low)} to ${percent(high)}</b></span></p><p class="sub">You got ${s.chance[0]} in ${s.chance[1]}. The real odds are most likely in this range, and more harvests make it narrower.</p>` : '<p class="sub">Harvest one to start.</p>'}
          <p class="count">${box("chance0", "Caustic Waxes from Pesticide Planters", s.chance[0])}<span>waxes in</span>${box("chance1", "Pesticide Planter harvests in those fields", s.chance[1])}<span>harvests</span></p></div></div></section>
    <div class="more last">${fold("grown", "Harvests by planter", "Fully grown ones. Change them if you harvested before using this page", `<div class="owns six">${Object.keys(s.grown).map(p => `<label>${p}${box("grown-" + p, `${p} Planter harvests`, s.grown[p])}</label>`).join("")}</div>`)}</div>`;
  },
  act(s, d, t, change) {
    if (d.act === "hard" || d.act === "caustic") change("", () => this.wax(d.act, d.v === "1"));
    if (d.act === "puff") change("", () => { s.puffs++; });
  },
  input(s, el, change) {
    const id = el.dataset.luck, n = Math.min(MOST, whole(el.value));
    if (!id) return;
    change("", () => {
      const [, k, i] = id.match(/^(hard|caustic|chance)([01])$/) || [];
      if (k) s[k] = i === "0" ? [n, Math.max(n, s[k][1])] : [Math.min(n, s[k][0]), n];
      else if (id === "puffs") s.puffs = n;
      else s.grown[id.slice(6)] = n;
      s.puffs = Math.min(s.puffs, this.harvests(s));
    });
  },
};
