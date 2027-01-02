const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const { rerollCost, rarityOdds, priceOf, priceNow, rerollPlan, QUEST_ORDER, QUEST_FIELDS, gains, scoreUpgrade, nextMove, scoreBee, pickQuest, BLUE_BEES, COMBO_BEES, R20, GOLDEN, roundTips, rerollAdvice } = require("../trackers/robo-advice.js"), { spread, compare, likely } = require("../trackers/luck.js"), { dice } = require("../trackers/judge.js");
const read = file => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const [ROBO, UPGRADES, ROBO_BEES] = new Function(read("trackers/robo-data.js") + ";return [ROBO, UPGRADES, ROBO_BEES]")();
const up = name => UPGRADES.find(u => u[0] === name);
const near = (a, b, by) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("odds and prices match the tables on the wiki", () => {
  const tables = JSON.parse(read("wiki/text/articles/Robo_Bear_Challenge.tables.json")).filter(([, rows]) => rows[0][0] === "Round").map(([, rows]) => rows.slice(2));
  assert.deepEqual(tables.map(t => t.length), [25, 25]);
  tables[0].forEach(([round, ...odds]) => rarityOdds(ROBO, +round).forEach((x, i) => near(x * 100, parseFloat(odds[i]), 0.0051)));
  tables[1].forEach(([round, ...prices]) => prices.forEach((x, i) => assert.equal(priceOf(ROBO, +round, i).join("-"), x)));
});

test("rerolls get dearer within a round", () => {
  assert.deepEqual([0, 1, 2, 3].map(n => rerollCost(ROBO, 1, n)), [4, 6, 8, 10]);
  assert.deepEqual([0, 1, 2].map(n => rerollCost(ROBO, 25, n)), [12, 18, 24]);
});

test("a reroll plan matches playing it", () => {
  const want = ["Optimize", "Botnet", "NFT"], start = { round: 12, cogs: 45, done: 1, slots: 3, want }, plan = rerollPlan(ROBO, UPGRADES, start);
  assert.ok(plan.length >= 2);
  const rnd = dice(5), games = 60000, found = plan.map(() => 0), odds = rarityOdds(ROBO, 12), by = [0, 1, 2, 3].map(r => UPGRADES.filter(u => u[1] === r));
  for (let g = 0; g < games; g++) {
    let cogs = 45;
    for (let n = 0, seen = false; n < plan.length; n++) {
      cogs -= rerollCost(ROBO, 12, 1 + n);
      for (let k = 0; k < 3; k++) {
        let x = rnd(), r = 0;
        while (r < 3 && (x -= odds[r]) >= 0) r++;
        const u = by[r][Math.floor(rnd() * by[r].length)];
        if (want.includes(u[0]) && priceNow(ROBO, 12, u, 0) <= cogs) seen = true;
      }
      if (seen) found[n]++;
      assert.equal(plan[n].left, cogs);
    }
  }
  plan.forEach((p, n) => near(p.chance, found[n] / games, 0.01));
});

test("a reroll that leaves too few cogs is not offered", () => {
  const ask = cogs => rerollPlan(ROBO, UPGRADES, { round: 1, cogs, done: 0, slots: 3, want: ["Optimize"] }).length;
  assert.deepEqual([ask(18), ask(19)], [0, 1]);
  assert.equal(rerollPlan(ROBO, UPGRADES, { round: 1, cogs: 999, done: 0, slots: 3, want: [] }).length, 0);
});

test("luck adds up over groups with different odds", () => {
  const four = spread([[0.5, 2], [0.25, 1]]);
  [0.1875, 0.4375, 0.3125, 0.0625].forEach((x, i) => near(four[i], x, 1e-12));
  const c = compare([[0.25, 20]], 3);
  near(c.worse, 0.0913, 0.0001); near(c.better, 0.7748, 0.0001); near(c.expected, 5, 1e-12);
  near(spread([[0.6, 2000]]).reduce((a, b) => a + b), 1, 1e-9);
});

test("the range for unknown odds holds the real one about 9 times in 10", () => {
  const rnd = dice(3);
  for (const real of [0.1, 0.3]) {
    let inside = 0;
    for (let g = 0; g < 4000; g++) {
      let won = 0;
      for (let i = 0; i < 40; i++) won += rnd() < real;
      const [low, high] = likely(won, 40);
      inside += low <= real && real <= high;
    }
    // Whole numbers of wins make it land a little above or below 0.9.
    assert.ok(inside / 4000 > 0.86 && inside / 4000 < 0.96);
  }
  near(likely(0, 5)[0], 0, 1e-9); near(likely(5, 5)[1], 1, 1e-9);
});

test("prices climb from the low end to the high end", () => {
  assert.deepEqual([0, 9].map(n => priceNow(ROBO, 1, up("Homepage"), n)), [6, 8]);
  assert.deepEqual([0, 24].map(n => priceNow(ROBO, 25, up("Optimize"), n)), [19, 23]);
  assert.equal(priceNow(ROBO, 1, up("Botnet"), 0), 8);
});

const RUN = { round: 12, last: 20, goal: "r20", hive: "blue", quest: "", short: "", combos: 0, team: {}, have: {}, want: [], cogs: 40, ups: 0 };
const score = (name, more = {}) => scoreUpgrade(ROBO, ROBO_BEES, up(name), { ...RUN, ...more });
const gain = (name, quest, more = {}) => gains(up(name), { owned: 0, quest, team: [], hive: "blue", combos: 0, ...more });
const move = (names, more = {}) => { const m = nextMove(ROBO, ROBO_BEES, UPGRADES, { ...RUN, ...more }, names.map(n => typeof n === "string" ? { name: n } : n)); return `${m.move} ${m.pick?.name ?? ""}`.trim(); };

test("gains follow the quest, the level and the bees", () => {
  near(gain("Homepage", "Dandelion").pollen, 1.25, 1e-9); near(gain("Homepage", "Spider").pollen, 1, 1e-9); near(gain("Homepage", "red").pollen, 1.25, 1e-9);
  near(gain("Overfit: Blue", "blue").pollen, 1.25, 1e-9); near(gain("Overfit: Blue", "blue+white").pollen, 1.125, 1e-9); near(gain("Overfit: Blue", "red").pollen, 1, 1e-9);
  near(gain("Homepage", "Dandelion", { owned: 9 }).pollen, 3.5 / 3.25, 1e-9);
  near(gain("Sharpen", "").capacity, 0.9, 1e-9);
  near(gain("Bluetooth", "", { team: ["blue", "red", "white", "white"] }).attack, 1.25, 1e-9);
  near(gain("HDD", "convert").convert, 2, 1e-9); near(gain("HDD", "blue").convert, 0.5, 1e-9);
  near(gain("Multi-Core", "", { combos: 3 }).pollen, 1.04 ** 3, 1e-9);
});

test("cog upgrades count only the rounds that are left", () => {
  assert.equal(score("Credit", { round: 1 }).net, 2 * 19 - 6);
  assert.ok(score("Credit", { round: 1 }).points >= 80); assert.equal(score("Credit", { round: 18 }).points, 0);
  assert.equal(score("Monetize", { combos: 3, round: 10 }).perRound, 3);
  assert.equal(score("Homepage", { goal: "drives", last: 14, round: 3 }).points, 0); assert.ok(score("NFT", { goal: "drives", last: 14, round: 3 }).points >= 60);
});

test("bees, lists and levels change the score", () => {
  assert.ok(score("Blue Screen", { goal: "r25", last: 25, team: { Precise: 3 } }).points < score("Blue Screen", { goal: "r25", last: 25, team: { Tadpole: 3 } }).points);
  assert.equal(score("Dynamo", { want: ["Dynamo"] }).points, 100); assert.equal(score("Botnet", { have: { Botnet: 1 }, want: ["Botnet"] }).points, 0);
  for (const name of ["SSD: Red", "Invert"]) {
    for (const quest of ["", "blue", "white", "pollen", "Bamboo"]) assert.ok(score(name, { hive: "blue", quest, round: 3 }).points < 60, `${name} ${quest}`);
    for (const quest of ["red", "Rose", "blue+red"]) assert.ok(score(name, { goal: "r25", last: 25, hive: "blue", quest, round: 3 }).points >= 60, `${name} ${quest}`);
  }
  assert.ok(score("SSD: Blue", { hive: "blue", quest: "white", round: 3 }).points >= 60);
  for (const [hive, off] of [["blue", "Red"], ["red", "Blue"]]) {
    for (const quest of ["", "white", "pollen", hive]) assert.ok(score(`Overfit: ${off}`, { hive, quest, round: 3 }).points < 60, `${hive} ${quest}`);
    assert.ok(score(`Overfit: ${off}`, { goal: "r25", last: 25, hive, quest: off.toLowerCase(), round: 3 }).points >= 60);
  }
  assert.ok(score("Overfit: White", { hive: "blue", quest: "blue", round: 3 }).points >= 60); assert.ok(score("Overfit: White", { hive: "blue", quest: "blue", round: 20, last: 20 }).points < 60);
  assert.ok(score("Respec: Blue", { quest: "blue", round: 20 }).points < score("Respec: Blue", { quest: "red", round: 20 }).points);
  UPGRADES.forEach(u => ["blue", "red", "white"].forEach(hive => { const x = score(u[0], { hive }).points; assert.ok(x >= 0 && x <= 100); }));
});

test("no quest means no field bonus, and what the guides reject stays out", () => {
  near(gain("Router", "").pollen, 1, 1e-9); near(gain("Overfit: Blue", "").pollen, 1, 1e-9); near(gain("Router", "pollen").pollen, 1.3, 1e-9);
  for (const hive of ["blue", "red"]) for (const short of ["", "attack", "capacity", "convert", "pollen"]) for (const quest of QUEST_ORDER[hive]) for (const round of [1, 20])
    for (const name of ["Normalize", "Fission", "Dynamo", "Trojan"]) assert.ok(score(name, { hive, short, quest, round }).points < 60, name);
});

test("a quest to convert favors what works at the hive", () => {
  assert.ok(score("HDD", { quest: "convert+red" }).points > score("HDD", { quest: "red" }).points);
  assert.ok(score("Codec", { quest: "convert" }).points < score("Codec", { quest: "blue" }).points); assert.match(score("Torrent", { quest: "convert" }).why.join(), /before it reaches your hive/);
  assert.ok(!/before it reaches/.test(score("Commit", { quest: "convert" }).why.join()));
  near(gain("Homepage", "convert").pollen, 1, 1e-9); near(gain("Overfit: Red", "convert+red").pollen, 1.25, 1e-9); near(gain("Overfit: Blue", "blue+white+goo").pollen, 1 + .25 / 3, 1e-9);
  const bee = (name, quest) => scoreBee(ROBO_BEES.find(b => b[0] === name), { round: 8, hive: "blue", short: "", team: {}, quest }).points;
  assert.ok(bee("Buoyant", "convert+red") > bee("Bear", "convert+red")); assert.ok(bee("Buoyant", "blue") < bee("Bear", "blue"));
});

test("the next move", () => {
  assert.equal(move(["Homepage", "VPN", "Iterate"]), "buy Homepage"); assert.equal(move(["Dynamo", "Iterate"]), "buy Iterate"); assert.notEqual(move(["Iterate"], { cogs: 5 }), "lock Iterate");
  assert.equal(move(["Dynamo", "VPN"]), "reroll");
  assert.equal(move(["Dynamo", "VPN"], { cogs: 19 }), "save"); // 8 for the reroll leaves 11
  assert.equal(move(["The Cloud", "VPN"], { cogs: 10 }), "lock The Cloud");
  assert.equal(move([{ name: "The Cloud", locked: true }, "VPN"], { cogs: 15 }), "save The Cloud");
  assert.equal(move([{ name: "The Cloud", price: 9 }], { cogs: 10 }), "buy The Cloud");
  assert.equal(move(["Dynamo"], { goal: "drives", last: 14, round: 1, cogs: 14 }), "reroll");
  assert.equal(move(["Dynamo"], { goal: "drives", last: 14, round: 5, cogs: 60 }), "save");
  assert.equal(move(["VPN"], { round: 20, cogs: 12 }), "buy VPN");
});

test("each locked offer is one less to see in a reroll", () => {
  const slots = (offers, have = {}) => nextMove(ROBO, ROBO_BEES, UPGRADES, { ...RUN, have }, offers).slots;
  assert.deepEqual([slots([{ name: "VPN" }]), slots([{ name: "VPN", locked: true }]), slots([{ name: "VPN", locked: true }], { FOV: 1 })], [3, 2, 3]);
});

test("bees follow the round and the bees already in", () => {
  const bee = (name, more = {}) => scoreBee(ROBO_BEES.find(b => b[0] === name), { round: 5, hive: "blue", short: "", team: {}, ...more }).points;
  assert.ok(bee("Music") > bee("Bubble")); assert.ok(bee("Music", { team: { Music: 2, Precise: 2 } }) < bee("Bubble", { team: { Music: 2, Precise: 2 } }));
  assert.ok(bee("Buoyant", { round: 12 }) < bee("Shy", { round: 12 })); assert.ok(bee("Buoyant", { round: 22 }) > bee("Shocked", { round: 22 }));
  assert.ok(bee("Vector", { hive: "red", round: 4 }) < bee("Vector", { hive: "red", round: 14 }));
  const names = ROBO_BEES.map(b => b[0]);
  BLUE_BEES.flat().forEach(x => assert.ok(names.includes(x), x));
  Object.values(QUEST_ORDER).forEach(list => { assert.equal(new Set(list).size, list.length); Object.keys(QUEST_FIELDS).forEach(f => assert.ok(list.includes(f), f)); });
});

test("the better of two quests", () => {
  const pick = (a, b, more = {}, rerolls = 1) => { const x = pickQuest({ asks: [a, b].map(q => Array.isArray(q) ? { key: q[0], pays: q[1] } : { key: q }), round: 12, hive: "blue", ...more }, rerolls); return x && [x.move, x.at]; };
  assert.equal(pick("blue", undefined), null);
  assert.deepEqual(pick("Rose", "blue"), ["take", 1]); assert.deepEqual(pick("Rose", "blue", { hive: "red" }), ["take", 0]);
  // Cogs decide while rounds are easy, but not for a red quest from round 10 on, and never late.
  assert.deepEqual(pick(["Rose", 9], ["blue", 6], { round: 3 }), ["take", 0]); assert.deepEqual(pick(["Rose", 9], ["blue", 6]), ["take", 1]);
  assert.deepEqual(pick(["white", 9], ["blue", 6]), ["take", 0]); assert.deepEqual(pick(["white", 9], ["blue", 6], { round: 17 }), ["take", 1]);
  assert.deepEqual(pick(["white", 9], ["blue", 6], { round: 10 }), ["take", 1]); assert.deepEqual(pick(["white", 9], "blue", { round: 3 }), ["take", 1]);
  assert.deepEqual(pick("Rose", "red", { round: 17 }), ["reroll", 0]); assert.deepEqual(pick("Rose", "red", { round: 17 }, 0), ["take", 0]); assert.deepEqual(pick("Rose", "red", { round: 5 }), ["take", 0]);
  // Converting with other pollen on top never wins by cogs, and alone it is fine for blue.
  for (const round of [3, 8]) { assert.deepEqual(pick(["convert+red", 14], ["white", 9], { round }), ["take", 1]); assert.deepEqual(pick(["convert", 14], ["white", 9], { round }), ["take", 0]); }
  assert.deepEqual(pick("convert+red", "red"), ["take", 1]); assert.deepEqual(pick("convert+blue", "Rose", { round: 17 }), ["take", 0]); assert.deepEqual(pick("convert+red", "Rose+red", { round: 17 }), ["reroll", 1]);
  // The hardest task decides, whatever the order.
  assert.deepEqual(pick("blue+Rose", "white+Dandelion"), ["take", 1]); assert.deepEqual(pick("goo+blue", "blue+goo"), ["take", 0]); assert.equal(pick("goo+blue", "blue+goo", { round: 17 })[0], "take");
  assert.equal(pick("white", "red", { round: 20 })[0], "reroll"); assert.equal(pick("blue", "red", { round: 20 })[0], "take"); assert.equal(pick("convert", "convert", { round: 12, hive: "red" })[0], "reroll");
});

test("a blue run to round 20 follows its own guide", () => {
  const guide = read("sources/guides/beating-r20-blue.txt"), buy = (name, round, more) => score(name, { round, ...more }).points >= 60;
  Object.keys(R20).forEach(name => assert.ok(up(name), name));
  // Every upgrade it says to always take is worth buying in the rounds it names.
  for (const line of guide.slice(guide.indexOf("\nCommon\nBotnet"), guide.indexOf("\nExample decision")).split("\n")) {
    const [, name, rest] = /^([\w:\- ]+?)\s*-\s+(.*)$/.exec(line) || [], u = name && UPGRADES.find(x => x[0].toLowerCase() === name.toLowerCase());
    if (u && /^Always take/i.test(rest)) assert.ok(buy(u[0], 12, { combos: 1 }), line);
  }
  for (const [name, yes, no] of [["Botnet", 14, 15], ["Credit", 15, 16], ["GPU", 16, 15], ["F5", 11, 10], ["RAM", 5, 6], ["Subscribe", 15, 16], ["FOV", 15, 16], ["Stack Overflow", 13, 14], ["Defragment", 13, 12], ["Pop-Up", 6, 5]])
    assert.deepEqual([buy(name, yes), buy(name, no)], [true, false], name);
  for (const name of ["Virus", "Trojan", "Base-15", "Corrupt", "Crypto", "NFT", "VPN", "Overfit: Red", "SSD: Red", "Network", "Codec"]) for (const quest of ["", "blue", "red", "convert"]) assert.ok(!buy(name, 8, { quest }), name);
  assert.ok(!buy("Overfit: Blue", 8, { have: { "Overfit: Blue": 5 } })); assert.ok(!buy("Defragment", 14, { have: { HDD: 1 } })); assert.ok(!buy("The Cloud", 14, { have: { "SSD: Blue": 1 } }));
  assert.ok(buy("Monetize", 3)); assert.ok(!buy("Monetize", 12)); assert.ok(buy("Respec: Red", 19, { quest: "blue" })); assert.ok(!buy("Respec: Red", 19, { quest: "red" }));
  assert.ok(!buy("Sharpen", 8, { goal: "r25", last: 25, have: { Sharpen: 5 } }));
});

test("bees follow the hive they come from", () => {
  const own = ["Buoyant", "Tadpole", "Music", "Bumble", "Tabby", "Bear", "Puppy", "Basic", "Cool", "Bucko", "Ninja", "Bubble", "Fuzzy", "Frosty"], bee = (name, more = {}) => scoreBee(ROBO_BEES.find(b => b[0] === name), { round: 12, hive: "blue", short: "", team: { Tadpole: 3 }, own, gear: [], ...more });
  Object.values(COMBO_BEES).flat().forEach(x => assert.ok(ROBO_BEES.some(b => b[0] === x), x));
  assert.ok(bee("Bumble").points > bee("Cool").points); assert.match(bee("Bumble").why, /Emboldening Song/); assert.doesNotMatch(bee("Cool").why, /Evapor/);
  assert.ok(bee("Basic").points < bee("Cool").points); assert.ok(bee("Basic", { gear: ["Pink Shades"] }).points > bee("Bumble").points);
  assert.ok(["Tabby", "Bear", "Bubble"].every(x => bee("Puppy", { round: 5, gear: ["Reindeer Antlers"] }).points > bee(x, { round: 5 }).points)); assert.equal(bee("Puppy", { round: 5 }).points, 5);
  assert.ok(bee("Bubble").points > bee("Tadpole").points); assert.ok(bee("Bubble", { team: {} }).points < bee("Tadpole", { team: {} }).points);
  assert.ok(bee("Fuzzy", { team: { Fuzzy: 1 } }).points < bee("Cool").points); assert.ok(bee("Frosty", { team: { Tadpole: 3, Buoyant: 1 } }).points > bee("Buoyant", { team: { Tadpole: 3, Buoyant: 1 } }).points);
});

test("quests and rerolls follow the goal", () => {
  const pick = (a, b, more) => { const x = pickQuest({ asks: [{ key: a }, { key: b }], round: 12, hive: "blue", goal: "r20", ...more }, 1); return [x.move, x.at]; };
  assert.deepEqual(pick("Pine Tree", "Sunflower"), ["take", 0]); assert.deepEqual(pick("goo", "blue"), ["take", 0]); assert.deepEqual(pick("goo", "blue", { round: 17 }), ["take", 1]); assert.deepEqual(pick("goo+white", "Cactus"), ["take", 1]);
  assert.deepEqual(pick("Clover", "Cactus"), ["take", 1]); assert.deepEqual(pick("Clover", "Cactus", { have: { "Pseudo-RNG": 1 } }), ["take", 0]);
  assert.equal(pick("Rose", "red", { round: 17 })[0], "reroll"); assert.equal(pick("Rose", "red", { round: 17, goal: "r25" })[0], "take"); assert.equal(pick("Rose", "red", { round: 21, goal: "r25" })[0], "reroll");
  assert.equal(pick("white", "red", { round: 20, goal: "r25" })[0], "take"); assert.equal(pick("Rose", "red", { round: 12, goal: "drives" })[0], "reroll");
  assert.equal(pick("Mushroom", "red", { round: 17, have: { Homepage: 3 } })[0], "take"); assert.equal(pick("white", "convert+white", { round: 15 })[0], "take");
});

test("tips come in their round", () => {
  const tip = (round, more = {}) => roundTips({ round, hive: "blue", ...more }).join(" ");
  for (let r = 1; r <= 25; r++) assert.equal(/Golden Cogmower/.test(tip(r)), GOLDEN.includes(r));
  assert.equal(tip(8), ""); assert.match(tip(15, { quest: "white", have: { Multithread: 1 } }), /20 to 22 of 30.*Tropical Drink/); assert.match(tip(20), /2,000/);
});

test("the other tabs name real things, once each", () => {
  const src = ["common.js", "planters.js", "beesmas-data.js", "beequips-data.js", "beequips.js"].map(f => read("trackers/" + f)).join("\n");
  const x = new Function(src + ";return { CATALOG, BUY_FIRST, QUESTS, QUEST_FIRST, GIVE_FIRST, ORNAMENTS, BEEQUIPS, BLUE_STATS, NECTAR, NECTAR_FIRST, FILLERS, guideCount, rank, fresh }")();
  for (const hive of ["blue", "red", "white"]) {
    assert.deepEqual([...x.BUY_FIRST[hive]].sort(), x.CATALOG.map(c => c[0]).sort(), hive); assert.deepEqual([...x.QUEST_FIRST[hive]].sort(), x.QUESTS.map(q => q.id).sort(), hive);
    assert.ok(x.GIVE_FIRST[hive].every(n => x.ORNAMENTS[n])); assert.deepEqual(Object.keys(x.NECTAR_FIRST[hive]).sort(), [...new Set(Object.values(x.NECTAR))].sort());
  }
  for (const [name, stats] of Object.entries(x.BLUE_STATS)) assert.equal(x.guideCount(name).filter(Boolean).length, stats.length, name);
  // With everything on cooldown, the nectar that ran out decides between two fields of a planter.
  const t = 2e12, s = { ...x.fresh(), owned: ["Tacky"], used: { "Pine Tree": t - 6e7, "Dandelion": t - 3 * 864e5 } };
  const waiting = new Function(src + ";return JOBS")(); s.wait = Object.fromEntries(waiting.map(j => [j.id, t + 1e12]));
  assert.equal(x.NECTAR[x.rank(s, t, "day", [])[0].field], "Satisfying");
  s.used = { "Pineapple": t - 36e5 }; assert.equal(x.NECTAR[x.rank(s, t, "day", [])[0].field], "Comforting");
});

test("Bee Bear's quests share one row and open no gift box", () => {
  const src = ["common.js", "beesmas-data.js", "beesmas.js"].map(f => read("trackers/" + f)).join("\n"), x = new Function(src + ";return { QUESTS, BEE_BEAR, helped, openable, beeDone, beeRow, beesmas }")();
  const all = [...x.BEE_BEAR, ...x.QUESTS], steps = all.flatMap(q => q.needs.map((_, i) => q.id + i));
  assert.deepEqual(x.BEE_BEAR.map(q => q.id), ["bee", ...[4, 5, 6, 7, 8, 9, 10].map(n => "bee" + n)]); assert.equal(new Set(steps).size, steps.length);
  const s = { ...x.beesmas.fresh(), done: ["mother", "black", ...x.BEE_BEAR.map(q => q.id)] };
  assert.equal(x.helped(s), 2); assert.equal(x.openable(s).length, 0);
  assert.match(x.beeRow(x.beesmas.fresh()), /Quests 1 to 3/); assert.match(x.beeRow(s), /Quest 10.*Finished/s);
  const at4 = x.beeRow({ ...s, done: ["bee"] }); assert.match(at4, /Quest 4: .*0 of 9.*Back to quests 1 to 3/s);
  // A save from before keeps what was ticked, and a later quest means the earlier ones are done.
  const old = x.beesmas.read(JSON.stringify({ ...x.beesmas.fresh(), done: ["bee", "bee5"], steps: ["bee0", "bee61", "panda0"] }));
  assert.deepEqual([old.done, old.steps, x.beeDone(old)], [["bee", "bee5"], ["bee0", "bee61", "panda0"], 3]);
});

test("the planter cycle picks wax and extract before dice", () => {
  const src = ["common.js", "planters.js"].map(f => read("trackers/" + f)).join("\n"), x = new Function(src + ";return { JOBS, fresh, forecast }")(), t = 2e12;
  const cooling = { ...x.fresh(), wait: Object.fromEntries(x.JOBS.map(j => [j.id, t + 90 * 864e5])) };
  for (const s of [x.fresh(), cooling]) {
    const drops = x.forecast(s, t, 30).flatMap(r => r.picks.map(j => j.drop));
    assert.ok(drops.length > 100); assert.deepEqual(drops.filter(d => /Dice/.test(d)), []);
  }
  const only = { ...cooling, owned: ["Tacky"] }; assert.equal(x.forecast(only, t, 1)[0].picks[0].drop, "Field Dice");
});

test("every step says if a reroll is worth it", () => {
  const s = { round: 12, hive: "blue", goal: "r20", own: [], team: {}, choice: ["Bear", "", ""], cogs: 40, bought: 0 }, say = (step, more, x) => rerollAdvice(step, { ...s, ...more }, x);
  assert.match(say("quest", {}, { left: 1 }).text, /Save it for round 16/); assert.match(say("quest", { goal: "r25", round: 17 }, { left: 1 }).text, /round 21/); assert.match(say("quest", { round: 17 }, { left: 0 }).text, /none left/);
  assert.equal(say("quest", { round: 17 }, { left: 1, best: { move: "reroll", why: "x" } }).yes, true);
  for (let round = 1; round <= 25; round++) assert.equal(say("bees", { round }).yes, false);
  assert.equal(say("bees", { round: 14, goal: "drives", own: ["Digital"] }).yes, true); assert.equal(say("bees", { round: 14, goal: "drives", own: ["Bear"] }).yes, false);
  const ups = (names, more = {}) => say("ups", more, { next: nextMove(ROBO, ROBO_BEES, UPGRADES, { ...RUN, ...more }, names.map(name => ({ name }))) });
  assert.match(ups([]).text, /Enter what you see/); assert.equal(ups([], { bought: 3 }).yes, true); assert.equal(ups([], { bought: 3, cogs: 15 }).yes, false);
  assert.match(ups(["Homepage"]).text, /Buy Homepage first/); assert.equal(ups(["VPN"]).yes, true); assert.match(ups(["The Cloud"], { cogs: 10 }).text, /Lock The Cloud/);
});

test("the Sticker Sprout timer repeats from one spawn", () => {
  const { nextCycle, warnAt } = new Function(read("trackers/timers.js") + ";return { nextCycle, warnAt }")(), h = 36e5, from = 1e12;
  assert.equal(nextCycle(from, 3 * h, from - 1), from); assert.equal(nextCycle(from, 3 * h, from), from + 3 * h); assert.equal(nextCycle(from, 3 * h, from + 3 * h - 1), from + 3 * h);
  assert.equal(nextCycle(from, 3 * h, from + 100 * h), from + 102 * h);
  assert.equal(warnAt(from, { min: 180 }, from - h), from - 3e5); assert.equal(warnAt(from, { min: 180 }, from - 6e4), from - 3e5 + 3 * h);
});
