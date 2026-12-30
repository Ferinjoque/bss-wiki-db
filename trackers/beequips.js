// Judges the beequips you own. The rolls come from judge.js and beequips-data.js.
const STAT_KIND = { bee: "", hive: "Hive bonus", ability: "Ability" };
// The stats that The Definitive Blue Guide and BSGH's blue guide look for. The first letter is the kind: bee, hive or ability.
const BLUE_STATS = {
  "Pinecone": ["h Pine Tree Forest Capacity%", "h Pine Tree Forest Pollen%"], "Elf Cap": ["h Honey At Hive%", "h Convert Rate At Hive%", "b Convert Rate At Hive%"], "Camphor Lip Balm": ["h Bubble Pollen%", "h Gold Bubble Pollen%"],
  "Candy Ring": ["h Honey At Hive%", "b Convert Amount%"], "Snow Tiara": ["h Blue Field Capacity%", "h White Field Capacity%", "b Convert Amount%"], "Reindeer Antlers": ["h Capacity%"], "Rose Headband": ["b Convert Amount%"],
  "Toy Drum": ["h Bee Ability Pollen%"], "Autumn Sunhat": ["h White Field Capacity%", "h Capacity", "b Convert Amount%", "b Ability Rate%"], "Bead Lizard": ["a Token Link", "h Bubble Pollen%", "h Bee Ability Pollen%"],
  "Paperclip": ["a Token Link", "h Ability Token Lifespan%"], "Beret": ["h Blue Field Capacity%", "h Capacity%", "h Capacity", "b Convert Amount%"], "Festive Wreath": ["h Honey At Hive%"],
  "Beesmas Tree Hat": ["h Convert Rate At Hive%", "b Convert Amount%", "h Capacity"], "Pink Shades": ["a Focus", "h Super-Crit Chance%"],
};
// What to count for a new beequip. Without a guide for the color, every stat counts.
const guideCount = name => { const list = hiveColor() === "blue" && BLUE_STATS[name], is = s => `${s.kind[0]} ${s.name}${s.unit === "%" ? "%" : ""}`; return list ? BEEQUIPS[name].stats.map(s => list.includes(is(s))) : null; };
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
  // A bonus that counts can be missing from this one, so any number typed is enough to compare.
  const some = count.some((x, i) => x && !hidden(b, i)) && eq.stats.some((s, i) => b.stats[i] !== null && !given(s));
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
  return lines.length ? lines : [b.count.some((x, i) => x && !hidden(b, i)) ? "Type the first number to see the odds." : b.count.some(Boolean) ? "The bonus that counts here only comes from wax. Add the waxes it has, or tick another stat under Counts." : "Tick at least one stat under Counts."];
}
const advice = (b, r) => r.better <= 0.25 ? ["Keep it", "caustic"]
  : r.stars && b.stars < 4 && r.stars[5] >= 0.75 ? ["Save your wax for a better one", "other"]
  : r.better <= 0.5 ? ["Keep it, a reroll is a coin flip at best", "soft"] : ["Worth a Swirled Wax", "swirled"];
const WAX_NAMES = { soft: "Soft", hard: "Hard", swirled: "Swirled", caustic: "Caustic" };
const planned = new Map();
// The same counts as in Planters and Crafting.
const ownWax = k => haveOf(store.crafting, `${WAX_NAMES[k]} Wax`), setWax = (k, n) => setHave(store.crafting, `${WAX_NAMES[k]} Wax`, Math.min(9999, Math.max(0, n)));
// The most a stat can show once every free slot holds a wax that worked, with Caustic only when it is allowed.
const peak = (s, b, x) => limits(x, { ...b.wax, [s.risk ? "caustic" : "hard"]: b.wax[s.risk ? "caustic" : "hard"] + 5 - waxesOf(b) })[1];
const canWant = (b, x) => !given(x) && peak({ risk: true }, b, x) > limits(x, NO_WAX)[0];
// Goals out of reach with the free slots left.
const tooHigh = (s, b) => b.goal.map((g, i) => g !== null && g > peak(s, b, BEEQUIPS[b.name].stats[i]) + 1e-9);
function planFor(s, b) {
  const { eq, empty, wrong } = check(b);
  if (empty.length || Object.keys(wrong).length || b.goal.every(g => g === null) || tooHigh(s, b).includes(true)) return null;
  const stock = Object.fromEntries(Object.keys(WAX_NAMES).map(k => [k, k === "caustic" && !s.risk ? 0 : ownWax(k)])), key = JSON.stringify([b.name, b.stars, b.wax, b.stats, b.goal, stock]);
  if (!planned.has(key)) {
    if (planned.size > 100) planned.clear();
    const mine = b.stats.map((v, i) => given(eq.stats[i]) ? 1 : v ?? (eq.stats[i].start || 0));
    planned.set(key, makePlan(eq, mine, upgradesUsed(eq, mine), b.stars, b.wax, b.goal, stock));
  }
  return planned.get(key);
}
const BEEQUIP_VIEWS = [["odds", "Is it good?"], ["plan", "Wax plan"]];
const beequips = {
  id: "beequips", name: "Beequips", key: "bss-beequips",
  fresh: () => ({ v: 1, list: [], open: 0, next: 1, risk: false }),
  read(text) {
    const s = JSON.parse(text);
    if (s?.v !== 1 || !Array.isArray(s.list)) throw new Error("not beequip data");
    const list = s.list.filter(b => Object.hasOwn(BEEQUIPS, b?.name)).map((b, n) => {
      const stats = BEEQUIPS[b.name].stats, wax = Object.fromEntries(["soft", "hard", "caustic", "failed"].map(k => [k, Math.min(5, whole(b.wax?.[k]))]));
      return { id: n + 1, name: b.name, stars: Math.min(5, whole(b.stars)), wax: waxesOf({ wax }) > 5 ? { ...NO_WAX, failed: 0 } : wax,
        stats: stats.map((_, i) => Number.isFinite(b.stats?.[i]) ? b.stats[i] : null), count: stats.map((_, i) => b.count?.[i] !== false),
        goal: stats.map((_, i) => Number.isFinite(b.goal?.[i]) ? b.goal[i] : null) };
    });
    const at = s.list.filter(b => Object.hasOwn(BEEQUIPS, b?.name)).findIndex(b => b.id === s.open);
    return { v: 1, list, open: at + 1, next: list.length + 1, risk: s.risk === true };
  },
  badge: () => 0,
  view(s) {
    const b = s.list.find(x => x.id === s.open), r = b && verdict(b, true), c = b && check(b);
    const add = `<div class="egg"><select id="add" aria-label="Beequip to add"><option value="">Choose a beequip</option>${options(Object.keys(BEEQUIPS), "")}</select><button class="main" data-act="add">Add</button></div>`;
    const plan = b && viewOf("beequips", BEEQUIP_VIEWS) === "plan", say = r && (plan && this.headline(s, b) || advice(b, r));
    return `<section class="now"><div class="head"><div data-part="say" aria-live="polite"><h1>${!b ? "Is your beequip any good?" : r && !c.empty.length ? say[0] : `Fill in your ${b.name}`}</h1>
        <p class="sub">${!b ? "Add one with the numbers the game shows. You get its odds against a reroll and the best wax to use next." : r && !c.empty.length ? `${b.name}, ${b.stars} star${b.stars === 1 ? "" : "s"}. A Swirled Wax gives a better one ${per100(r.better)} time${per100(r.better) === "1" ? "" : "s"} in 100.`
          : Object.keys(c.wrong).length ? "A number does not fit these waxes." : c.empty.length ? `${c.empty.length} number${c.empty.length === 1 ? "" : "s"} to go.${r ? " The odds use the ones you filled in." : ""}` : hold(b, c)[0]}</p></div>${add}</div>
      ${s.list.length > 1 || (s.list.length && !b) ? `<ul class="chips mine" data-part="mine" aria-label="Your beequips">${s.list.map(x => { const v = verdict(x, false);
        return `<li><button data-act="open" data-id="${x.id}" aria-pressed="${x.id === s.open}">${x.name}<small>${x.stars} star${x.stars === 1 ? "" : "s"}, ${v ? `matches or beats ${per100(1 - v.better)} in 100` : "not filled in"}</small></button></li>`; }).join("")}</ul>` : ""}</section>
      ${b ? this.edit(s, b, c, r, plan) : ""}`;
  },
  // One table for both views, so the plan always starts from the numbers and waxes on the beequip.
  edit(s, b, c, r, plan) {
    const used = waxesOf(b), high = tooHigh(s, b);
    const wax = (k, text) => `<li><span class="what"><b>${text}</b></span><span class="count"><button data-act="wax" data-k="${k}" data-n="-1" aria-label="One ${text} less"${b.wax[k] ? "" : " disabled"}>−</button><span class="num">${b.wax[k]}</span><button data-act="wax" data-k="${k}" data-n="1" aria-label="One ${text} more"${used < 5 ? "" : " disabled"}>+</button></span></li>`;
    const row = (x, i) => {
      const id = `stat${i}`, bad = c.wrong[i], [low, top] = limits(x, b.wax), off = hidden(b, i), best = peak(s, b, x), want = plan && canWant(b, x), have = b.stats[i];
      if (off && !want) return "";
      const range = x.kind === "ability" ? "" : low === top ? fmt(x, low) : `${fmt(x, low)} to ${fmt(x, top)}`, isAbility = x.kind === "ability";
      const note = bad ? `Can only be ${range}` : !plan ? range : !want ? `Always ${range}` : best <= limits(x, NO_WAX)[0] && !(x.base) ? (used < 5 ? "Needs a Caustic Wax" : "No free slot left")
        : isAbility ? (have ? "It has it" : "") : `${high[i] ? "Stops at" : "Up to"} ${fmt(x, best)}${b.goal[i] !== null && !high[i] && have !== null && have >= b.goal[i] ? ", you have it" : ""}`;
      const yours = off ? `<span class="has sub">None</span>` : isAbility ? `<span class="has"><input type="checkbox" id="${id}" data-has="${i}"${have ? " checked" : ""}></span>`
        : `<input class="wide" type="number" step="any" id="${id}" data-stat="${i}" data-live="1" aria-describedby="${id}h"${bad ? ' aria-invalid="true"' : ""} placeholder="${always(x) ? "" : "None"}" value="${have ?? ""}">`;
      const right = !plan ? `<label class="use"><input type="checkbox" data-use="${i}" aria-label="Count ${x.name}${x.kind === "hive" ? ", hive bonus" : ""} in the odds"${b.count[i] ? " checked" : ""}></label>`
        : !want ? '<span class="has"></span>' : isAbility ? `<label class="has"><input type="checkbox" data-want="${i}" aria-label="I want ${x.name}"${b.goal[i] ? " checked" : ""}></label>`
        : `<input class="wide" type="number" step="any" data-goal="${i}" id="goal${i}" data-live="1" aria-label="${x.name} I want" aria-describedby="${id}h"${high[i] ? ' aria-invalid="true"' : ""} placeholder="Any" value="${b.goal[i] ?? ""}">`;
      return `<li class="${plan || b.count[i] ? "" : "off"}"><span class="what"><label for="${off ? `goal${i}` : id}"><b>${x.name}${x.unit === "%" ? "&nbsp;%" : ""}</b></label><small${bad || (plan && high[i]) ? ' class="keep"' : ""} id="${id}h" data-part="${id}h">${[STAT_KIND[x.kind], note].filter(Boolean).join(", ").replace(/, ([A-Z])/, (_, a) => ", " + a.toLowerCase())}</small></span>${yours}${right}</li>`;
    };
    const stats = c.eq.stats.some((_, i) => b.stats[i] !== null);
    return `<section class="judge"><div class="head"><div class="titled"><h2>${b.name}</h2><button class="link" data-act="drop" data-id="${b.id}" aria-label="Remove ${b.name}">Remove</button></div>${tabs("beequips", BEEQUIP_VIEWS, "Show")}</div><div class="split${plan ? " plan" : ""}"><div>
      <h3 class="when">Stars</h3><div class="seg" role="group" aria-label="Stars">${[0, 1, 2, 3, 4, 5].map(n => `<button data-act="stars" data-n="${n}" aria-pressed="${b.stars === n}">${n}</button>`).join("")}</div>
      <h3 class="when">Waxes on it, ${used} of 5</h3><ul class="panel rows waxes">${wax("soft", "Soft")}${wax("hard", "Hard that worked")}${wax("caustic", "Caustic")}${wax("failed", "Hard that failed")}</ul>
      <h3 class="when">Stats</h3><p class="sub tip">${plan ? "Type the lowest numbers you would be happy with. Leave a box empty if any number is fine." : "Type the numbers the game shows. Untick a stat you don't care about, and the odds ignore it."}</p>
      <div class="panel"><p class="cols" aria-hidden="true"><span>Yours</span><span>${plan ? "I want" : "Counts"}</span></p><ul class="rows stats">${c.eq.stats.map(row).join("")}</ul></div>
      ${!plan && guideCount(b.name)?.some((x, i) => x !== b.count[i]) ? '<p class="btns keepall"><button data-act="guide">Count what blue guides look for</button></p>' : ""}
      ${plan ? `${stats ? '<p class="btns keepall"><button data-act="keepall">Want at least what it has</button></p>' : ""}<h3 class="when">Waxes you own</h3><p class="sub tip">The same count as in Planters and Crafting.</p>
      <div class="owns">${Object.entries(WAX_NAMES).map(([k, name]) => `<label>${name}<input class="wide" type="number" min="0" max="9999" data-own="${k}" data-live="1" placeholder="0" value="${ownWax(k) || ""}"></label>`).join("")}</div>
      <div class="owned"><label><input type="checkbox" data-risk="1"${s.risk ? " checked" : ""}>Use Caustic, even if it destroys the beequip 75 times in 100</label></div>` : ""}</div>
      ${plan ? `<div class="stay" data-part="plan">${this.steps(s, b)}</div>` : `<div class="stay" data-part="odds">${r ? this.result(b, r, used) : `<div class="panel wait"><div>${hold(b, c).map(x => `<p>${x}</p>`).join("")}</div></div>`}</div>`}</div></section>`;
  },
  // The title of the plan view, so it never disagrees with the plan under it.
  headline(s, b) {
    const p = planFor(s, b);
    return p && [p.met ? "Stop here, it has all you want" : p.act ? `Use a ${WAX_NAMES[p.act]} Wax next` : Object.keys(WAX_NAMES).some(k => ownWax(k) && (k !== "caustic" || s.risk)) ? "Keep your waxes" : "Add the waxes you own"];
  },
  steps(s, b) {
    const p = planFor(s, b), c = check(b), high = tooHigh(s, b).indexOf(true), wait = text => `<div class="panel wait"><div><p>${text}</p></div></div>`;
    if (!p) {
      const x = c.eq.stats[high];
      return wait(c.empty.length || Object.keys(c.wrong).length ? "Fill in what it has first, under Yours."
        : high >= 0 ? `<b>${x.name}</b> ${x.kind === "ability" ? "cannot come from the waxes you allow" : `stops at ${fmt(x, peak(s, b, x))} with ${waxesOf(b) < 5 ? `the ${5 - waxesOf(b)} free wax slot${waxesOf(b) === 4 ? "" : "s"}` : "no free wax slot"}`}. ${!s.risk && c.eq.stats[high] && peak({ risk: true }, b, x) >= b.goal[high] ? "Allow Caustic or ask for less." : "Ask for less."}` : "Type at least one number you want.");
    }
    if (p.met) return `<h2>Stop here</h2><p class="sub">It already has everything you asked for.</p>`;
    const best = Math.max(...Object.values(p.more)), kinds = Object.keys(WAX_NAMES).filter(k => k !== "caustic" || s.risk);
    const first = k => p.options.find(o => o.act === k).chance;
    const more = !p.act && best < 0.005 ? "" : `<h2 class="next">Other ways</h2><p class="sub">Times in 100 you get there if you start with that wax, or if you owned one more of it.</p>
      <div class="panel"><p class="cols" aria-hidden="true"><span>Start with it</span><span>One more</span></p><ul class="rows ways">${kinds.map(k => `<li><span class="what"><b>${WAX_NAMES[k]}</b>${k === p.act ? "<small>The plan</small>" : ""}</span><span class="time"><span class="sr">Start with it </span>${first(k) === null ? "None" : per100(first(k))}</span><span class="time"><span class="sr">One more </span>${per100(Math.max(p.chance, p.more[k]))}</span></li>`).join("")}</ul></div>`;
    if (!p.act) return `<h2>${kinds.some(ownWax) ? "Keep your waxes" : "Add the waxes you own"}</h2><p class="sub">${kinds.some(ownWax) ? "They almost never get you there. Ask for less or collect more." : "The plan starts from what you have."}</p>${more}`;
    const did = { soft: [["soft", "I used it"]], swirled: [["swirled", "I used it"]], hard: [["hard", "It worked"], ["failed", "It failed"]], caustic: [["caustic", "It worked"], ["broke", "It broke"]] }[p.act];
    return `<h2>Use a ${WAX_NAMES[p.act]} Wax next</h2>
      <p class="odds"><span><b>${per100(p.chance)}</b> in 100 get there</span>${p.broken >= 0.005 ? `<span><b>${per100(p.broken)}</b> in 100 lose the beequip</span>` : ""}</p>
      <p class="btns did">${did.map(([k, text]) => `<button data-act="did" data-k="${k}">${text}</button>`).join("")}</p>
      <h2 class="next">If it keeps missing</h2><p class="sub">Stop as soon as you have your numbers. Type the new ones after each wax, because the plan can change.</p>
      <ol class="panel rows adds">${p.steps.map(x => `<li><span class="what"><b>${WAX_NAMES[x.act]}</b></span><span class="time">${x.times === 1 ? "once" : `up to ${x.times} times`}</span></li>`).join("")}</ol>${more}`;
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
        s.list.push({ id: s.next, name, stars: 3, wax: { ...NO_WAX, failed: 0 }, stats: stats.map(() => null), count: guideCount(name) || stats.map(() => true), goal: stats.map(() => null) });
        s.open = s.next++;
      });
      return;
    }
    if (d.act === "open") { change("", () => { s.open = +d.id; }); scrollTo(0, 0); }
    if (d.act === "drop") change(`${s.list.find(x => x.id === +d.id).name} removed.`, () => { s.list = s.list.filter(x => x.id !== +d.id); if (s.open === +d.id) s.open = 0; });
    if (!b) return;
    if (d.act === "guide") change("", () => { b.count = guideCount(b.name) || b.count; });
    if (d.act === "keepall") change("", () => { b.goal = b.goal.map((g, i) => g ?? (b.count[i] && canWant(b, BEEQUIPS[b.name].stats[i]) ? b.stats[i] : null)); });
    if (d.act === "did") {
      const own = d.k === "failed" ? "hard" : d.k === "broke" ? "caustic" : d.k;
      change(d.k === "broke" ? `${b.name} removed.` : d.k === "failed" ? "Hard Wax counted. The numbers stay the same." : `${WAX_NAMES[own]} Wax counted. Now type the new numbers.`, () => {
        setWax(own, ownWax(own) - 1);
        if (own === "hard" || own === "caustic") luck.wax(own, d.k === own);
        if (d.k === "broke") { s.list = s.list.filter(x => x !== b); s.open = 0; }
        else if (d.k !== "swirled") b.wax[d.k]++;
      });
    }
    if (d.act === "stars") change("", () => { b.stars = +d.n; });
    if (d.act === "wax") change("", () => { b.wax[d.k] = Math.max(0, b.wax[d.k] + (waxesOf(b) + +d.n > 5 ? 0 : +d.n)); });
  },
  input(s, el, change) {
    const b = s.list.find(x => x.id === s.open);
    if (b && el.dataset.stat) change("", () => { b.stats[+el.dataset.stat] = el.value === "" || !Number.isFinite(+el.value) ? null : +el.value; });
    if (b && el.dataset.goal) change("", () => { b.goal[+el.dataset.goal] = el.value === "" || !Number.isFinite(+el.value) ? null : +el.value; });
    if (b && el.dataset.want) change("", () => { b.goal[+el.dataset.want] = el.checked ? 1 : null; });
    if (el.dataset.own) change("", () => { setWax(el.dataset.own, whole(el.value)); });
    if (el.dataset.risk) change("", () => { s.risk = el.checked; });
    if (b && el.dataset.use) change("", () => { b.count[+el.dataset.use] = el.checked; });
    if (b && el.dataset.has) change("", () => { b.stats[+el.dataset.has] = el.checked ? 1 : null; });
  },
};
