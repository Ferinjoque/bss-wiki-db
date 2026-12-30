// What to buy, reroll and pick in the Robo Bear Challenge.
// The prices and odds are the ones in the wiki's Module:Robo Bear Challenge, taken from the game.
const roundPart = (rules, round) => (round - 1) / (rules.rounds - 1);
// Bees and upgrades cost the same to reroll. done is how many times it was rerolled this round.
const rerollCost = (rules, round, done) => { const base = 4 + 8 * roundPart(rules, round); return Math.floor(base + base * .5 * done + .5); };
const rarityOdds = (rules, round) => {
  const w = rules.first.map((x, i) => x + (rules.last[i] - x) * roundPart(rules, round)), all = w.reduce((a, b) => a + b);
  return w.map(x => x / all);
};
const priceOf = (rules, round, rarity) => rules.price[rarity].map(x => Math.round(x * (1 + rules.rise * roundPart(rules, round))));
// The price climbs with the level. The wiki does not say what an upgrade with one level costs, so that one uses the top price.
const priceNow = (rules, round, [, rarity, cap], owned) => {
  const [low, high] = rules.price[rarity];
  return Math.round((low + (high - low) * (cap > 1 ? Math.min(owned, cap - 1) / (cap - 1) : 1)) * (1 + rules.rise * roundPart(rules, round)));
};
const ownedOf = (have, name) => have[name] || 0;
// Upgrades that can still come up. Every one of a rarity is as likely as the others.
const openOnes = (list, have) => list.filter(u => ownedOf(have, u[0]) < u[2]);
const oneOdds = (rules, list, round, rarity) => rarityOdds(rules, round)[rarity] / list.filter(u => u[1] === rarity).length;

// What each further reroll does for you. An upgrade counts only while enough cogs are left to buy it.
function rerollPlan(rules, list, { round, cogs, done, slots, want, have = {} }) {
  const open = openOnes(list, have), mine = open.filter(u => want.includes(u[0])), out = [];
  for (let n = 1, spent = 0, miss = 1; n <= 6; n++) {
    spent += rerollCost(rules, round, done + n - 1);
    const p = mine.filter(u => priceNow(rules, round, u, ownedOf(have, u[0])) <= cogs - spent).reduce((x, u) => x + oneOdds(rules, open, round, u[1]), 0);
    if (!p || !slots) break;
    miss *= (1 - p) ** slots;
    out.push({ n, spent, left: cogs - spent, chance: 1 - miss });
  }
  return out;
}

const COLORS = ["blue", "red", "white"];
// Main color of each field a quest can ask for. Clover, Cactus and Mountain Top are mixed.
const QUEST_FIELDS = { "Sunflower": "white", "Dandelion": "white", "Blue Flower": "blue", "Mushroom": "red", "Spider": "white", "Cactus": "", "Pumpkin": "white",
  "Mountain Top": "", "Clover": "", "Strawberry": "red", "Bamboo": "blue", "Pineapple": "white", "Pine Tree": "blue", "Rose": "red" };
// Easiest first, in the order of the quest lists in the guides. A quest has one to three of these, written with a + between them.
// r20 is the list in Beating R20 as Blue Hive, blue the one for round 25 in The Official Blue RBC Guide.
const QUEST_ORDER = {
  r20: ["blue", "pollen", "honey", "Blue Flower", "Bamboo", "Pine Tree", "Cactus", "Mountain Top", "goo", "Sunflower", "Dandelion", "white", "Clover", "Pumpkin", "Pineapple", "Spider", "Mushroom", "Strawberry", "Rose", "red", "convert"],
  blue: ["blue", "pollen", "honey", "goo", "Blue Flower", "Bamboo", "Sunflower", "Dandelion", "white", "Spider", "Cactus", "Pumpkin", "Mountain Top", "Clover", "Mushroom", "Pineapple", "Strawberry", "Rose", "Pine Tree", "red", "convert"],
  red: ["red", "pollen", "honey", "Mushroom", "Strawberry", "Rose", "goo", "Sunflower", "Dandelion", "white", "Spider", "Cactus", "Pumpkin", "Mountain Top", "Clover", "Blue Flower", "Pineapple", "Bamboo", "Pine Tree", "blue", "convert"],
};
const MAX_TASKS = 3, ANY = ["pollen", "honey", "goo"];
const tasksOf = key => key ? key.split("+") : [];
const colorOf = task => QUEST_FIELDS[task] ?? (COLORS.includes(task) ? task : "");
function questOf(key) {
  const tasks = tasksOf(key), gather = tasks.filter(x => x !== "convert");
  // The part of the pollen tasks that a test is true for.
  const share = test => gather.length ? gather.filter(test).length / gather.length : 0;
  return { tasks, share, colors: [...new Set(tasks.map(colorOf).filter(Boolean))], convert: tasks.includes("convert") };
}

// How hard a quest is. Its hardest task decides, and the others add a little. Beating R20 as Blue Hive puts converting
// far up when it comes alone or with blue pollen, lower with white pollen and last with red pollen.
function questRank(key, hive, round, goal, have = {}) {
  const blue = hive === "blue", near = blue && goal !== "r25", order = QUEST_ORDER[near ? "r20" : blue ? "blue" : "red"], { tasks, colors } = questOf(key), at = x => order.indexOf(x);
  const convert = !blue || colors.includes("red") ? order.length : colors.includes("white") || round > 20 ? at("Mushroom") - .5 : round >= 16 ? at(near ? "goo" : "Sunflower") - .5 : at("white") - .5;
  const place = x => x === "convert" ? convert : near && x === "goo" && round <= 14 && !colors.some(c => c !== "blue") ? -1 : near && x === "Clover" && have["Pseudo-RNG"] ? at("Cactus") - .5 : at(x);
  const ranks = tasks.map(place), top = Math.max(...ranks);
  return top + (ranks.reduce((a, b) => a + b, 0) - top) * .1;
}

// Which of the two quests to take. The guides say to go for cogs while rounds are easy, without red ones from round 10 on for blue,
// and to keep the reroll for a late round where both are bad. Blue also uses it on round 20 to get a blue quest.
// The first round to spend the quest reroll in. A run to 25 saves it for round 21, and a drive run has nothing later to save it for.
const rerollFrom = (hive, goal) => hive !== "blue" || goal === "drives" ? 11 : goal === "r25" ? 21 : 16;
function pickQuest({ asks, round, hive, goal, have = {} }, rerolls) {
  if (!asks.every(a => a.key)) return null;
  const [a, b] = asks, off = hive === "blue" ? "red" : "blue", rank = x => questRank(x.key, hive, round, goal, have);
  // Converting next to pollen of another color takes two trips' worth of time, so cogs never decide for it.
  const slow = x => { const q = questOf(x.key); return q.convert && q.colors.some(c => c !== hive); };
  // Homepage makes Mushroom Field the one red task a blue hive can still do late.
  const hard = x => colorOf(x) === off && !(x === "Mushroom" && ownedOf(have, "Homepage") >= 3);
  const bad = x => { const q = questOf(x.key); return slow(x) || (hive === "blue" ? q.tasks.some(hard) || (q.convert && round > 20) : q.convert); };
  const easy = rank(a) <= rank(b) ? 0 : 1, rich = a.pays >= 0 && b.pays >= 0 && a.pays !== b.pays ? +(b.pays > a.pays) : -1;
  const from = rerollFrom(hive, goal);
  if (rerolls && hive === "blue" && goal !== "r25" && round === 20 && !asks.some(x => questOf(x.key).colors.includes("blue"))) return { move: "reroll", at: easy, why: "Neither one is blue, and this is the round to save your reroll for." };
  if (rerolls && round >= from && asks.every(bad)) return { move: "reroll", at: easy, why: "Both are hard for your hive this late in the run." };
  if (tasksOf(a.key).sort().join() === tasksOf(b.key).sort().join()) return { move: "take", at: Math.max(0, rich), why: "Both ask for the same." };
  if (rich >= 0 && round < 15 && round !== 10) {
    if (!slow(asks[rich]) && (round < 10 || !bad(asks[rich]))) return { move: "take", at: rich, why: `It pays ${Math.abs(a.pays - b.pays)} more cogs, and this round is still easy.` };
    if (slow(asks[rich]) && rich !== easy) return { move: "take", at: easy, why: "The other one pays more, but converting on top of its pollen takes too long." };
  }
  return { move: "take", at: easy, why: "It is the easier one for your hive." };
}

const partsOf = text => text.split(/[,.] (?=[x+-])/).map(x => /^(x|\+|-)([\d.,]+)(%?) (.+)$/.exec(x)).filter(Boolean).map(([, sign, n, unit, what]) => ({ times: sign === "x", n: (sign === "-" ? -1 : 1) * n.replace(/,/g, ""), unit, what }));
const cogsOf = ([name, , , text], combos) => {
  const m = /([+-]\d+) Cogs? Per Round/i.exec(text);
  return m ? +m[1] * (name === "Monetize" ? combos : 1) : 0;
};
// How much the next level multiplies one effect. The wiki gives the first level and the last, and the ones between are taken as even steps.
function stepUp(part, last, cap, owned) {
  const at = n => !n ? 1 : cap < 2 || !last ? part.n : part.n + (last.n - part.n) * (n - 1) / (cap - 1);
  return at(owned + 1) / at(owned);
}
// Times each stat is multiplied by one more level, for this quest and these bees. Effects on one source of pollen are left out,
// because how much of your pollen comes from it is not known.
function gains(u, { owned, quest, team, hive, combos }) {
  const [name, , cap, text, top] = u, q = questOf(quest), out = { pollen: 1, attack: 1, capacity: 1, convert: 1 }, tops = partsOf(top);
  if (name === "Multi-Core") return { ...out, pollen: 1.04 ** combos, capacity: 1.04 ** combos };
  const share = color => team.length ? team.filter(x => x === color).length / team.length : color === hive ? 1 : 0;
  const mix = (m, part) => 1 + (m - 1) * part;
  let field = 1;
  partsOf(text).filter(p => p.times).forEach(p => {
    const m = stepUp(p, tops.find(x => x.what === p.what), cap, owned), what = p.what.toLowerCase(), color = COLORS.find(c => what.startsWith(c + " ")) || (what.startsWith("colorless") ? "white" : "");
    const place = Object.keys(QUEST_FIELDS).find(f => what.startsWith(f.toLowerCase()));
    if (what === "pollen") out.pollen *= m;
    else if (what === "goo") out.pollen *= mix(m, q.share(x => x === "goo"));
    else if (what === `${color} pollen`) out.pollen *= mix(m, q.share(x => colorOf(x) === color));
    // The field buffs of one upgrade never add up, since you stand in one field at a time.
    else if (place && /pollen$/.test(what)) field = Math.max(field, mix(m, q.share(x => x === place || ANY.includes(x) || x === QUEST_FIELDS[place])));
    else if (what === "capacity") out.capacity *= m;
    else if (what === `${color} field capacity`) out.capacity *= mix(m, q.share(x => ANY.includes(x) || colorOf(x) === color));
    else if (what === "bee attack" || what === "attack") out.attack *= m;
    else if (what === `${color} bee attack`) out.attack *= mix(m, share(color));
    else if (what === "convert rate" || (q.convert && what === "convert rate at hive")) out.convert *= m;
    else if (what === `${color} bee convert rate`) out.convert *= mix(m, share(color));
  });
  out.pollen *= field;
  return out;
}

// Upgrades that do nothing without a kind of token or bee.
const NEEDS = { "APM": [/Focus|Target Practice/, "Focus"], "Blue Screen": [/Blue Boost/, "Blue Boost"], "Demarcate": [/Mark/, "Marks"], "Proxy": [/Haste/, "Haste"], "Furnace": [/Flame|Inferno/, "Flames"],
  "Pop-Up": [/Bubbles/, "Bubbles"], "Synchronize": [/Bomb Sync/, "Bomb Sync"], "Invert": [/Bubbles|Flame|Inferno/, "Bubbles or Flames"] };
const TIER = { S: 80, A: 60, B: 40, C: 20, "-": 5 }, GOOD = 60, SPARE = 12;
// Both guides leave these for the end or drop them near it.
const LATE = { "GPU": 21, "F5": 20, "Furnace": 20, "Respec: Blue": 23, "Respec: Red": 23, "Respec: White": 23 };

// For runs to 25: the last round to buy these, and how many levels are enough.
const UNTIL = { "Crypto": 5, "RAM": 10, "NFT": 15, "Credit": 20, "FOV": 20, "Stack Overflow": 20 }, ENOUGH = { "Sharpen": 5, "Defragment": 4 };
// Beating R20 as Blue Hive goes through the upgrades one by one, for exactly this goal: points, first round, last round, and what it adds.
// Its "always take" is 75 or more and its "optional" is 60. It says to never take the ones it leaves out.
const R20 = {
  "Multithread": [95], "Homepage": [92, 1, 25, "The main reason a blue hive beats white quests"], "Stack Overflow": [90, 1, 13], "Optimize": [88], "FOV": [86, 1, 15], "Bluetooth": [85], "HDD": [85],
  "The Cloud": [82], "SSD: Blue": [82], "Botnet": [80, 1, 14], "Credit": [80, 1, 15], "Monetize": [80, 1, 25], "Overfit: Blue": [80], "Overfit: White": [80], "Nullify": [80], "Saturate": [80], "Inject": [80],
  "Pop-Up": [80, 6], "Fluid Simulation": [80], "Overclock": [80], "Reboot": [80], "Multi-Core": [80], "Blue Screen": [76], "Commit": [76], "Equalize": [76], "RGB": [76], "Virtual Pet": [76], "Refractor": [76],
  "Sharpen": [76, 1, 25, "Stop once your attack in the settings reads 2,000, or 3,000 with level 17 bees"], "GPU": [76, 16], "F5": [76, 11], "Subscribe": [75, 1, 15],
  "Malware": [68, 1, 25, "Good for attack, but it makes converting harder"], "Defragment": [66, 13], "RAM": [66, 1, 5], "Iterate": [62, 1, 25, "Take it if you can spare the cogs, but never lock it"],
  "Bruteforce": [60], "Pseudo-RNG": [60], "Invert": [60, 1, 25, "Only if you do red quests"], "Router": [50, 1, 25, "Optional, it helps with late Spider and Pineapple quests"],
  "SSD: White": [45, 1, 25, "Only if your attack is fine and your bag fills too fast"], "Corrupt": [25], "Trojan": [15], "Virus": [10], "Base-15": [10],
};

// Upgrades a hive only wants on a quest of the other color. Beating R20 as Blue Hive leaves the red ones out and advises against Invert,
// and the red guide calls Overfit: Blue useless without a blue quest.
const OFF_COLOR = { blue: ["red", "Overfit: Red", "SSD: Red", "Invert"], red: ["blue", "Overfit: Blue", "SSD: Blue", "Invert"] };

// 0 to 100 for buying one more level now, with the reasons. run is { round, last, hive, quest, short, combos, team, have, want }.
function scoreUpgrade(rules, bees, u, run) {
  const [name, , cap, text, , tiers] = u, owned = ownedOf(run.have, name), left = Math.max(0, run.last - run.round), price = priceNow(rules, run.round, u, owned);
  // Early on, two combos are what most runs still get to.
  const table = run.hive === "blue" && run.goal === "r20", row = table && R20[name], combos = name === "Monetize" && run.round <= 10 ? Math.max(2, run.combos) : run.combos;
  const crew = bees.filter(b => run.team[b[0]]), team = crew.flatMap(b => new Array(run.team[b[0]]).fill(b[1] === "Colorless" ? "white" : b[1].toLowerCase()));
  const perRound = cogsOf(u, combos), net = perRound * left - price, g = gains(u, { owned, quest: run.quest, team, hive: run.hive, combos: run.combos });
  const tier = tiers[run.hive === "blue" ? 0 : 1], why = [], done = points => ({ name, owned, price, perRound, net, gains: g, tier, why, points: Math.round(Math.min(100, Math.max(0, points))) });
  if (owned >= cap) { why.push("You have it at the most already"); return done(0); }
  if (run.want.includes(name)) { why.push("It is on your list"); return done(100); }
  if (perRound > 0) why.push(net > 0 ? `Pays itself back and leaves ${net} cogs by round ${run.last}` : `Gives back ${perRound * left} of its ${price} cogs by round ${run.last}`);
  if (run.goal === "drives") {
    if (perRound <= 0) why.push("Drive runs only buy upgrades that give cogs");
    return done(net > 0 ? 55 + net * 1.5 : 0);
  }
  if (combos > run.combos) why.push(`Counts on ${combos} hive combos, so pick bees that complete them`);
  if (row) {
    const [, from = 1, to = 25, note] = row;
    if (run.round < from) { why.push(`Better from round ${from} on`); return done(20); }
    if (run.round > to) { why.push(`Only worth it up to round ${to}`); return done(0); }
    if (note) why.push(note);
  } else if (table) why.push("The round 20 guide leaves it out");
  const only = partsOf(text).every(p => /^cogs? per round/i.test(p.what));
  let points = row ? row[0] : table ? Math.min(TIER[tier], 35) : TIER[tier];
  if (perRound > 0) points = only ? (net > 0 ? Math.max(GOOD, points) + net / 2 : 0) : points + Math.min(20, Math.max(-20, net));
  // The rounds in the list already weigh this cost.
  if (perRound < 0 && left) { if (!row) points -= Math.min(20, -perRound * left / 3); why.push(`Takes ${-perRound * left} cogs by round ${run.last}`); }
  if (name === "Monetize" && !combos) { points = 0; why.push("Pays nothing until a hive combo is active"); }
  if (name === "Multi-Core") points = (table && left ? 60 : 20) + 10 * run.combos;
  if (table) {
    const roomy = ["HDD", "The Cloud", "SSD: Blue"].filter(x => x !== name && ownedOf(run.have, x)), white = questOf(run.quest).colors.includes("white"), red = questOf(run.quest).colors.includes("red");
    if (["Defragment", "The Cloud"].includes(name) && roomy.length) { points = 45; why.push(`Not needed next to ${roomy[0]}`); }
    if (name === "Overfit: Blue" && owned >= 5) { points = 50; why.push("Five levels are enough, so buy other upgrades first"); }
    if (name === "Respec: Red" && run.round >= 14) points = run.round >= 19 && !red ? 80 : 45;
    if (name === "Respec: White" && run.round >= 19 && !white) points = 75;
    if (name === "Virus" && run.round > 15 && run.short === "attack") points = 50;
  }
  const unranked = table ? !row && !/^Respec: (Red|White)$/.test(name) : tier === "-" && !only && name !== "Multi-Core", limit = (x, low, high) => Math.min(high, Math.max(low, x));
  // The quest is only for this round and the upgrade stays, so its fit counts in full on the last round alone.
  points += limit((g.pollen - 1) * 100, -40, 40) * (left ? .5 : 1);
  const { colors: asked, convert } = questOf(run.quest), [off, ...offNames] = OFF_COLOR[run.hive] || [], over = /^Overfit: (.+)$/.exec(name)?.[1].toLowerCase();
  if (offNames.includes(name) && !asked.includes(off)) { points -= 30; why.push(`Only helps on ${off} quests`); }
  else if (over && !asked.includes(over)) {
    if (!left) points -= 30;
    why.push(left ? `Helps on your next ${over} pollen quests` : `Only helps on ${over} quests`);
  }
  // Instantly converted pollen never gets to the hive, and only what the hive converts counts for this quest.
  if (convert) {
    const instant = /([+-]\d+)% Instant Conversion/.exec(text);
    if (run.short !== "convert") points += limit((g.convert - 1) * 40, -30, 30);
    if (instant && +instant[1] > 0) { points -= 10; why.push("Converts pollen before it reaches your hive, which does not help this quest"); }
  }
  if (run.short) {
    const flat = run.short === "attack" ? partsOf(text).filter(p => !p.times && /bee attack$/i.test(p.what)).reduce((n, p) => n + p.n * 5, 0) : 0;
    const help = (g[run.short] - 1) * 100 + flat;
    points += limit(help * .8, -40, 30);
    if (flat) why.push(`${flat > 0 ? "Adds" : "Takes"} flat attack`);
  }
  const need = NEEDS[name];
  if (need && !(row && left) && crew.length && !crew.some(b => need[0].test(b[2]))) { points -= 30; why.push(`None of your bees makes ${need[1]}`); }
  if (["Demarcate", "Network", "Blue Screen"].includes(name) && ownedOf(run.have, "Multithread")) { points += 10; why.push("Better with your Multithread"); }
  const from = table ? 0 : Math.min(LATE[name] ?? 0, run.last);
  if (!table && run.hive === "blue" && run.round > (UNTIL[name] ?? 25)) { points -= 40; why.push(`Only worth it up to round ${UNTIL[name]}`); }
  if (!table && owned >= (ENOUGH[name] ?? 99)) { points -= 40; why.push(`${ENOUGH[name]} levels are enough`); }
  if (run.round < from) { points -= 30; why.push(`Better from round ${from} on`); }
  if (name === "FOV" && !table && run.round >= 20) { points -= 40; why.push("Too late for it to help"); }
  // What the guides leave out stays below worth buying, however well it fits.
  return done(unranked ? Math.min(points, GOOD - 5) : points);
}

// The next thing to do with these offers, [{ name, price, locked }]. Prices typed by hand win over the formula.
function nextMove(rules, bees, list, run, offers) {
  const all = list.map(u => scoreUpgrade(rules, bees, u, run)), good = all.filter(x => x.points >= GOOD), last = run.round >= run.last;
  const seen = offers.map((o, at) => ({ ...all.find(x => x.name === o.name), at, price: o.price ?? all.find(x => x.name === o.name).price, locked: !!o.locked })).sort((a, b) => b.points - a.points || a.price - b.price);
  const worth = seen.filter(x => x.points >= GOOD), buy = worth.find(x => x.price <= run.cogs), dream = worth.find(x => x.price > run.cogs && (x.name !== "Iterate" || x.locked));
  const cost = rerollCost(rules, run.round, run.ups), slots = Math.max(0, 3 + ownedOf(run.have, "FOV") - seen.filter(x => x.locked).length);
  const plan = rerollPlan(rules, list, { round: run.round, cogs: run.cogs, done: run.ups, slots, want: good.map(x => x.name), have: run.have });
  const out = { seen, plan, cost, slots, good: good.length };
  if (dream && !dream.locked && !last && dream.points >= (buy?.points ?? 0) + 20) return { ...out, move: "lock", pick: dream };
  if (buy) return { ...out, move: "buy", pick: buy };
  if (dream && !dream.locked && !last) return { ...out, move: "lock", pick: dream };
  if (dream && !last) return { ...out, move: "save", pick: dream };
  // Both guides want 12 cogs left after a reroll, except for one early try in the first two rounds. Drive runs only get that one.
  const may = (run.round <= 2 && !run.ups) || (run.goal !== "drives" && (last || run.cogs - cost >= SPARE));
  if (plan.length && may) return { ...out, move: "reroll" };
  const spare = last && run.goal !== "drives" && seen.find(x => x.points >= TIER.C && x.price <= run.cogs);
  return spare ? { ...out, move: "buy", pick: spare } : { ...out, move: "save" };
}

// One line for each step on whether to reroll: { yes, text }.
function rerollAdvice(step, s, { left = 0, best = null, next = null } = {}) {
  const no = why => ({ yes: false, text: `Don't reroll. ${why}` }), yes = why => ({ yes: true, text: `Reroll. ${why}` });
  if (step === "quest") {
    const from = rerollFrom(s.hive, s.goal);
    if (!left) return no("You have none left.");
    if (best?.move === "reroll") return yes(best.why);
    return s.round < from ? no(`Save it for round ${from} or later.`) : best ? no("One of these is good enough.") : no("Enter both quests first.");
  }
  if (step === "bees") {
    // The one case the guides give: a drive run about to end, with a Digital Bee in the hive that never came up.
    if (s.goal === "drives" && s.round >= 13 && s.own.includes("Digital") && !ownedOf(s.team, "Digital") && !s.choice.includes("Digital") && s.choice.some(Boolean)) return yes("The run ends soon and Digital Bee is not in yet.");
    return no("Bees are never worth the cogs, so take the best of these.");
  }
  const { move, pick, seen, cost } = next;
  if (!seen.length && !s.bought) return no("Enter what you see first.");
  if (move === "reroll") return yes(`It costs ${cost} cogs and leaves you ${s.cogs - cost}.`);
  if (move === "buy") return no(`Buy ${pick.name} first.`);
  if (move === "lock") return no(`Lock ${pick.name}, and keep your cogs for it.`);
  return pick ? no(`Keep your cogs for ${pick.name}.`) : no("Keep your cogs for the next round.");
}

// What the guides say to do in a round, for the last step.
const GOLDEN = [3, 4, 6, 12, 14, 16, 21, 22];
function roundTips({ round, hive, have = {}, quest = "" }) {
  const tips = [], multi = ownedOf(have, "Multithread"), blue = hive === "blue";
  if (GOLDEN.includes(round)) tips.push(`A Golden Cogmower can show up this round, in Pumpkin, Clover, Mountain Top or Pineapple. Look before you start. Beat it before the quest is done, with Cub Buddy off so no token finishes the quest early.${round > 6 ? " Skip it if the round looks close." : " It pays extra cogs."}`);
  if (round === 10 && blue) tips.push("The Cogmowers come in three groups: Pine Tree, Pumpkin or Cactus, then Strawberry, Dandelion or Sunflower, then Clover, Bamboo or Pineapple. Keep your Focus stacked while you fight.");
  if (round >= 15 && blue) tips.push(`Start with your Pop Star at ${multi ? "20 to 22" : "27 to 29"} of 30, so it goes off early in the round.`);
  if (round >= 16 && blue) tips.push("Your bag fills fast from here on, so use Micro-Converters when the quest is only about pollen.");
  if (round === 20) tips.push(`${blue ? "Your attack in the settings should read 2,000, or 3,000 with level 17 bees. " : ""}Boost this one with Glitter, a field booster and ${blue ? "Blue Extract, and use a Blue Drive if you have a spare one" : "extracts"}.`);
  else if (round >= 15 && questOf(quest).colors.includes("white")) tips.push("Use a Tropical Drink for the white pollen.");
  return tips;
}

// Blue tiers are from Beating R20 as Blue Hive, the other order from the Proper RBC Guide.
const BLUE_BEES = ["Bear Vicious Windy Precise Basic Tabby Tadpole Bubble Fuzzy", "Shocked Commander Looker Cool Rage Music", "Shy Lion Bucko Ninja Hasty Demon Bumble", "Brave Diamond", "Buoyant Festive"].map(x => x.split(" "));
const FOCUS_BEES = { Precise: 92, Music: 90, Commander: 88, Looker: 86, Basic: 76, Puppy: 74 }, FOCUS_GEAR = { Basic: "Pink Shades", Puppy: "Reindeer Antlers" };
const OTHER_BEES = { Hasty: 92, Bear: 90, Precise: 86, Spicy: 84, Tabby: 74 };
// The combos Beating R20 builds a hive around.
const COMBO_BEES = { "Tough Crowd": ["Looker", "Commander", "Rage"], "Battle Momentum": ["Lion", "Ninja", "Hasty"], "Emboldening Song": ["Bumble", "Buoyant", "Music"], "Evapor-Hate": ["Cool", "Demon", "Bucko"],
  "Furry Friends": ["Tabby", "Bear", "Puppy"], "Limit Breakers": ["Diamond", "Windy", "Shy"] };
// own is the list of bees in the hive and gear the beequips they wear. With no list, both are unknown.
function scoreBee([name, , makes], { round, hive, short, team, quest = "", own = [], gear = [] }) {
  const has = x => team[x] || 0, is = (points, why) => ({ name, points, why });
  if (name === "Digital") return is(100, "Always first, for every hive");
  if (hive === "blue") {
    const bare = FOCUS_GEAR[name] && own.length && !gear.includes(FOCUS_GEAR[name]);
    const focus = ["Precise", "Music", "Commander", "Looker"].reduce((n, x) => n + has(x), 0) + Object.entries(FOCUS_GEAR).reduce((n, [x, g]) => n + (gear.includes(g) ? has(x) : 0), 0), tier = BLUE_BEES.findIndex(t => t.includes(name));
    if (round <= 10 && name === "Vicious") return is(95, "Clears the mobs of round 10");
    if (bare) return is(name === "Basic" ? 28 : 5, `Does little without ${FOCUS_GEAR[name]}`);
    if (round <= 10 && focus < 4 && FOCUS_BEES[name]) return is(gear.includes(FOCUS_GEAR[name]) ? 85 : FOCUS_BEES[name], `Makes Focus${FOCUS_GEAR[name] && !own.length ? ` if it wears ${FOCUS_GEAR[name]}` : ""}. You have ${focus} of the 4 to have by round 10`);
    if (name === "Tadpole" && has(name) < 3) return is(83, `Get 3 of them. You have ${has(name)}`);
    if (name === "Buoyant" && round > 20) return is(70, "Useful from round 21 on");
    if (short === "attack" && ["Vicious", "Precise", "Brave", "Rage"].includes(name)) return is(85, "Adds attack");
    if (["Buoyant", "Diamond"].includes(name) && (questOf(quest).convert || short === "convert")) return is(82, "Converts fast at the hive");
    if (name === "Fuzzy" && has(name)) return is(29, "One is enough");
    // Bees of a combo go before everything under the top tier, once three Tadpoles are in.
    const combo = tier !== 0 && !has(name) && Object.entries(COMBO_BEES).find(([, bees]) => bees.includes(name) && (own.length ? bees.every(x => own.includes(x)) : bees.some(has)));
    if (combo && has("Tadpole") >= 3) return is(72, `Part of ${combo[0]}, and combos pay cogs with Monetize`);
    if (name === "Tadpole") return is(76, "Good for blue, though Bubble Bee goes first now");
    if (tier < 0) return ["Puppy", "Gummy"].includes(name) ? is(5, "Does little for blue here") : is(25, "Not on the guide's list");
    return is([80, 62, 45, 30, 18][tier] - BLUE_BEES[tier].indexOf(name) / 2, ["Top tier for blue", "Good for blue", "Fine for blue", "Only if the others are worse", "Adds little before round 21"][tier]);
  }
  if (name === "Tabby" && round <= 9) return is(88, "Best before round 10");
  if (name === "Vicious") return short === "attack" ? is(85, "Clears mobs while your attack is low") : is(45, "Only when your attack is low");
  if (name === "Vector") return round >= 10 ? is(72, "A main source of pollen from round 10") : is(42, "Better from round 10 on");
  if (name === "Tadpole") return round >= 10 ? is(70, "Blue Boost and Baby Love for late quests") : is(40, "Better from round 10 on");
  if (name === "Windy") return round >= 15 ? is(68, "White Boost for late quests") : is(30, "Uses up your Haste before round 15");
  if (OTHER_BEES[name]) return is(OTHER_BEES[name], { Hasty: "Speed for every quest", Bear: "Its morph lifts everything", Precise: "Attack, Focus and Red Boost", Spicy: "Flames for pollen and attack", Tabby: "Fine, though best before round 10" }[name]);
  return /Haste/.test(makes) ? is(60, "Makes Haste") : is(25, "Not on the guide's list");
}
if (typeof module !== "undefined") module.exports = { rerollCost, rarityOdds, priceOf, priceNow, rerollPlan, partsOf, questOf, questRank, pickQuest, QUEST_ORDER, QUEST_FIELDS, gains, scoreUpgrade, nextMove, scoreBee, BLUE_BEES, COMBO_BEES, R20, GOLDEN, roundTips, rerollFrom, rerollAdvice };
