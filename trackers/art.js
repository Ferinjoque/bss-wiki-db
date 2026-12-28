// The share of white, red and blue flowers in each field, then single, double and triple ones, from the wiki.
const MIX = {
  "Dandelion": [0.85, 0.05, 0.1, 0.85, 0.15, 0],
  "Bamboo": [0.25, 0, 0.75, 0.2, 0.75, 0.05],
  "Pine Tree": [0.15, 0, 0.85, 0.05, 0.45, 0.5],
  "Mushroom": [0.3, 0.7, 0, 0.9, 0.1, 0],
  "Spider": [1, 0, 0, 0.1, 0.8, 0.1],
  "Stump": [0.2, 0.075, 0.85, 0, 0, 1],
  "Rose": [0.15, 0.85, 0, 0.05, 0.45, 0.5],
  "Sunflower": [0.7, 0.15, 0.15, 0.9, 0.1, 0],
  "Pineapple": [0.9, 0.05, 0.05, 0.2, 0.5, 0.3],
  "Pumpkin": [0.6, 0.2, 0.2, 0, 0.3, 0.7],
  "Blue Flower": [0.3, 0, 0.7, 0.9, 0.1, 0],
  "Strawberry": [0.25, 0.75, 0, 0.2, 0.75, 0.05],
  "Coconut": [0.85, 0.08, 0.04, 0, 0, 1],
  "Clover": [0.333, 0.333, 0.333, 0.5, 0.5, 0],
  "Cactus": [0.05, 0.333, 0.333, 0, 0.5, 0.5],
  "Mountain Top": [0, 0.333, 0.333, 0, 0, 1],
  "Pepper": [0.15, 0.85, 0, 0, 0, 1],
};
const fullName = f => f + (f === "Pine Tree" ? " Forest" : ["Pineapple", "Pumpkin", "Pepper"].includes(f) ? " Patch" : " Field");
const PETALS = ["oklch(98% .01 100)", "oklch(64% .21 25)", "oklch(60% .17 255)"];
const HEX = "M82 10H238L310 139L238 268H82L10 139Z";
const fieldArt = {};
function field(name) {
  if (fieldArt[name]) return fieldArt[name];
  let seed = [...name].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7), out = "";
  const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 2 ** 32;
  const draw = w => { let r = rnd() * (w[0] + w[1] + w[2]), i = 0; while (i < 2 && (r -= w[i]) > 0) i++; return i; };
  const SPOTS = [[[16, 16, 1]], [[10, 11, .78], [22, 21, .78]], [[16, 9, .68], [9, 22, .68], [23, 22, .68]]];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 10; x++) {
    if ((x + y) % 2) out += `<rect x="${x * 32}" y="${y * 32 - 5}" width="32" height="32" fill="oklch(73% .15 140)"/>`;
    const kind = draw(MIX[name].slice(0, 3)), size = draw(MIX[name].slice(3));
    for (const [dx, dy, s] of SPOTS[size]) out += `<use href="#flower${kind}" transform="translate(${x * 32 + dx} ${y * 32 - 5 + dy}) scale(${s})"/>`;
  }
  return fieldArt[name] = `<rect width="320" height="278" fill="oklch(77% .15 138)"/>${out}`;
}
const DARK = "oklch(28% .06 265)", SOIL = `<ellipse cx="50" cy="19" rx="31" ry="6.500" fill="oklch(36% .05 50)"/>`;
const clay = (a, b, c) => `<path d="M20 34L28 92Q50 100 72 92L80 34Z" fill="${b}"/><path d="M22 47l9 9 9-9 10 9 10-9 9 9 9-9-1 9-8 8-9-8-10 8-10-8-9 8-8-8z" fill="${c}"/><circle cx="36" cy="79" r="3" fill="${c}"/><circle cx="50" cy="82" r="3" fill="${c}"/><circle cx="64" cy="79" r="3" fill="${c}"/><path d="M13 18Q50 5 87 18V36Q50 46 13 36Z" fill="${a}"/>`;
const POTS = {
  "Plastic": `<path d="M22 34L27 66 33 70 36 92Q50 97 64 92L67 70 73 66 78 34Z" fill="oklch(73% .1 78)"/><path d="M13 18Q50 5 87 18V38Q50 47 13 38Z" fill="oklch(81% .1 80)"/>`,
  "Candy": `<path d="M20 34L28 92Q50 100 72 92L80 34Z" fill="oklch(52% .11 350)"/><path d="M22 48Q50 60 78 48M24 64Q50 76 76 64M26 80Q50 92 74 80" fill="none" stroke="oklch(93% .015 250)" stroke-width="5"/><path d="M13 18Q50 5 87 18V36Q50 46 13 36Z" fill="oklch(74% .13 345)"/><circle cx="17" cy="28" r="5" fill="oklch(62% .15 245)"/><circle cx="33" cy="33" r="5" fill="oklch(66% .2 25)"/><circle cx="50" cy="35" r="5" fill="oklch(68% .17 145)"/><circle cx="67" cy="33" r="5" fill="oklch(83% .15 85)"/><circle cx="83" cy="28" r="5" fill="oklch(62% .15 245)"/>`,
  "Red Clay": clay("oklch(60% .2 28)", "oklch(68% .16 28)", "oklch(44% .13 28)"),
  "Blue Clay": clay("oklch(55% .19 260)", "oklch(66% .15 260)", "oklch(41% .14 262)"),
  "Tacky": `<path d="M26 34Q10 60 34 90Q50 98 66 90Q90 60 74 34Z" fill="oklch(78% .07 120)"/><path d="M26 38L52 94M74 38L48 94" stroke="oklch(54% .17 258)" stroke-width="5"/><path d="M50 50l9 11-9 11-9-11z" fill="oklch(50% .2 25)"/><path d="M13 18Q50 5 87 18V36Q50 46 13 36Z" fill="oklch(83% .14 88)"/><path d="M25 22v18l9-8zM75 22v18l-9-8zM44 26l6 14 6-14z" fill="oklch(52% .15 310)"/>`,
  "Pesticide": `<path d="M18 30L30 50 18 74 28 92Q50 100 72 92L82 74 70 50 82 30Z" fill="oklch(52% .17 143)"/><path d="M13 18Q50 5 87 18L82 34Q50 44 18 34Z" fill="oklch(60% .18 143)"/><path d="M50 53L67 82H33Z" fill="oklch(84% .16 85)" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 73l-5-9h10zM49 75l-10 1 4 5zM51 75l10 1-4 5z" fill="${DARK}"/>`,
};
const pot = (planter, size) => `<svg width="${size}" height="${size}" viewBox="8 6 84 92" aria-hidden="true">${POTS[planter]}${SOIL}</svg>`;
const WAX = {
  caustic: `<path d="M10 14q0 5-2 7M15 14q1 6 0 8" stroke="var(--caustic-ink)" stroke-width="2.200" stroke-linecap="round" fill="none"/>`,
  swirled: `<path d="M12 12q3-2 3 1t-4 3-5-4 5-6 7 6" stroke="var(--swirled-ink)" stroke-width="1.900" stroke-linecap="round" fill="none"/>`,
  soft: `<path d="M7.500 9.500q2-3 5-3" stroke="oklch(98% .02 90)" stroke-width="2.200" stroke-linecap="round" fill="none"/>`,
};
const wax = (kind, size, maybe) => WAX[kind] ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3H17L22 12L17 21H7L2 12Z" fill="${maybe ? "none" : `var(--${kind})`}" stroke="var(--${kind}-ink)" stroke-width="1.800" stroke-linejoin="round"/>${maybe ? `<path d="M9.500 9.500q0-2.500 2.500-2.500t2.500 2.300-2.500 3.700M12 16.300v.2" stroke="var(--${kind}-ink)" stroke-width="2" stroke-linecap="round" fill="none"/>` : WAX[kind]}</svg>`
  : `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="var(--other)" stroke="var(--other-ink)" stroke-width="1.800"/><g fill="var(--other-ink)"><circle cx="8" cy="8" r="1.700"/><circle cx="16" cy="8" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="8" cy="16" r="1.700"/><circle cx="16" cy="16" r="1.700"/></g></svg>`;
function sprout(part, kind) {
  const leaf = "oklch(58% .16 145)", leaf2 = "oklch(66% .17 142)";
  const pair = (y, w) => `<path d="M160 ${y}q-${w * .4}-${w * .8}-${w}-${w * .6}q${w * .2} ${w * .7} ${w} ${w * .6}z" fill="${leaf}"/><path d="M160 ${y - 5}q${w * .4}-${w * .8} ${w}-${w * .6}q-${w * .2} ${w * .7}-${w} ${w * .6}z" fill="${leaf2}"/>`;
  const petals = part >= 1 ? [0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="160" cy="60" rx="10" ry="16" transform="rotate(${a} 160 77)" fill="var(--${kind})" stroke="var(--${kind}-ink)" stroke-width="2"/>`).join("") + `<circle cx="160" cy="77" r="9" fill="${PETALS[0]}" stroke="var(--${kind}-ink)" stroke-width="2"/>` : `<circle cx="160" cy="90" r="${4 + part * 7}" fill="${leaf2}"/>`;
  return `<g class="plant" transform="translate(${160 * (1 - (.3 + .7 * part))} ${164 * (1 - (.3 + .7 * part))}) scale(${.3 + .7 * part})"><path d="M160 164V84" stroke="${leaf}" stroke-width="7" stroke-linecap="round"/>${pair(150, 40)}${part > .4 ? pair(122, 32) : ""}${petals}</g>`;
}
function cell(i, planter, fieldName, part, kind) {
  return `<svg viewBox="-2 -2 324 284" aria-hidden="true"><clipPath id="hex${i}"><path d="${HEX}"/></clipPath>
    <path class="edge" d="${HEX}" transform="translate(0 4)"/>
    <g clip-path="url(#hex${i})">${fieldName ? field(fieldName) : ""}<ellipse cx="160" cy="232" rx="62" ry="17" fill="oklch(30% .08 145 / .45)"/>
      ${planter ? `<g class="pot"><g transform="translate(107 143)"><g transform="scale(1.060)">${POTS[planter]}${SOIL}</g></g>${part === null ? "" : sprout(part, kind)}</g>` : ""}</g>
    ${part >= 1 ? `<path class="glow" d="${HEX}" transform="translate(16 13.900) scale(.9)"/>` : ""}
    <path class="base" d="${HEX}"/><path class="ring" d="${HEX}" pathLength="1" ${part >= 1 ? "" : `stroke-dasharray="1" stroke-dashoffset="${1 - (part ?? 0)}"`}${part ? "" : ' visibility="hidden"'}/></svg>`;
}
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${PETALS.map((c, i) =>
  `<g id="flower${i}">${[0, 72, 144, 216, 288].map(a => `<circle cy="-5.500" r="4.600" transform="rotate(${a})" fill="${c}"/>`).join("")}<circle r="3.400" fill="oklch(85% .16 88)"/></g>`).join("")}</defs></svg>`);
