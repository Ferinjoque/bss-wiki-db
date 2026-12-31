// Cooldowns in minutes, from each wiki page, read on 2026-12-27. Mobs return 15% faster with a Gifted Vicious Bee.
const TIMERS = [
  ["Bosses", [["king", "King Beetle", 1440, "mob"], ["tunnel", "Tunnel Bear", 2880, "mob"], ["crab", "Coconut Crab", 2160, "mob"], ["snail", "Stump Snail", 5760, "mob"], ["stickbug", "Free Stick Bug", 2160], ["mondo", "Mondo Chick", 60, "hour"]]],
  ["Mobs", [["werewolf", "Werewolf", 60, "mob"], ["spider", "Spider", 30, "mob"], ["mantis", "Mantis", 20, "mob"], ["scorpion", "Scorpions", 20, "mob"]]],
  ["Every hour or so", [["wind", "Wind Shrine", 60], ["printer", "Sticker Printer", 60], ["treat", "Treat Dispenser", 60], ["honeyd", "Honey Dispenser", 60], ["clock", "Wealth Clock", 60], ["redb", "Red Field Booster", 45], ["blueb", "Blue Field Booster", 45], ["fieldb", "Field Booster", 45], ["stack", "Sticker Stack", 60, "boost"]]],
  ["A few times a day", [["ant", "Free Ant Pass", 120], ["memory", "Memory Match", 120], ["mega", "Mega Memory Match", 240], ["night", "Night Memory Match", 480], ["extreme", "Extreme Memory Match", 480], ["blueberry", "Blueberry Dispenser", 240], ["strawberry", "Strawberry Dispenser", 240], ["coconut", "Coconut Dispenser", 240], ["storm", "Honeystorm", 240], ["hubsprout", "Sticker Sprout", 180, "cycle"]]],
  ["Once a day", [["sprout", "Special Sprout Summoner", 960], ["robo", "Free Robo Pass", 1320], ["jelly", "Free Royal Jelly", 1320], ["glue", "Glue Dispenser", 1320], ["meteor", "Mythic Meteor Shower", 1320]]],
  ["Dapper Bear's Shop", [["dapper1", "Dapper's beequip slot 1", 120, "shop"], ["dapper2", "Dapper's beequip slots 2 and 3", 240, "shop"]]],
  ["Beesmas", [["wreath", "Honey Wreath", 30], ["stockings", "Stockings", 60], ["feast", "Beesmas Feast", 90], ["snowbear", "Snowbear Summoner", 90], ["snow", "Snow Machine", 120], ["cake", "Robo Party Cake", 180], ["candles", "Honeyday Candles", 240], ["samovar", "Samovar", 360], ["lid", "Onett's Lid Art", 480], ["beacon", "Gummy Beacon", 480]]],
];
const ALL_TIMERS = TIMERS.flatMap(([group, list]) => list.map(([id, name, min, kind]) => ({ id, name, min, kind, group })));
// Each Beesmas machine appears once its quest is finished in the Beesmas tracker.
const MACHINE_QUEST = { wreath: "black", stockings: "brown", feast: "polar", snowbear: "panda", snow: "bucko", candles: "riley", samovar: "dapper", lid: "onett", cake: "robo", beacon: "gummy" };
// The wiki gives no cooldown for the Sticker Stack, so its timer is the boost, which grows 10 seconds per sticker.
const wait = (s, x) => x.kind === "boost" ? Math.min(3600, 900 + store.stickers.count * 10) * 1e3 : x.min * 6e4 * (x.kind === "mob" && s.vicious ? .85 : 1);
// The shop restocks at fixed times counted from midnight UTC, whenever you visit.
const doneUntil = (s, x, t) => x.kind === "shop" ? (Math.floor(t / wait(s, x)) + 1) * wait(s, x) : t + wait(s, x);
// The Sticker Sprout spawns in every Hive Hub at once. The wiki gives no hours, so one spawn you saw sets all the next ones.
const nextCycle = (from, every, t) => from + Math.max(0, Math.floor((t - from) / every) + 1) * every;
const backAt = (s, x, t) => x.kind === "hour" ? Math.floor(t / 36e5 + 1) * 36e5 : x.kind === "cycle" ? (s.back[x.id] ? nextCycle(s.back[x.id], wait(s, x), t) : Infinity) : s.back[x.id] || 0;
// The game announces it 5 minutes before, so the reminder does too.
const warnAt = (at, x, t) => at - 3e5 > t ? at - 3e5 : at - 3e5 + x.min * 6e4;
const long = m => m < 60 ? `${m} min` : m % 1440 === 0 ? `${m / 1440} day${m > 1440 ? "s" : ""}` : m % 60 === 0 ? `${m / 60} h` : span(m * 6e4);
const every = m => m === 60 ? "Every hour" : m === 1440 ? "Every day" : `Every ${long(m)}`;
const rhythm = (s, x) => x.kind === "boost" ? `Boost lasts ${span(wait(s, x))}` : x.kind === "shop" ? `Restocks ${every(x.min).toLowerCase()}` : every(Math.round(wait(s, x) / 6e4));
const dayClock = (at, t) => `${new Date(at).toDateString() === new Date(t).toDateString() ? "" : new Date(at).toLocaleDateString("en", { weekday: "short" }) + " "}${clock(at)}`;
const TIMER_VIEWS = [["all", "Timers"], ["pick", "Choose what to track"]];
let setting = null, reminding = false;
const timers = {
  id: "timers", name: "Timers", key: "bss-timers",
  fresh: () => ({ v: 1, back: {}, hide: ["werewolf", "spider", "mantis", "scorpion", "treat", "honeyd", "strawberry"], vicious: false }),
  read(text) {
    const s = JSON.parse(text), ids = ALL_TIMERS.map(x => x.id);
    if (s?.v !== 1 || !Array.isArray(s.hide) || typeof s.back !== "object" || !s.back) throw new Error("not timer data");
    return { v: 1, back: Object.fromEntries(ids.filter(i => Number.isFinite(s.back[i])).map(i => [i, s.back[i]])), hide: s.hide.filter(i => ids.includes(i)), vicious: !!s.vicious };
  },
  list: s => ALL_TIMERS.filter(x => !s.hide.includes(x.id) && (!MACHINE_QUEST[x.id] || store.beesmas.done.includes(MACHINE_QUEST[x.id]))),
  leave() { setting = null; reminding = false; },
  badge(s, t) { return this.list(s).filter(x => x.kind !== "hour" && x.kind !== "cycle" && s.back[x.id] && s.back[x.id] <= t).length; },
  view(s, t) {
    const list = this.list(s), ready = list.filter(x => backAt(s, x, t) <= t), waiting = list.filter(x => backAt(s, x, t) > t).sort((a, b) => backAt(s, a, t) - backAt(s, b, t));
    const groups = groupBy(ready, x => x.group);
    // Two columns of about the same height, sized by what is tracked so nothing changes sides when it is done.
    const sides = [[], []], size = [0, 0];
    groupBy(list, x => x.group).forEach((xs, g) => { const i = size[1] < size[0] ? 1 : 0; size[i] += xs.length + 1; if (groups.has(g)) sides[i].push([g, groups.get(g)]); });
    const locked = Object.entries(MACHINE_QUEST).filter(([, q]) => !store.beesmas.done.includes(q)).length;
    const now = viewOf("timers", TIMER_VIEWS);
    const typeTime = x => `<span class="btns"><input class="wide" id="left" data-enter="setleft" aria-label="Time left, like 1:20" placeholder="1:20"><button data-act="setleft" data-id="${x.id}">Set</button><button class="link" data-act="setting">Cancel</button></span>`;
    const row = x => `<li class="tick"><span class="what"><b>${x.name}</b><small>${rhythm(s, x)}</small></span>
          ${setting === x.id ? typeTime(x)
            : `<span class="btns"><button class="link" data-act="setting" data-id="${x.id}">Set time</button><button data-act="done" data-id="${x.id}">Done</button></span>`}</li>`;
    const soon = x => {
      const at = backAt(s, x, t), cycle = x.kind === "cycle", known = at < Infinity;
      const when = !known ? "Every 3 h in the Hive Hub" : x.kind === "hour" ? "On the hour" : `Around ${dayClock(at, t)}${cycle ? ", then every 3 h" : ""}`;
      const time = `<b class="time" data-left="${at}">${span(at - t)}</b>`, set = `<button class="link" data-act="setting" data-id="${x.id}">Set time</button>`;
      const right = cycle && setting === x.id ? typeTime(x) : !known ? `<span class="btns">${set}<button data-act="done" data-id="${x.id}">It spawned</button></span>`
        : reminding && x.kind !== "hour" ? `<span class="btns">${cycle ? remindButtons(`${x.name} in 5 minutes`, warnAt(at, x, t)) : remindButtons(`${x.name} is ready`, at)}</span>`
          : `<span class="btns">${time}${x.kind === "hour" ? "" : cycle ? set : `<button class="link" data-act="now" data-id="${x.id}">Ready now</button>`}</span>`;
      return `<li class="panel"><span class="what"><b>${x.name}</b><small>${when}</small></span>${right}</li>`;
    };
    return `<section class="now"><div class="head"><div><h1>${ready.length ? `${ready.length} thing${ready.length === 1 ? "" : "s"} ready` : "Nothing ready yet"}</h1><p class="sub">${now === "all" ? "Press Done after you use one in the game. Set time is for one that is already on cooldown." : "Tick what you use in the game. The rest stays off your list and out of the count."}</p></div>${tabs("timers", TIMER_VIEWS, "Show")}</div>
      ${now === "pick" ? `<div class="owned"><label><input type="checkbox" data-vicious="1"${s.vicious ? " checked" : ""}>I have a Gifted Vicious Bee, mobs return 15% faster</label></div>
      ${TIMERS.map(([g, xs]) => `<h3 class="when">${g}</h3><div class="owned">${xs.map(([id, name]) => `<label><input type="checkbox" data-track="${id}"${s.hide.includes(id) ? "" : " checked"}>${name}</label>`).join("")}</div>`).join("")}` : `
      ${groups.size ? `<h2 class="sr">Ready</h2><div class="groups">${sides.map(side => `<div>${side.map(([g, xs]) => `<h3 class="when">${g}</h3><ul class="panel rows">${xs.map(row).join("")}</ul>`).join("")}</div>`).join("")}</div>` : ""}
      ${waiting.length ? `<div class="head back-head${groups.size ? " next" : ""}"><h2>Coming back</h2><button class="tog" data-act="reminding" aria-pressed="${reminding}">Phone reminders</button></div>${reminding ? `<p class="sub">${REMIND_HELP}</p>` : ""}<ul class="soon">${waiting.map(soon).join("")}</ul>` : ""}
      ${locked ? `<p class="sub note">${locked} Beesmas machine${locked === 1 ? "" : "s"} will show up as you finish quests in Beesmas.</p>` : ""}`}</section>`;
  },
  act(s, d, t, change) {
    const x = ALL_TIMERS.find(y => y.id === d.id);
    if (d.act === "done") change(x.kind === "cycle" ? "The next Sticker Sprout is in 3 h." : `${x.name} is back in ${span(doneUntil(s, x, t) - t)}.`, () => { s.back[x.id] = doneUntil(s, x, t); });
    if (d.act === "now") change(`${x.name} is ready.`, () => { s.back[x.id] = t; });
    if (d.act === "reminding") { reminding = !reminding; change("", () => {}); }
    if (d.act === "setting") { setting = x?.id ?? null; change("", () => {}); $("left")?.focus(); }
    if (d.act === "setleft") {
      const text = $("left").value.trim(), m = text.match(/^(?:(\d{1,3}):)?(\d{1,4})$/), min = m ? (+m[1] || 0) * 60 + +m[2] : 0;
      setting = null;
      if (min && min <= x.min) change(`${x.kind === "cycle" ? "The next Sticker Sprout is" : `${x.name} is back`} in ${span(min * 6e4)}.`, () => { s.back[x.id] = t + min * 6e4; });
      else { change("", () => {}); if (text) toast(`Write the time like 1:20, up to ${long(x.min)}.`); }
    }
  },
  input(s, el, change) {
    const { track, vicious } = el.dataset;
    if (track) change("", () => { s.hide = flip(s.hide, track); });
    if (vicious) change("", () => { s.vicious = el.checked; });
  },
};
