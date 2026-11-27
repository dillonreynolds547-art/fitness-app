/* Fitness — the single in-game style screen. The default view matches the reference
   (header, Fitness cards, Body & Nutrition). Every extra feature lives in an inline
   dropdown that opens when you tap the related element, and closes on a second tap. */
"use strict";

let lastLevels = null;
let openKey = null;          // which dropdown is open (only one at a time)
let calSub = null;           // sub-section inside the calorie dropdown
const minForm = { cardio: null, focus: null };
const bodyForm = { date: null, w: "", waist: "", photo: "" };
const bmiForm = { h: null, w: null };

const HOST = {
  today: "hdr", settings: "hdr",
  strength: "strength", "strength-lvl": "strength", "strength-win": "strength",
  cardio: "cardio", "cardio-lvl": "cardio", "cardio-win": "cardio",
  focus: "focus", "focus-lvl": "focus", "focus-win": "focus",
  bmi: "body", muscle: "body", fat: "body",
  calorie: "calorie"
};
const CARD_KEYS = ["strength", "cardio", "focus", "body", "calorie"];

/* ---------- layout ---------- */
function dropHTML(host) {
  const isOpen = openKey && HOST[openKey] === host;
  return `<div class="drop ${isOpen ? "open" : ""}" data-host="${host}"><div class="drop-in">${isOpen ? dropContent(openKey) : ""}</div></div>`;
}
const hot = (key) => `data-drop="${key}"${openKey === key ? ' class="hot hot-on"' : ' class="hot"'}`;

function renderHome() {
  const st = status();
  const av = S.settings.avatar ? `<img src="${S.settings.avatar}" alt="">` : ICON.person;
  const levels = {};
  let h = `<header class="header"><div><div class="name" data-drop="settings">${esc(S.settings.name || "You")}</div>
      <div class="status ${openKey === "today" ? "hot-on" : ""}" data-drop="today" style="color:${st.color}">${st.text}</div></div>
      <button class="avatar ${openKey === "settings" ? "hot-on" : ""}" data-drop="settings" aria-label="Settings">${av}</button></header>
    ${dropHTML("hdr")}
    <div class="section-label">Fitness</div><div class="cards">`;
  Object.keys(CATS).forEach((cat) => {
    const c = CATS[cat], li = levelInfo(cat), done = doneToday(cat), sel = S.selected === cat;
    levels[cat] = li.level;
    h += `<div class="card fit-card ${sel ? "selected" : ""}" data-card="${cat}" data-drop="${cat}" role="button" tabindex="0" style="${accentVars(c.accent)}">
      <div class="card-row"><div><div class="card-title">${c.title}</div><div ${hot(cat + "-lvl")}><span class="card-sub">Level ${li.level}/4</span></div></div>
      <div ${hot(cat + "-lvl")}>${ringHTML(cat, c.icon, li.prog)}</div></div>
      <div data-drop="${cat}-win">${done ? donePanel() : windowPanel(sel)}</div>
      ${dropHTML(cat)}</div>`;
  });
  h += `</div><div class="section-label spaced">Body &amp; Nutrition</div><div class="cards">`;
  const bt = bodyType();
  h += `<div class="card info-card ${S.selected === "body" ? "selected" : ""}" data-card="body" data-drop="bmi" role="button" tabindex="0">
      <div ${hot("bmi")}><div class="bold">${bt || "Body status"}</div></div>
      <div ${hot("muscle")}><div class="line">Muscle - ${cap(muscleLevel())}</div></div>
      <div ${hot("fat")}>${bt ? `<div class="line">Body Fat - ${cap(S.settings.bodyFat)}</div>` : `<div class="hint">Tap to add your height and weight</div>`}</div>
      ${dropHTML("body")}</div>`;
  const ci = calorieInfo();
  h += `<div class="card info-card ${S.selected === "calorie" ? "selected" : ""}" data-card="calorie" data-drop="calorie" role="button" tabindex="0">
      <div class="bold">Calorie Balance</div><div class="line">${ci.msg}</div>${dropHTML("calorie")}</div></div>`;
  const y = window.scrollY;
  $("#main").innerHTML = h;
  window.scrollTo(0, y);
  if (openKey) bindDrop(openKey, $(`.drop[data-host="${HOST[openKey]}"] .drop-in`));
  animateRings($("#main"));
  if (lastLevels) Object.keys(levels).forEach((k) => {
    if (levels[k] > lastLevels[k]) { const r = $(`.ring[data-ring="${k}"]`); if (r) r.classList.add("levelup"); toast(`${CATS[k].title} · Level ${levels[k]}/4`); }
  });
  lastLevels = levels;
}
const renderTab = () => renderHome();

/* ---------- selection & dropdown toggling ---------- */
function selectCard(card) {
  if (!card || S.selected === card) return;
  S.selected = card; save();
  $$("#main .card[data-card]").forEach((c) => {
    const on = c.dataset.card === card;
    c.classList.toggle("selected", on);
    const w = $(":scope > [data-drop$='-win'] .sub-wrap", c);
    if (w && $(".panel.window", w)) w.classList.toggle("open", on);
  });
}
function markHot() { $$("#main [data-drop]").forEach((e) => { if (!e.dataset.card) e.classList.toggle("hot-on", e.dataset.drop === openKey); }); }
function closeHost(el) {
  if (!el) return;
  el.classList.remove("open");
  setTimeout(() => { if (!el.classList.contains("open")) el.firstElementChild.innerHTML = ""; }, 380);
}
function openHost(el, key, swap) {
  const inner = el.firstElementChild;
  inner.innerHTML = dropContent(key);
  bindDrop(key, inner);
  animateRings(inner);
  if (swap) { inner.classList.remove("swap"); void inner.offsetWidth; inner.classList.add("swap"); }
  void el.offsetWidth;
  el.classList.add("open");
  setTimeout(() => {
    const r = el.getBoundingClientRect();
    if (r.bottom > window.innerHeight) window.scrollBy({ top: Math.min(r.bottom - window.innerHeight + 16, r.top - 70), behavior: "smooth" });
  }, 360);
}
function toggleDrop(key) {
  const host = HOST[key]; if (!host) return;
  if (CARD_KEYS.indexOf(host) > -1) selectCard(host);
  const hostEl = $(`#main .drop[data-host="${host}"]`);
  if (openKey === key) { openKey = null; closeHost(hostEl); }
  else {
    const prev = openKey; openKey = key;
    if (prev && HOST[prev] !== host) closeHost($(`#main .drop[data-host="${HOST[prev]}"]`));
    openHost(hostEl, key, prev && HOST[prev] === host);
  }
  markHot();
}
function closeDrop() { if (!openKey) return false; toggleDrop(openKey); return true; }

/* ---------- dropdown content ---------- */
function dropContent(key) {
  switch (key) {
    case "today": return todayDrop();
    case "settings": return settingsDrop();
    case "strength": return strengthDrop();
    case "strength-lvl": return strengthLvlDrop();
    case "strength-win": return strengthWinDrop();
    case "cardio": case "focus": return minutesDrop(key);
    case "cardio-lvl": case "focus-lvl": return minutesLvlDrop(key.split("-")[0]);
    case "cardio-win": case "focus-win": return minutesWinDrop(key.split("-")[0]);
    case "bmi": return bmiDrop();
    case "muscle": return muscleDrop();
    case "fat": return fatDrop();
    case "calorie": return calorieDrop();
  }
  return "";
}
function bindDrop(key, el) {
  if (!el) return;
  const b = { settings: bindMe, cardio: (e) => bindMinutes("cardio", e), focus: (e) => bindMinutes("focus", e), "cardio-win": (e) => bindGoal("cardio", e), "focus-win": (e) => bindGoal("focus", e),
    bmi: bindBmi, muscle: bindMuscle, fat: bindFat, calorie: bindCalorie, strength: bindDeletes, today: () => {} }[key];
  if (b) b(el);
}
const dd = (title, body, extra) => `<div class="dd ${extra || ""}">${title ? `<div class="dd-h">${title}</div>` : ""}${body}</div>`;

/* Status → today's checklist, streak, heatmap, history */
function checklistRows() {
  const t = today(), tg = targets(), tot = totals(t);
  const rows = [
    ["strength", "pink", "Strength", doneToday("strength") ? "Done" : esc(titleCase(planDay(t).day.focus)), doneToday("strength")],
    ["cardio", "teal", "Cardio", `${minutesOn("cardio", t)}/${goalFor("cardio")} min`, doneToday("cardio")],
    ["focus", "lav", "Focus", `${minutesOn("focus", t)}/${goalFor("focus")} min`, doneToday("focus")],
    ["calorie", "text", "Calories logged", tot.n ? `${num(tot.kcal)} kcal` : "Not yet", tot.n > 0],
    ["calorie", "green", "Protein hit", `${Math.round(tot.protein)}/${tg.protein} g`, tot.protein >= tg.protein]
  ];
  return rows.map(([k, a, label, val, ok]) => `<button class="check-row ${ok ? "ok" : ""}" data-act="jump" data-arg="${k}" style="--c:var(--${a})">
    <span class="check-dot">${ICON.check}</span><span class="check-label">${label}</span><span class="check-val">${val}</span></button>`).join("");
}
function todayDrop() {
  const st = streaks();
  return `<div class="hdr-panel">${dd("Today", checklistRows())}
    ${dd("Streak", `<div class="stats tight"><div class="stat sm" style="--accent:var(--lav)"><b>${st.cur}</b><span>Current</span></div><div class="stat sm" style="--accent:var(--pink)"><b>${st.best}</b><span>Best</span></div><div class="stat sm"><b>${st.total}</b><span>Training days</span></div></div>`)}
    ${dd("Training days · last 12 weeks", heatmapHTML())}
    <button class="btn ghost" data-act="history">History</button></div>`;
}

/* Avatar / name → settings & data */
function settingsDrop() {
  const s = S.settings, letter = weekLetter(today());
  const opt = (v, cur, label) => `<option value="${v}" ${String(cur) === String(v) ? "selected" : ""}>${label}</option>`;
  const restOpts = (cur, list) => list.map((x) => opt(x, cur, fmtClock(x))).join("");
  const perm = notifSupported() ? Notification.permission : "unsupported";
  return `<div class="hdr-panel">
    ${dd("Profile", `<div class="field"><label>Name</label><input id="sName" value="${esc(s.name)}" maxlength="24"></div>
      <div class="field"><label>Photo</label><div style="display:flex;gap:8px"><button class="chip" id="sPhoto">Choose</button>${s.avatar ? `<button class="chip" id="sPhotoDel">Remove</button>` : ""}</div></div>`)}
    ${dd("Plan", `<div class="field"><label>This week is<small>Weeks alternate A, B, A…</small></label><div class="seg" style="width:130px"><button data-week="A" class="${letter === "A" ? "on" : ""}">A</button><button data-week="B" class="${letter === "B" ? "on" : ""}">B</button></div></div>
      <div class="field"><label>Window opens<small>Workout window runs to midnight</small></label><select id="sWin">${[0, 5, 6, 7, 8, 9, 10, 12].map((x) => opt(x, s.windowStart, x === 0 ? "Midnight" : x === 12 ? "12 pm" : x + " am")).join("")}</select></div>
      <button class="link" data-act="planEditor">Edit Week A &amp; B plan ${ICON.fwd}</button>`)}
    ${dd("Guided workout", `<div class="field"><label>Rest, heavy lifts<small>Squat, bench, row, press, deadlift, pull-ups</small></label><select id="sRestH">${restOpts(s.restHeavy, [90, 120, 150, 180, 210, 240])}</select></div>
      <div class="field"><label>Rest, cables &amp; arms</label><select id="sRestL">${restOpts(s.restLight, [30, 45, 60, 75, 90, 120])}</select></div>
      <div class="field"><label>Beep when rest ends</label><button class="toggle ${s.sound ? "on" : ""}" id="sSound"><i></i></button></div>
      <div class="field"><label>Vibrate<small>Where the device supports it</small></label><button class="toggle ${s.vibrate ? "on" : ""}" id="sVib"><i></i></button></div>`)}
    ${dd("Reminders", `<div class="field"><label>Workout window closing<small>${perm === "unsupported" ? "Not supported in this browser" : perm === "denied" ? "Blocked in browser settings" : "One a day, only if you haven't trained"}</small></label><button class="toggle ${s.reminders ? "on" : ""}" id="sRem" ${perm === "unsupported" ? "disabled" : ""}><i></i></button></div>
      ${s.reminders ? `<div class="field"><label>When</label><select id="sRemB">${[60, 120, 180, 240].map((x) => opt(x, s.remindBefore, x / 60 + "h before midnight")).join("")}</select></div><button class="link" id="sRemTest">Send a test notification ${ICON.fwd}</button>` : ""}`)}
    ${dd("Data", `<button class="btn ghost" data-act="history">History</button><button class="btn ghost" id="sExport">Export full backup</button><button class="btn ghost" id="sImport">Import backup</button><button class="btn danger" id="sReset">Reset all data</button>${storageLine()}`)}
    <div class="note" style="text-align:center">Fitness ${VERSION} · everything stays on this device</div></div>`;
}

/* Strength card → today's session + start */
function strengthDrop() {
  const t = today(), pd = planDay(t), day = pd.day, done = logsOn("strength", t);
  const g = S.guided && S.guided.date === t ? S.guided : null, exDone = g ? g.items.filter((i) => i.done).length : 0;
  const rows = day.exercises.map((ex) => {
    const tg = parseTarget(ex.reps), m = exMeta(ex.name), sug = tg.kind === "sets" && !m.bw ? suggestWeight(ex.name) : null;
    return `<div class="mini-log"><span>${esc(ex.name)}</span><span><b class="acc">${esc(ex.reps)}</b>${sug && sug.kg ? ` · ${sug.kg} kg${sug.why === "up" ? " ↑" : ""}` : ""}</span></div>`;
  }).join("");
  return dd(`${DAY_LONG[pd.idx]} · ${esc(titleCase(day.focus))}`, `<div class="dd-sub">Week ${pd.letter} · ${isWorkDay(day) ? "Work day" : "Day off"} · ${day.exercises.length} exercises · ~${estMinutes(day)} min</div>${rows}`) +
    (done.length ? dd("Logged today", done.map(logRow).join("")) : "") +
    `<div class="dd-btns"><button class="btn" data-act="guided">${done.length ? "Train again (guided)" : g ? `Resume guided workout · ${exDone}/${g.items.length}` : "Start guided workout"}</button>
     <button class="btn ghost" data-act="strength">Quick log / another day</button></div>`;
}
function levelLine(cat) {
  const li = levelInfo(cat);
  return `<div class="dd-sub">${li.n} active days in the last 14${li.next ? ` · ${li.next - li.n} more for level ${li.level + 1}` : " · max level"}</div>${barHTML(li.prog, "margin-top:8px;height:7px")}`;
}
/* Strength level / ring → lift charts + PRs */
function strengthLvlDrop() {
  const lifts = liftNames();
  if (!progLift || lifts.indexOf(progLift) === -1) progLift = lifts[0] || null;
  let chart = `<div class="hint">Log a strength session with weights to see charts.</div>`;
  if (progLift) {
    const hist = liftHistory(progLift), last = hist[hist.length - 1];
    chart = `<div class="chips lift-chips">${lifts.map((n) => `<button class="chip ${n === progLift ? "on" : ""}" data-act="lift" data-arg="${esc(n)}">${esc(n)}</button>`).join("")}</div>
      <div class="panel-row" style="margin:12px 0 4px"><div class="bold" style="font-size:16px">${esc(progLift)}</div><div class="hint" style="margin:0">${last ? `${last.top} kg × ${last.reps} · e1RM ${last.e1rm.toFixed(1)}` : ""}</div></div>
      ${lineChart([{ label: "Top set (kg)", color: "var(--pink-ring)", pts: hist.map((p) => ({ x: p.ts, y: p.top })) }, { label: "Est. 1RM (kg)", color: "var(--lav-ring)", pts: hist.map((p) => ({ x: p.ts, y: p.e1rm })) }], { minPad: 2.5 })}`;
  }
  const prs = prList();
  return dd(`Level ${levelInfo("strength").level}/4`, levelLine("strength")) + dd("Lifts", chart) +
    dd("Personal records", prs.length ? prs.map((p) => `<div class="pr-row"><span class="pr-ico">${ICON.trophy}</span><div style="flex:1;min-width:0"><div>${esc(p.name)}</div><div class="hint" style="margin:0">Top ${p.top.top} kg × ${p.top.reps} · ${fmtShort(p.top.date)}</div></div><div class="pr-e1">${p.e1.e1rm.toFixed(1)}<small>e1RM</small></div></div>`).join("") : `<div class="hint">PRs appear after your first weighted sessions.</div>`);
}
/* Strength workout window → schedule, Week A/B, plan editor */
function strengthWinDrop() {
  const t = today(), dateRef = addDays(t, trainWeekOffset * 7), L = weekLetter(dateRef), mon = ymd(mondayOf(parseYmd(dateRef)));
  const days = getPlans()[L].days.map((day, i) => {
    const date = addDays(mon, i), done = logsOn("strength", date).length > 0, isToday = date === t;
    return `<button class="day-row ${isToday ? "now" : ""}" data-act="day" data-arg="${i}" data-letter="${L}"><span class="day-name">${DAY_NAMES[i]}</span>
      <span class="day-main"><span class="day-focus">${esc(titleCase(day.focus))}</span><span class="day-meta">${isWorkDay(day) ? "Work day" : "Day off"} · ~${estMinutes(day)} min</span></span>
      <span class="day-state ${done ? "ok" : ""}">${done ? ICON.check : isToday ? "Today" : ""}</span></button>`;
  }).join("");
  return dd("Workout window", `<div class="dd-sub">${doneToday("strength") ? "Done for today. Window resets at midnight." : timeLeft() + " · closes at midnight"}</div>`) +
    dd(`<span>Week ${L} · ${trainWeekOffset ? "next week" : "this week"}</span><span class="chips"><button class="chip ${trainWeekOffset === 0 ? "on" : ""}" data-act="week" data-arg="0">This</button><button class="chip ${trainWeekOffset === 1 ? "on" : ""}" data-act="week" data-arg="1">Next</button></span>`, days, "row-h") +
    `<div class="dd-btns"><button class="btn ghost" data-act="planEditor">Edit plan</button></div>`;
}

/* Cardio / Focus card → log minutes */
const MIN_TYPES = { cardio: [["walk", "Walk"], ["incline", "Incline walk"]], focus: [["meditation", "Meditation"], ["stretch", "Stretch"], ["mobility", "Mobility"]] };
const MIN_CHIPS = { cardio: [10, 20, 30, 40], focus: [5, 10, 15, 20] };
function planMinuteItem(cat) { return planDay(today()).day.exercises.find((e) => /MIN/i.test(e.reps) && (cat === "cardio" ? /walk/i.test(e.name) : /stretch|mobility|medit/i.test(e.name))); }
function getMinForm(cat) {
  if (!minForm[cat]) {
    const f = { type: MIN_TYPES[cat][cat === "cardio" ? 1 : 0][0], minutes: cat === "cardio" ? 20 : 10 }, p = planMinuteItem(cat);
    if (p) { f.minutes = parseInt(p.reps, 10); if (cat === "cardio") f.type = /incline/i.test(p.name) ? "incline" : "walk"; }
    minForm[cat] = f;
  }
  return minForm[cat];
}
function minutesDrop(cat) {
  const f = getMinForm(cat), t = today(), p = planMinuteItem(cat), list = logsOn(cat, t).sort((a, b) => b.ts - a.ts);
  return dd(`Log ${cat === "cardio" ? "cardio" : "focus"} · ${minutesOn(cat, t)}/${goalFor(cat)} min today`, `<div class="seg">${MIN_TYPES[cat].map(([k, n]) => `<button data-type="${k}" class="${f.type === k ? "on" : ""}">${n}</button>`).join("")}</div>
      <div class="big-input" style="margin-top:12px"><input class="mins" type="number" inputmode="numeric" min="1" max="600" value="${f.minutes}"><span>min</span></div>
      <div class="chips" style="justify-content:center">${MIN_CHIPS[cat].map((m) => `<button class="chip ${f.minutes === m ? "on" : ""}" data-m="${m}">${m}</button>`).join("")}</div>
      ${p ? `<div class="note" style="padding:10px 0 0;text-align:center">Today's plan: ${esc(p.name)} · ${esc(p.reps)}</div>` : ""}
      <button class="btn log-min" style="margin-top:12px">Log ${cat}</button>`) +
    dd("Today", list.length ? list.map(logRow).join("") : `<div class="empty">Nothing logged yet today.</div>`);
}
function bindMinutes(cat, el) {
  const f = getMinForm(cat);
  $$("[data-type]", el).forEach((b) => b.onclick = () => { f.type = b.dataset.type; $$("[data-type]", el).forEach((x) => x.classList.toggle("on", x === b)); });
  $$("[data-m]", el).forEach((b) => b.onclick = () => { f.minutes = Number(b.dataset.m); $(".mins", el).value = f.minutes; $$("[data-m]", el).forEach((x) => x.classList.toggle("on", x === b)); });
  $(".mins", el).oninput = (e) => { f.minutes = Number(e.target.value); $$("[data-m]", el).forEach((x) => x.classList.toggle("on", Number(x.dataset.m) === f.minutes)); };
  bindDeletes(el);
  $(".log-min", el).onclick = () => {
    const m = Math.round(Number(f.minutes));
    if (!(m > 0)) { toast("Enter the minutes first"); return; }
    const wasDone = doneToday(cat);
    S.logs.push({ id: uid(), cat, type: f.type, minutes: m, date: today(), ts: now().getTime() });
    save(); toast(!wasDone && doneToday(cat) ? "Workout complete. Rest and recover." : `Logged ${m} min`); renderHome();
  };
}
function minutesLvlDrop(cat) {
  const t = today(), W = 300, H = 70, bw = 16, gap = (W - bw * 14) / 13, mins = [];
  for (let i = 13; i >= 0; i--) mins.push(minutesOn(cat, addDays(t, -i)));
  const max = Math.max(goalFor(cat) * 1.5, ...mins);
  const bars = mins.map((m, i) => `<rect x="${i * (bw + gap)}" y="${H - (m / max) * H}" width="${bw}" height="${(m / max) * H}" rx="3" fill="var(--ring)" opacity="${m >= goalFor(cat) ? 1 : 0.45}"/>`).join("");
  const gy = H - (goalFor(cat) / max) * H;
  return dd(`Level ${levelInfo(cat).level}/4`, levelLine(cat)) +
    dd("Last 14 days", `<svg class="chart" viewBox="0 0 ${W} ${H + 16}" width="100%">${bars}<line x1="0" x2="${W}" y1="${gy}" y2="${gy}" stroke="#c9d3dc" stroke-dasharray="4 4" opacity=".5"/><text x="0" y="${H + 14}">${fmtShort(addDays(t, -13))}</text><text x="${W}" y="${H + 14}" text-anchor="end">Today</text></svg>
      <div class="hint">${mins.reduce((a, b) => a + b, 0)} min total · bright bars hit the ${goalFor(cat)} min goal</div>`);
}
function minutesWinDrop(cat) {
  const mins = minutesOn(cat, today()), goal = goalFor(cat);
  return dd("Workout window", `<div class="dd-sub">${doneToday(cat) ? "Goal reached. Window resets at midnight." : timeLeft() + " · closes at midnight"}</div>
      <div class="macro-row"><span>Today</span><span>${mins} / ${goal} min</span></div>${barHTML(mins / goal, "margin-top:6px;height:7px")}
      <div class="field" style="margin-top:8px"><label>Daily goal<small>Minutes</small></label><input class="goal-in" type="number" min="1" step="${cat === "cardio" ? 5 : 1}" value="${goal}"></div>`);
}
function bindGoal(cat, el) {
  $(".goal-in", el).onchange = (e) => { const v = Math.max(1, Number(e.target.value) || (cat === "cardio" ? 30 : 10)); if (cat === "cardio") S.settings.cardioGoal = v; else S.settings.focusGoal = v; save(); renderHome(); };
}

/* Body type ("Overweight") → BMI */
function bmiScaleHTML(b) {
  const pos = b == null ? null : Math.max(0, Math.min(1, (b - 15) / 25)) * 100;
  return `<div class="bmi-scale"><i style="flex:3.5;background:#8fb8ff"></i><i style="flex:6.5;background:#4cbd86"></i><i style="flex:5;background:#e0b04f"></i><i style="flex:10;background:#e46d6d"></i>
    ${pos == null ? "" : `<b style="left:${pos.toFixed(1)}%"></b>`}</div>
    <div class="bmi-ticks"><span style="left:14%">18.5</span><span style="left:40%">25</span><span style="left:60%">30</span></div>`;
}
function healthyRange(hCm) { const h = Number(hCm) / 100; return h > 0 ? [18.5 * h * h, 24.9 * h * h] : null; }
function bmiDrop() {
  if (bmiForm.h == null) { bmiForm.h = S.settings.heightCm || ""; bmiForm.w = latestWeight() || ""; }
  const b = bmiFor(Number(bmiForm.w), Number(bmiForm.h)), c = bmiCategory(b), rng = healthyRange(bmiForm.h);
  return dd("BMI", `<div class="panel-row"><div class="bmi-big" id="bmiNum" style="color:${c ? c.color : "var(--muted)"}">${b ? b.toFixed(1) : "–"}</div><div class="bmi-cat" id="bmiCat" style="color:${c ? c.color : "var(--muted)"}">${c ? c.name : "Add height & weight"}</div></div>
      <div id="bmiScale">${bmiScaleHTML(b)}</div>
      <div class="hint" id="bmiRange">${rng ? `Healthy weight for ${bmiForm.h} cm: ${rng[0].toFixed(1)}–${rng[1].toFixed(1)} kg` : "Enter your height"}</div>
      <div class="field" style="margin-top:8px"><label>Height</label><input id="bH" type="number" inputmode="decimal" step="0.5" placeholder="cm" value="${bmiForm.h}"></div>
      <div class="field"><label>Bodyweight<small>Latest logged, or try another</small></label><input id="bW" type="number" inputmode="decimal" step="0.1" placeholder="kg" value="${bmiForm.w}"></div>
      <div class="legend" style="margin-top:8px"><span><i style="background:#8fb8ff"></i>Under &lt;18.5</span><span><i style="background:#4cbd86"></i>Healthy 18.5–24.9</span><span><i style="background:#e0b04f"></i>Over 25–29.9</span><span><i style="background:#e46d6d"></i>Obese 30+</span></div>
      <div class="note" style="padding:10px 0 0">BMI only uses height and weight. It can't tell muscle from fat, so people who lift can read high while being lean. Check it next to your waist and photos.</div>
      <button class="btn ghost" id="bSave" style="margin-top:10px">Save height &amp; log this weight today</button>`);
}
function bindBmi(el) {
  const upd = () => {
    bmiForm.h = $("#bH", el).value; bmiForm.w = $("#bW", el).value;
    const b = bmiFor(Number(bmiForm.w), Number(bmiForm.h)), c = bmiCategory(b), rng = healthyRange(bmiForm.h);
    $("#bmiNum", el).textContent = b ? b.toFixed(1) : "–"; $("#bmiCat", el).textContent = c ? c.name : "Add height & weight";
    $("#bmiNum", el).style.color = $("#bmiCat", el).style.color = c ? c.color : "var(--muted)";
    $("#bmiScale", el).innerHTML = bmiScaleHTML(b);
    $("#bmiRange", el).textContent = rng ? `Healthy weight for ${bmiForm.h} cm: ${rng[0].toFixed(1)}–${rng[1].toFixed(1)} kg` : "Enter your height";
  };
  $("#bH", el).oninput = upd; $("#bW", el).oninput = upd;
  $("#bSave", el).onclick = () => {
    if (Number(bmiForm.h) > 0) S.settings.heightCm = Number(bmiForm.h);
    if (Number(bmiForm.w) > 0) addBodyEntry({ date: today(), weightKg: Number(bmiForm.w) });
    save(); toast("Saved"); bmiForm.h = null; renderHome();
  };
}

/* Muscle line → how it's worked out */
function muscleDrop() {
  const n = activeDays("strength", 28), s = S.settings;
  return dd("Muscle", `<div class="dd-sub">${s.muscle === "auto" ? `Auto: ${n} strength days in the last 28.` : "Set manually."} Low under 8 · Medium 8+ · High 16+ · Max 22+.</div>
    ${barHTML(Math.min(1, n / 22), "margin-top:8px;height:7px;--bar:var(--pink-bar);--track:var(--pink-track)")}
    <div class="field" style="margin-top:8px"><label>Muscle level</label><select id="mSel">${["auto", "low", "medium", "high", "max"].map((v) => `<option value="${v}" ${s.muscle === v ? "selected" : ""}>${v === "auto" ? "Auto" : cap(v)}</option>`).join("")}</select></div>`);
}
function bindMuscle(el) { $("#mSel", el).onchange = (e) => { S.settings.muscle = e.target.value; save(); renderHome(); }; }

/* Body Fat line → body log, charts, photos */
function fatDrop() {
  const f = bodyForm; if (!f.date) f.date = today();
  const bw = S.body.filter((b) => b.weightKg > 0), hcm = S.settings.heightCm, waist = S.body.filter((b) => b.waistCm > 0);
  const series = [{ label: "Bodyweight (kg)", color: "var(--teal-ring)", pts: bw.map((b) => ({ x: parseYmd(b.date).getTime(), y: Number(b.weightKg) })) }];
  if (hcm && bw.length) series.push({ label: "BMI (right)", color: "#e0b04f", right: true, dash: true, pts: bw.map((b) => ({ x: parseYmd(b.date).getTime(), y: bmiFor(Number(b.weightKg), hcm) })) });
  const lb = latestBody(), first = bw.slice().sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  const photos = S.body.filter((b) => b.photo).sort((a, b) => (a.date < b.date ? 1 : -1));
  const list = S.body.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 12);
  return dd("Body fat", `<div class="field"><label>Body fat<small>Rough guess is fine</small></label><select id="blFat">${["low", "medium", "high", "max"].map((v) => `<option value="${v}" ${S.settings.bodyFat === v ? "selected" : ""}>${cap(v)}</option>`).join("")}</select></div>
      <div class="field"><label>Height</label><input id="blH" type="number" inputmode="decimal" step="0.5" placeholder="cm" value="${hcm ?? ""}"></div>`) +
    dd("Log weigh-in", `<div class="field"><label>Date</label><input id="blDate" type="date" value="${f.date}" max="${today()}"></div>
      <div class="field"><label>Bodyweight</label><input id="blW" type="number" inputmode="decimal" step="0.1" placeholder="kg" value="${f.w}"></div>
      <div class="field"><label>Waist<small>Optional, at the belly button</small></label><input id="blWaist" type="number" inputmode="decimal" step="0.5" placeholder="cm" value="${f.waist}"></div>
      <div class="field"><label>Progress photo<small>Compressed, kept on this device</small></label><div style="display:flex;gap:8px;align-items:center">${f.photo ? `<img class="thumb" src="${f.photo}" alt="">` : ""}<button class="chip" id="blPhoto" aria-label="Add photo">${ICON.camera}</button></div></div>
      <button class="btn" id="blSave" style="margin-top:8px;--accent:var(--teal)">Save entry</button>${storageLine()}`) +
    dd(`<span>Bodyweight</span><span class="hint" style="margin:0">${lb ? `${lb.weightKg} kg${first && first !== lb ? ` · ${(lb.weightKg - first.weightKg >= 0 ? "+" : "") + (lb.weightKg - first.weightKg).toFixed(1)} since ${fmtShort(first.date)}` : ""}` : ""}</span>`,
      lineChart(series, { right: series.length > 1, rightColor: "#e0b04f", minPad: 1, empty: "Log your bodyweight to start the chart" }) +
      (waist.length > 1 ? `<div class="bold" style="margin-top:12px;font-size:15px">Waist</div>${lineChart([{ label: "Waist (cm)", color: "var(--lav-ring)", pts: waist.map((b) => ({ x: parseYmd(b.date).getTime(), y: Number(b.waistCm) })) }], { h: 110 })}` : ""), "row-h") +
    (photos.length ? dd("Progress photos", `<div class="photo-grid">${photos.slice(0, 9).map((p) => `<button data-act="photo" data-arg="${p.id}"><img src="${p.photo}" alt=""><span>${fmtShort(p.date)}</span></button>`).join("")}</div>`) : "") +
    dd("Entries", list.length ? list.map((b) => `<div class="log"><span class="dot" style="background:var(--teal)"></span><div class="log-main"><div class="log-title">${fmtDate(b.date)}${b.weightKg ? ` · ${b.weightKg} kg` : ""}${b.waistCm ? ` · waist ${b.waistCm} cm` : ""}${b.photo ? " · photo" : ""}</div></div><button class="x" data-delbody="${b.id}" aria-label="Delete">×</button></div>`).join("") : `<div class="empty">No entries yet.</div>`);
}
function bindFat(el) {
  const f = bodyForm;
  const sync = () => { f.date = $("#blDate", el).value || today(); f.w = $("#blW", el).value; f.waist = $("#blWaist", el).value; };
  $("#blFat", el).onchange = (e) => { S.settings.bodyFat = e.target.value; save(); renderHome(); };
  $("#blH", el).onchange = (e) => { S.settings.heightCm = Number(e.target.value) || null; bmiForm.h = null; save(); renderHome(); };
  ["#blDate", "#blW", "#blWaist"].forEach((id) => { $(id, el).oninput = sync; });
  $("#blPhoto", el).onclick = () => { sync(); pickFile("image/*", async (files) => {
    if (!files[0]) return;
    try {
      f.photo = await compressImage(files[0], 720, 0.7);
      const kb = Math.round((f.photo.length * 0.75) / 1024);
      toast(storageBytes() + f.photo.length > STORAGE_LIMIT * 0.7 ? `Photo is ${kb} KB. Storage is getting full.` : `Photo ready (${kb} KB)`);
      renderHome();
    } catch (e) { toast("Couldn't read that image"); }
  }); };
  $$("[data-delbody]", el).forEach((b) => b.onclick = () => { if (!confirm("Delete this entry?")) return; S.body = S.body.filter((x) => x.id !== b.dataset.delbody); S.settings.weightKg = latestWeight(); save(); renderHome(); });
  $("#blSave", el).onclick = () => {
    sync();
    const w = Number(f.w), wa = Number(f.waist);
    if (!(w > 0) && !(wa > 0) && !f.photo) { toast("Add a weight, waist or photo"); return; }
    addBodyEntry({ date: f.date, weightKg: w > 0 ? w : undefined, waistCm: wa > 0 ? wa : undefined, photo: f.photo || undefined });
    if (!save()) { const e = S.body.find((b) => b.photo === f.photo); if (e) delete e.photo; save(); return; }
    f.w = ""; f.waist = ""; f.photo = ""; bmiForm.h = null; toast("Saved"); renderHome();
  };
}

/* Calorie Balance → food log, water, targets, weekly */
function calorieDrop() {
  const d = fd(), t = totals(d), tg = targets(), water = S.water[d] || 0, wg = S.settings.waterGoal, s = S.settings;
  let h = `<div class="date-nav"><button class="chip" data-act="fday" data-arg="-1" aria-label="Previous day">‹</button><span>${fmtDate(d)}</span><button class="chip" data-act="fday" data-arg="1" ${d >= today() ? "disabled" : ""} aria-label="Next day">›</button></div>`;
  h += dd("", `<div class="macro-row"><span>Calories</span><span>${num(t.kcal)} / ${num(tg.kcal)} kcal</span></div><div style="--bar:var(--teal-bar);--track:var(--teal-track)">${barHTML(t.kcal / tg.kcal, "margin-top:6px;height:7px")}</div>
      <div class="macro-row" style="margin-top:12px"><span>Protein</span><span>${Math.round(t.protein)} / ${tg.protein} g</span></div><div style="--bar:var(--lav-bar);--track:var(--lav-track)">${barHTML(t.protein / tg.protein, "margin-top:6px;height:7px")}</div>
      <div class="hint" style="margin-top:8px">${t.kcal <= tg.kcal ? num(tg.kcal - t.kcal) + " kcal left" : num(t.kcal - tg.kcal) + " kcal over"} · C ${Math.round(t.carbs)} g · F ${Math.round(t.fat)} g</div>
      <div class="macro-row water" style="margin-top:12px"><span>Water</span><span class="chips"><button class="chip" data-act="water" data-arg="-1" aria-label="Less water">${ICON.minus}</button><b>${water} / ${wg}</b><button class="chip on" data-act="water" data-arg="1" aria-label="More water" style="--accent:var(--teal)">${ICON.plus}</button></span></div>`);
  MEALS.forEach(([k, label]) => {
    const items = foodOn(d).filter((f) => f.meal === k);
    const kc = items.reduce((a, f) => a + (+f.kcal || 0), 0), pr = items.reduce((a, f) => a + (+f.protein || 0), 0);
    h += dd(`<span>${label}</span><span class="sl-val">${items.length ? `${num(kc)} kcal · ${Math.round(pr)} g` : ""}</span>`, items.map((f) => `<div class="food-row"><div class="food-main"><div class="food-name">${esc(f.name)}${f.qty && f.qty !== 1 ? ` <span class="muted">× ${f.qty}</span>` : ""}</div>
      <div class="food-mac">${num(f.kcal)} kcal · P ${num(f.protein, 1)} g${f.carbs ? ` · C ${num(f.carbs, 1)}` : ""}${f.fat ? ` · F ${num(f.fat, 1)}` : ""}</div></div>
      <button class="x" data-act="delFood" data-arg="${f.id}" aria-label="Remove">×</button></div>`).join("") + `<button class="add-row" data-act="addFood" data-arg="${k}">${ICON.plus}<span>Add food</span></button>`, "row-h meal");
  });
  h += `<button class="sub-toggle ${calSub === "targets" ? "on" : ""}" data-act="calsub" data-arg="targets"><span>Targets &amp; goal</span><span class="hint" style="margin:0">${GOALS[s.goal][0]} · ${num(tg.kcal)} kcal</span>${ICON.down}</button>`;
  if (calSub === "targets") h += dd("", `<div class="dd-sub">${tg.hasWeight ? `Maintenance ≈ 33 kcal × ${latestWeight()} kg = ${num(tg.maint)} kcal. Lean bulk +300, cut −500. Protein ${s.proteinPerKg} g/kg.` : "Log your bodyweight (tap Body Fat) for suggestions."}</div>
      <div class="seg" style="margin:10px 0 4px">${Object.keys(GOALS).map((k) => `<button data-goal="${k}" class="${s.goal === k ? "on" : ""}">${GOALS[k][0]}</button>`).join("")}</div>
      <div class="field"><label>Auto calories<small>Suggested ${num(tg.autoCal)} kcal</small></label><button class="toggle ${s.calAuto ? "on" : ""}" id="tCalAuto"><i></i></button></div>
      <div class="field"><label>Calorie target</label><input id="tCal" type="number" step="50" value="${tg.kcal}" ${s.calAuto ? "disabled" : ""}></div>
      <div class="field"><label>Auto protein<small>Suggested ${tg.autoPro} g</small></label><button class="toggle ${s.proteinAuto ? "on" : ""}" id="tProAuto"><i></i></button></div>
      <div class="field"><label>Grams per kg</label><input id="tPerKg" type="number" step="0.1" min="0.8" max="3" value="${s.proteinPerKg}"></div>
      <div class="field"><label>Protein target</label><input id="tPro" type="number" step="5" value="${tg.protein}" ${s.proteinAuto ? "disabled" : ""}></div>
      <div class="field"><label>Water goal<small>250 ml glasses</small></label><input id="tWater" type="number" min="1" max="20" value="${s.waterGoal}"></div>
      <div class="note" style="padding:8px 0 0">Calorie Balance compares today's logged food with maintenance (${num(tg.maint)} kcal): within 150 kcal = maintain.</div>`);
  h += `<button class="sub-toggle ${calSub === "week" ? "on" : ""}" data-act="calsub" data-arg="week"><span>Last 7 days</span><span class="hint" style="margin:0">averages</span>${ICON.down}</button>`;
  if (calSub === "week") h += weeklyHTML().replace('class="card info-card"', 'class="dd"');
  return h;
}
function bindCalorie(el) {
  const s = S.settings, re = () => { save(); renderHome(); };
  $$("[data-goal]", el).forEach((b) => b.onclick = () => { s.goal = b.dataset.goal; re(); });
  const ca = $("#tCalAuto", el); if (!ca) return;
  ca.onclick = () => { s.calAuto = !s.calAuto; if (!s.calAuto) s.calTarget = targets().autoCal; re(); };
  $("#tProAuto", el).onclick = () => { s.proteinAuto = !s.proteinAuto; if (!s.proteinAuto) s.proteinTarget = targets().autoPro; re(); };
  $("#tCal", el).onchange = (e) => { s.calTarget = Number(e.target.value) || 2500; re(); };
  $("#tPro", el).onchange = (e) => { s.proteinTarget = Number(e.target.value) || 140; re(); };
  $("#tPerKg", el).onchange = (e) => { s.proteinPerKg = Math.max(0.8, Math.min(3, Number(e.target.value) || 1.8)); re(); };
  $("#tWater", el).onchange = (e) => { s.waterGoal = Math.max(1, Number(e.target.value) || 8); re(); };
}

/* level card used inside the Strength sheet */
function levelCardHTML(cat, key, icon, done, metaLeft, metaRight, li) {
  return `<div class="card" style="margin-bottom:8px"><div class="card-row"><div><div class="card-title">Level ${li.level}/4</div>
    <div class="card-meta">${li.n} active days in the last 14${li.next ? ` · ${li.next - li.n} more to level ${li.level + 1}` : " · max level"}</div></div>
    ${ringHTML(key, icon, li.prog)}</div>
    ${done ? donePanel() : windowPanel(true)}
    <div class="meta"><span>${metaLeft}</span><span>${metaRight}</span></div></div>`;
}
