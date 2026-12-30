// Robo Bear Challenge, the page. The advice comes from robo-advice.js.
const BOSS_ROUNDS = {
  5: ["25 Mechsquitos and 1.6M pollen of one color", "Bronze Cog Amulet"], 10: ["10 Cogmowers and 60M pollen of one color", "Silver Cog Amulet"],
  15: ["10 Mega Mechsquitos and 2B pollen of one color", "Gold Cog Amulet"], 20: ["20 Cogmowers and 60B pollen of one color", "Diamond Cog Amulet"],
  25: ["", "Supreme Cog Amulet"],
};
const RARITY = ["Common", "Rare", "Epic", "Legendary"];
const ROBO_VIEWS = [["best", "Best now"], ["0", "Common"], ["1", "Rare"], ["2", "Epic"], ["3", "Legendary"], ["mine", "My list"]];
const ROBO_HIVES = { blue: "Blue", red: "Red", white: "White" };
const ROBO_GOALS = { drives: ["Drives, stop at 14", 14], r20: ["Round 20", 20], r25: ["Round 25", 25] };
const ROBO_SHORT = { "": "Nothing", attack: "Enemies die slowly", capacity: "Bag fills too fast", convert: "Converting is slow", pollen: "Pollen comes slowly" };
const percent = x => x > 0 && x < .01 ? "under 1%" : x < 1 && x > .99 ? "over 99%" : `${Math.round(x * 100)}%`;
// Cogs for a red, white or blue drive.
const DRIVE = 50;
const LIMITS = { round: [1, 25], cogs: [0, 9999], ups: [0, 50], rolls: [0, 50], bought: [0, 50], combos: [0, 20], used: [0, 3] };
// What the game asks for, in its order, every round.
const STEPS = { quest: "Quest", bees: "Bees", ups: "Upgrades", play: "Play" };
const byName = new Map(UPGRADES.map(u => [u[0], u])), beeOf = new Map(ROBO_BEES.map(b => [b[0], b]));
const sortedUps = [...byName.keys()].sort(), sortedBees = [...beeOf.keys()].sort();
// The tasks as the game names them, in the groups of the quest menu.
const TASK_NAMES = { pollen: "Pollen, any color", blue: "Blue Pollen", red: "Red Pollen", white: "White Pollen", goo: "Goo", honey: "Make Honey", convert: "Convert at Hive" };
const taskName = x => TASK_NAMES[x] || `${x} ${x === "Pine Tree" ? "Forest" : ["Pumpkin", "Pineapple"].includes(x) ? "Patch" : "Field"}`;
const questName = key => tasksOf(key).map(taskName).join(" and ");
// Boss rounds ask for robots and one color of pollen. The others mix up to three tasks.
const bossTask = round => BOSS_ROUNDS[round]?.[0].split(" and ")[0] || "";
const taskGroups = round => bossTask(round) ? [[`With ${bossTask(round)}`, ["blue", "red", "white"]]] : [["Pollen and honey", Object.keys(TASK_NAMES)], ["Fields", Object.keys(QUEST_FIELDS).sort()]];
const goodQuest = (key, round) => {
  const tasks = typeof key === "string" ? tasksOf(key) : [], known = taskGroups(round).flatMap(g => g[1]);
  return tasks.length > 0 && tasks.length <= (bossTask(round) ? 1 : MAX_TASKS) && new Set(tasks).size === tasks.length && tasks.every(x => known.includes(x));
};
// One reroll for the whole run, and one more from each of these two upgrades.
const questRerolls = s => Math.max(0, 1 + ownedOf(s.have, "Reboot") + ownedOf(s.have, "F5") - s.used);
const roboRun = s => ({ ...s, last: Math.max(s.round, ROBO_GOALS[s.goal][1]) });
const offersOf = s => s.offers.map((o, slot) => ({ ...o, slot })).filter(o => o.name);
const picksIn = round => round === 1 ? 3 : 2;
const GAIN_NAMES = { pollen: "pollen for this quest", attack: "attack", capacity: "capacity", convert: "convert rate" };
const gainText = (g, quest) => Object.entries(GAIN_NAMES).map(([k, text]) => [Math.round((g[k] - 1) * 100), k === "pollen" && !quest ? "pollen" : text]).filter(([n]) => n).map(([n, text]) => `${n > 0 ? "+" : "−"}${Math.abs(n)}% ${text}`).join(", ");
// A loss on its own does not say what the upgrade is for, so then its full text is shown.
const reasons = (x, quest) => {
  const g = gainText(x.gains, quest), full = g ? !g.includes("+") : !x.why.length;
  return [...x.why, full ? byName.get(x.name)[3] : g].filter(Boolean);
};
const robo = {
  id: "robo", name: "Robo Bear", key: "bss-robo",
  fresh: () => ({ v: 1, step: "quest", asks: [{}, {}], used: 0, round: 1, cogs: ROBO.cogs, ups: 0, rolls: 0, bought: 0, combos: 0, hive: "blue", goal: "r20", quest: "", short: "", offers: [{}, {}, {}], choice: ["", "", ""], picked: 0, team: {}, have: {}, want: [], own: [], gear: [] }),
  read(text) {
    const s = JSON.parse(text), one = (x, list, or) => typeof x === "string" && Object.hasOwn(list, x) ? x : or;
    if (s?.v !== 1 || !Array.isArray(s.want)) throw new Error("not Robo Bear data");
    const nums = Object.fromEntries(Object.entries(LIMITS).map(([k, [low, high]]) => [k, Math.min(high, Math.max(low, whole(s[k])))]));
    const count = (x, known, top) => Object.fromEntries(Object.entries(x || {}).filter(([k, n]) => known.has(k) && whole(n)).map(([k, n]) => [k, Math.min(top(k), whole(n))]));
    const hive = one(s.hive, ROBO_HIVES, "blue"), have = count(s.have, byName, k => byName.get(k)[2]);
    const offers = (Array.isArray(s.offers) ? s.offers : []).slice(0, 4).map(o => byName.has(o?.name) ? { name: o.name, ...(Number.isFinite(o.price) && { price: Math.min(999, whole(o.price)) }), ...(o.locked === true && { locked: true }) } : {});
    const asks = [0, 1].map(i => goodQuest(s.asks?.[i]?.key, nums.round) ? { key: s.asks[i].key, ...(Number.isFinite(s.asks[i].pays) && { pays: Math.min(999, whole(s.asks[i].pays)) }) } : {});
    const choice = (Array.isArray(s.choice) ? s.choice : []).slice(0, 4).map(x => beeOf.has(x) ? x : "");
    return this.sized({ v: 1, step: one(s.step, STEPS, "quest"), asks, ...nums, hive, goal: one(s.goal, ROBO_GOALS, "r20"), quest: goodQuest(s.quest, nums.round) ? s.quest : "", short: one(s.short, ROBO_SHORT, ""), offers, choice,
      picked: Math.min(3, whole(s.picked)), team: count(s.team, beeOf, () => 50), have, want: [...new Set(s.want.filter(x => byName.has(x)))],
      own: [...new Set((Array.isArray(s.own) ? s.own : []).filter(x => beeOf.has(x)))], gear: Object.values(FOCUS_GEAR).filter(x => Array.isArray(s.gear) && s.gear.includes(x)) });
  },
  // FOV and beeBay each add one option.
  sized(s) {
    const fit = (list, n, empty) => { while (list.length < n) list.push(empty()); list.length = n; };
    fit(s.offers, 3 + ownedOf(s.have, "FOV"), () => ({})); fit(s.choice, 3 + ownedOf(s.have, "beeBay"), () => "");
    return s;
  },
  badge: () => 0,
  title(s, next) {
    const { pick, move, plan, cost } = next, name = pick?.name, gain = pick && gainText(pick.gains, s.quest), why = pick && (pick.why[0] || (gain.includes("+") && gain)), first = why ? `${why}.` : "";
    if (!next.seen.length && !s.bought) return ["Which upgrades do you see?", "Enter your cogs and the upgrades, and this tells you what to do."];
    if (!next.seen.length) return move === "reroll" ? [`Reroll for ${cost} cogs`, `You bought what was good. A reroll shows something good you can pay for ${percent(plan[0].chance)} of the time.`] : ["You are done buying", "Save the rest of your cogs, or type an upgrade you still see."];
    if (move === "buy") return [`Buy ${name}`, `${first} ${s.cogs - pick.price} cogs left after it.`.trim()];
    if (move === "lock") return [`Lock ${name}`, `You are ${pick.price - s.cogs} cogs short, and it is worth waiting a round for.`];
    if (move === "reroll") return [`Reroll for ${cost} cogs`, `Nothing here is worth it. A reroll shows something good you can pay for ${percent(plan[0].chance)} of the time.`];
    if (pick) return [`Save for ${name}`, `It is locked, and you need ${pick.price - s.cogs} more cogs.`];
    return ["Save your cogs", s.goal === "drives" ? "Nothing here pays itself back before you stop." : !plan.length ? "Nothing here is worth it, and a reroll leaves too little to buy anything good." : `Nothing here is worth it, and a reroll leaves you under ${SPARE} cogs.`];
  },
  view(s) {
    const step = this[s.step](s), at = Object.keys(STEPS).indexOf(s.step), left = picksIn(s.round) - s.picked;
    const done = { quest: s.quest ? questName(s.quest) : "Pick 1 of 2", bees: left > 0 ? `${left} to pick` : "All picked", ups: `${s.cogs} cogs`, play: s.round < ROBO.rounds ? `Then round ${s.round + 1}` : "The last round" };
    return `<section class="now wizard"><div class="head"><div data-part="say" aria-live="polite"><h1>${step.title}</h1><p class="sub">${step.help}</p></div>
        <div class="btns"><b>Round ${s.round} of ${ROBO.rounds}</b><button class="link" data-act="restart">New run</button></div></div>
      <div class="steps" role="group" aria-label="Steps of this round">${Object.entries(STEPS).map(([k, name], i) => `<button data-act="stage" data-v="${k}"${i === at ? ' aria-current="step"' : ""}><b><span>${i + 1}. </span>${name}</b><small>${done[k]}</small></button>`).join("")}</div>
      <div class="split"><div>${step.body}</div>
        ${this.side(s)}</div></section>
    ${step.after || ""}
    <div class="more">${this.hiveBees(s)}${this.ready(s)}${this.about()}</div>`;
  },
  row(s, k, name, text) {
    const [low, high] = LIMITS[k];
    return `<li class="tick"><span class="what"><b>${name}</b><small>${text}</small></span><span class="count">
      <button data-act="step" data-k="${k}" data-n="-1" aria-label="${name}, one less"${s[k] <= low ? " disabled" : ""}>−</button><input type="number" min="${low}" max="${high}" data-robo="${k}" aria-label="${name}" value="${s[k]}"><button data-act="step" data-k="${k}" data-n="1" aria-label="${name}, one more"${s[k] >= high ? " disabled" : ""}>+</button></span></li>`;
  },
  ask: (s, k, label, hint, list, name) => `<div class="ask"><label>${label}<select data-robo="${k}" aria-describedby="hint-${k}">${options(Object.keys(list), s[k], name)}</select></label><p class="sub" id="hint-${k}">${hint}</p></div>`,
  setup(s) {
    return `<div class="asks">${this.ask(s, "hive", "Your hive", "The color you play.", ROBO_HIVES, x => ROBO_HIVES[x])}${this.ask(s, "goal", "Your goal", "Where you want to stop.", ROBO_GOALS, x => ROBO_GOALS[x][0])}</div>`;
  },
  // Says in every step if a reroll is worth it, right above its button.
  roll: x => `<p class="roll${x.yes ? " yes" : ""}">${x.text}</p>`,
  // Step 1. The game shows two quests.
  quest(s) {
    const best = pickQuest(s, questRerolls(s)), left = questRerolls(s), groups = taskGroups(s.round), most = bossTask(s.round) ? 1 : MAX_TASKS;
    const [title, help] = !best ? ["Which quests do you see?", s.asks.some(a => a.key) ? "Now enter the other one." : `Enter ${most > 1 ? "every task of both" : "both"}, and this tells you which one to take.`]
      : best.move === "reroll" ? ["Reroll the quests", best.why] : [`Take ${tasksOf(s.asks[best.at].key).length > 1 ? `quest ${best.at + 1}` : questName(s.asks[best.at].key)}`, best.why];
    // Tasks picked in the same quest are left out of its other menus.
    const menu = (attr, label, first, tasks, now) => `<select ${attr} aria-label="${label}"><option value="">${first}</option>${groups.map(([name, list]) => `<optgroup label="${name}">${options(list.filter(x => x === now || !tasks.includes(x)), now, taskName)}</optgroup>`).join("")}</select>`;
    const row = (a, i) => {
      const top = best?.move === "take" && best.at === i, tasks = tasksOf(a.key);
      const more = tasks.length ? Array.from({ length: Math.min(tasks.length, most - 1) }, (_, n) => menu(`data-more="${i}-${n + 1}"`, `Quest ${i + 1}, task ${n + 2}`, tasks[n + 1] ? "Remove this task" : "Add another task", tasks, tasks[n + 1])) : [];
      return `<li${top ? ' class="best"' : ""}><div class="pick">${menu(`data-ask="${i}"`, `Quest ${i + 1}, task 1`, `Quest ${i + 1}`, tasks, tasks[0])}
          ${a.key ? `<label class="cost">pays<input type="number" min="0" max="999" data-pays="${i}" aria-label="Cogs quest ${i + 1} pays" value="${a.pays ?? ""}">cogs</label>` : ""}</div>${more.map(x => `<div class="pick more-task">${x}</div>`).join("")}
        ${a.key ? `<div class="btns"><button${top ? ' class="main"' : ""} data-act="quest" data-i="${i}" aria-label="I took quest ${i + 1}, ${questName(a.key)}">I took this one</button></div>` : ""}</li>`;
    };
    return { title, help, body: `${s.round === 1 ? this.setup(s) : ""}<ul class="panel rows offers adds">${s.asks.map(row).join("")}</ul>
      ${this.roll(rerollAdvice("quest", s, { left, best }))}
      <p class="btns next"><button${best?.move === "reroll" ? ' class="main"' : ""} data-act="request"${left ? "" : " disabled"}>I rerolled the quests, ${left} left</button></p>
      <p class="sub note">The cogs are optional. Up to round 14 the better paid quest is usually worth it.</p>` };
  },
  // Step 2. Three bees in the first round and two in the others, each out of three.
  bees(s) {
    const about = { round: s.round, hive: s.hive, short: s.short, team: s.team, quest: s.quest, own: s.own, gear: s.gear }, mine = x => s.own.length ? sortedBees.filter(b => b === x || s.own.includes(b)) : sortedBees, seen = s.choice.map(x => x && scoreBee(beeOf.get(x), about)), top = Math.max(...seen.map(x => x ? x.points : -1)), best = seen.findIndex(x => x && x.points === top);
    const roll = rerollAdvice("bees", s), all = picksIn(s.round), left = Math.max(0, all - s.picked), cost = rerollCost(ROBO, s.round, s.rolls);
    const [title, help] = best >= 0 ? [`Take ${s.choice[best]} Bee`, `${seen[best].why}.`] : left ? ["Which bees do you see?", `Bee ${all - left + 1} of ${all} for this round.`] : ["Your bees are in", "Go on to the upgrades."];
    return { title, help, body: `<ul class="panel rows offers adds">${s.choice.map((name, i) => `<li${i === best ? ' class="best"' : ""}><div class="pick"><select data-choice="${i}" aria-label="Bee ${i + 1}"><option value="">Bee ${i + 1}</option>${options(mine(name), name)}</select>${name ? `<button${i === best ? ' class="main"' : ""} data-act="take" data-i="${i}" aria-label="I took ${name} Bee">I took it</button>` : ""}</div>
          ${name ? `<p class="sub">${seen[i].why}</p>` : ""}</li>`).join("")}</ul>
      ${left ? this.roll(roll) : ""}
      <p class="btns next"><button${roll.yes ? ' class="main"' : ""} data-act="rebee"${s.cogs < cost ? " disabled" : ""}>I rerolled, ${cost} cogs</button><button class="${left ? "link" : "main"}" data-act="stage" data-v="ups">Go to upgrades</button></p>` };
  },
  // Step 3. As many upgrades as your cogs can pay for.
  ups(s) {
    const run = roboRun(s), offers = offersOf(s), next = nextMove(ROBO, ROBO_BEES, UPGRADES, run, offers), { plan, cost } = next, [title, help] = this.title(s, next);
    const verdict = (x, best) => {
      if (best) return { buy: "Buy this one", lock: "Lock this one for next round" }[next.move] || "Keep it locked and save for it";
      if (x.owned >= byName.get(x.name)[2]) return "You have it already";
      if (x.points < GOOD) return "Skip it";
      return x.price > s.cogs ? "Good, but you cannot pay for it yet" : "Good too, but not the best one here";
    };
    const offer = (o, i) => {
      const x = next.seen.find(y => offers[y.at].slot === i), best = x && next.pick === x;
      return `<li${best ? ' class="best"' : ""}><div class="pick"><select data-offer="${i}" aria-label="Upgrade ${i + 1}"><option value="">Upgrade ${i + 1}</option>${options(sortedUps, o.name)}</select>
          ${x ? `<label class="cost"><input type="number" min="0" max="999" data-price="${i}" aria-label="Price of ${o.name}" value="${x.price}">cogs</label>` : ""}</div>
        ${x ? `<p class="verdict${!best && x.points < GOOD ? " no" : ""}">${verdict({ ...x, name: o.name }, best)}</p><p class="sub">${reasons(x, s.quest).join(". ")}</p>
        <div class="btns"><button${best && next.move === "buy" ? ' class="main"' : ""} data-act="buy" data-i="${i}" aria-label="Buy ${o.name}"${x.price > s.cogs || x.owned >= byName.get(o.name)[2] ? " disabled" : ""}>Buy</button><button class="tog" data-act="lock" data-i="${i}" aria-label="${o.name} is locked" aria-pressed="${!!o.locked}">Locked</button></div>` : ""}</li>`;
    };
    return { title, help, body: `<ul class="panel rows adds">${this.row(s, "cogs", "Cogs", "What you have now")}</ul>
      <ul class="panel rows offers adds">${s.offers.map(offer).join("")}</ul>
      ${this.roll(rerollAdvice("ups", s, { next }))}
      <p class="btns next"><button${(next.seen.length || s.bought) && next.move === "reroll" ? ' class="main"' : ""} data-act="reroll"${s.cogs < cost ? " disabled" : ""}>I rerolled, ${cost} cogs</button><button class="${(next.seen.length || s.bought) && next.move === "save" ? "main" : "link"}" data-act="stage" data-v="play">Start the round</button></p>`,
    after: `<section><h2>If you keep rerolling</h2><p class="sub">Chance to have seen a good upgrade that you can still pay for. ${next.good} of the ${UPGRADES.length} score ${GOOD} or more right now.</p>
      ${plan.length ? `<ul class="panel tries adds">${plan.slice(0, 4).map(p => `<li><span class="what"><b>${p.n} reroll${p.n > 1 ? "s" : ""}</b><small>${p.spent} cogs, ${p.left} left</small></span><span class="meter soft"><i style="transform:scaleX(${p.chance})"></i></span><span class="num">${percent(p.chance)}</span></li>`).join("")}</ul>`
        : `<p class="panel wait adds">${next.slots ? "One more reroll would not leave enough cogs to buy a good one." : "Everything is locked, so a reroll shows nothing new."}</p>`}</section>
    ${this.shelf(s, run, rarityOdds(ROBO, s.round))}` };
  },
  // Step 4. The game takes over, and what it left you with starts the next round.
  play(s) {
    const end = ROBO_GOALS[s.goal][1], more = s.round < ROBO.rounds;
    const help = s.round < end ? `${s.quest ? `Your quest is ${questName(s.quest)}. ` : ""}Come back when you finish it.` : s.goal === "drives" ? "This is where a drive run stops. After it, spend your cogs on drives in Robo Bear's shop." : "Finish it and you reach your goal.";
    const tips = [];
    if (questOf(s.quest).convert) tips.push("Only pollen converted at your hive counts. Collect for about two minutes, then convert for three. Turn Honeysuckles off, and keep Micro-Converters for when your balloons hold enough to finish.");
    tips.push(...roundTips(s));
    if (s.cogs >= DRIVE) tips.push(`Your cogs are gone when a run ends. A drive in Robo Bear's shop costs ${DRIVE}, so buy one before a round you may lose. After the five of each color for Digital Bee, white ones help the most.`);
    return { title: `Play round ${s.round}`, help, body: `${tips.map(x => `<p class="panel tip">${x}</p>`).join("")}<ul class="panel rows adds">${this.row(s, "cogs", "Cogs after the round", "Type the new number")}</ul>
      <div class="asks one">${this.ask(s, "short", "What slowed you down?", "The next bees and upgrades will help with it.", ROBO_SHORT, x => ROBO_SHORT[x])}</div>
      ${more ? `<p class="btns next"><button class="main" data-act="nextround">Finished, go to round ${s.round + 1}</button></p>` : ""}` };
  },
  // What the run has so far. In round 1 the hive and the goal sit in the first step.
  side(s) {
    const boss = Object.keys(BOSS_ROUNDS).find(r => +r >= s.round), [task, prize] = BOSS_ROUNDS[boss], total = Object.values(s.team).reduce((a, b) => a + b, 0), bought = Object.entries(s.have);
    const chip = (kind, name, n) => `<li><button data-act="less" data-k="${kind}" data-id="${name}" aria-label="Take off one ${name}">${name}${n > 1 ? ` ×${n}` : ""}<span aria-hidden="true">×</span></button></li>`;
    return `<div class="side"><h2>Your run</h2><ul class="panel rows adds">${this.row(s, "round", "Round", +boss === s.round ? "Boss round" : `Next boss round is ${boss}`)}${this.row(s, "combos", "Hive Combos", "Active ones, for Monetize and Multi-Core")}</ul>
          <p class="sub note">Round ${boss} ${task ? `asks for ${task}, and` : "is the last one. Finishing it"} gives the ${prize}.</p>
        <h3 class="when">Bees, ${total}</h3>${total ? `<ul class="chips own">${Object.entries(s.team).map(([x, n]) => chip("team", x, n)).join("")}</ul>` : '<p class="sub">None yet. Only bees you picked count, since the game locks the rest.</p>'}
        <h3 class="when">Upgrades, ${bought.reduce((a, [, n]) => a + n, 0)}</h3>${bought.length ? `<ul class="chips own">${bought.map(([x, n]) => chip("have", x, n)).join("")}</ul>` : '<p class="sub">None yet.</p>'}
        ${total || bought.length ? '<p class="sub note">Press one to take it off.</p>' : ""}${s.step === "quest" && s.round === 1 ? "" : this.setup(s)}</div>`;
  },
  hiveBees(s) {
    const box = (k, x, on, text = x) => `<label><input type="checkbox" data-mine="${k}" value="${x}"${on ? " checked" : ""}>${text}</label>`;
    return fold("robohive", "Your bees", s.own.length ? `${s.own.length} kinds. The bee menus only show these` : "Tick the ones in your hive, and the menus and advice follow it", `<div class="owned">${sortedBees.map(x => box("own", x, s.own.includes(x))).join("")}</div>
      <h3 class="when">Beequips that make Focus</h3><div class="owned">${Object.entries(FOCUS_GEAR).map(([bee, x]) => box("gear", x, s.gear.includes(x), `${x} on ${bee} Bee`)).join("")}</div>`);
  },
  ready: s => fold("roboready", "Before you start a run", "What the guides have ready", `<ul class="prep">${(s.hive === "blue" ? ["Wear the Diamond Mask. The Demon Mask is wrong for this.", "Have 12 hours or more of Motivating, Comforting and Satisfying Nectar. Refreshing helps with converting.",
      "Put a Sprinkler, a Whirligig and a Micro-Converter on your hotbar. Go home with the Whirligig, since it also speeds up converting for a moment."] : ["Have the Dark Scythe if you want round 25.", "Put a Sprinkler, a Whirligig and a Micro-Converter on your hotbar."]).concat(["Use Oil the whole run, and the extract of the quest's color. A faster round pays more cogs.",
      "Use your Sticker Stack from round 15 on, or earlier if it is cheap for you.", "Keep Super Smoothies, Purple Potions and Loaded Dice for round 20.", "Level 18 is what the guides count on. With level 17 you need about 3,000 attack for round 20."]).map(x => `<li>${x}</li>`).join("")}</ul>`),
  about: () => fold("roboscore", "How the score works", "Where the numbers come from", `<p class="sub">For a blue hive that stops at round 20, every upgrade follows its own line in <a href="https://docs.google.com/document/d/18tFgoq3kG-6K5pSmmndsEH98uUcHLBKOMcvKwxJO5oc/edit" rel="noopener">Beating R20 as Blue Hive</a> by PineCheese, with the rounds it gives. For other runs the score starts at the tier the upgrade has in <a href="https://docs.google.com/document/d/1eaFV5GEiEsdN4xgNJI1ZqmuU-SlwyL7LmMT4U_I9be0/edit" rel="noopener">The Official Blue RBC Guide</a> by riot003 and anthrox0, or in the <a href="https://docs.google.com/document/d/1q4RSp_-a4QUjnFqQBzvUk4VdVjoCKr9EB16ILv9DUYE/edit" rel="noopener">Proper RBC Guide</a> by riot003 for red and white hives. S is 80, A is 60, B is 40 and C is 20.</p>
      <p class="sub">It then moves with your quest, your bees, what slows you down and the cogs it gives or takes before you stop. How far each of those moves it is our own estimate. Bee picks for blue follow Beating R20 too.</p>
      <p class="sub">Prices, reroll costs and odds use the game's own formulas from the wiki. The percentages compare one more level with what you have. Critical hits and effects on a single source of pollen, like bubbles, are left out of them. A finished round gives 5,000 points and a cog gives 1, so the advice is about surviving the next round.</p>`),
  shelf(s, run, odds) {
    // Sorted as if nothing was ticked, so a row stays put when you tick it.
    const now = viewOf("robo", ROBO_VIEWS), rank = u => scoreUpgrade(ROBO, ROBO_BEES, u, { ...run, want: [] }).points;
    const all = UPGRADES.map(u => [u, scoreUpgrade(ROBO, ROBO_BEES, u, run), rank(u)]).sort((a, b) => b[2] - a[2]);
    const shown = all.filter(([u]) => now === "best" || (now === "mine" ? s.want.includes(u[0]) : u[1] === +now)), [items, more] = pager("robo", now, shown, 10);
    return `<section><div class="head"><h2>All upgrades</h2><p class="sub">${now === "best" ? `Best first, for this round and quest. ${GOOD} points or more is worth buying.` : now === "mine" ? "These always score 100." : `${percent(odds[now])} of offers this round.`}</p></div>
      <div class="filters">${tabs("robo", ROBO_VIEWS, "Upgrades")}</div>
      ${items.length ? `<ul class="panel rows shop" data-pages="robo">${items.map(([[name, r, cap, what], x]) => `<li><span class="what"><b>${name}</b><small>${what}</small></span>
        <span class="price">${x.points} points<small>${RARITY[r]}, ${x.owned >= cap ? "bought" : `${x.price} cogs`}${cap > 1 ? `, ${x.owned} of ${cap}` : ""}</small></span>
        <span class="btns"><button class="tog" data-act="wish" data-id="${name}" aria-label="I want ${name}" aria-pressed="${s.want.includes(name)}">I want it</button></span></li>`).join("")}</ul>${more}`
        : '<p class="panel wait">Your list is empty. Tick I want it next to an upgrade.</p>'}</section>`;
  },
  set(s, k, n) {
    const [low, high] = LIMITS[k], was = s.round;
    s[k] = Math.min(high, Math.max(low, n));
    if (k === "round" && s.round !== was) Object.assign(s, { step: "quest", asks: [{}, {}], ups: 0, rolls: 0, bought: 0, picked: 0, quest: "", choice: s.choice.map(() => ""), offers: s.offers.map(o => o.locked ? o : {}) });
  },
  act(s, d, t, change) {
    const go = (text, step, fn) => {
      change(text, () => { fn?.(); s.step = step; });
      // A new step starts at its top, also when the button was far down on a phone.
      const top = document.querySelector?.(".wizard");
      if (top?.getBoundingClientRect().top < 0) top.scrollIntoView();
    };
    if (d.act === "stage") go("", d.v);
    if (d.act === "quest" && s.asks[d.i].key) go("", "bees", () => { s.quest = s.asks[d.i].key; });
    if (d.act === "request" && questRerolls(s)) change("Quests rerolled.", () => { s.used++; s.quest = ""; s.asks = [{}, {}]; });
    if (d.act === "rebee") change("Bees rerolled.", () => { s.cogs = Math.max(0, s.cogs - rerollCost(ROBO, s.round, s.rolls)); s.rolls++; s.choice = s.choice.map(() => ""); });
    if (d.act === "step") change("", () => this.set(s, d.k, s[d.k] + +d.n));
    if (d.act === "reroll") change("Rerolled.", () => { s.cogs = Math.max(0, s.cogs - rerollCost(ROBO, s.round, s.ups)); s.ups++; s.bought = 0; s.offers = s.offers.map(o => o.locked ? o : {}); });
    if (d.act === "buy") {
      const o = s.offers[d.i], u = byName.get(o?.name), price = u && (o.price ?? priceNow(ROBO, s.round, u, ownedOf(s.have, o.name)));
      if (!u || price > s.cogs || ownedOf(s.have, o.name) >= u[2]) return;
      change(`Bought ${o.name}.`, () => { s.cogs -= price; s.bought = Math.min(50, s.bought + 1); s.have[o.name] = ownedOf(s.have, o.name) + 1; s.offers[d.i] = {}; this.sized(s); });
    }
    if (d.act === "lock") change("", () => { const o = s.offers[d.i]; if (o.locked) delete o.locked; else o.locked = true; });
    if (d.act === "take") (s.picked + 1 === picksIn(s.round) ? (text, fn) => go(text, "ups", fn) : change)(`${s.choice[d.i]} Bee is in.`, () => { const x = s.choice[d.i]; s.team[x] = (s.team[x] || 0) + 1; s.picked = Math.min(3, s.picked + 1); s.choice = s.choice.map(() => ""); });
    if (d.act === "less") change(`${d.id} is off.`, () => { if (!--s[d.k][d.id]) delete s[d.k][d.id]; if (d.k === "team") s.picked = Math.max(0, s.picked - 1); this.sized(s); });
    if (d.act === "nextround") go(`Round ${s.round + 1}.`, "quest", () => this.set(s, "round", s.round + 1));
    if (d.act === "restart") go("New run. Your list stays.", "quest", () => Object.assign(s, { ...this.fresh(), want: s.want, own: s.own, gear: s.gear, hive: s.hive, goal: s.goal }));
    if (d.act === "wish") change("", () => { s.want = flip(s.want, d.id); });
  },
  input(s, el, change) {
    const { robo: k, offer, price, choice, ask, more, pays } = el.dataset;
    if (el.dataset.mine) change("", () => { s[el.dataset.mine] = flip(s[el.dataset.mine], el.value); });
    else if (offer) change("", () => { s.offers[offer] = el.value ? { name: el.value } : {}; });
    else if (price) change("", () => { if (el.value === "") delete s.offers[price].price; else s.offers[price].price = Math.min(999, whole(el.value)); });
    else if (ask || more) change("", () => {
      const [i, n] = (more || `${ask}-0`).split("-"), tasks = tasksOf(s.asks[i].key);
      tasks[n] = el.value;
      const key = [...new Set(tasks.filter(Boolean))].join("+");
      if (key) s.asks[i].key = key; else s.asks[i] = {};
    });
    else if (pays) change("", () => { if (el.value === "") delete s.asks[pays].pays; else s.asks[pays].pays = Math.min(999, whole(el.value)); });
    else if (choice) change("", () => { s.choice[choice] = el.value; });
    else if (k in LIMITS) change("", () => this.set(s, k, whole(el.value)));
    else if (k) change("", () => { s[k] = el.value; });
  },
};
