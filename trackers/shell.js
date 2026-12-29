// To add a tracker, write an object like the ones in planters.js or timers.js, load its file
// in index.html and list it here. It needs: id, name, key, fresh(), read(text), badge(state, now),
// view(state, now), act(state, data, now, change) and input(state, element, change).
// leave() is optional and runs when the tab is left.
const TRACKERS = [planters, timers, beesmas, stickers, crafting, beequips, robo, luck, news];
const $ = id => document.getElementById(id), store = {};
let tracker = TRACKERS[0], before = null, timer, shown = "", pressing = false, owed = false, leaving = false, typing = false, soon, written = "";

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
  const was = $("toast").firstChild;
  if (!text) motion.leave($("toast"));
  $("toast").innerHTML = text ? `<span>${text}</span>${undo ? '<button data-act="undo">Undo</button>' : "<span></span>"}` : "";
  if (text && !was) motion.arrive($("toast"));
  if (text) timer = setTimeout(() => toast(""), 12000);
}
function change(text, fn) {
  const old = backup();
  fn();
  if (text) { before = old; toast(text, true); }
  // Undo would also take back whatever came after it, so a newer change ends it.
  else if (before && backup() !== old) { before = null; toast(""); }
  save(); draw(typing ? "type" : "");
}
// The page may get shorter than where the screen is. It keeps that room, or everything would drop at once.
let bare = 0, room = 0;
function keepRoom(y) {
  const short = y + innerHeight - bare;
  $("view").style.minHeight = short > 0 ? `${Math.ceil(room + short)}px` : "";
}
function measure(y) {
  $("view").style.minHeight = "";
  bare = document.documentElement.scrollHeight; room = $("view").offsetHeight;
  keepRoom(y); scrollTo(0, y);
}
addEventListener("scroll", () => { if ($("view").style.minHeight) keepRoom(scrollY); }, { passive: true });
const badges = t => TRACKERS.map(tr => tr.badge(store[tr.id], t));
function draw(kind = "", way = 0) {
  if (pressing) { owed = true; return; }
  if (leaving) { setTimeout(() => draw(kind, way)); return; }
  clearTimeout(soon);
  const t = Date.now(), a = document.activeElement, n = badges(t);
  const mark = a?.dataset && Object.keys(a.dataset).length
    ? Object.entries(a.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())}="${CSS.escape(v)}"]`).join("") : null;
  const top = a?.getClientRects().length ? a.getBoundingClientRect().top : null, y = scrollY;
  const act = a?.dataset?.act, place = act ? [...document.querySelectorAll(`[data-act="${act}"]`)].indexOf(a) : 0, inside = $("view").contains(a);
  const title = act && inside ? [...document.querySelectorAll("#view h2")].filter(h => h.compareDocumentPosition(a) & 4).pop() : null, said = title?.textContent, high = title?.getBoundingClientRect().top;
  const caret = a?.type === "search" ? a.selectionStart : null;
  const open = new Set([...document.querySelectorAll("details[open][data-keep]:not(.shutting)")].map(d => d.dataset.keep));
  const slid = $("nav").scrollLeft, pasted = $("backup") && $("backup").value !== written ? $("backup").value : null;
  const old = motion.look(), sideways = kind === "tab" ? [] : [...document.querySelectorAll("#view .week, #view .scroll")].map(x => x.scrollLeft);
  $("nav").innerHTML = TRACKERS.map((tr, i) => `<a href="#${tr.id}"${tr === tracker ? ' aria-current="page"' : ""}>${tr.name}${
    n[i] ? `<span class="bubble">${n[i]}<span class="sr"> ready</span></span>` : ""}</a>`).join("");
  $("nav").scrollLeft = slid;
  const html = tracker.view(store[tracker.id], t);
  if (old) { old.nodes = [...$("view").childNodes]; $("view").replaceChildren(); }
  $("view").innerHTML = html + `<div class="more">${fold("backup", "Backup", "Move your progress to another browser, or keep a copy", `<p class="sub">Your progress lives in this browser. Copy this text and paste it in the other one.</p>
    <textarea id="backup" aria-label="Backup text" spellcheck="false"></textarea>
    <button data-act="copy">Copy</button> <button data-act="restore">Restore from this text</button> <span id="note" role="status"></span>`)}</div>`;
  written = backup();
  $("backup").value = pasted ?? written;
  document.querySelectorAll("details[data-keep]").forEach(d => { d.open = open.has(d.dataset.keep); });
  document.querySelectorAll("#view .week, #view .scroll").forEach((x, i) => { x.scrollLeft = sideways[i] || 0; });
  const el = mark && document.querySelector(mark), same = act ? [...document.querySelectorAll(`[data-act="${act}"]`)] : [];
  // What you pressed stays under the pointer, even when something above it grows or shrinks.
  // When it is gone, the title above it stays, so only what comes after it closes the gap.
  $("view").style.minHeight = "";
  bare = document.documentElement.scrollHeight; room = $("view").offsetHeight;
  if (kind !== "tab") {
    const stays = el || (said && [...document.querySelectorAll("#view h2")].find(h => h.textContent === said)), was = el ? top : high;
    const by = was != null && stays?.getClientRects().length ? stays.getBoundingClientRect().top + scrollY - y - was : 0;
    let to = Math.max(0, y + by);
    if (kind === "page") {
      const list = document.querySelector("#view [data-pages]"), start = list ? list.getBoundingClientRect().top + scrollY - 16 : 0;
      if (list && start < to) to = Math.max(0, start);
    }
    keepRoom(to); scrollTo(0, to);
  } else scrollTo(0, 0);
  if (mark) {
    // When the pressed thing is gone, the keyboard goes on from the next one like it.
    (el || (inside && (same[Math.min(place, same.length - 1)] || $("view"))) || null)?.focus({ preventScroll: true });
    if (el && caret !== null) el.setSelectionRange(caret, caret);
  }
  shown = n.join();
  const all = n.reduce((x, y) => x + y, 0);
  document.title = (all ? `(${all}) ` : "") + `${tracker.name}, Hive Almanac for Bee Swarm Simulator`;
  motion.run(old, kind, way);
  if (el?.matches(".tog")) motion.pop(el, "::before");
}
// Redraws only the parts marked with data-part, so the box being typed in keeps its caret.
function drawParts() {
  const fresh = document.createElement("template"), old = motion.look();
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
  motion.fill(old);
}
function route() {
  const was = TRACKERS.indexOf(tracker), first = !$("nav").firstChild;
  tracker.leave?.();
  tracker = TRACKERS.find(tr => tr.id === location.hash.slice(1)) || TRACKERS[0];
  pinned = {}; draw("tab", first ? 0 : Math.sign(TRACKERS.indexOf(tracker) - was));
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
  const lid = e.target.closest("summary");
  if (lid && motion.toggle(lid.parentElement, () => measure(scrollY))) e.preventDefault();
  const button = e.target.closest("[data-act]"), d = button && { ...button.dataset };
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
  } else if (d.act === "calfile") saveEvent(d.name, +d.at);
  else if (d.act === "view") {
    const all = [...button.parentElement.children], way = Math.sign(all.indexOf(button) - all.findIndex(x => x.ariaPressed === "true"));
    views[d.k] = d.v; draw("view", way);
  }
  else if (d.act === "page") {
    if (button.ariaDisabled !== "true") { pages[d.k].at = Math.max(0, pages[d.k].at + +d.n); draw("page", +d.n); }
  } else {
    const drop = button.closest(".plot")?.querySelector(".drop svg"), art = drop?.cloneNode(true), from = drop?.getBoundingClientRect(), box = button.getBoundingClientRect(), had = Object.entries(store.planters.stock).map(([k, x]) => [k, x[0]]);
    tracker.act(store[tracker.id], d, Date.now(), change);
    const more = art && had.find(([k, n]) => store.planters.stock[k][0] > n);
    if (more) motion.collect(from, art, document.querySelector(`.goal.${more[0]} svg`));
    if (["yes", "lucky", "craft", "open", "quest"].includes(d.act) && button.matches(".main")) motion.burst(box);
  }
});
// The Tab key reports the change before it moves on, so the redraw waits for the next box to have the focus.
document.addEventListener("change", e => {
  if (e.target.type === "search") return;
  leaving = e.target.matches("input:not([type=checkbox])");
  try { tracker.input(store[tracker.id], e.target, change); } finally { leaving = false; }
});
document.addEventListener("input", e => {
  if (e.target.type === "search") { typing = true; try { tracker.input(store[tracker.id], e.target, change); } finally { typing = false; } }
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
  const t = Date.now(), busy = document.activeElement?.matches("input:not([type=checkbox]), select, option, textarea");
  let over = false;
  document.querySelectorAll("[data-left]").forEach(el => { el.textContent = span(+el.dataset.left - t); over ||= +el.dataset.left <= t; });
  if (!busy && (over || badges(t).join() !== shown || t % 6e5 < 2e4)) draw();
}, 2e4);
TRACKERS.forEach(load);
route();
