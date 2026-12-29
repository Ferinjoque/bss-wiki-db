// Judges the beequips you own. The rolls come from judge.js and beequips-data.js.
const STAT_KIND = { bee: "", hive: "Hive bonus", ability: "Ability" };
const NO_WAX = { soft: 0, hard: 0, caustic: 0 };
const waxesOf = b => b.wax.soft + b.wax.hard + b.wax.caustic + b.wax.failed;
const fmt = (s, x) => s.unit === "x" ? `x${x}` : `${x > 0 ? "+" : ""}${x.toLocaleString("en")}${s.unit}`;
const per100 = x => x < 0.01 ? "under 1" : x < 1 && x > 0.99 ? "over 99" : String(Math.round(x * 100));
// Every roll has it, like the Snowglobe's shake, so there is nothing to ask.
const given = s => s.kind === "ability" && always(s);
// Built-in abilities, and bonuses that these waxes cannot have given, are left off the list.
const hidden = (b, i) => {
  const s = BEEQUIPS[b.name].stats[i], [low, high] = limits(s, b.wax);
  return given(s) || (low === high && !always(s) && b.stats[i] === null);
};
const judged = new Map();
// Numbers still missing, and numbers the game cannot roll with these stars and waxes.
function check(b) {
  const eq = BEEQUIPS[b.name], empty = [], wrong = {};
  eq.stats.forEach((s, i) => {
    const v = b.stats[i], [low, high] = limits(s, b.wax);
    if (given(s)) return;
    if (v === null) { if (always(s)) empty.push(i); return; }
    const slack = s.unit === "%" ? 0.51 : s.unit === "x" ? 0.006 : 0;
    if (v < low - slack || v > high + slack) wrong[i] = [low, high];
  });
  // A missing number is left out of the odds. A blank stat that not every roll has means it is not there.
  const count = b.count.map((x, i) => x && !empty.includes(i) && !given(eq.stats[i]));
  const some = eq.stats.some((s, i) => b.stats[i] !== null && !given(s) && count[i]);
  return { eq, empty, wrong, count, ok: some && !Object.keys(wrong).length };
}
function verdict(b, full) {
  const { eq, ok, count } = check(b);
  if (!ok) return null;
  const key = JSON.stringify([b.name, b.stars, b.wax, b.stats, count, full]);
  if (!judged.has(key)) {
    if (judged.size > 200) judged.clear();
    judged.set(key, judge(eq, b.stats.map((v, i) => given(eq.stats[i]) ? 1 : v ?? (eq.stats[i].start || 0)), b.stars, b.wax, count, full));
  }
  return judged.get(key);
}
// Why there are no odds yet, in terms of what to change.
function hold(b, c) {
  const lines = Object.entries(c.wrong).map(([i, [low, high]]) => {
    const s = c.eq.stats[i], v = b.stats[i], top = limits(s, { soft: 0, hard: 0, caustic: 5 })[1], n = waxesOf(b);
    return v > high ? `<b>${s.name}</b> stops at ${fmt(s, high)} with ${n ? "these waxes" : "no wax"}. ${v <= top + 0.51 && n < 5 ? "Add the waxes it has." : "Check the number."}`
      : `<b>${s.name}</b> starts at ${fmt(s, low)}. Check the number.`;
  });
  return lines.length ? lines : [b.count.some((x, i) => x && !hidden(b, i)) ? "Type the first number to see the odds." : "Tick at least one stat under Counts."];
}
const advice = (b, r) => r.better <= 0.25 ? ["Keep it", "caustic"]
  : r.stars && b.stars < 4 && r.stars[5] >= 0.75 ? ["Save your wax for a better one", "other"]
  : r.better <= 0.5 ? ["Keep it, a reroll is a coin flip at best", "soft"] : ["Worth a Swirled Wax", "swirled"];
const beequips = {
  id: "beequips", name: "Beequips", key: "bss-beequips",
  fresh: () => ({ v: 1, list: [], open: 0, next: 1 }),
  read(text) {
    const s = JSON.parse(text);
    if (s?.v !== 1 || !Array.isArray(s.list)) throw new Error("not beequip data");
    const list = s.list.filter(b => Object.hasOwn(BEEQUIPS, b?.name)).map((b, n) => {
      const stats = BEEQUIPS[b.name].stats, wax = Object.fromEntries(["soft", "hard", "caustic", "failed"].map(k => [k, Math.min(5, whole(b.wax?.[k]))]));
      return { id: n + 1, name: b.name, stars: Math.min(5, whole(b.stars)), wax: waxesOf({ wax }) > 5 ? { ...NO_WAX, failed: 0 } : wax,
        stats: stats.map((_, i) => Number.isFinite(b.stats?.[i]) ? b.stats[i] : null), count: stats.map((_, i) => b.count?.[i] !== false) };
    });
    const at = s.list.filter(b => Object.hasOwn(BEEQUIPS, b?.name)).findIndex(b => b.id === s.open);
    return { v: 1, list, open: at + 1, next: list.length + 1 };
  },
  badge: () => 0,
  view(s) {
    const b = s.list.find(x => x.id === s.open), r = b && verdict(b, true), c = b && check(b);
    const say = r && advice(b, r);
    const add = `<div class="egg"><select id="add" aria-label="Beequip to add"><option value="">Choose a beequip</option>${options(Object.keys(BEEQUIPS), "")}</select><button class="main" data-act="add">Add</button></div>`;
    return `<section class="now"><div class="head"><div data-part="say" aria-live="polite"><h1>${!b ? "Is your beequip any good?" : r && !c.empty.length ? say[0] : `Fill in your ${b.name}`}</h1>
        <p class="sub">${!b ? "Add one with the numbers the game shows. You get its odds against a reroll." : r && !c.empty.length ? `${b.name}, ${b.stars} star${b.stars === 1 ? "" : "s"}. A Swirled Wax gives a better one ${per100(r.better)} times in 100.`
          : Object.keys(c.wrong).length ? "A number does not fit these waxes." : c.empty.length ? `${c.empty.length} number${c.empty.length === 1 ? "" : "s"} to go.${r ? " The odds use the ones you filled in." : ""}` : hold(b, c)[0]}</p></div>${add}</div></section>
      ${b ? this.edit(b, c, r) : ""}
      ${s.list.length ? `<section><div class="head"><h2>Your beequips</h2></div><ul class="panel rows mine" data-part="mine">${settle("beequips", s.list.length, s.list, x => x.id).map(x => { const v = verdict(x, false);
        return `<li><span class="what"><b>${x.name}</b><small>${x.stars} star${x.stars === 1 ? "" : "s"}, ${waxesOf(x) || "no"} wax${waxesOf(x) === 1 ? "" : "es"}${x.id === s.open ? ", open above" : ""}</small></span>
          <span class="meter soft"><i style="transform:scaleX(${v ? 1 - v.better : 0})"></i></span><span class="num">${v ? `${per100(1 - v.better)} of 100` : "Not filled in"}</span>
          <span class="btns"><button data-act="open" data-id="${x.id}" aria-label="Edit ${x.name}">Edit</button><button class="link" data-act="drop" data-id="${x.id}" aria-label="Remove ${x.name}">Remove</button></span></li>`; }).join("")}</ul>
        <p class="note sub">How many rerolls each one matches or beats.</p></section>` : ""}`;
  },
  edit(b, c, r) {
    const used = waxesOf(b), wax = (k, text) => `<li><span class="what"><b>${text}</b></span><span class="count"><button data-act="wax" data-k="${k}" data-n="-1" aria-label="One ${text} less"${b.wax[k] ? "" : " disabled"}>−</button><span class="num">${b.wax[k]}</span><button data-act="wax" data-k="${k}" data-n="1" aria-label="One ${text} more"${used < 5 ? "" : " disabled"}>+</button></span></li>`;
    return `<section class="split judge"><div>
      <h2>${b.name}</h2>
      <h3 class="when">Stars</h3><div class="seg" role="group" aria-label="Stars">${[0, 1, 2, 3, 4, 5].map(n => `<button data-act="stars" data-n="${n}" aria-pressed="${b.stars === n}">${n}</button>`).join("")}</div>
      <h3 class="when">Stats</h3><p class="sub tip">Type the numbers the game shows. Untick a stat you don't care about, and the odds ignore it.</p>
      <div class="panel"><p class="cols" aria-hidden="true"><span>Yours</span><span>Counts</span></p><ul class="rows stats">${c.eq.stats.map((s, i) => { const bad = c.wrong[i], [low, high] = limits(s, b.wax); if (hidden(b, i)) return ""; const id = `stat${i}`;
        return `<li class="${b.count[i] ? "" : "off"}"><span class="what"><label for="${id}"><b>${s.name}${s.unit === "%" ? "&nbsp;%" : ""}</b></label><small${bad ? ' class="keep"' : ""} id="${id}h" data-part="${id}h">${[STAT_KIND[s.kind], s.kind === "ability" ? "" : `${bad ? "Can only be " : ""}${low === high ? fmt(s, low) : `${fmt(s, low)} to ${fmt(s, high)}`}`].filter(Boolean).join(", ")}</small></span>
          ${s.kind === "ability" ? `<span class="has"><input type="checkbox" id="${id}" data-has="${i}"${b.stats[i] ? " checked" : ""}></span>`
            : `<input class="wide" type="number" step="any" id="${id}" data-stat="${i}" data-live="1" aria-describedby="${id}h"${bad ? ' aria-invalid="true"' : ""} placeholder="${always(s) ? "" : "None"}" value="${b.stats[i] ?? ""}">`}
          <label class="use"><input type="checkbox" data-use="${i}" aria-label="Count ${s.name}${s.kind === "hive" ? ", hive bonus" : ""} in the odds"${b.count[i] ? " checked" : ""}></label></li>`; }).join("")}</ul></div>
      <h3 class="when">Waxes on it, ${used} of 5</h3><ul class="panel rows waxes">${wax("soft", "Soft")}${wax("hard", "Hard that worked")}${wax("caustic", "Caustic")}${wax("failed", "Hard that failed")}</ul></div>
      <div class="stay" data-part="odds">${r ? this.result(b, r, used) : `<div class="panel wait"><div>${hold(b, c).map(x => `<p>${x}</p>`).join("")}</div></div>`}</div></section>`;
  },
  result(b, r, used) {
    const bins = 24, low = r.scores[0], high = r.scores.at(-1), wide = high - low || 1, n = new Array(bins).fill(0);
    const at = x => Math.min(bins - 1, Math.max(0, Math.floor((x - low) / wide * bins)));
    r.scores.forEach(x => n[at(x)]++);
    const top = Math.max(...n), me = at(r.own), w = 480 / bins;
    const same = Math.max(0, 1 - r.better - r.worse);
    return `<h2>4,000 rerolls next to yours</h2>
      <svg class="dist" viewBox="0 0 480 190" role="img" aria-label="${per100(r.worse)} in 100 rerolls are worse than yours and ${per100(r.better)} are better">
        ${n.map((x, i) => `<rect x="${i * w + 1.5}" y="${170 - x / top * 128}" width="${w - 3}" height="${Math.max(x ? 2 : 0, x / top * 128)}" rx="3" class="${i === me ? "me" : i < me ? "under" : "over"}"/>`).join("")}
        <path d="M0 171.500H480" class="axis"/><text x="${Math.min(450, Math.max(30, me * w + w / 2))}" y="${Math.max(18, 170 - Math.max(...n.slice(Math.max(0, me - 1), me + 2)) / top * 128 - 10)}" text-anchor="middle">Yours</text><text x="0" y="189">Worse</text><text x="480" y="189" text-anchor="end">Better</text></svg>
      <p class="odds"><span><b>${per100(r.worse)}</b> worse</span>${same >= 0.01 ? `<span><b>${per100(same)}</b> the same</span>` : ""}<span><b>${per100(r.better)}</b> better</span></p>
      <h2 class="next">If you find another ${b.name}</h2><p class="sub">Times in 100 that it beats yours with the same waxes.</p>
      <ul class="stars">${r.stars.map((x, i) => `<li${i === b.stars ? ' class="own"' : ""}><span>${i} star${i === 1 ? "" : "s"}</span><span class="meter soft"><i style="transform:scaleX(${x})"></i></span><span class="num">${per100(x)}</span></li>`).join("")}</ul>
      ${used < 5 ? `<h2 class="next">If you add a wax</h2><p class="sub">Rerolls in 100 it beats when the wax works. Now ${per100(r.worse)}.</p>
      <ul class="panel rows adds">${[["soft", "Soft", "Always works"], ["hard", "Hard", "Works 60 in 100"], ["caustic", "Caustic", "Works 25 in 100, or the beequip is destroyed"]].map(([k, name, text]) =>
        `<li><span class="what"><b>${name}</b><small>${text}</small></span><span class="time">${per100(r.next[k])}</span></li>`).join("")}</ul>` : ""}`;
  },
  act(s, d, t, change) {
    const b = s.list.find(x => x.id === s.open), name = d.act === "add" && $("add").value;
    if (d.act === "add" && !name) { $("add").focus(); toast("Choose a beequip first."); }
    if (name) {
      change("", () => {
        const stats = BEEQUIPS[name].stats;
        s.list.push({ id: s.next, name, stars: 3, wax: { ...NO_WAX, failed: 0 }, stats: stats.map(() => null), count: stats.map(() => true) });
        s.open = s.next++;
      });
      return;
    }
    if (d.act === "open") { change("", () => { s.open = +d.id; }); scrollTo(0, 0); }
    if (d.act === "drop") change(`${s.list.find(x => x.id === +d.id).name} removed.`, () => { s.list = s.list.filter(x => x.id !== +d.id); if (s.open === +d.id) s.open = 0; });
    if (!b) return;
    if (d.act === "stars") change("", () => { b.stars = +d.n; });
    if (d.act === "wax") change("", () => { b.wax[d.k] = Math.max(0, b.wax[d.k] + (waxesOf(b) + +d.n > 5 ? 0 : +d.n)); });
  },
  input(s, el, change) {
    const b = s.list.find(x => x.id === s.open);
    if (b && el.dataset.stat) change("", () => { b.stats[+el.dataset.stat] = el.value === "" || !Number.isFinite(+el.value) ? null : +el.value; });
    if (b && el.dataset.use) change("", () => { b.count[+el.dataset.use] = el.checked; });
    if (b && el.dataset.has) change("", () => { b.stats[+el.dataset.has] = el.checked ? 1 : null; });
  },
};
