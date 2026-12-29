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
// Easiest first, in the order of the quest lists in the two guides.
const QUEST_ORDER = {
  blue: ["blue", "pollen", "goo", "Blue Flower", "Bamboo", "Sunflower", "Dandelion", "white", "blue+white", "Spider", "Cactus", "Pumpkin", "Mountain Top", "Clover", "Mushroom", "white+goo", "Pineapple", "Strawberry", "Rose", "Pine Tree", "red+white", "red", "blue+red", "red+goo", "convert"],
  red: ["red", "pollen", "Mushroom", "Strawberry", "Rose", "goo", "Sunflower", "Dandelion", "white", "red+white", "Spider", "Cactus", "Pumpkin", "Mountain Top", "Clover", "Blue Flower", "white+goo", "Pineapple", "Bamboo", "Pine Tree", "blue+white", "blue", "blue+red", "blue+goo", "convert"],
};
const questOf = key => ({ field: key in QUEST_FIELDS ? key : "", colors: key in QUEST_FIELDS ? [QUEST_FIELDS[key]].filter(Boolean) : key.split("+").filter(x => COLORS.includes(x)), goo: key.includes("goo"), convert: key === "convert", any: key === "pollen" || key === "goo" });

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
    const m = stepUp(p, tops.find(x => x.what === p.what), cap, owned), what = p.what.toLowerCase(), color = COLORS.find(c => what.startsWith(c + " ")) || (what.startsWith("colorless") ? "white" : ""), hit = q.colors.includes(color);
    const place = Object.keys(QUEST_FIELDS).find(f => what.startsWith(f.toLowerCase()));
    if (what === "pollen") out.pollen *= m;
    else if (what === "goo" && q.goo) out.pollen *= m;
    else if (what === `${color} pollen` && hit) out.pollen *= mix(m, 1 / q.colors.length);
    // The field buffs of one upgrade never add up, since you stand in one field at a time.
    else if (place && /pollen$/.test(what)) { if (q.field === place || (!q.field && !q.convert && (q.any || q.colors.includes(QUEST_FIELDS[place])))) field = Math.max(field, mix(m, q.field || q.any ? 1 : 1 / q.colors.length)); }
    else if (what === "capacity") out.capacity *= m;
    else if (what === `${color} field capacity` && (hit || q.any)) out.capacity *= hit ? mix(m, 1 / q.colors.length) : m;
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
const LATE = { "GPU": 20, "F5": 20, "Furnace": 20, "Respec: Blue": 23, "Respec: Red": 23, "Respec: White": 23 };

// 0 to 100 for buying one more level now, with the reasons. run is { round, last, hive, quest, short, combos, team, have, want }.
function scoreUpgrade(rules, bees, u, run) {
  const [name, , cap, text, , tiers] = u, owned = ownedOf(run.have, name), left = Math.max(0, run.last - run.round), price = priceNow(rules, run.round, u, owned);
  const crew = bees.filter(b => run.team[b[0]]), team = crew.flatMap(b => new Array(run.team[b[0]]).fill(b[1] === "Colorless" ? "white" : b[1].toLowerCase()));
  const perRound = cogsOf(u, run.combos), net = perRound * left - price, g = gains(u, { owned, quest: run.quest, team, hive: run.hive, combos: run.combos });
  const tier = tiers[run.hive === "blue" ? 0 : 1], why = [], done = points => ({ name, owned, price, perRound, net, gains: g, tier, why, points: Math.round(Math.min(100, Math.max(0, points))) });
  if (owned >= cap) { why.push("You have it at the most already"); return done(0); }
  if (run.want.includes(name)) { why.push("It is on your list"); return done(100); }
  if (perRound > 0) why.push(net > 0 ? `Pays itself back and leaves ${net} cogs by round ${run.last}` : `Gives back ${perRound * left} of its ${price} cogs by round ${run.last}`);
  if (run.goal === "drives") {
    if (perRound <= 0) why.push("Drive runs only buy upgrades that give cogs");
    return done(net > 0 ? 55 + net * 1.5 : 0);
  }
  const only = partsOf(text).every(p => /^cogs? per round/i.test(p.what));
  let points = TIER[tier];
  if (perRound > 0) points = only ? (net > 0 ? Math.max(GOOD, points) + net / 2 : 0) : points + Math.min(20, Math.max(-20, net));
  if (perRound < 0 && left) { points -= Math.min(20, -perRound * left / 3); why.push(`Takes ${-perRound * left} cogs by round ${run.last}`); }
  if (name === "Multi-Core") points = 20 + 10 * run.combos;
  const unranked = tier === "-" && !only && name !== "Multi-Core", limit = (x, low, high) => Math.min(high, Math.max(low, x));
  // The quest is only for this round and the upgrade stays, so its fit counts in full on the last round alone.
  points += limit((g.pollen - 1) * 100, -40, 40) * (left ? .5 : 1);
  if (run.short) {
    const flat = run.short === "attack" ? partsOf(text).filter(p => !p.times && /bee attack$/i.test(p.what)).reduce((n, p) => n + p.n * 5, 0) : 0;
    const help = (g[run.short] - 1) * 100 + flat;
    points += limit(help * .8, -40, 30);
    if (flat) why.push(`${flat > 0 ? "Adds" : "Takes"} flat attack`);
  }
  const need = NEEDS[name];
  if (need && crew.length && !crew.some(b => need[0].test(b[2]))) { points -= 30; why.push(`None of your bees makes ${need[1]}`); }
  if (["Demarcate", "Network", "Blue Screen"].includes(name) && ownedOf(run.have, "Multithread")) { points += 10; why.push("Better with your Multithread"); }
  const from = Math.min(LATE[name] ?? 0, run.last);
  if (run.round < from) { points -= 30; why.push(`Better from round ${from} on`); }
  if (name === "FOV" && run.round >= 20) { points -= 40; why.push("Too late for it to help"); }
  // What the guides leave out stays below worth buying, however well it fits.
  return done(unranked ? Math.min(points, GOOD - 5) : points);
}

// The next thing to do with these offers, [{ name, price, locked }]. Prices typed by hand win over the formula.
function nextMove(rules, bees, list, run, offers) {
  const all = list.map(u => scoreUpgrade(rules, bees, u, run)), good = all.filter(x => x.points >= GOOD), last = run.round >= run.last;
  const seen = offers.map((o, at) => ({ ...all.find(x => x.name === o.name), at, price: o.price ?? all.find(x => x.name === o.name).price, locked: !!o.locked })).sort((a, b) => b.points - a.points || a.price - b.price);
  const worth = seen.filter(x => x.points >= GOOD), buy = worth.find(x => x.price <= run.cogs), dream = worth.find(x => x.price > run.cogs);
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

// Blue tiers are from Beating R20 as Blue Hive, the other order from the Proper RBC Guide.
const BLUE_BEES = ["Bear Vicious Windy Precise Basic Tabby Tadpole Bubble Fuzzy", "Shocked Commander Looker Cool Rage Music", "Shy Lion Bucko Ninja Hasty Demon Bumble", "Brave Diamond", "Buoyant Festive"].map(x => x.split(" "));
const FOCUS_BEES = { Precise: 92, Music: 90, Commander: 88, Looker: 86, Basic: 76, Puppy: 74 }, FOCUS_GEAR = { Basic: "Pink Shades", Puppy: "Reindeer Antlers" };
const OTHER_BEES = { Hasty: 92, Bear: 90, Precise: 86, Spicy: 84, Tabby: 74 };
function scoreBee([name, , makes], { round, hive, short, team }) {
  const has = x => team[x] || 0, is = (points, why) => ({ name, points, why });
  if (name === "Digital") return is(100, "Always first, for every hive");
  if (hive === "blue") {
    const focus = ["Precise", "Music", "Commander", "Looker"].reduce((n, x) => n + has(x), 0), tier = BLUE_BEES.findIndex(t => t.includes(name));
    if (round <= 10 && name === "Vicious") return is(95, "Clears the mobs of round 10");
    if (round <= 10 && focus < 4 && FOCUS_BEES[name]) return is(FOCUS_BEES[name], `Makes Focus${FOCUS_GEAR[name] ? ` if it wears ${FOCUS_GEAR[name]}` : ""}. You have ${focus} of the 4 to have by round 10`);
    if (name === "Tadpole" && has(name) < 3) return is(83, `Get 3 of them. You have ${has(name)}`);
    if (name === "Buoyant" && round > 20) return is(70, "Useful from round 21 on");
    if (short === "attack" && ["Vicious", "Precise", "Brave", "Rage"].includes(name)) return is(85, "Adds attack");
    const why = ["Top tier for blue", "Good for blue", "Fine for blue", "Only if the others are worse", "Adds little before round 21"];
    return tier < 0 ? is(5, "Does little for blue here") : is([80, 62, 45, 30, 20][tier] - BLUE_BEES[tier].indexOf(name) / 2, why[tier]);
  }
  if (name === "Tabby" && round <= 9) return is(88, "Best before round 10");
  if (name === "Vicious") return short === "attack" ? is(85, "Clears mobs while your attack is low") : is(45, "Only when your attack is low");
  if (name === "Vector") return round >= 10 ? is(72, "A main source of pollen from round 10") : is(42, "Better from round 10 on");
  if (name === "Tadpole") return round >= 10 ? is(70, "Blue Boost and Baby Love for late quests") : is(40, "Better from round 10 on");
  if (name === "Windy") return round >= 15 ? is(68, "White Boost for late quests") : is(30, "Uses up your Haste before round 15");
  if (OTHER_BEES[name]) return is(OTHER_BEES[name], { Hasty: "Speed for every quest", Bear: "Its morph lifts everything", Precise: "Attack, Focus and Red Boost", Spicy: "Flames for pollen and attack", Tabby: "Fine, though best before round 10" }[name]);
  return /Haste/.test(makes) ? is(60, "Makes Haste") : is(25, "Not on the guide's list");
}
if (typeof module !== "undefined") module.exports = { rerollCost, rarityOdds, priceOf, priceNow, rerollPlan, partsOf, questOf, QUEST_ORDER, QUEST_FIELDS, gains, scoreUpgrade, nextMove, scoreBee, BLUE_BEES };
