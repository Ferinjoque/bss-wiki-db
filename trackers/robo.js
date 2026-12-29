// Robo Bear Challenge, the page. The advice comes from robo-advice.js.
const BOSS_ROUNDS = {
  5: ["25 Mechsquitos and 1.6M pollen of one color", "Bronze Cog Amulet"], 10: ["10 Cogmowers and 60M pollen of one color", "Silver Cog Amulet"],
  15: ["10 Mega Mechsquitos and 2B pollen of one color", "Gold Cog Amulet"], 20: ["20 Cogmowers and 60B pollen of one color", "Diamond Cog Amulet"],
  25: ["", "Supreme Cog Amulet"],
};
const RARITY = ["Common", "Rare", "Epic", "Legendary"];
const ROBO_VIEWS = [["best", "Best now"], ["0", "Common"], ["1", "Rare"], ["2", "Epic"], ["3", "Legendary"], ["mine", "My list"]];
const ROBO_HIVES = { blue: "Blue", red: "Red", white: "White" };
const ROBO_GOALS = { drives: ["Drives, stop at 14", 14], r20: ["Round 20", 20], r25: ["Round 25", 25] };
const ROBO_SHORT = { "": "Nothing", attack: "Attack", capacity: "Capacity", convert: "Converting", pollen: "Pollen" };
const percent = x => x > 0 && x < .01 ? "under 1%" : x < 1 && x > .99 ? "over 99%" : `${Math.round(x * 100)}%`;
const LIMITS = { round: [1, 25], cogs: [0, 9999], ups: [0, 50], bees: [0, 50], combos: [0, 20] };
const byName = new Map(UPGRADES.map(u => [u[0], u])), beeOf = new Map(ROBO_BEES.map(b => [b[0], b]));
const sortedUps = [...byName.keys()].sort(), sortedBees = [...beeOf.keys()].sort();
function questName(key) {
  if (!key) return "Not picked yet";
  if (key in QUEST_FIELDS) return key === "Pine Tree" ? "Pine Tree Forest" : key === "Pumpkin" || key === "Pineapple" ? `${key} Patch` : `${key} Field`;
  if (key === "convert") return "Convert at Hive";
  if (key === "pollen") return "Any pollen or honey";
  const text = key.split("+").map(x => x === "goo" ? "goo" : `${x} pollen`).join(" and ");
  return text[0].toUpperCase() + text.slice(1);
}
const questsFor = hive => ["", ...QUEST_ORDER[hive === "blue" ? "blue" : "red"]];
const roboRun = s => ({ ...s, last: Math.max(s.round, ROBO_GOALS[s.goal][1]) });
const offersOf = s => s.offers.map((o, slot) => ({ ...o, slot })).filter(o => o.name);
const picksIn = round => round === 1 ? 3 : 2;
const GAIN_NAMES = { pollen: "pollen for this quest", attack: "attack", capacity: "capacity", convert: "convert rate" };
const gainText = (g, quest) => Object.entries(GAIN_NAMES).map(([k, text]) => [Math.round((g[k] - 1) * 100), k === "pollen" && !quest ? "pollen" : text]).filter(([n]) => n).map(([n, text]) => `${n > 0 ? "+" : "−"}${Math.abs(n)}% ${text}`).join(", ");
const robo = {
  id: "robo", name: "Robo Bear", key: "bss-robo",
  fresh: () => ({ v: 1, round: 1, cogs: ROBO.cogs, ups: 0, bees: 0, combos: 0, hive: "blue", goal: "r20", quest: "", short: "", offers: [{}, {}, {}], choice: ["", "", ""], picked: 0, team: {}, have: {}, want: [] }),
  read(text) {
    const s = JSON.parse(text), one = (x, list, or) => typeof x === "string" && Object.hasOwn(list, x) ? x : or;
    if (s?.v !== 1 || !Array.isArray(s.want)) throw new Error("not Robo Bear data");
    const nums = Object.fromEntries(Object.entries(LIMITS).map(([k, [low, high]]) => [k, Math.min(high, Math.max(low, whole(s[k])))]));
    const count = (x, known, top) => Object.fromEntries(Object.entries(x || {}).filter(([k, n]) => known.has(k) && whole(n)).map(([k, n]) => [k, Math.min(top(k), whole(n))]));
    const hive = one(s.hive, ROBO_HIVES, "blue"), have = count(s.have, byName, k => byName.get(k)[2]);
    const offers = (Array.isArray(s.offers) ? s.offers : []).slice(0, 4).map(o => byName.has(o?.name) ? { name: o.name, ...(Number.isFinite(o.price) && { price: Math.min(999, whole(o.price)) }), ...(o.locked === true && { locked: true }) } : {});
    const choice = (Array.isArray(s.choice) ? s.choice : []).slice(0, 4).map(x => beeOf.has(x) ? x : "");
    return this.sized({ v: 1, ...nums, hive, goal: one(s.goal, ROBO_GOALS, "r20"), quest: questsFor(hive).includes(s.quest) ? s.quest : "", short: one(s.short, ROBO_SHORT, ""), offers, choice,
      picked: Math.min(3, whole(s.picked)), team: count(s.team, beeOf, () => 50), have, want: [...new Set(s.want.filter(x => byName.has(x)))] });
  },
  // FOV and beeBay each add one option.
  sized(s) {
    const fit = (list, n, empty) => { while (list.length < n) list.push(empty()); list.length = n; };
    fit(s.offers, 3 + ownedOf(s.have, "FOV"), () => ({})); fit(s.choice, 3 + ownedOf(s.have, "beeBay"), () => "");
    return s;
  },
  badge: () => 0,
  title(s, next) {
    const { pick, move, plan, cost } = next, name = pick?.name, why = pick && (pick.why[0] || gainText(pick.gains, s.quest)), first = why ? `${why}.` : "";
    if (!next.seen.length) return [`Round ${s.round} of ${ROBO.rounds}`, "Pick what the game offers you below, and this tells you what to do."];
    if (move === "buy") return [`Buy ${name}`, `${first} ${s.cogs - pick.price} cogs left after it.`.trim()];
    if (move === "lock") return [`Lock ${name}`, `You are ${pick.price - s.cogs} cogs short, and it is worth waiting a round for.`];
    if (move === "reroll") return [`Reroll for ${cost} cogs`, `Nothing here is worth it. A reroll shows something good you can pay for ${percent(plan[0].chance)} of the time.`];
    if (pick) return [`Save for ${name}`, `It is locked, and you need ${pick.price - s.cogs} more cogs.`];
    return ["Save your cogs", s.goal === "drives" ? "Nothing here pays itself back before you stop." : !plan.length ? "Nothing here is worth it, and a reroll leaves too little to buy anything good." : `Nothing here is worth it, and a reroll leaves you under ${SPARE} cogs.`];
  },
  view(s) {
    const run = roboRun(s), offers = offersOf(s), next = nextMove(ROBO, ROBO_BEES, UPGRADES, run, offers), { plan, cost } = next, odds = rarityOdds(ROBO, s.round);
    const boss = Object.keys(BOSS_ROUNDS).find(r => +r >= s.round), [task, prize] = BOSS_ROUNDS[boss], [h1, help] = this.title(s, next);
    const pickOne = (k, label, list, name) => `<label>${label}<select data-robo="${k}">${options(list, s[k], name)}</select></label>`;
    const row = (k, name, text, [low, high] = LIMITS[k]) => `<li class="tick"><span class="what"><b>${name}</b><small>${text}</small></span><span class="count">
      <button data-act="step" data-k="${k}" data-n="-1" aria-label="${name}, one less"${s[k] <= low ? " disabled" : ""}>−</button><input type="number" min="${low}" max="${high}" data-robo="${k}" aria-label="${name}" value="${s[k]}"><button data-act="step" data-k="${k}" data-n="1" aria-label="${name}, one more"${s[k] >= high ? " disabled" : ""}>+</button></span></li>`;
    const offer = (o, i) => {
      const x = next.seen.find(y => offers[y.at].slot === i), best = x && next.pick === x, g = x && gainText(x.gains, s.quest);
      return `<li${best ? ' class="best"' : ""}><div class="pick"><select data-offer="${i}" aria-label="Upgrade ${i + 1}"><option value="">Upgrade ${i + 1}</option>${options(sortedUps, o.name)}</select>
          ${x ? `<label class="cost"><input type="number" min="0" max="999" data-price="${i}" aria-label="Price of ${o.name}" value="${x.price}">cogs</label>` : ""}</div>
        ${x ? `<div class="grade"><span class="meter small"><i style="transform:scaleX(${x.points / 100})"></i></span><b>${x.points}</b></div><p class="sub">${[...x.why, g].filter(Boolean).join(". ") || byName.get(o.name)[3]}</p>
        <div class="btns"><button${best && next.move === "buy" ? ' class="main"' : ""} data-act="buy" data-i="${i}" aria-label="Buy ${o.name}"${x.price > s.cogs || x.owned >= byName.get(o.name)[2] ? " disabled" : ""}>Buy</button><button class="tog" data-act="lock" data-i="${i}" aria-label="${o.name} is locked" aria-pressed="${!!o.locked}">Locked</button></div>` : ""}</li>`;
    };
    return `<section class="now"><div class="head"><div data-part="say" aria-live="polite"><h1>${h1}</h1><p class="sub">${help}</p></div>
        <div class="btns"><button class="link" data-act="restart">New run</button>${s.round < ROBO.rounds ? '<button class="main" data-act="nextround">Next round</button>' : ""}</div></div>
      <div class="asks">${pickOne("hive", "Your hive", Object.keys(ROBO_HIVES), x => ROBO_HIVES[x])}${pickOne("goal", "Going for", Object.keys(ROBO_GOALS), x => ROBO_GOALS[x][0])}
        ${pickOne("quest", "Quest, easiest first", questsFor(s.hive), questName)}${pickOne("short", "Short on", Object.keys(ROBO_SHORT), x => ROBO_SHORT[x])}</div>
      <div class="split"><div><h2>Upgrades on offer</h2><ul class="panel rows offers adds">${s.offers.map(offer).join("")}</ul>
          <p class="btns reroll"><button${next.seen.length && next.move === "reroll" ? ' class="main"' : ""} data-act="reroll"${s.cogs < cost ? " disabled" : ""}>I rerolled, ${cost} cogs</button></p></div>
        <div><h2>Your run</h2><ul class="panel rows adds">
          ${row("round", "Round", +boss === s.round ? "Boss round" : `Next boss round is ${boss}`)}${row("cogs", "Cogs", "What you have now")}
          ${row("ups", "Upgrade rerolls", `This round. The next costs ${cost}`)}${row("bees", "Bee rerolls", `This round. The next costs ${rerollCost(ROBO, s.round, s.bees)}`)}
          ${row("combos", "Hive Combos", "Active ones, for Monetize and Multi-Core")}</ul>
          <p class="sub note">Round ${boss} ${task ? `asks for ${task}, and` : "is the last one. Finishing it"} gives the ${prize}.</p></div></div></section>
    ${this.crew(s)}
    <section><h2>If you keep rerolling</h2><p class="sub">Chance to have seen a good upgrade that you can still pay for. ${next.good} of the ${UPGRADES.length} score ${GOOD} or more right now.</p>
      ${plan.length ? `<ul class="panel tries adds">${plan.slice(0, 4).map(p => `<li><span class="what"><b>${p.n} reroll${p.n > 1 ? "s" : ""}</b><small>${p.spent} cogs, ${p.left} left</small></span><span class="meter soft"><i style="transform:scaleX(${p.chance})"></i></span><span class="num">${percent(p.chance)}</span></li>`).join("")}</ul>`
        : `<p class="panel wait adds">${next.slots ? "One more reroll would not leave enough cogs to buy a good one." : "Everything is locked, so a reroll shows nothing new."}</p>`}</section>
    ${this.shelf(s, run, odds)}
    <div class="more">${fold("roboscore", "How the score works", "Where the numbers come from", `<p class="sub">The score starts at the tier the upgrade has in <a href="https://docs.google.com/document/d/1eaFV5GEiEsdN4xgNJI1ZqmuU-SlwyL7LmMT4U_I9be0/edit" rel="noopener">The Official Blue RBC Guide</a> by riot003 and anthrox0, or in the <a href="https://docs.google.com/document/d/1q4RSp_-a4QUjnFqQBzvUk4VdVjoCKr9EB16ILv9DUYE/edit" rel="noopener">Proper RBC Guide</a> by riot003 for red and white hives. S is 80, A is 60, B is 40 and C is 20.</p>
      <p class="sub">It then moves with your quest, your bees, what you are short on and the cogs it gives or takes before you stop. How far each of those moves it is our own estimate. Bee picks for blue follow <a href="https://docs.google.com/document/d/18tFgoq3kG-6K5pSmmndsEH98uUcHLBKOMcvKwxJO5oc/edit" rel="noopener">Beating R20 as Blue Hive</a> by PineCheese.</p>
      <p class="sub">Prices, reroll costs and odds use the game's own formulas from the wiki. The percentages compare one more level with what you have. Critical hits and effects on a single source of pollen, like bubbles, are left out of them. A finished round gives 5,000 points and a cog gives 1, so the advice is about surviving the next round.</p>`)}</div>`;
  },
  crew(s) {
    const about = { round: s.round, hive: s.hive, short: s.short, team: s.team }, seen = s.choice.map(x => x && scoreBee(beeOf.get(x), about)), top = Math.max(...seen.map(x => x ? x.points : -1)), best = seen.findIndex(x => x && x.points === top);
    const total = Object.values(s.team).reduce((a, b) => a + b, 0), left = Math.max(0, picksIn(s.round) - s.picked), bought = Object.entries(s.have);
    const chip = (kind, name, n) => `<li><button data-act="less" data-k="${kind}" data-id="${name}" aria-label="Take off one ${name}">${name}${n > 1 ? ` ×${n}` : ""}<span aria-hidden="true">×</span></button></li>`;
    return `<section class="split"><div><h2>${best < 0 ? "Bees on offer" : `Take ${beeOf.get(s.choice[best])[0]} Bee`}</h2><p class="sub">${left ? `${left} to pick this round.` : "All picked for this round."} The guides say not to spend cogs on rerolling bees.</p>
        <ul class="panel rows offers adds">${s.choice.map((name, i) => `<li${i === best ? ' class="best"' : ""}><div class="pick"><select data-choice="${i}" aria-label="Bee ${i + 1}"><option value="">Bee ${i + 1}</option>${options(sortedBees, name)}</select>${name ? `<button${i === best ? ' class="main"' : ""} data-act="take" data-i="${i}" aria-label="Take ${name} Bee">Take</button>` : ""}</div>
          ${name ? `<p class="sub">${seen[i].why}</p>` : ""}</li>`).join("")}</ul></div>
      <div><h2>In this run</h2><p class="sub">Press one to take it off.</p><h3 class="when">Bees, ${total}</h3>${total ? `<ul class="chips own">${Object.entries(s.team).map(([x, n]) => chip("team", x, n)).join("")}</ul>` : '<p class="sub">None yet. Only bees you picked count, since the game locks the rest.</p>'}
        <h3 class="when">Upgrades, ${bought.reduce((a, [, n]) => a + n, 0)}</h3>${bought.length ? `<ul class="chips own">${bought.map(([x, n]) => chip("have", x, n)).join("")}</ul>` : '<p class="sub">None yet.</p>'}</div></section>`;
  },
  shelf(s, run, odds) {
    // Sorted as if nothing was ticked, so a row stays put when you tick it.
    const now = viewOf("robo", ROBO_VIEWS), rank = u => scoreUpgrade(ROBO, ROBO_BEES, u, { ...run, want: [] }).points;
    const all = UPGRADES.map(u => [u, scoreUpgrade(ROBO, ROBO_BEES, u, run), rank(u)]).sort((a, b) => b[2] - a[2]);
    const shown = all.filter(([u]) => now === "best" || (now === "mine" ? s.want.includes(u[0]) : u[1] === +now)), [items, more] = pager("robo", now, shown, 10);
    return `<section><div class="head"><h2>All upgrades</h2><p class="sub">${now === "best" ? "Best score first, for this round and quest." : now === "mine" ? "These always score 100." : `${percent(odds[now])} of offers this round.`}</p></div>
      <div class="filters">${tabs("robo", ROBO_VIEWS, "Upgrades")}</div>
      ${items.length ? `<ul class="panel rows shop" data-pages="robo">${items.map(([[name, r, cap, what], x]) => `<li><span class="what"><b>${name}</b><small>${what}</small></span>
        <span class="price">${x.points} points<small>${RARITY[r]}, ${x.owned >= cap ? "bought" : `${x.price} cogs`}${cap > 1 ? `, ${x.owned} of ${cap}` : ""}</small></span>
        <span class="btns"><button class="tog" data-act="wish" data-id="${name}" aria-label="I want ${name}" aria-pressed="${s.want.includes(name)}">I want it</button></span></li>`).join("")}</ul>${more}`
        : '<p class="panel wait">Your list is empty. Tick I want it next to an upgrade.</p>'}</section>`;
  },
  set(s, k, n) {
    const [low, high] = LIMITS[k], was = s.round;
    s[k] = Math.min(high, Math.max(low, n));
    if (k === "round" && s.round !== was) Object.assign(s, { ups: 0, bees: 0, picked: 0, quest: "", choice: s.choice.map(() => ""), offers: s.offers.map(o => o.locked ? o : {}) });
  },
  act(s, d, t, change) {
    if (d.act === "step") change("", () => {
      // A reroll is paid for, so pressing plus takes its cogs and minus gives them back.
      if (d.k === "ups" || d.k === "bees") s.cogs = Math.max(0, s.cogs - +d.n * rerollCost(ROBO, s.round, s[d.k] - (d.n < 0 ? 1 : 0)));
      this.set(s, d.k, s[d.k] + +d.n);
    });
    if (d.act === "reroll") change("Rerolled.", () => { s.cogs = Math.max(0, s.cogs - rerollCost(ROBO, s.round, s.ups)); s.ups++; s.offers = s.offers.map(o => o.locked ? o : {}); });
    if (d.act === "buy") {
      const o = s.offers[d.i], u = byName.get(o?.name), price = u && (o.price ?? priceNow(ROBO, s.round, u, ownedOf(s.have, o.name)));
      if (!u || price > s.cogs || ownedOf(s.have, o.name) >= u[2]) return;
      change(`Bought ${o.name}.`, () => { s.cogs -= price; s.have[o.name] = ownedOf(s.have, o.name) + 1; s.offers[d.i] = {}; this.sized(s); });
    }
    if (d.act === "lock") change("", () => { const o = s.offers[d.i]; if (o.locked) delete o.locked; else o.locked = true; });
    if (d.act === "take") change(`${s.choice[d.i]} Bee is in.`, () => { const x = s.choice[d.i]; s.team[x] = (s.team[x] || 0) + 1; s.picked = Math.min(3, s.picked + 1); s.choice = s.choice.map(() => ""); });
    if (d.act === "less") change(`${d.id} is off.`, () => { if (!--s[d.k][d.id]) delete s[d.k][d.id]; if (d.k === "team") s.picked = Math.max(0, s.picked - 1); this.sized(s); });
    if (d.act === "nextround") change(`Round ${s.round + 1}. Type your cogs again.`, () => this.set(s, "round", s.round + 1));
    if (d.act === "restart") change("New run. Your list stays.", () => Object.assign(s, { ...this.fresh(), want: s.want, hive: s.hive, goal: s.goal }));
    if (d.act === "wish") change("", () => { s.want = flip(s.want, d.id); });
  },
  input(s, el, change) {
    const { robo: k, offer, price, choice } = el.dataset;
    if (offer) change("", () => { s.offers[offer] = el.value ? { name: el.value } : {}; });
    else if (price) change("", () => { if (el.value === "") delete s.offers[price].price; else s.offers[price].price = Math.min(999, whole(el.value)); });
    else if (choice) change("", () => { s.choice[choice] = el.value; });
    else if (k in LIMITS) change("", () => this.set(s, k, whole(el.value)));
    else if (k) change("", () => { s[k] = el.value; if (k === "hive" && !questsFor(s.hive).includes(s.quest)) s.quest = ""; });
  },
};
