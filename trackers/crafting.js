// Costs from each item's wiki page, read on 2026-12-27.
const GEAR = {
  "Hydroponic Planter": { "Honey": 75e10, "Magic Beans": 75, "Blue Extracts": 750, "Soft Wax": 500, "Caustic Wax": 25, "Turpentine": 1, note: "150 Bucko Bee quests" },
  "Heat-Treated Planter": { "Honey": 75e10, "Magic Beans": 75, "Red Extracts": 750, "Hard Wax": 150, "Swirled Wax": 25, "Turpentine": 1, note: "150 Riley Bee quests" },
  "Petal Planter": { "Honey": 5e12, "Magic Beans": 100, "Glitter": 100, "Soft Wax": 250, "Swirled Wax": 50, "Super Smoothies": 25 },
  "Planter Of Plenty": { "Honey": 1e14, "Magic Beans": 500, "Super Smoothies": 100, "Swirled Wax": 100, "Caustic Wax": 100, "Turpentine": 25 },
  "Gummy Boots": { "Honey": 1e11, "Glue": 500, "Glitter": 250, "Red Extracts": 250, "Blue Extracts": 250, "Motivating Vials": 1, "Satisfying Vials": 1 },
  "Coconut Belt": { "Honey": 75e11, "Coconuts": 500, "Tropical Drinks": 1500, "Purple Potions": 200, "Hard Wax": 200, "Turpentine": 3, "Refreshing Vials": 3 },
  "Tide Popper": { "Honey": 25e11, "Blue Extracts": 1500, "Stingers": 150, "Tropical Drinks": 150, "Swirled Wax": 75, "Super Smoothies": 50, "Comforting Vials": 3, note: "250 Bucko Bee quests" },
};
const costs = g => Object.entries(GEAR[g]).filter(([k]) => k !== "note");
const ITEMS = [...new Set(Object.keys(GEAR).flatMap(g => costs(g).map(c => c[0])))];
// Things people also save up, so they can be kept from being spent.
const EXTRAS = ["Tickets", "Royal Jellies", "Star Jellies", "Oils", "Enzymes", "Neonberries", "Bitterberries", "Gumdrops", "Field Dice", "Loaded Dice"];
const ALL_ITEMS = [...ITEMS, ...EXTRAS];
// These three live in the planter tracker, so both pages always show the same number.
const SHARED = { "Caustic Wax": "caustic", "Swirled Wax": "swirled", "Soft Wax": "soft" };
const haveOf = (s, item) => SHARED[item] ? store.planters.stock[SHARED[item]][0] : s.bag[item] || 0;
const setHave = (s, item, n) => { if (SHARED[item]) store.planters.stock[SHARED[item]][0] = n; else s.bag[item] = n; };
// What the goals and your own reserve take from an item, and what is left to use.
function spare(s, item) {
  const uses = s.goals.filter(g => GEAR[g][item]).map(g => [g, GEAR[g][item]]), keep = s.keep[item] || 0;
  const need = uses.reduce((x, u) => x + u[1], 0) + keep, have = haveOf(s, item);
  return { uses, keep, need, have, free: Math.max(0, have - need), lack: Math.max(0, need - have) };
}
const BAG_VIEWS = [["need", "For your goals"], ["spare", "Safe to spend"]];
const UNITS = [["Q", 1e15], ["T", 1e12], ["B", 1e9], ["M", 1e6]];
const short = n => { const u = UNITS.find(x => n >= x[1]); return u ? `${Math.floor(n / u[1] * 100) / 100}${u[0]}` : n.toLocaleString("en"); };
function parseAmount(text) {
  if (!String(text).trim()) return 0;
  const m = String(text).trim().replace(/,/g, "").match(/^(\d+(?:\.\d+)?)\s*([QTBMK]?)$/i);
  return m ? Math.min(1e18, Math.round(m[1] * ({ K: 1e3 }[m[2].toUpperCase()] || UNITS.find(u => u[0] === m[2].toUpperCase())?.[1] || 1))) : null;
}
const crafting = {
  id: "crafting", name: "Crafting", key: "bss-crafting",
  fresh: () => ({ v: 1, goals: ["Hydroponic Planter"], bag: {}, keep: {} }),
  read(text) {
    const s = JSON.parse(text);
    if (s?.v !== 1 || !Array.isArray(s.goals) || typeof s.bag !== "object" || !s.bag) throw new Error("not crafting data");
    return { v: 1, goals: [...new Set(s.goals.filter(g => Object.hasOwn(GEAR, g)))], bag: Object.fromEntries(ALL_ITEMS.filter(i => !SHARED[i] && s.bag[i]).map(i => [i, whole(s.bag[i])])),
      keep: Object.fromEntries(ALL_ITEMS.filter(i => s.keep?.[i]).map(i => [i, whole(s.keep[i])])) };
  },
  badge: () => 0,
  view(s) {
    const total = {};
    s.goals.forEach(g => costs(g).forEach(([i, n]) => { total[i] = (total[i] || 0) + n; }));
    const part = g => { const c = costs(g); return c.reduce((x, [i, n]) => x + Math.min(1, haveOf(s, i) / n), 0) / c.length; };
    const missing = g => costs(g).filter(([i, n]) => haveOf(s, i) < n), able = s.goals.find(g => !missing(g).length);
    const items = settle("items", s.goals.join(), Object.entries(total).sort((a, b) => (haveOf(s, a[0]) >= a[1]) - (haveOf(s, b[0]) >= b[1])), x => x[0]), short1 = items.filter(([i, n]) => haveOf(s, i) < n).length;
    const now = viewOf("bag", BAG_VIEWS), amount = (i, n) => i === "Honey" ? short(n) : n;
    const [rows, more] = pager("spare", s.goals.join(), settle("spare", s.goals.join(), ALL_ITEMS.map(i => [i, spare(s, i)]).sort((a, b) => !a[1].need - !b[1].need), x => x[0]), 12);
    const spareRow = ([i, x]) => `<li class="${x.free ? "enough" : ""}"><span class="what"><b>${i}</b><small>${x.uses.length ? x.uses.map(([g, n]) => `${short(n)} for ${g}`).join(", ") : "No goal needs it"}</small></span>
        <label>Have<input class="wide" type="text" inputmode="decimal" data-item="${i}" aria-label="${i} you have" value="${amount(i, x.have)}"></label><label>Keep extra<input class="wide" type="text" inputmode="decimal" data-hold="${i}" aria-label="${i} to keep on top of your goals" value="${amount(i, x.keep)}"></label>
        <span class="num">${x.lack ? `None<small>${short(x.lack)} short</small>` : x.have ? `${short(x.free)}<small>free to use</small>` : "None<small>You have 0</small>"}</span></li>`;
    return `<section class="now"><div class="head"><div><h1>${!s.goals.length ? "Pick something to craft" : able ? `You can craft the ${able}` : `${short1} item${short1 === 1 ? "" : "s"} still short`}</h1><p class="sub">Choose your goals. The list below adds them up.</p></div></div>
      <div class="chips">${Object.keys(GEAR).map(g => `<button class="tog" data-act="goal" data-id="${g}" aria-pressed="${s.goals.includes(g)}">${g}</button>`).join("")}</div></section>
    ${s.goals.length ? `<section class="making"><ul class="crafts">${s.goals.map(g => { const m = missing(g), p = part(g); return `<li class="craft ${m.length ? "growing" : "ready"}">
        <svg viewBox="-2 -2 324 284" role="img" aria-label="${Math.floor(p * 100)}% ready"><path class="edge" d="${HEX}" transform="translate(0 4)"/><path class="fill" d="${HEX}"/><path class="base" d="${HEX}"/>
          <path class="ring" d="${HEX}" pathLength="1"${p >= 1 ? "" : ` stroke-dasharray="1" stroke-dashoffset="${1 - p}"`}/><text x="160" y="166" text-anchor="middle">${Math.floor(p * 100)}%</text></svg>
        <div><h2>${g}</h2>${GEAR[g].note ? `<p class="sub">Also needs ${GEAR[g].note}.</p>` : ""}
          ${m.length && s.goals.length === 1 ? `<p class="miss">${m.length} of ${costs(g).length} items to go.</p>` : m.length ? `<p class="miss">${m.map(([i, n]) => `<span>${short(n - haveOf(s, i))} ${i}</span>`).join("")}</p>` : `<button class="main" data-act="craft" data-id="${g}">Crafted it</button>`}</div></li>`; }).join("")}</ul></section>
` : ""}
    <section><div class="head"><h2>What you have</h2>${tabs("bag", BAG_VIEWS, "Items")}</div><p class="sub tip">${now === "spare" ? "What is left after your goals. Use Keep extra for quests or anything else you save for." : "Honey takes short numbers, like 1.7T."}</p>
      ${now === "spare" ? `<ul class="panel rows spare" data-pages="spare">${rows.map(spareRow).join("")}</ul>${more}` : !s.goals.length ? '<p class="panel wait">Pick a goal above to see what it needs.</p>' : `<ul class="panel rows bag">${items.map(([i, n]) => { const h = haveOf(s, i), k = SHARED[i]; return `<li class="${h >= n ? "enough" : ""}"><span class="what"><b>${i}</b><small>${h >= n ? "Enough" : `${short(n - h)} more`}</small></span>
        <span class="meter ${k || "soft"}"><i style="transform:scaleX(${Math.min(1, h / n)})"></i></span>
        <span class="count"><input class="wide" type="text" inputmode="decimal" data-item="${i}" aria-label="${i} you have" value="${i === "Honey" ? short(h) : h}"><span class="of">of ${short(n)}</span></span></li>`; }).join("")}</ul>`}</section>`;
  },
  act(s, d, t, change) {
    if (d.act === "goal") change("", () => { s.goals = flip(s.goals, d.id); });
    if (d.act === "craft") change(`${d.id} crafted. Its items were taken off your list.`, () => {
      costs(d.id).forEach(([i, n]) => setHave(s, i, haveOf(s, i) - n));
      s.goals = s.goals.filter(g => g !== d.id);
    });
  },
  input(s, el, change) {
    const { item, hold } = el.dataset, n = (item || hold) && parseAmount(el.value);
    if (n === null) toast("Write a number like 1,500 or 1.7T.");
    if (item) change("", () => { if (n !== null && !(item === "Honey" && el.value === short(haveOf(s, item)))) setHave(s, item, n); });
    if (hold) change("", () => { if (n !== null && !(hold === "Honey" && el.value === short(s.keep[hold] || 0))) s.keep[hold] = n; });
  },
};
