// How things move. A press redraws the whole tab, so this file compares where everything was with
// where it is now. What stayed glides there, what is new comes in, and what left fades out in a copy.
const motion = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), OUT = "cubic-bezier(.22, 1, .36, 1)", IN = "cubic-bezier(.5, 0, .9, .6)";
  const MOVES = "section, .head, h2, h3, li, tr, .panel, .goal, .goals, .chips > button, .owned label, .pager, .filters, .more, .scroll, p.sub";
  const root = () => document.getElementById("view");
  const seen = box => box.bottom > 0 && box.top < innerHeight && box.width > 0;
  const play = (el, frames, ms, more) => el.animate(frames, { duration: ms, easing: OUT, ...more });

  // Names each part by what it says, so a row is still the same row after it changes places.
  function parts(at) {
    const names = new Map(), count = {};
    at.querySelectorAll(MOVES).forEach(el => {
      if (el.parentElement.closest(".week, .path, .ghost")) return;
      const tag = el.localName, before = el.previousElementSibling, head = h => h.textContent.replace(/\d+/g, "#");
      const said = /^h\d$/.test(tag) ? head(el) : tag === "li" || tag === "tr" ? (el.querySelector("b, h2, h3, th, button, a") || el).textContent
        : el.matches(".owned label, .chips > button") ? el.textContent : tag !== "p" && before && /^H\d$/.test(before.tagName) ? head(before) : "";
      const name = `${tag}|${el.classList.contains("panel") && tag !== "li" ? "panel" : tag === "li" ? (el.classList.contains("panel") ? "card" : "") : el.classList[0] || ""}|${said}`;
      names.set(`${name}|${count[name] = (count[name] || 0) + 1}`, el);
    });
    return names;
  }
  const chosen = () => new Map([...document.querySelectorAll("#nav [aria-current], #view .seg [aria-pressed=true]")].map(el => [el.closest("[aria-label]").getAttribute("aria-label"), el]));
  const fills = at => [...at.querySelectorAll(".meter i, .ring")].map(el => [el, el.localName === "i" ? el.style.transform : getComputedStyle(el).strokeDashoffset]);
  const numbers = () => [...document.querySelectorAll("#nav .bubble, #view .num, #view .odds b")].map(el => el.textContent);
  const bars = () => [...document.querySelectorAll("#view .dist rect")].map(el => +el.getAttribute("height"));

  function look() {
    if (calm.matches) return null;
    const at = root();
    return { at: at.getBoundingClientRect(), parts: new Map([...parts(at)].map(([k, el]) => [k, { el, box: el.getBoundingClientRect() }])),
      chosen: new Map([...chosen()].map(([k, el]) => [k, el.getBoundingClientRect()])), fills: fills(at).map(x => x[1]), numbers: numbers(), bars: bars(), nodes: null };
  }
  // The old page keeps fading for a moment. It can't be clicked, focused, read aloud or found by an id.
  function ghost(old, gone, x) {
    const g = document.createElement("div");
    g.className = "wrap ghost"; g.inert = true; g.setAttribute("aria-hidden", "true");
    g.style.cssText = `left:${old.at.left}px;top:${old.at.top}px;width:${old.at.width}px`;
    g.append(...old.nodes);
    g.querySelectorAll("*").forEach(el => {
      if (el.id && !el.closest("svg")) el.removeAttribute("id");
      for (const n of Object.keys(el.dataset)) if (n !== "label") delete el.dataset[n];
    });
    if (gone) { g.style.visibility = "hidden"; old.parts.forEach(({ el }, k) => { el.style.visibility = gone.has(k) ? "visible" : "hidden"; }); }
    document.body.append(g);
    play(g, [{ opacity: 1 }, { opacity: 0, transform: `translateX(${-x}px)` }], 100, { easing: IN, fill: "forwards" }).finished.finally(() => g.remove());
  }
  // One light tab slides behind the names of the choices.
  function slide(old) {
    chosen().forEach((el, k) => {
      const was = old.chosen.get(k), now = el.getBoundingClientRect();
      if (!was || !now.width || (Math.abs(was.left - now.left) < 1 && Math.abs(was.width - now.width) < 1)) return;
      play(el, [{ transform: `translate(${was.left + was.width / 2 - now.left - now.width / 2}px, ${k === "Trackers" ? was.top - now.top : 0}px) scaleX(${was.width / now.width})` }, { transform: "none" }], 280, { pseudoElement: "::before" });
    });
  }
  function fill(old) {
    const now = fills(root());
    if (now.length === old.fills.length) now.forEach(([el, to], i) => {
      if (to !== old.fills[i]) play(el, el.localName === "i" ? [{ transform: old.fills[i] }, { transform: to }] : [{ strokeDashoffset: old.fills[i] }, { strokeDashoffset: to }], 500);
    });
    const said = numbers();
    if (said.length === old.numbers.length) document.querySelectorAll("#nav .bubble, #view .num, #view .odds b").forEach((el, i) => { if (said[i] !== old.numbers[i]) pop(el); });
    document.querySelectorAll("#view .dist rect").forEach((el, i) => {
      const to = +el.getAttribute("height"), from = old.bars[i] ?? 0;
      if (to && from !== to) play(el, [{ transform: `scaleY(${from / to})` }, { transform: "none" }], 420, { delay: old.bars.length ? 0 : i * 9, fill: "backwards" });
    });
  }
  const pop = (el, pseudo) => play(el, [{ transform: "scale(1.35)" }, { transform: "none" }], 260, pseudo && { pseudoElement: pseudo });

  // kind: "tab" for another tracker, "view" and "page" for another part of it, "type" while searching. way: -1 left, 1 right.
  function run(old, kind, way) {
    if (!old || calm.matches) return;
    const at = root(), x = way * 22;
    slide(old);
    if (kind === "tab") {
      ghost(old, null, x);
      [...at.children].forEach((el, i) => play(el, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], 300, { delay: 80 + i * 35, fill: "backwards" }));
      return;
    }
    fill(old);
    const now = parts(at), moved = new Map(), gone = new Set();
    const boxes = new Map([...now].map(([k, el]) => [el, el.getBoundingClientRect()]));
    let order = 0;
    old.parts.forEach(({ box }, k) => { if (!now.has(k) && seen(box)) gone.add(k); });
    const fresh = new Set([...now].filter(([k]) => !old.parts.has(k)).map(([, el]) => el));
    now.forEach((el, k) => {
      const box = boxes.get(el), above = el.parentElement.closest(MOVES), was = old.parts.get(k)?.box;
      if (fresh.has(el)) {
        moved.set(el, moved.get(above) || [0, 0]);
        for (let up = above; up; up = up.parentElement.closest(MOVES)) if (fresh.has(up)) return;
        if (!seen(box)) return;
        const quick = kind === "type";
        play(el, [{ opacity: 0, transform: quick ? "none" : way ? `translateX(${x}px)` : "translateY(12px)" }, { opacity: 1, transform: "none" }], quick ? 140 : 260, { delay: quick ? 0 : 70 + Math.min(order++, 9) * 18, fill: "backwards" });
        return;
      }
      const base = moved.get(above) || [0, 0], by = [was.left - box.left, was.top - box.top], dx = by[0] - base[0], dy = by[1] - base[1];
      // A part that was far away or hidden just appears, a long flight across the page only distracts.
      if (!was.width || !box.width || (!seen(was) && !seen(box)) || Math.abs(by[1]) > innerHeight * .7) { moved.set(el, base); return; }
      moved.set(el, by);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      const far = Math.hypot(dx, dy) > 90;
      if (far) el.classList.add("flying");
      play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], far ? 420 : 280).finished.then(() => el.classList.remove("flying"), () => {});
    });
    if (gone.size && kind !== "type") ghost(old, gone, x);
  }

  // The wax jumps out of the planter and lands on its goal.
  function collect(from, art, to) {
    if (calm.matches || !to) return;
    const end = to.getBoundingClientRect(), dx = end.left + end.width / 2 - from.left - from.width / 2, dy = end.top + end.height / 2 - from.top - from.height / 2;
    const token = document.createElement("div"), inner = document.createElement("div");
    token.className = "token"; token.setAttribute("aria-hidden", "true"); token.style.cssText = `left:${from.left}px;top:${from.top}px`;
    inner.append(art); token.append(inner); document.body.append(token);
    play(token, [{ transform: "none" }, { transform: `translateX(${dx}px)` }], 620, { easing: "linear" });
    play(inner, [{ transform: "none", easing: "cubic-bezier(.2, .7, .4, 1)" }, { transform: `translateY(${Math.min(0, dy) - 70}px) scale(1.7)`, offset: .4, easing: "cubic-bezier(.6, 0, .8, .5)" }, { transform: `translateY(${dy}px) scale(1.1)` }], 620)
      .finished.finally(() => { token.remove(); if (to.isConnected) pop(to); });
  }
  // A few drops of honey for something finished.
  function burst(box) {
    if (calm.matches || !seen(box)) return;
    for (let i = 0; i < 9; i++) {
      const drop = document.createElement("i"), turn = i / 9 * Math.PI * 2 + .3, far = 46 + i % 3 * 18;
      drop.className = "honey"; drop.setAttribute("aria-hidden", "true"); drop.style.cssText = `left:${box.left + box.width / 2 - 7}px;top:${box.top + box.height / 2 - 6}px`;
      document.body.append(drop);
      play(drop, [{ transform: "scale(.6)", opacity: 1, easing: OUT }, { transform: `translate(${Math.cos(turn) * far}px, ${Math.sin(turn) * far * .8}px) scale(${1.1 + i % 3 * .4})`, opacity: 1, offset: .55, easing: "ease-in" }, { transform: `translate(${Math.cos(turn) * far * 1.1}px, ${Math.sin(turn) * far * .8 + 26}px) scale(.6)`, opacity: 0 }], 700, { easing: "linear" }).finished.finally(() => drop.remove());
    }
  }

  // What opens grows to its size and shrinks back.
  const folding = new WeakMap();
  function toggle(d, after) {
    if (calm.matches) return false;
    root().style.minHeight = `${root().offsetHeight}px`; // or measuring it closed would scroll the page
    const from = d.offsetHeight, shut = d.open && !d.classList.contains("shutting");
    folding.get(d)?.cancel();
    d.classList.remove("shutting"); d.open = !shut;
    const to = d.offsetHeight;
    d.open = true; if (shut) d.classList.add("shutting");
    d.style.overflow = "clip";
    const a = play(d, [{ height: `${from}px` }, { height: `${to}px` }], shut ? 200 : 280);
    folding.set(d, a);
    if (!shut) [...d.children].slice(1).forEach(el => play(el, [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], 280));
    a.finished.then(() => { d.style.overflow = ""; if (shut) { d.open = false; d.classList.remove("shutting"); } after(); }, () => {});
    return true;
  }
  function leave(el) {
    if (calm.matches || !el.firstChild) return;
    const copy = el.cloneNode(true);
    copy.removeAttribute("id"); copy.removeAttribute("role"); copy.inert = true; copy.setAttribute("aria-hidden", "true"); copy.querySelectorAll("[data-act]").forEach(x => x.removeAttribute("data-act"));
    el.after(copy);
    play(copy, [{ opacity: 1 }, { opacity: 0, translate: "0 16px" }], 160, { easing: IN, fill: "forwards" }).finished.finally(() => copy.remove());
  }
  const arrive = el => { if (!calm.matches) play(el, [{ opacity: 0, translate: "0 24px" }, { opacity: 1, translate: "none" }], 260); };
  return { look, run, fill: old => old && fill(old), pop: (el, p) => calm.matches || pop(el, p), collect, burst, toggle, leave, arrive };
})();
