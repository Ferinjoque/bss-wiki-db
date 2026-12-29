const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const { rerollCost, rarityOdds, priceOf, priceNow, rerollPlan, QUEST_ORDER, QUEST_FIELDS, gains, scoreUpgrade, nextMove, scoreBee, BLUE_BEES } = require("../trackers/robo-advice.js"), { spread, compare, likely } = require("../trackers/luck.js"), { dice } = require("../trackers/judge.js");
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
  assert.ok(score("Blue Screen", { team: { Precise: 3 } }).points < score("Blue Screen", { team: { Tadpole: 3 } }).points);
  assert.equal(score("Dynamo", { want: ["Dynamo"] }).points, 100); assert.equal(score("Botnet", { have: { Botnet: 1 }, want: ["Botnet"] }).points, 0);
  assert.ok(score("Respec: Blue", { quest: "blue", round: 20 }).points < score("Respec: Blue", { quest: "red", round: 20 }).points);
  UPGRADES.forEach(u => ["blue", "red", "white"].forEach(hive => { const x = score(u[0], { hive }).points; assert.ok(x >= 0 && x <= 100); }));
});

test("no quest means no field bonus, and what the guides reject stays out", () => {
  near(gain("Router", "").pollen, 1, 1e-9); near(gain("Overfit: Blue", "").pollen, 1, 1e-9); near(gain("Router", "pollen").pollen, 1.3, 1e-9);
  for (const hive of ["blue", "red"]) for (const short of ["", "attack", "capacity", "convert", "pollen"]) for (const quest of QUEST_ORDER[hive]) for (const round of [1, 20])
    for (const name of ["Normalize", "Fission", "Dynamo", "Trojan"]) assert.ok(score(name, { hive, short, quest, round }).points < 60, name);
});

test("the next move", () => {
  assert.equal(move(["Homepage", "VPN", "Iterate"]), "buy Homepage");
  assert.equal(move(["Dynamo", "VPN", "Iterate"]), "reroll");
  assert.equal(move(["Dynamo", "VPN", "Iterate"], { cogs: 19 }), "save"); // 8 for the reroll leaves 11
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
