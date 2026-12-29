const test = require("node:test"), assert = require("node:assert"), fs = require("node:fs"), path = require("node:path");
const { dice, rollValue, addPoints, limits, scaleOf, seenIn } = require("../trackers/judge.js"), { makePlan } = require("../trackers/wax-plan.js");
const BEEQUIPS = new Function(fs.readFileSync(path.join(__dirname, "../trackers/beequips-data.js"), "utf8") + ";return BEEQUIPS")();
const bare = { soft: 0, hard: 0, caustic: 0, failed: 0 }, some = { soft: 3, hard: 2, caustic: 1, swirled: 4 };
const elf = goal => [BEEQUIPS["Elf Cap"], [40, 20, 3, 0], [0, 0, 0, 0], 3, bare, goal];

// Plays with real rolls and one hidden quality per game. pick says which wax to use.
function play(eq, mine, used, stars, wax, goal, stock, pick, games = 4000) {
  const rnd = dice(21), low = Math.max(0, stars - 0.5), high = Math.min(5, stars + 0.5), free = 5 - wax.soft - wax.hard - wax.caustic - wax.failed;
  const met = v => goal.every((g, i) => g === null || seenIn(eq.stats[i], v[i]) >= g - 1e-9);
  let won = 0, broke = 0;
  for (let t = 0; t < games; t++) {
    const q = (low + rnd() * (high - low)) / 5;
    let v = [...mine], u = [...used], s = 0, h = 0, c = 0, f = 0, n = stock.swirled, rolled = 0, dead = false;
    while (!met(v) && !dead) {
      const act = pick(s, h, c, f, n, rolled);
      if (!act) break;
      if (act === "swirled") {
        assert.ok(n-- > 0, "used a Swirled Wax it does not have");
        rolled = 1; u = u.map(() => 0);
        v = eq.stats.map(x => !x.base || rollValue(x.base.c, q, eq.old, rnd) <= rnd() ? x.start || 0 : (rollValue(x.base, q, eq.old, rnd) - (x.less || 0)) * scaleOf(x));
        addPoints(eq, v, u, q, (wax.caustic + c) * 4, true, rnd);
        addPoints(eq, v, u, q, wax.soft + s + (wax.hard + h) * 2, false, rnd);
      } else {
        assert.ok(s + h + c + f < free, "no free slot left");
        if (act === "soft") { s++; addPoints(eq, v, u, q, 1, false, rnd); }
        if (act === "hard") { if (rnd() < 0.6) { h++; addPoints(eq, v, u, q, 2, false, rnd); } else f++; }
        if (act === "caustic") { if (rnd() < 0.25) { c++; addPoints(eq, v, u, q, 4, true, rnd); } else dead = true; }
        assert.ok(s <= stock.soft && h + f <= stock.hard && c <= stock.caustic, "used a wax it does not have");
      }
    }
    if (dead) broke++; else if (met(v)) won++;
  }
  return [won / games, broke / games];
}

test("the odds of a plan match playing it", () => {
  const thimble = BEEQUIPS.Thimble, t = thimble.stats.map(s => limits(s, bare)[0]);
  const cases = [[...elf([52, null, null, null]), some], [...elf([null, 25, null, null]), some],
    [thimble, t, t.map(() => 0), 1, bare, [36, null, null, null], { ...some, swirled: 8 }]];
  for (const one of cases) {
    const plan = makePlan(...one), [won, broke] = play(...one, plan.decide);
    assert.ok(plan.chance > 0.02 && plan.chance < 0.98, `an easy case proves nothing: ${plan.chance}`);
    assert.ok(Math.abs(won - plan.chance) < 0.035, `${won} played, ${plan.chance} planned`);
    assert.ok(Math.abs(broke - plan.broken) < 0.035, `${broke} broken, ${plan.broken} planned`);
  }
});
test("no simple habit beats the plan", () => {
  const one = [...elf([52, null, null, null]), { ...some, caustic: 0 }], { chance } = makePlan(...one);
  const room = (s, h, c, f) => s + h + c + f < 5;
  const habits = [(s, h, c, f, n) => n ? "swirled" : null, (s, h, c, f, n) => room(s, h, c, f) && s < 3 ? "soft" : n ? "swirled" : null,
    (s, h, c, f, n) => room(s, h, c, f) && h + f < 2 ? "hard" : room(s, h, c, f) && s < 3 ? "soft" : n ? "swirled" : null];
  for (const habit of habits) assert.ok(play(...one, habit)[0] < chance + 0.03);
});
test("the plan knows when to stop and what it lacks", () => {
  const none = { soft: 0, hard: 0, caustic: 0, swirled: 0 };
  assert.deepEqual([makePlan(...elf([40, 20, null, null]), some)].map(p => [p.met, p.act, p.chance]), [[true, null, 1]]);
  const poor = makePlan(...elf([42, null, null, null]), none);
  assert.deepEqual([poor.met, poor.act, poor.chance], [false, null, 0]);
  assert.ok(poor.more.soft > 0 && poor.more.caustic > 0);
  const full = [...elf([52, null, null, null]), { ...some, swirled: 0 }]; full[4] = { ...bare, soft: 5 };
  assert.equal(makePlan(...full).act, null);
  assert.equal(makePlan(...elf([52, null, null, null]), { ...some, caustic: 0 }).broken, 0);
  assert.ok(makePlan(...elf([52, null, null, null]), { ...some, swirled: 9 }).chance > makePlan(...elf([52, null, null, null]), some).chance);
});
