// Growth times, speed bonuses and drops come from the wiki's planter pages, read on 2026-12-27.
const H = 36e5, DAY = 24 * H;
const STARTER = ["Sunflower", "Dandelion", "Mushroom", "Blue Flower", "Clover"];
const PLANTERS = {
  "Plastic": { h: 2 },
  "Candy": { h: 4, fast: ["Strawberry", "Pineapple", "Coconut"], x: 1.25 },
  "Red Clay": { h: 6, fast: ["Mushroom", "Strawberry", "Rose", "Pepper"], x: 1.25 },
  "Blue Clay": { h: 6, fast: ["Blue Flower", "Bamboo", "Pine Tree"], x: 1.25 },
  "Tacky": { h: 8, fast: STARTER, x: 4 / 3 },
  "Pesticide": { h: 10, fast: ["Strawberry", "Spider", "Bamboo"], x: 10 / 7 },
};
const NECTAR = {
  "Dandelion": "Comforting", "Bamboo": "Comforting", "Pine Tree": "Comforting",
  "Mushroom": "Motivating", "Spider": "Motivating", "Stump": "Motivating", "Rose": "Motivating",
  "Sunflower": "Satisfying", "Pineapple": "Satisfying", "Pumpkin": "Satisfying",
  "Blue Flower": "Refreshing", "Strawberry": "Refreshing", "Coconut": "Refreshing",
  "Clover": "Invigorating", "Cactus": "Invigorating", "Mountain Top": "Invigorating", "Pepper": "Invigorating",
};
// How much each nectar matters for a hive color, from the order in Meta Bee's guides. Blue hives can go without the last one.
const NECTAR_FIRST = {
  blue: { Motivating: 10, Comforting: 10, Satisfying: 8, Refreshing: 6, Invigorating: 2 },
  red: { Invigorating: 10, Refreshing: 9, Satisfying: 8, Motivating: 7, Comforting: 3 },
  white: { Satisfying: 10, Motivating: 9, Refreshing: 7, Invigorating: 6, Comforting: 2 },
};
const hiveColor = () => typeof store === "undefined" ? "blue" : store.beesmas.hive;
// The wiki says 1 month on some pages and 36 days on others, so monthly drops wait the longer time.
const MONTH = 36;
const job = (planter, field, wax, drop, days, score) =>
  ({ id: planter + "|" + field, planter, field, wax, drop, days, score });
const JOBS = [
  job("Plastic", "Rose", "caustic", "1 Caustic Wax", MONTH, 102),
  job("Candy", "Mountain Top", "caustic", "1 Caustic Wax", MONTH, 102),
  job("Red Clay", "Clover", "caustic", "1 Caustic Wax", MONTH, 102),
  job("Blue Clay", "Clover", "caustic", "1 Caustic Wax", MONTH, 102),
  job("Tacky", "Bamboo", "caustic", "1 Caustic Wax", MONTH, 102),
  job("Red Clay", "Pine Tree", "swirled", "1 Swirled Wax", 7, 100),
  job("Plastic", "Coconut", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Candy", "Cactus", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Red Clay", "Sunflower", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Blue Clay", "Spider", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Tacky", "Pumpkin", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Pesticide", "Strawberry", "swirled", "1 Swirled Wax", MONTH, 100),
  job("Tacky", "Mountain Top", "other", "1 Loaded Dice", MONTH, 22),
];
// Used when nothing guaranteed is ready. Wax and extract come first and dice last. The first field of each list wins ties.
const FILLERS = [
  ["Pesticide", ["Bamboo", "Spider", "Strawberry"], "caustic", "Chance of Caustic Wax", 50],
  ["Red Clay", ["Mushroom", "Blue Flower", "Pumpkin", "Bamboo", "Clover"], "soft", "Soft Wax, Red Extract", 48],
  ["Tacky", ["Pineapple", "Sunflower", "Pumpkin", "Dandelion", "Bamboo"], "other", "Field Dice", 20],
  ["Blue Clay", ["Spider"], "other", "Micro-Converters", 38],
  ["Blue Clay", ["Blue Flower", "Strawberry", "Pine Tree"], "other", "Blue Extract", 46],
  ["Candy", ["Mushroom", "Stump", "Pineapple"], "other", "Gumdrops, Jelly Beans", 30],
  ["Plastic", ["Mushroom", "Pumpkin", "Pineapple"], "other", "Extra nectar", 20],
].flatMap(([p, fields, wax, drop, score]) => fields.map((f, i) => job(p, f, wax, drop, 0, score - i * .1)));

const fresh = () => ({
  v: 1, pace: "day", owned: Object.keys(PLANTERS), plots: [null, null, null], skip: [],
  wait: {}, used: {}, stock: { caustic: [0, 25], swirled: [0, 50], soft: [0, 500] },
});
const hours = (planter, field) => {
  const p = PLANTERS[planter];
  return p.fast?.includes(field) ? p.h / p.x : p.h;
};
const isReady = (s, j, t) => !j.days || (s.wait[j.id] || 0) <= t;
// What a planter would give right now. The guaranteed drop counts only when it is off cooldown.
const currentJob = (s, planter, field, t) =>
  [...JOBS, ...FILLERS].find(j => j.planter === planter && j.field === field && isReady(s, j, t))
  || job(planter, field, "other", NECTAR[field] + " nectar", 0, 0);

function rank(s, t, pace, taken) {
  const all = JOBS.filter(j => isReady(s, j, t));
  const listed = new Set(all.map(j => j.id));
  for (const f of FILLERS) if (!listed.has(f.id)) all.push(f);
  return all.filter(j => s.owned.includes(j.planter)
      && !taken.some(x => x.planter === j.planter || x.field === j.field))
    .map(j => {
      const h = hours(j.planter, j.field);
      const left = JOBS.filter(x => x.planter === j.planter && x.wax !== "other" && isReady(s, x, t)).length;
      const age = t - (s.used[j.field] ?? -Infinity);
      // A harvested field grows the next planter slower, so leave it alone for two days when possible.
      const tired = age < 2 * DAY ? 14 * (1 - age / (2 * DAY)) : 0;
      // A nectar runs for up to a day, so one that no harvest gave lately, and that no other plot is about to give, goes first.
      const nectar = NECTAR[j.field], same = f => NECTAR[f] === nectar, given = Math.max(-Infinity, ...Object.keys(s.used).filter(same).map(f => s.used[f]));
      const thirst = taken.some(x => same(x.field)) ? 0 : NECTAR_FIRST[hiveColor()][nectar] * Math.min(1, Math.max(0, t - given) / DAY);
      return { j, v: j.score + (pace === "night" ? h : -h) * 1.5 + left * 3 - tired + thirst };
    }).sort((a, b) => b.v - a.v).map(x => x.j);
}
function suggest(s, t, pace) {
  const taken = s.plots.filter(Boolean);
  return s.plots.map(p => {
    if (p) return null;
    const list = rank(s, t, pace, taken);
    const pick = list.find(j => !s.skip.includes(j.id)) || list[0] || null;
    if (pick) taken.push(pick);
    return pick;
  });
}
function plant(s, i, planter, field, t) {
  s.plots[i] = { planter, field, at: t, ready: t + hours(planter, field) * H };
  s.skip = [];
}
// got: "yes" the guaranteed item dropped, "no" it did not, "lucky" a chance of wax paid off,
// "early" the planter was not fully grown.
function harvest(s, i, got, t) {
  const p = s.plots[i], j = currentJob(s, p.planter, p.field, t);
  s.plots[i] = null;
  s.used[p.field] = t;
  if (got === "early") return;
  if (p.planter === "Red Clay") s.stock.soft[0] += 2;
  if (got === "lucky" && s.stock[j.wax]) s.stock[j.wax][0] += 1;
  if (j.days) {
    s.wait[j.id] = t + (got === "yes" ? j.days : Math.min(7, j.days)) * DAY;
    if (got === "yes" && s.stock[j.wax]) s.stock[j.wax][0] += 1;
  }
}
// What to plant now, then two rounds a day, short ones at 10:00 and long ones at 22:00.
function forecast(state, t, days = 7) {
  const s = structuredClone(state), out = [];
  s.skip = [];
  s.plots.forEach((p, i) => { if (p) harvest(s, i, "yes", Math.max(t, p.ready)); });
  let busy = Math.max(t, ...state.plots.map(p => p ? p.ready : 0));
  if (state.plots.includes(null)) {
    const picks = suggest(state, t, state.pace).filter(Boolean);
    for (const j of picks) {
      plant(s, 0, j.planter, j.field, t);
      busy = Math.max(busy, s.plots[0].ready);
      harvest(s, 0, "yes", s.plots[0].ready);
    }
    if (picks.length) out.push({ at: t, pace: "now", picks });
  }
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  for (let n = 0; n < days * 2 + 2 && out.length < days * 2; n++) {
    const at = new Date(d); at.setDate(at.getDate() + (n >> 1)); at.setHours(n % 2 ? 22 : 10);
    if (+at < busy) continue;
    const pace = n % 2 ? "night" : "day", picks = suggest(s, +at, pace).filter(Boolean);
    picks.forEach((j, i) => { plant(s, i, j.planter, j.field, +at); });
    picks.forEach((j, i) => { busy = Math.max(busy, s.plots[i].ready); harvest(s, i, "yes", s.plots[i].ready); });
    out.push({ at: +at, pace, picks });
  }
  return out;
}
function readBackup(text) {
  const s = JSON.parse(text), base = fresh();
  const time = v => Number.isFinite(v), dates = o => o && typeof o === "object" && Object.values(o).every(time);
  const ok = s?.v === 1 && Array.isArray(s.plots) && s.plots.length === 3
    && s.plots.every(p => p === null || (Object.hasOwn(PLANTERS, p.planter) && Object.hasOwn(NECTAR, p.field) && time(p.at) && time(p.ready)))
    && dates(s.wait) && dates(s.used) && Array.isArray(s.owned) && s.owned.every(p => Object.hasOwn(PLANTERS, p))
    && Object.keys(base.stock).every(k => s.stock?.[k]?.length === 2 && s.stock[k].every(time));
  if (!ok) throw new Error("not a planter backup");
  return { ...base, plots: s.plots, wait: s.wait, used: s.used, owned: s.owned, stock: s.stock, pace: s.pace === "night" ? "night" : "day" };
}

const GOALS = [["caustic", "Caustic Wax", "Hydroponic"], ["swirled", "Swirled Wax", "Petal"], ["soft", "Soft Wax", "Hydroponic"]];

function headline(s, t) {
  const ready = s.plots.filter(p => p && t >= p.ready), empty = s.plots.filter(p => !p).length;
  if (ready.length) return [ready.length === 1 ? `Harvest ${fullName(ready[0].field)}` : `${ready.length} planters are ready`, "Harvest in the game, then press what you got."];
  if (empty) return [["", "Plant one more", "Plant these two", "Plant these three"][empty], `Place ${empty === 1 ? "it" : "them"} in the game, then press Planted.`];
  const next = Math.min(...s.plots.map(p => p.ready));
  return ["All growing", `The next one is ready around ${clock(next)}.`];
}
function plotView(s, p, i, pick, t, fresh) {
  if (!p && !pick) return `<li class="plot"><div class="cell">${cell(i, null, null, null)}</div><h2>No planter left</h2><p class="sub">Turn on more under My planters.</p></li>`;
  const j = p ? currentJob(s, p.planter, p.field, t) : pick, part = p ? Math.min(1, (t - p.at) / (p.ready - p.at || 1)) : null;
  const done = part >= 1, state = !p ? "empty" : done ? "ready" : "growing";
  const btn = (act, text, cls = "") => `<button class="${cls}" data-act="${act}" data-i="${i}">${text}</button>`;
  const item = j.drop.replace(/^1 |^Chance of /, "");
  const maybe = j.drop.startsWith("Chance");
  let line, acts;
  if (!p) {
    line = `<p class="sub">${pick.planter} Planter, about ${about(hours(pick.planter, pick.field))}, ${NECTAR[pick.field]} Nectar</p>`;
    acts = `<button class="main" data-act="plant" data-i="${i}" data-id="${pick.id}">Planted</button>
      <div class="pair"><button class="link" data-act="skip" data-id="${pick.id}">Suggest another</button><button class="link" data-act="choose" data-i="${i}" aria-expanded="${choosing === i}">Choose myself</button></div>
      ${choosing === i ? `<div class="pick"><select aria-label="Planter" id="sp">${options(s.owned.filter(x => !s.plots.some(q => q?.planter === x)), chosen.sp || pick.planter, x => x + " Planter")}</select>
      <select aria-label="Field" id="sf">${options(Object.keys(NECTAR).filter(x => !s.plots.some(q => q?.field === x)), chosen.sf || pick.field, fullName)}</select>${btn("custom", "Planted this one")}</div>` : ""}`;
  } else if (!done) {
    line = `<p class="big" data-left="${p.ready}">${span(p.ready - t)}</p><p class="sub">${p.planter} Planter, ready around ${clock(p.ready)}</p>`;
    acts = `<div class="pair">${btn("grown", "It's ready now", "link")}${btn("early", "Picked up early", "link")}</div><button class="link" data-act="nudge" data-i="${i}" aria-expanded="${nudging === i}">Remind me</button>
      ${nudging === i ? `<div class="pick"><p class="btns middle">${remindButtons(`${fullName(p.field)} planter is ready`, p.ready)}</p><p class="sub">${REMIND_HELP}</p></div>` : ""}`;
  } else {
    line = `<p class="sub">${p.planter} Planter, fully grown</p>`;
    acts = j.days ? btn("yes", `Got the ${item}`, "main") + btn("no", `No ${item} this time`)
      : btn("yes", "Harvested", "main") + (maybe ? btn("lucky", `Harvested and got ${item}`) : "");
  }
  return `<li class="plot ${state} ${j.wax}${fresh ? " fresh" : ""}"><div class="cell">${cell(i, p?.planter ?? pick.planter, p?.field ?? pick.field, part, j.wax)}</div>
    <h2>${fullName(p?.field ?? pick.field)}</h2>${line}
    <span class="drop">${wax(j.wax, 22, maybe)}${j.drop}</span><div class="acts">${acts}</div></li>`;
}
function weekView(s, t) {
  const byDay = groupBy(forecast(s, t), r => new Date(r.at).toDateString());
  return [...byDay].slice(0, 7).map(([key, rounds]) => {
    const name = key === new Date(t).toDateString() ? "Today" : new Date(key).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
    return `<li><h3>${name}</h3>${rounds.map(r => `<div><p class="when">${{ now: "Now", day: "Daytime", night: "Overnight" }[r.pace]}</p><ul>${r.picks.map(j =>
      `<li class="item">${pot(j.planter, 26)}<span><b>${j.field}</b><small>${j.planter}</small></span><span title="${j.drop}">${wax(j.wax, 20, j.drop.startsWith("Chance"))}<span class="sr">${j.drop}</span></span></li>`).join("")}</ul></div>`).join("")}</li>`;
  }).join("");
}
function spotsView(s, t) {
  const spot = j => {
    const growing = s.plots.some(p => p && p.planter === j.planter && p.field === j.field), ready = isReady(s, j, t);
    const text = growing ? "Planted" : ready ? "Ready" : `Back ${until(s.wait[j.id] - t)}`;
    return `<button class="spot ${j.wax}${ready ? "" : " wait"}" data-act="spot" data-id="${j.id}"${growing ? " disabled" : ""}>${j.field}<small>${text}</small></button>`;
  };
  return Object.keys(PLANTERS).filter(p => s.owned.includes(p)).map(p => `<tr><th scope="row"><span>${pot(p, 34)}${p}</span></th>${[["caustic", "Caustic Wax"], ["swirled", "Swirled Wax"], ["other", "Loaded Dice"]].map(([k, name]) =>
    `<td data-label="${name}"><div class="spots">${JOBS.filter(j => j.planter === p && j.wax === k).map(spot).join("")}</div></td>`).join("")}</tr>`).join("");
}
let choosing = null, nudging = null, planted = [], chosen = {};

const PLANTER_VIEWS = [["week", "Week"], ["drops", "Monthly drops"], ["own", "My planters"]];
const planters = {
  id: "planters", name: "Planters", key: "bss-planters", fresh, read: readBackup,
  leave() { choosing = null; nudging = null; chosen = {}; },
  badge: (s, t) => s.plots.filter(p => p && t >= p.ready).length,
  view(s, t) {
    const [title, help] = headline(s, t), picks = suggest(s, t, s.pace), now = viewOf("planters", PLANTER_VIEWS), just = planted; planted = [];
    const seg = (v, text) => `<button data-act="pace" data-v="${v}" aria-pressed="${s.pace === v}">${text}</button>`;
    return `<section class="now"><div class="head"><div><h1>${title}</h1><p class="sub">${help}</p></div>
        ${s.plots.every(Boolean) ? "" : `<div class="back" role="group" aria-label="When you will be back"><span>I'll be back</span><div class="seg">${seg("day", "In a few hours")}${seg("night", "Tomorrow")}</div></div>`}</div>
      <ol class="plots">${s.plots.map((p, i) => plotView(s, p, i, picks[i], t, just.includes(i))).join("")}</ol></section>
    <section><div class="head"><h2>Wax goals</h2></div><div class="goals">${GOALS.map(([k, name, use]) => {
      const [have, goal] = s.stock[k];
      return `<div class="goal ${k}">${wax(k, 40)}<div><b>${name}</b><br><span class="sub">${goal} for ${use}</span></div>
        <div class="count"><button data-act="less" data-k="${k}" aria-label="One less ${name}">−</button><input type="number" min="0" data-stock="${k}" aria-label="${name} you have" value="${have}"><button data-act="more" data-k="${k}" aria-label="One more ${name}">+</button></div>
        <div class="meter"><i style="transform:scaleX(${Math.min(1, have / goal)})"></i></div></div>`; }).join("")}</div></section>
    <section><div class="head">${tabs("planters", PLANTER_VIEWS, "Show")}<p class="sub">${{ week: "What to plant if you harvest on time.", drops: "Each spot gives its drop once a month. Press one you already collected.", own: "The plan only uses the ones you tick. It rotates nectars in the order for your hive color, which you set in Beesmas." }[now]}</p></div>
      ${now === "week" ? `<ol class="week" tabindex="0" aria-label="Your week">${weekView(s, t)}</ol>` : now === "drops" ? `<div class="scroll"><table><thead><tr><th>Planter</th><th><span>${wax("caustic", 22)}Caustic Wax</span></th><th><span>${wax("swirled", 22)}Swirled Wax</span></th><th><span>${wax("other", 22)}Loaded Dice</span></th></tr></thead><tbody>${spotsView(s, t)}</tbody></table></div>` : `<div class="owned">${Object.keys(PLANTERS).map(p =>
        `<label><input type="checkbox" data-own="${p}"${s.owned.includes(p) ? " checked" : ""}>${pot(p, 28)}${p}</label>`).join("")}</div>`}</section>`;
  },
  act(s, d, t, change) {
    const i = +d.i, p = s.plots[i], j = JOBS.find(x => x.id === d.id), name = f => fullName(f);
    const count = got => luck.harvest(p.planter, currentJob(s, p.planter, p.field, t).drop === "Chance of Caustic Wax", got === "lucky");
    const put = (planter, f) => change(`${planter} planted in ${name(f)}.`, () => { plant(s, i, planter, f, t); planted = [i]; choosing = null; chosen = {}; });
    ({
      pace: () => change("", () => { s.pace = d.v; s.skip = []; }),
      skip: () => change("", () => { s.skip.push(d.id); choosing = null; }),
      choose: () => { chosen = {}; choosing = choosing === i ? null : i; change("", () => {}); },
      nudge: () => { nudging = nudging === i ? null : i; change("", () => {}); },
      plant: () => put(...d.id.split("|")),
      custom: () => { const a = document.getElementById("sp").value, f = document.getElementById("sf").value; if (a && f) put(a, f); },
      grown: () => change(`${name(p.field)} is ready.`, () => { p.ready = t; }),
      early: () => change(`Removed from ${name(p.field)}.`, () => harvest(s, i, "early", t)),
      yes: () => change(`${name(p.field)} harvested.`, () => { count("yes"); harvest(s, i, "yes", t); }),
      lucky: () => change(`${name(p.field)} harvested, wax added.`, () => { count("lucky"); harvest(s, i, "lucky", t); }),
      no: () => change(`${name(p.field)} will come up again in 7 days.`, () => { count("no"); harvest(s, i, "no", t); }),
      less: () => change("", () => { s.stock[d.k][0] = Math.max(0, s.stock[d.k][0] - 1); }),
      more: () => change("", () => { s.stock[d.k][0]++; }),
      spot: () => isReady(s, j, t)
        ? change(`${j.planter} in ${name(j.field)} is back in ${j.days} days.`, () => { s.wait[j.id] = t + j.days * DAY; })
        : change(`${j.planter} in ${name(j.field)} is ready.`, () => { delete s.wait[j.id]; }),
    })[d.act]?.();
  },
  input(s, el, change) {
    const { stock, own } = el.dataset;
    if (el.id === "sp" || el.id === "sf") chosen[el.id] = el.value;
    if (stock) change("", () => { s.stock[stock][0] = Math.max(0, Math.floor(+el.value) || 0); });
    if (own) change("", () => { s.owned = Object.keys(PLANTERS).filter(p => p === own ? el.checked : s.owned.includes(p)); });
  },
};
