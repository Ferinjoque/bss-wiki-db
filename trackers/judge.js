// Rolls beequips the way the game does, following the wiki's Module:RQValue and Module:RandomBias.
const WAXES = { soft: { points: 1, works: 1 }, hard: { points: 2, works: 0.6 }, caustic: { points: 4, works: 0.25 } };
function dice(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}
// Keys: v value or [low, high], b bias, r rounding, l linear, p scaling power. Returns the rolled number.
function rollValue(s, q, old, rnd) {
  if (typeof s === "number") return s;
  const plain = Array.isArray(s), v = plain ? s : s.v;
  if (typeof v === "number") return v;
  let out;
  if (!Array.isArray(v)) out = rollValue(v, q, old, rnd);
  else {
    const [low, high] = v, wide = high - low, b = plain ? null : s.b;
    q = Math.min(1, Math.max(0, q));
    if (!old && s.p) q **= s.p;
    if (s.l || (!old && s.p && !b)) out = low + wide * Math.min(1, q / (typeof s.l === "number" ? s.l : 1));
    else {
      const pull = old ? (b ? b[1] : 1) * q / Math.max(1, (b ? b[0] : 1) * (1 - q)) : b && q < 1 ? q ** (1 + (b[0] / b[1] - 1) * 0.5) : q;
      const any = low + rnd() * wide, how = rnd();
      out = any * (1 - how) + (low + wide * pull) * how;
    }
  }
  return !plain && s.r ? Math.floor(out / s.r + 0.5 + 1e-9) * s.r : out;
}
const scaleOf = s => s.unit === "%" ? 100 : 1;
// The game shows one decimal at most.
const seen = x => Math.round(x * 10) / 10, seenIn = (s, x) => s.unit === "x" ? Math.round(x * 100) / 100 : seen(x);

// Adds wax points to the shown values. `used` counts the upgrades each stat already took.
function addPoints(eq, values, used, q, points, caustic, rnd) {
  for (let n = 0; n < points; n++) {
    let total = 0;
    const weight = eq.stats.map((s, i) => {
      const w = s.up && used[i] < s.up.max && (caustic || !s.up.caustic) ? rollValue(s.up.w, q, eq.old, rnd) : 0;
      total += w;
      return w;
    });
    if (!total) return;
    let at = rnd() * total, i = 0;
    while (i < weight.length - 1 && (at -= weight[i]) >= 0) i++;
    while (!weight[i]) i--;
    used[i]++;
    values[i] += rollValue(eq.stats[i].up.v, q, eq.old, rnd) * scaleOf(eq.stats[i]);
  }
}
function rollOne(eq, q, wax, rnd) {
  const values = eq.stats.map(s => {
    const none = s.start || 0;
    if (!s.base || rollValue(s.base.c, q, eq.old, rnd) <= rnd()) return none;
    return (rollValue(s.base, q, eq.old, rnd) - (s.less || 0)) * scaleOf(s);
  });
  const used = eq.stats.map(() => 0);
  addPoints(eq, values, used, q, wax.caustic * 4, true, rnd);
  addPoints(eq, values, used, q, wax.soft + wax.hard * 2, false, rnd);
  return values.map((x, i) => seenIn(eq.stats[i], x));
}
// The game rounds the potential to whole stars, so the hidden value can sit half a star to each side.
const quality = (stars, rnd) => { const low = Math.max(0, stars - 0.5), high = Math.min(5, stars + 0.5); return (low + rnd() * (high - low)) / 5; };
// A few upgrades round down to nothing, like Convert Amount % on the Autumn Sunhat.
const most = s => { const v = ends(s)[1]; return s.r ? Math.floor(v / s.r + 0.5 - 1e-9) * s.r : v; };
const ends = s => { let v = s; while (v && !Array.isArray(v) && typeof v === "object") v = v.v; return Array.isArray(v) ? [Math.min(...v), Math.max(...v)] : [v, v]; };
// Lowest and highest value a stat can show with these waxes. The first number is 0 when it can be absent.
function limits(s, wax) {
  const points = wax.caustic * 4 + (s.up?.caustic ? 0 : wax.soft + wax.hard * 2), none = s.start || 0, k = scaleOf(s);
  let [low, high] = s.base ? ends(s.base).map(x => (x - (s.less || 0)) * k) : [none, none];
  if (s.base && s.base.c !== 1) { low = Math.min(low, none); high = Math.max(high, none); }
  if (s.up) high += most(s.up.v) * k * Math.min(points, s.up.max);
  return [seenIn(s, low), seenIn(s, high)];
}
const always = s => s.base?.c === 1;

// The fewest upgrades that explain each value, so a stat at its cap is left out of the next wax.
const upgradesUsed = (eq, mine) => eq.stats.map((s, i) => {
  const step = s.up ? most(s.up.v) * scaleOf(s) : 0;
  return step ? Math.min(s.up.max, Math.max(0, Math.ceil((mine[i] - limits(s, { soft: 0, hard: 0, caustic: 0 })[1]) / step - 0.01))) : 0;
});

// Compares one beequip with rerolls of the same stars and waxes. Each stat that counts is ranked
// among the rerolls, and the ranks are averaged, so a rare 1% weighs as much as a big common number.
function judge(eq, mine, stars, wax, counts, full = true) {
  const rnd = dice(7), n = 4000, use = eq.stats.map((_, i) => i).filter(i => counts[i]);
  const many = (stars, n) => Array.from({ length: n }, () => rollOne(eq, quality(stars, rnd), wax, rnd));
  const rolls = many(stars, n), sorted = use.map(i => Float64Array.from(rolls, r => r[i]).sort());
  const below = (list, x, same) => { let a = 0, b = list.length; while (a < b) { const m = a + b >> 1; if (list[m] < x || (same && list[m] === x)) a = m + 1; else b = m; } return a; };
  const score = r => use.reduce((t, i, k) => t + (below(sorted[k], r[i], false) + below(sorted[k], r[i], true)) / 2 / n, 0) / use.length;
  const scores = Float64Array.from(rolls, score).sort(), own = score(mine);
  const worse = x => below(scores, x - 1e-9, false) / n, better = x => 1 - below(scores, x + 1e-9, true) / n;
  const out = { own, scores, worse: worse(own), better: better(own) };
  if (!full) return out;
  out.stars = [0, 1, 2, 3, 4, 5].map(k => k === stars ? out.better : many(k, 1500).filter(r => score(r) > own + 1e-9).length / 1500);
  const used = upgradesUsed(eq, mine);
  out.next = Object.fromEntries(Object.entries(WAXES).map(([kind, w]) => {
    let sum = 0;
    for (let i = 0; i < 1500; i++) {
      const v = [...mine];
      addPoints(eq, v, [...used], quality(stars, rnd), w.points, kind === "caustic", rnd);
      sum += worse(score(v.map((x, k) => seenIn(eq.stats[k], x))));
    }
    return [kind, sum / 1500];
  }));
  return out;
}
if (typeof module !== "undefined") module.exports = { dice, rollValue, rollOne, addPoints, limits, judge, always, scaleOf, seenIn, upgradesUsed };
