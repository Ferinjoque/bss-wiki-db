// To add a tracker, write an object like the ones in planters.js or timers.js, load its file
// in index.html and list it here. It needs: id, name, key, fresh(), read(text), badge(state, now),
// view(state, now), act(state, data, now, change) and input(state, element, change).
// leave() is optional and runs when the tab is left.
const TRACKERS = [planters, beesmas, crafting, timers, stickers, beequips];
const $ = id => document.getElementById(id), store = {};
let tracker = TRACKERS[0], before = null, timer, shown = "", pressing = false, owed = false, leaving = false, soon, written = "";

function load(tr) {
  try { const saved = localStorage.getItem(tr.key); store[tr.id] = saved ? tr.read(saved) : tr.fresh(); }
  catch { store[tr.id] = tr.fresh(); toast(`The saved ${tr.name} data could not be read, so it starts fresh.`); }
}
function save() {
  try { TRACKERS.forEach(tr => localStorage.setItem(tr.key, JSON.stringify(store[tr.id]))); }
  catch { toast("This browser is not saving your progress. Copy the text under Backup before you close it."); }
}
const backup = () => JSON.stringify({ v: 2, trackers: store });
// Returns only the trackers found in the text, so a backup of one leaves the others alone.
function readAll(text) {
  const b = JSON.parse(text), parts = b?.v === 2 ? b.trackers : b?.plots ? { planters: b } : null, out = {};
  for (const tr of TRACKERS) if (parts?.[tr.id]) out[tr.id] = tr.read(JSON.stringify(parts[tr.id]));
  if (!Object.keys(out).length) throw new Error("not a backup");
  return out;
}
function toast(text, undo) {
  clearTimeout(timer);
  $("toast").innerHTML = text ? `<span>${text}</span>${undo ? '<button data-act="undo">Undo</button>' : "<span></span>"}` : "";
  if (text) timer = setTimeout(() => { $("toast").innerHTML = ""; }, 12000);
}
function change(text, fn) {
  const old = backup();
  fn();
  if (text) { before = old; toast(text, true); }
  // Undo would also take back whatever came after it, so a newer change ends it.
  else if (before && backup() !== old) { before = null; toast(""); }
  save(); draw();
}
const badges = t => TRACKERS.map(tr => tr.badge(store[tr.id], t));
function draw() {
  if (pressing) { owed = true; return; }
  if (leaving) { setTimeout(draw); return; }
  clearTimeout(soon);
  const t = Date.now(), a = document.activeElement, n = badges(t);
  const mark = a?.dataset && Object.keys(a.dataset).length
    ? Object.entries(a.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())}="${CSS.escape(v)}"]`).join("") : null;
  const top = a?.getClientRects().length ? a.getBoundingClientRect().top : null, y = scrollY;
  const act = a?.dataset?.act, place = act ? [...document.querySelectorAll(`[data-act="${act}"]`)].indexOf(a) : 0, inside = $("view").contains(a);
  const caret = a?.type === "search" ? a.selectionStart : null;
  const open = new Set([...document.querySelectorAll("details[open][data-keep]")].map(d => d.dataset.keep));
  const slid = $("nav").scrollLeft, pasted = $("backup") && $("backup").value !== written ? $("backup").value : null;
  $("nav").innerHTML = TRACKERS.map((tr, i) => `<a href="#${tr.id}"${tr === tracker ? ' aria-current="page"' : ""}>${tr.name}${
    n[i] ? `<span class="bubble">${n[i]}<span class="sr"> ready</span></span>` : ""}</a>`).join("");
  $("nav").scrollLeft = slid;
  $("view").innerHTML = tracker.view(store[tracker.id], t) + `<div class="more"><details data-keep="backup"><summary>Backup</summary>
    <p class="sub">Your progress lives in this browser. Keep a copy of this text somewhere safe.</p>
    <textarea id="backup" aria-label="Backup text" spellcheck="false"></textarea>
    <button data-act="copy">Copy</button> <button data-act="restore">Restore from this text</button> <span id="note" role="status"></span></details></div>`;
  written = backup();
  $("backup").value = pasted ?? written;
  document.querySelectorAll("details[data-keep]").forEach(d => { d.open = open.has(d.dataset.keep); });
  const el = mark && document.querySelector(mark);
  // What you pressed stays under the pointer, even when something above it grows or shrinks.
  scrollTo(0, y);
  if (top !== null && el?.getClientRects().length) scrollBy(0, el.getBoundingClientRect().top - top);
  if (mark) {
    // When the pressed thing is gone, the keyboard goes on from the next one like it.
    const same = act ? [...document.querySelectorAll(`[data-act="${act}"]`)] : [];
    (el || (inside && (same[Math.min(place, same.length - 1)] || $("view"))) || null)?.focus({ preventScroll: true });
    if (el && caret !== null) el.setSelectionRange(caret, caret);
  }
  shown = n.join();
  const all = n.reduce((x, y) => x + y, 0);
  document.title = (all ? `(${all}) ` : "") + tracker.name;
}
// Redraws only the parts marked with data-part, so the box being typed in keeps its caret.
function drawParts() {
  const fresh = document.createElement("template");
  fresh.innerHTML = tracker.view(store[tracker.id], Date.now());
  document.querySelectorAll("#view [data-part]").forEach(el => {
    const next = fresh.content.querySelector(`[data-part="${el.dataset.part}"]`);
    if (next && next.outerHTML !== el.outerHTML) { el.innerHTML = next.innerHTML; el.className = next.className; }
  });
  document.querySelectorAll("#view input[data-live]").forEach(el => {
    const wrong = fresh.content.getElementById(el.id)?.getAttribute("aria-invalid");
    if (wrong) el.setAttribute("aria-invalid", wrong); else el.removeAttribute("aria-invalid");
  });
  if ($("backup").value === written) $("backup").value = written = backup();
}
function route() {
  tracker.leave?.();
  tracker = TRACKERS.find(tr => tr.id === location.hash.slice(1)) || TRACKERS[0];
  pinned = {}; draw(); scrollTo(0, 0);
  const tab = $("nav").querySelector("[aria-current]");
  $("nav").scrollLeft = tab.offsetLeft - ($("nav").clientWidth - tab.offsetWidth) / 2;
}

// Leaving a number box saves it and redraws the page. That waits until the mouse is up,
// or the button being pressed would be replaced before its click arrives.
const release = () => { pressing = false; if (owed) { owed = false; draw(); } };
document.addEventListener("mousedown", e => { pressing = !e.target.closest("select"); });
document.addEventListener("mouseup", () => setTimeout(release));
addEventListener("blur", release);

document.addEventListener("click", async e => {
  pressing = false;
  const d = e.target.closest("[data-act]")?.dataset;
  if (!d) return;
  if (d.act === "undo") {
    if (before) { Object.assign(store, readAll(before)); before = null; toast(""); save(); draw(); }
  } else if (d.act === "copy") {
    $("backup").select();
    try { await navigator.clipboard.writeText($("backup").value); $("note").textContent = "Copied."; }
    catch { $("note").textContent = "Press Ctrl+C to copy."; }
  } else if (d.act === "restore") {
    let s;
    try { s = readAll($("backup").value); } catch { $("note").textContent = "This text is not a tracker backup."; return; }
    written = $("backup").value;
    change("Backup restored.", () => Object.assign(store, s));
  } else tracker.act(store[tracker.id], d, Date.now(), change);
});
// The Tab key reports the change before it moves on, so the redraw waits for the next box to have the focus.
document.addEventListener("change", e => {
  if (e.target.type === "search") return;
  leaving = e.target.matches("input:not([type=checkbox])");
  try { tracker.input(store[tracker.id], e.target, change); } finally { leaving = false; }
});
document.addEventListener("input", e => {
  if (e.target.type === "search") tracker.input(store[tracker.id], e.target, change);
  if (e.target.dataset.live) {
    clearTimeout(soon);
    soon = setTimeout(() => { tracker.input(store[tracker.id], e.target, (_, fn) => { fn(); save(); drawParts(); }); }, 350);
  }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.dataset?.enter) document.querySelector(`[data-act="${e.target.dataset.enter}"]`)?.click(); });
addEventListener("hashchange", () => { toast(""); route(); });
addEventListener("storage", e => { const tr = TRACKERS.find(x => x.key === e.key); if (tr) { load(tr); before = null; draw(); } });
// Only the numbers move while something is running, so nothing jumps under the pointer.
setInterval(() => {
  const t = Date.now(), typing = document.activeElement?.matches("input:not([type=checkbox]), select, textarea");
  let over = false;
  document.querySelectorAll("[data-left]").forEach(el => { el.textContent = span(+el.dataset.left - t); over ||= +el.dataset.left <= t; });
  if (!typing && (over || badges(t).join() !== shown || t % 6e5 < 2e4)) draw();
}, 2e4);
TRACKERS.forEach(load);
route();
