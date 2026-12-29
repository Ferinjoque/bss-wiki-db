// Small helpers that every tracker uses.
const span = ms => {
  const m = Math.max(1, Math.ceil(ms / 6e4));
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`;
};
const about = h => `${Math.round(h * 10) / 10} h`;
const until = ms => ms > 2 * 864e5 ? `in ${Math.ceil(ms / 864e5)} days` : `in ${span(ms)}`;
const clock = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const options = (list, chosen, label = x => x) => list.map(x => `<option value="${x}"${x === chosen ? " selected" : ""}>${label(x)}</option>`).join("");
const whole = n => Math.max(0, Math.floor(+n) || 0);
// Map.groupBy, which Safari only has since version 17.4.
function groupBy(list, key) {
  const groups = new Map();
  list.forEach(x => { const k = key(x); if (groups.has(k)) groups.get(k).push(x); else groups.set(k, [x]); });
  return groups;
}
let pinned = {};
// Keeps a sorted list in the order it had when its tab was opened, so nothing jumps away when pressed.
function settle(name, key, list, id) {
  if (pinned[name]?.key !== key) pinned[name] = { key, order: new Map(list.map((x, i) => [id(x), i])) };
  const at = x => pinned[name].order.get(id(x)) ?? 1e6;
  return [...list].sort((a, b) => at(a) - at(b));
}

// Views inside a tab, and pages of a long list. shell.js handles their buttons.
const views = {}, pages = {};
const viewOf = (name, list) => list.some(([id]) => id === views[name]) ? views[name] : list[0][0];
const tabs = (name, list, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([id, text]) => `<button data-act="view" data-k="${name}" data-v="${id}" aria-pressed="${viewOf(name, list) === id}">${text}</button>`).join("")}</div>`;
// Returns the rows to show and the buttons to move. A new key, like another search, starts at the first page.
function pager(name, key, list, size) {
  if (pages[name]?.key !== key) pages[name] = { key, at: 0 };
  const p = pages[name], last = Math.max(0, Math.ceil(list.length / size) - 1), from = (p.at = Math.min(p.at, last)) * size;
  const move = (n, text, off) => `<button data-act="page" data-k="${name}" data-n="${n}"${off ? ' aria-disabled="true"' : ""}>${text}</button>`;
  return [list.slice(from, from + size), last ? `<nav class="pager" aria-label="Pages">${move(-1, "Previous", !p.at)}<span aria-live="polite">${from + 1} to ${Math.min(list.length, from + size)} of ${list.length}</span>${move(1, "Next", p.at === last)}</nav>` : ""];
}
const fold = (id, title, text, body) => `<details class="panel fold" data-keep="${id}"><summary><span class="what"><b>${title}</b><small>${text}</small></span></summary>${body}</details>`;
