// Finds the best way to spend waxes on a beequip, given the numbers you want and the waxes you own.
//
// A Swirled Wax redraws the base and every wax point, so what a reroll can reach depends only on the waxes used.
// That leaves few situations: the waxes on it, the Swirled Waxes left, and if it was rerolled yet. The plan is
// worked out backwards from the last one. It assumes you stop as soon as the goal is reached.
const rolls = typeof require === "undefined" ? { dice, rollValue, addPoints, scaleOf, seenIn } : require("./judge.js");
const SPLIT = 8, EACH = 500;
// Small prices, so a wax is only spent when it helps, and a beequip is not risked for next to nothing.
const PRICE = { soft: 0.0005, hard: 0.0015, caustic: 0.005, swirled: 0.005 }, BREAK = 0.05;
const KINDS = ["soft", "hard", "swirled", "caustic"];

// How often the goal is reached with c Caustic Waxes and p other points on top, for each hidden quality.
// The same draws get one point after another, so more points never look worse by chance.
function reach(eq, stars, goal, cMax, pMax, from) {
  const rnd = rolls.dice(11), low = Math.max(0, stars - 0.5), high = Math.min(5, stars + 0.5);
  const met = v => goal.every((g, i) => g === null || rolls.seenIn(eq.stats[i], v[i]) >= g - 1e-9);
  const table = Array.from({ length: cMax + 1 }, () => Array.from({ length: pMax + 1 }, () => new Float64Array(SPLIT)));
  for (let q = 0; q < SPLIT; q++) {
    for (let n = 0; n < EACH; n++) {
      const quality = (low + (q + rnd()) / SPLIT * (high - low)) / 5;
      const v = from ? [...from.values] : eq.stats.map(s => !s.base || rolls.rollValue(s.base.c, quality, eq.old, rnd) <= rnd() ? s.start || 0 : (rolls.rollValue(s.base, quality, eq.old, rnd) - (s.less || 0)) * rolls.scaleOf(s));
      const used = from ? [...from.used] : eq.stats.map(() => 0);
      for (let c = 0; c <= cMax; c++) {
        if (c) rolls.addPoints(eq, v, used, quality, 4, true, rnd);
        const w = [...v], u = [...used];
        let ok = met(w);
        for (let p = 0; p <= pMax; p++) {
          if (p && !ok) { rolls.addPoints(eq, w, u, quality, 1, false, rnd); ok = met(w); }
          if (ok) table[c][p][q]++;
        }
      }
    }
  }
  // Counted first and divided once, so a sure thing is exactly 1.
  table.forEach(x => x.forEach(y => y.forEach((n, q) => { y[q] = n / EACH; })));
  return table;
}
const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
const NOTHING = { act: null, ok: new Float64Array(SPLIT), broken: new Float64Array(SPLIT), cost: new Float64Array(SPLIT), worth: 0 };

// wax: { soft, hard, caustic, failed } on it now. stock: { soft, hard, caustic, swirled } owned. goal: a number or null per stat.
function makePlan(eq, mine, used, stars, wax, goal, stock) {
  const free = 5 - wax.soft - wax.hard - wax.caustic - wax.failed, points = wax.soft + wax.hard * 2;
  const own = Object.fromEntries(KINDS.map(k => [k, Math.min(k === "swirled" ? 100 : 5, stock[k] || 0)]));
  const cMax = Math.min(free, own.caustic + 1), pMax = 2 * free;
  const fresh = reach(eq, stars, goal, wax.caustic + cMax, points + pMax), now = reach(eq, stars, goal, cMax, pMax, { values: mine, used });
  const solve = have => {
    const memo = new Map();
    // s, h, c and f count the waxes used from here on, n the Swirled Waxes left.
    const best = (s, h, c, f, n, rolled) => {
      const key = ((((s * 6 + h) * 6 + c) * 6 + f) * 128 + n) * 2 + rolled;
      let out = memo.get(key);
      if (out) return out;
      const all = KINDS.map(act => option(act, s, h, c, f, n, rolled)).filter(o => o && o.worth > 1e-9), top = Math.max(...all.map(o => o.worth));
      // Between waxes that are as good as each other, the cheaper one goes first.
      out = all.find(o => o.worth >= top - 0.001) || NOTHING;
      memo.set(key, out);
      return out;
    };
    const chance = (s, h, c, rolled) => rolled ? fresh[wax.caustic + c][points + s + 2 * h] : now[c][s + 2 * h];
    function option(act, s, h, c, f, n, rolled) {
      const room = s + h + c + f < free, at = chance(s, h, c, rolled);
      let ways;
      if (act === "swirled") {
        if (n < 1) return null;
        ways = [[1, chance(s, h, c, 1), best(s, h, c, f, n - 1, 1), true]];
      } else {
        if (!room || (act === "soft" ? s : act === "hard" ? h + f : c) >= have[act]) return null;
        if (act === "soft") ways = [[1, chance(s + 1, h, c, rolled), best(s + 1, h, c, f, n, rolled)]];
        if (act === "hard") ways = [[0.6, chance(s, h + 1, c, rolled), best(s, h + 1, c, f, n, rolled)], [0.4, at, best(s, h, c, f + 1, n, rolled)]];
        if (act === "caustic") ways = [[0.25, chance(s, h, c + 1, rolled), best(s, h, c + 1, f, n, rolled)], [0.75, null, null]];
      }
      const o = { act, ok: new Float64Array(SPLIT), broken: new Float64Array(SPLIT), cost: new Float64Array(SPLIT).fill(PRICE[act]), worth: 0 };
      for (const [p, then, next, redraw] of ways) for (let q = 0; q < SPLIT; q++) {
        if (!then) { o.broken[q] += p; continue; }
        // The goal is not reached yet, so only the draws that reach it with this wax count.
        const hit = redraw ? then[q] : at[q] < 1 ? Math.max(0, (then[q] - at[q]) / (1 - at[q])) : 1;
        o.ok[q] += p * (hit + (1 - hit) * next.ok[q]);
        o.broken[q] += p * (1 - hit) * next.broken[q];
        o.cost[q] += p * (1 - hit) * next.cost[q];
      }
      o.worth = mean(o.ok) - BREAK * mean(o.broken) - mean(o.cost);
      return o;
    }
    return { best, option };
  };
  const met = now[0][0][0] === 1, { best, option } = solve(own), first = best(0, 0, 0, 0, own.swirled, 0);
  const steps = [];
  // The road if nothing reaches the goal on the way and every risky wax works.
  for (let s = 0, h = 0, c = 0, n = own.swirled, rolled = 0; steps.length < 12;) {
    const { act } = best(s, h, c, 0, n, rolled);
    if (!act) break;
    if (steps.at(-1)?.act === act) steps.at(-1).times++; else steps.push({ act, times: 1 });
    if (act === "soft") s++; if (act === "hard") h++; if (act === "caustic") c++;
    if (act === "swirled") { n--; rolled = 1; }
  }
  return {
    met, act: met ? null : first.act, chance: met ? 1 : mean(first.ok), broken: met ? 0 : mean(first.broken), steps: met ? [] : steps,
    options: KINDS.map(act => { const o = option(act, 0, 0, 0, 0, own.swirled, 0); return { act, chance: o ? mean(o.ok) : null, broken: o ? mean(o.broken) : 0 }; }),
    // What one more of each wax would add to the chance.
    more: Object.fromEntries(KINDS.map(k => { const have = { ...own, [k]: own[k] + 1 }; return [k, mean(solve(have).best(0, 0, 0, 0, have.swirled, 0).ok)]; })),
    decide: (s, h, c, f, n, rolled) => best(s, h, c, f, n, rolled).act,
  };
}
if (typeof module !== "undefined") module.exports = { makePlan };
