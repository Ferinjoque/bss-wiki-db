const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const { dice, rollValue, rollOne, limits, judge } = require("../trackers/judge.js");
const root = path.join(__dirname, ".."), BEEQUIPS = new Function(fs.readFileSync(root + "/trackers/beequips-data.js", "utf8") + ";return BEEQUIPS")();
const none = { soft: 0, hard: 0, caustic: 0 };

test("rolls follow the wiki's probability tables", () => {
  // Averages from the first table of each page, Elf Cap with the old rolls and Thimble with the new ones.
  for (const name of ["Elf Cap", "Thimble"]) {
    const eq = BEEQUIPS[name], rnd = dice(1), n = 40000;
    const pages = JSON.parse(fs.readFileSync(`${root}/wiki/text/articles/${name.replace(" ", "_")}%2FProbability.tables.json`, "utf8"));
    const rows = pages.map(p => p[1]).find(r => r[0]?.[0] === "Potential").slice(2);
    assert.equal(rows.length, 11);
    for (const row of rows) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += rollValue(eq.stats[0].base, parseFloat(row[0]) / 5, eq.old, rnd);
      assert.ok(Math.abs(sum / n - parseFloat(row.at(-1))) < 0.15, `${name} ${row[0]}: ${sum / n}, wiki ${row.at(-1)}`);
    }
  }
});

test("no roll leaves its limits", () => {
  const rnd = dice(2), wax = { soft: 2, hard: 1, caustic: 2 };
  for (const [name, eq] of Object.entries(BEEQUIPS)) for (let i = 0; i < 200; i++) {
    rollOne(eq, rnd(), wax, rnd).forEach((v, k) => {
      const [low, high] = limits(eq.stats[k], wax);
      assert.ok(v >= low - 0.06 && v <= high + 0.06, `${name} ${eq.stats[k].name}: ${v} outside ${low} to ${high}`);
    });
  }
});

test("caustic stats need a Caustic Wax", () => {
  const eq = BEEQUIPS["Autumn Sunhat"], k = eq.stats.findIndex(s => s.up?.caustic), rnd = dice(3);
  const best = wax => Math.max(...Array.from({ length: 3000 }, () => rollOne(eq, 1, wax, rnd)[k]));
  assert.equal(best({ soft: 5, hard: 0, caustic: 0 }), 0);
  assert.ok(best({ soft: 0, hard: 0, caustic: 5 }) > 0);
});

test("a typical roll lands in the middle, the best near the top, and only stats that matter count", () => {
  const eq = BEEQUIPS["Elf Cap"], all = eq.stats.map(() => true);
  const best = judge(eq, [50, 20, 3, 0], 3, none, all), worst = judge(eq, [25, 10, 1, 0], 3, none, all);
  assert.ok(best.better < 0.02 && worst.better > 0.95);
  const middle = judge(eq, [36, 14, 2, 0], 3, none, all);
  assert.ok(middle.stars[5] > middle.stars[0] + 0.2 && middle.next.caustic > middle.next.soft && middle.next.soft > middle.worse);
  const one = [true, false, false, false];
  assert.equal(judge(eq, [40, 10, 1, 0], 3, none, one).better, judge(eq, [40, 20, 3, 0], 3, none, one).better);
  const rnd = dice(4), seen = Array.from({ length: 60 }, () => judge(eq, rollOne(eq, 0.6, none, rnd), 3, none, all, false).better);
  const mean = seen.reduce((a, b) => a + b) / 60;
  assert.ok(mean > 0.38 && mean < 0.62, `mean ${mean}`);
});
