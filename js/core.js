/* Fitness — core: state, dates, plan data, derived values, shared UI helpers.
   Plain classic scripts share one global scope (no build step). */
"use strict";

const LS_KEY = "fitness-app.v1"; // key kept from v1 so existing data loads
const VERSION = "3.0.0";
const DAY_MS = 86400000;
const DAY_NAMES = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MEALS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["dinner", "Dinner"], ["snacks", "Snacks"]];

/* ---------- icons ---------- */
const ICON = {
  heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.6 10.6 19.3C5.6 14.8 2.3 11.8 2.3 8.1 2.3 5.1 4.6 2.8 7.6 2.8c1.7 0 3.3.8 4.4 2.1 1.1-1.3 2.7-2.1 4.4-2.1 3 0 5.3 2.3 5.3 5.3 0 3.7-3.3 6.7-8.3 11.2L12 20.6Z"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.6 2 5 13.4h6.1L9.9 22 19 10.2h-6.2L13.6 2Z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M1.8 12S5.6 5.2 12 5.2 22.2 12 22.2 12 18.4 18.8 12 18.8 1.8 12 1.8 12Z"/><circle cx="12" cy="12" r="3.4" fill="currentColor" stroke="none"/></svg>',
  hourglass: '<svg viewBox="0 0 16 16" fill="currentColor" width="15" height="15"><path d="M3 1h10v1.4H12v1.3c0 1.6-.9 2.9-2.4 4.3 1.5 1.4 2.4 2.7 2.4 4.3v1.3h1V15H3v-1.4h1v-1.3c0-1.6.9-2.9 2.4-4.3C4.9 6.6 4 5.3 4 3.7V2.4H3V1Zm2.4 1.4v1.3c0 1 .6 2 2.6 3.6 2-1.6 2.6-2.6 2.6-3.6V2.4H5.4Zm1 10.9h3.2c-.2-.9-.8-1.5-1.6-2.1-.8.6-1.4 1.2-1.6 2.1Z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.2V12l3 2"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  fwd: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M7 4.5v15l12.5-7.5L7 4.5Z"/></svg>',
  flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.6 2.2c.4 3-1 4.6-2.5 6.3C8.6 10.2 7 12 7 14.8 7 18.2 9.3 21 12 21s5-2.4 5-5.9c0-2-.8-3.4-1.7-4.6-.2 1.3-.8 2.4-1.9 3 .4-3.9-.6-8.3-.8-11.3Z"/></svg>',
  protein: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 2.6c3.2 0 5.8 2.6 5.8 5.8 0 4.4-4.4 7.4-8.6 7.4-.8 0-1.4.1-1.9.6l-2 2a2.3 2.3 0 1 1-3.2 3.2 2.3 2.3 0 1 1-1.3-4.4c.6 0 1-.1 1.4-.5l2-2c.5-.5.6-1.1.6-1.9 0-4.2 3-10.2 7.2-10.2Z"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5S5.5 9.6 5.5 14.4A6.5 6.5 0 0 0 12 21a6.5 6.5 0 0 0 6.5-6.6C18.5 9.6 12 2.5 12 2.5Z"/></svg>',
  scale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8.5 9.5a4.6 4.6 0 0 1 7 0M12 9.6l1.4-2"/></svg>',
  streak: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.3 2 6 13.2h5.2L10.4 22 18 10.6h-5.4L13.3 2Z"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 14v4M8.5 20h7"/></svg>',
  camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4V8Z"/><circle cx="12" cy="13.3" r="3.3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>',
  edit: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16v4Z"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15L6 16ZM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>',
  person: '<svg viewBox="0 0 40 40"><rect width="40" height="40" fill="#4a525c"/><circle cx="20" cy="15.5" r="7" fill="#c9b7a6"/><path d="M13 13.5c0-5 3.2-7.5 7-7.5s7 2.5 7 7.5c-1.6-2.2-4.2-3-7-3s-5.4.8-7 3Z" fill="#3a2a22"/><path d="M6 40c1-8 6.5-12 14-12s13 4 14 12Z" fill="#1d2228"/></svg>',
  // tab bar
  tToday: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="5.5" y="2.5" width="13" height="19" rx="3"/><path d="M10 18.5h4"/></svg>',
  tTrain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>',
  tFood: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V14H17"/></svg>',
  tProgress: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 19.5h17M5 15.5l4.5-5 3.5 3 6-7"/></svg>',
  tMe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6"/></svg>'
};

const CATS = {
  strength: { title: "Strength Workout", icon: "heart", accent: "pink", color: "#e8c1df" },
  cardio:   { title: "Cardio Workout",   icon: "bolt",  accent: "teal", color: "#a9f0ee" },
  focus:    { title: "Focus",            icon: "eye",   accent: "lav",  color: "#c3b2ff" }
};

/* ---------- exercise library (original one-line cues) ---------- */
const EX_META = {
  "squat":                { rest: "heavy", inc: 5,   start: 20, cue: "Brace before you drop, sit between your heels, drive up through mid-foot." },
  "bench press":          { rest: "heavy", inc: 2.5, start: 20, cue: "Pinch shoulder blades, feet planted, touch low chest and press back over your shoulders." },
  "barbell row":          { rest: "heavy", inc: 2.5, start: 20, cue: "Hinge to about 45°, flat back, pull the bar into your belly button." },
  "overhead press":       { rest: "heavy", inc: 2.5, start: 20, cue: "Squeeze glutes and abs, press straight up, push your head through at the top." },
  "deadlift":             { rest: "heavy", inc: 5,   start: 40, cue: "Bar over mid-foot, take the slack out, push the floor away and stand tall." },
  "pull-ups":             { rest: "heavy", inc: 0,   bw: true, cue: "Start from a dead hang, drive your elbows to your ribs, chin clears the bar." },
  "cable face pull":      { rest: "light", inc: 2.5, cue: "Rope to your forehead, elbows high, squeeze the back of your shoulders." },
  "cable curl":           { rest: "light", inc: 2.5, cue: "Elbows pinned to your sides, curl up, lower slowly for a 2-count." },
  "rope pushdown":        { rest: "light", inc: 2.5, cue: "Elbows tucked, push down and spread the rope at the bottom." },
  "dumbbell hammer curl": { rest: "light", inc: 2,   cue: "Thumbs up, no swinging, control the weight on the way down." },
  "dumbbell curl":        { rest: "light", inc: 2,   cue: "Turn your palms up as you curl, keep your shoulders still." },
  "cable row":            { rest: "light", inc: 2.5, cue: "Sit tall, pull to your stomach, squeeze shoulder blades together." },
  "cable lateral raise":  { rest: "light", inc: 2.5, cue: "Lead with the elbow, raise to shoulder height, no shrugging." },
  "hanging knee raise":   { rest: "light", inc: 0, bw: true, cue: "Hang still, curl your knees to your chest, lower without swinging." },
  "plank":                { rest: "light", inc: 0, bw: true, cue: "Straight line from head to heels, squeeze glutes, breathe steadily." },
  "push-ups":             { rest: "light", inc: 0, bw: true, cue: "Hands under shoulders, body rigid, chest to an inch off the floor." },
  "dead hang":            { rest: "light", inc: 0, bw: true, cue: "Grip hard, shoulders slightly engaged, relax the rest of your body." },
  "cool-down walk":       { rest: "none", cue: "Easy pace, nasal breathing, let your heart rate settle." },
  "incline walk":         { rest: "none", cue: "Stand tall, don't hold the rails, short steady steps." },
  "stretch":              { rest: "none", cue: "Ease into each stretch, hold 30 seconds, never bounce." }
};
function exMeta(name) {
  const k = String(name).toLowerCase().trim();
  if (EX_META[k]) return EX_META[k];
  const heavy = /squat|deadlift|bench|overhead press|barbell|military/.test(k);
  const bw = /push-?up|pull-?up|chin-?up|plank|dip|hang|crunch|sit-?up/.test(k);
  return { rest: heavy ? "heavy" : "light", inc: heavy ? 2.5 : bw ? 0 : 2.5, bw, cue: "Controlled reps through full range. Stop a rep before your form breaks." };
}
function parseTarget(reps) {
  const r = String(reps || "").trim().replace(/x/i, "×");
  let m;
  if ((m = r.match(/^(\d+)\s*MIN$/i))) return { kind: "duration", mins: Number(m[1]) };
  if ((m = r.match(/^(\d+)\s*×\s*(\d+)\s*s$/i))) return { kind: "timed", sets: Number(m[1]), secs: Number(m[2]) };
  if ((m = r.match(/^(\d+)\s*×\s*MAX$/i))) return { kind: "sets", sets: Number(m[1]), reps: null, max: true };
  if ((m = r.match(/^(\d+)\s*×\s*(\d+)(?:\s*[-–]\s*(\d+))?$/))) return { kind: "sets", sets: Number(m[1]), reps: Number(m[3] || m[2]) };
  return { kind: "check" };
}

/* ---------- dates ---------- */
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const parseYmd = (s) => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const now = () => (window.__NOW ? new Date(window.__NOW + (Date.now() - (window.__NOW_SET || Date.now()))) : new Date());
const today = () => ymd(now());
const dayIdx = (d) => (d.getDay() + 6) % 7; // Mon = 0
const mondayOf = (d) => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - dayIdx(m)); return m; };
const addDays = (s, n) => { const d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((parseYmd(b) - parseYmd(a)) / DAY_MS);
const monShort = (d) => d.toLocaleString("en-AU", { month: "short" });
function fmtDate(s) {
  const d = parseYmd(s), t = today();
  if (s === t) return "Today";
  if (s === addDays(t, -1)) return "Yesterday";
  return DAY_LONG[dayIdx(d)].slice(0, 3) + " " + d.getDate() + " " + monShort(d);
}
const fmtShort = (s) => { const d = parseYmd(s); return d.getDate() + " " + monShort(d); };
const fmtTime = (ts) => new Date(ts).toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" }).toLowerCase();
const fmtClock = (sec) => { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ":" + pad(sec % 60); };
const fmtDur = (sec) => { const m = Math.round(sec / 60); return m >= 60 ? Math.floor(m / 60) + "h " + pad(m % 60) + "m" : m + " min"; };
const num = (n, d) => Number(n || 0).toLocaleString("en-AU", { maximumFractionDigits: d == null ? 0 : d });
const round = (n, step) => Math.round(n / step) * step;

/* ---------- state ---------- */
function defaults() {
  return {
    v: 2,
    created: today(),
    selected: "strength",
    tab: "today",
    settings: {
      name: "Dillon", avatar: "",
      startMonday: ymd(mondayOf(now())), // this week = Week A
      cardioGoal: 30, focusGoal: 10, windowStart: 6,
      weightKg: null, heightCm: null, bodyFat: "medium", muscle: "auto",
      goal: "maintain", calAuto: true, calTarget: 2500, proteinAuto: true, proteinTarget: 140, proteinPerKg: 1.8,
      waterGoal: 8,
      restHeavy: 150, restLight: 60, sound: true, vibrate: true,
      reminders: false, remindBefore: 120, lastReminder: ""
    },
    logs: [], lastWeights: {}, lastResult: {}, drafts: {},
    food: {}, myFoods: [], water: {}, body: [],
    plans: null, guided: null
  };
}
function migrate(s) {
  const d = defaults();
  const out = Object.assign(d, s, { settings: Object.assign(d.settings, (s && s.settings) || {}) });
  if (!s || !s.v || s.v < 2) {
    // v1 manual calorie entries become "Quick add" food entries
    if (s && s.calories) Object.keys(s.calories).forEach((date) => {
      const kcal = Number(s.calories[date]);
      if (kcal > 0) (out.food[date] = out.food[date] || []).push({ id: uid(), meal: "snacks", name: "Quick add (from v1)", kcal, protein: 0, ts: parseYmd(date).getTime() });
    });
    delete out.calories;
    if (out.settings.weightKg && !out.body.length) out.body.push({ id: uid(), date: today(), weightKg: Number(out.settings.weightKg) });
    if (out.settings.calTarget && s && s.settings && s.settings.calTarget && s.settings.calTarget !== 2500) out.settings.calAuto = false;
    delete out.settings.calUsual;
    out.v = 2;
  }
  ["logs", "myFoods", "body"].forEach((k) => { if (!Array.isArray(out[k])) out[k] = []; });
  ["lastWeights", "lastResult", "drafts", "food", "water"].forEach((k) => { if (!out[k] || typeof out[k] !== "object") out[k] = {}; });
  return out;
}
function load() {
  try { const raw = localStorage.getItem(LS_KEY); return raw ? migrate(JSON.parse(raw)) : defaults(); }
  catch (e) { return defaults(); }
}
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let S = load();
function save() {
  const t = today();
  Object.keys(S.drafts).forEach((k) => { if (k < t) delete S.drafts[k]; });
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); return true; }
  catch (e) { toast("Storage is full. Export a backup and delete some photos."); return false; }
}
const storageBytes = () => new Blob([localStorage.getItem(LS_KEY) || ""]).size;
const STORAGE_LIMIT = 5 * 1024 * 1024;

/* ---------- plans ---------- */
const clone = (o) => JSON.parse(JSON.stringify(o));
const getPlans = () => S.plans || window.PLANS;
function weekLetter(dateStr) {
  const mon = mondayOf(parseYmd(dateStr || today()));
  const weeks = Math.round((mon - mondayOf(parseYmd(S.settings.startMonday))) / (7 * DAY_MS));
  return ((weeks % 2) + 2) % 2 === 0 ? "A" : "B";
}
function planDay(dateStr, idx, letter) {
  const L = letter || weekLetter(dateStr);
  const i = idx == null ? dayIdx(parseYmd(dateStr || today())) : idx;
  return { letter: L, idx: i, day: getPlans()[L].days[i] };
}
const isWorkDay = (day) => /WORK/i.test(day.badge || "");
function estMinutes(day) {
  let sec = 0;
  day.exercises.forEach((ex) => {
    const t = parseTarget(ex.reps), m = exMeta(ex.name);
    const rest = m.rest === "heavy" ? S.settings.restHeavy : S.settings.restLight;
    if (t.kind === "duration") sec += t.mins * 60;
    else if (t.kind === "timed") sec += t.sets * (t.secs + rest);
    else if (t.kind === "sets") sec += t.sets * (40 + rest) + (m.rest === "heavy" ? 240 : 0);
    else sec += 120;
  });
  return Math.max(5, round(sec / 60, 5));
}
const titleCase = (s) => String(s).toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase());
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);

/* ---------- training derived ---------- */
const logsOn = (cat, date) => S.logs.filter((l) => l.cat === cat && l.date === date);
const minutesOn = (cat, date) => logsOn(cat, date).reduce((a, l) => a + (Number(l.minutes) || 0), 0);
const goalFor = (cat) => (cat === "cardio" ? S.settings.cardioGoal : cat === "focus" ? S.settings.focusGoal : 1);
function doneToday(cat) {
  const t = today();
  return cat === "strength" ? logsOn("strength", t).length > 0 : minutesOn(cat, t) >= goalFor(cat);
}
function activeDays(cat, span) {
  const t = today(), from = addDays(t, -(span - 1)), set = new Set();
  S.logs.forEach((l) => { if (l.cat === cat && l.date >= from && l.date <= t) set.add(l.date); });
  return set.size;
}
function levelInfo(cat) {
  const n = activeDays(cat, 14), steps = [0, 3, 6, 9];
  let level = 1;
  for (let i = 3; i >= 0; i--) if (n >= steps[i]) { level = i + 1; break; }
  const prog = level === 4 ? 1 : (n - steps[level - 1]) / (steps[level] - steps[level - 1]);
  return { level, prog, n, next: level === 4 ? null : steps[level] };
}
function windowFrac() {
  const d = now();
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), S.settings.windowStart || 0);
  const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  return d <= start ? 1 : Math.max(0, Math.min(1, (end - d) / (end - start)));
}
function minutesLeftToday() { const d = now(); return Math.max(0, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d) / 60000)); }
const timeLeft = () => { const m = minutesLeftToday(); return Math.floor(m / 60) + "h " + pad(m % 60) + "m left"; };
const trainedOn = (date) => S.logs.some((l) => l.date === date && (l.cat === "strength" || l.cat === "cardio" || l.cat === "focus"));
function status() {
  const last = S.logs.reduce((a, l) => (l.date > a ? l.date : a), S.created);
  const gap = daysBetween(last, today());
  if (gap <= 2) return { text: "Healthy", color: "var(--green)" };
  if (gap <= 6) return { text: "Sluggish", color: "#e0b04f" };
  return { text: "Out of shape", color: "#e46d6d" };
}
function streaks() {
  const days = new Set(S.logs.filter((l) => CATS[l.cat]).map((l) => l.date));
  const t = today();
  let cur = 0, d = days.has(t) ? t : addDays(t, -1);
  while (days.has(d)) { cur++; d = addDays(d, -1); }
  const sorted = Array.from(days).sort();
  let best = 0, run = 0, prev = null;
  sorted.forEach((x) => { run = prev && daysBetween(prev, x) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; });
  return { cur, best, total: days.size };
}

/* lift history: one point per session with top set and best estimated 1RM (Epley) */
const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + Math.min(reps, 12) / 30) : 0);
function sessionSets(ex) {
  if (Array.isArray(ex.sets) && ex.sets.length) return ex.sets.filter((s) => s.done && Number(s.kg) > 0).map((s) => ({ kg: Number(s.kg), reps: Number(s.reps) || 0 }));
  const t = parseTarget(ex.reps);
  if (ex.weight > 0 && ex.done && t.kind === "sets") return Array.from({ length: t.sets }, () => ({ kg: Number(ex.weight), reps: t.reps || 5 }));
  return [];
}
function liftHistory(name) {
  const k = name.toLowerCase(), pts = [];
  S.logs.filter((l) => l.cat === "strength").sort((a, b) => a.ts - b.ts).forEach((l) => {
    (l.exercises || []).forEach((ex) => {
      if (ex.name.toLowerCase() !== k) return;
      const sets = sessionSets(ex);
      if (!sets.length) return;
      const top = sets.reduce((a, s) => (s.kg > a.kg || (s.kg === a.kg && s.reps > a.reps) ? s : a), sets[0]);
      pts.push({ date: l.date, ts: l.ts, top: top.kg, reps: top.reps, e1rm: Math.max(...sets.map((s) => e1rm(s.kg, s.reps))) });
    });
  });
  return pts;
}
function liftNames() {
  const seen = new Map();
  S.logs.filter((l) => l.cat === "strength").forEach((l) => (l.exercises || []).forEach((ex) => { if (sessionSets(ex).length) seen.set(ex.name.toLowerCase(), ex.name); }));
  const order = ["squat", "bench press", "deadlift", "overhead press", "barbell row"];
  return Array.from(seen.keys()).sort((a, b) => ((order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99)) || a.localeCompare(b)).map((k) => seen.get(k));
}
function prList() {
  return liftNames().map((n) => {
    const h = liftHistory(n);
    const bestTop = h.reduce((a, p) => (p.top > a.top ? p : a), h[0]);
    const bestE = h.reduce((a, p) => (p.e1rm > a.e1rm ? p : a), h[0]);
    return { name: n, top: bestTop, e1: bestE, sessions: h.length };
  });
}
function suggestWeight(name) {
  const k = name.toLowerCase(), m = exMeta(name), last = S.lastResult[k];
  if (last && last.weight > 0) {
    if (last.done && m.inc) return { kg: last.weight + m.inc, why: "up", last: last.weight };
    return { kg: last.weight, why: last.done ? "same" : "repeat", last: last.weight };
  }
  if (S.lastWeights[k] != null && S.lastWeights[k] !== "") return { kg: Number(S.lastWeights[k]), why: "last" };
  if (m.start) return { kg: m.start, why: "start" };
  return { kg: m.bw ? "" : "", why: "none" };
}
function recordResult(name, topKg, allHit) {
  const k = name.toLowerCase();
  if (topKg > 0) { S.lastWeights[k] = topKg; S.lastResult[k] = { weight: topKg, done: !!allHit }; }
}

/* ---------- body & nutrition derived ---------- */
function latestBody() { return S.body.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id < a.id ? -1 : 1)).find((b) => b.weightKg > 0) || null; }
function latestWeight() { const b = latestBody(); return b ? Number(b.weightKg) : (Number(S.settings.weightKg) || null); }
function bmiFor(w, hCm) { const h = Number(hCm) / 100; return w > 0 && h > 0 ? w / (h * h) : null; }
const bmi = () => bmiFor(latestWeight(), S.settings.heightCm);
function bmiCategory(b) {
  if (b == null) return null;
  if (b < 18.5) return { name: "Underweight", color: "#8fb8ff" };
  if (b < 25) return { name: "Healthy", color: "#4cbd86" };
  if (b < 30) return { name: "Overweight", color: "#e0b04f" };
  return { name: "Obese", color: "#e46d6d" };
}
function muscleLevel() {
  if (S.settings.muscle && S.settings.muscle !== "auto") return S.settings.muscle;
  const n = activeDays("strength", 28);
  return n >= 22 ? "max" : n >= 16 ? "high" : n >= 8 ? "medium" : "low";
}
function bodyType() {
  const b = bmi();
  if (b == null) return null;
  const fat = S.settings.bodyFat, mus = muscleLevel();
  const fatHi = fat === "high" || fat === "max", musHi = mus === "high" || mus === "max";
  if (b < 18.5) return "Underweight";
  if (b >= 30 && fat === "max") return "Obese";
  if (b >= 25 && fatHi) return "Overweight";
  if (musHi && !fatHi) return b >= 25 ? "Muscular" : "Athletic";
  if (!fatHi && b < 25) return "Fit";
  if (b >= 25 && !fatHi) return "Stocky";
  return "Average";
}
const GOALS = { bulk: ["Lean bulk", 300], maintain: ["Maintain", 0], cut: ["Cut", -500] };
function targets() {
  const s = S.settings, w = latestWeight();
  const maint = w ? round(w * 33, 50) : 2500;
  const autoCal = round(maint + GOALS[s.goal || "maintain"][1], 50);
  const autoPro = w ? Math.round(w * (Number(s.proteinPerKg) || 1.8)) : 140;
  return {
    maint, autoCal, autoPro, hasWeight: !!w,
    kcal: s.calAuto ? autoCal : Number(s.calTarget) || autoCal,
    protein: s.proteinAuto ? autoPro : Number(s.proteinTarget) || autoPro
  };
}
const foodOn = (date) => S.food[date] || [];
function totals(date) {
  return foodOn(date).reduce((a, f) => { a.kcal += +f.kcal || 0; a.protein += +f.protein || 0; a.carbs += +f.carbs || 0; a.fat += +f.fat || 0; a.n++; return a; }, { kcal: 0, protein: 0, carbs: 0, fat: 0, n: 0 });
}
function calorieInfo(date) {
  const d = date || today(), t = totals(d), tg = targets();
  if (!t.n) return { msg: "No food logged yet", intake: 0, target: tg.kcal, logged: false, t };
  const diff = t.kcal - tg.maint;
  const msg = diff > 150 ? "You will gain weight" : diff < -150 ? "You will lose weight" : "You will maintain weight";
  return { msg, intake: t.kcal, target: tg.kcal, diff, logged: true, t };
}

/* ---------- DOM helpers ---------- */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const accentVars = (a) => `--accent:var(--${a});--ring:var(--${a}-ring);--panel:var(--${a}-panel);--bar:var(--${a}-bar);--track:var(--${a}-track);--icon:var(--${a})`;
let toastTimer;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}
function download(name, text, type) {
  const blob = new Blob([text], { type: type || "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function pickFile(accept, cb, multiple) {
  const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.multiple = !!multiple;
  i.onchange = () => cb(Array.from(i.files)); i.click();
}
function compressImage(file, maxEdge, quality) {
  return new Promise((res, rej) => {
    const rd = new FileReader(), img = new Image();
    rd.onload = () => { img.src = rd.result; };
    rd.onerror = rej; img.onerror = rej;
    img.onload = () => {
      const k = Math.min(1, maxEdge / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", quality));
    };
    rd.readAsDataURL(file);
  });
}

/* ---------- shared UI pieces ---------- */
const R = 33, CIRC = 2 * Math.PI * R;
const prevRing = {};
function ringHTML(key, icon, prog, extraStyle) {
  const from = prevRing[key] != null ? prevRing[key] : 0;
  return `<div class="ring" data-ring="${key}" data-prog="${Math.max(0, Math.min(1, prog))}" ${extraStyle ? `style="${extraStyle}"` : ""}>
    <svg viewBox="0 0 80 80"><circle class="disc" cx="40" cy="40" r="38"/><circle class="track" cx="40" cy="40" r="${R}"/>
    <circle class="arc" cx="40" cy="40" r="${R}" stroke-dasharray="${CIRC}" stroke-dashoffset="${CIRC * (1 - from)}"/></svg>
    <div class="icon">${ICON[icon] || icon}</div></div>`;
}
function animateRings(root) {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$(".ring[data-prog]", root).forEach((r) => {
      const p = Number(r.dataset.prog);
      const arc = $(".arc", r); if (arc) arc.style.strokeDashoffset = CIRC * (1 - p);
      prevRing[r.dataset.ring] = p;
    });
    $$(".bar > i[data-w]", root).forEach((b) => { b.style.width = (Math.min(1, Number(b.dataset.w)) * 100).toFixed(1) + "%"; });
  }));
}
const barHTML = (w, extra) => `<div class="bar" ${extra ? `style="${extra}"` : ""}><i data-w="${w}"></i></div>`;
function windowPanel(open) {
  return `<div class="sub-wrap ${open ? "open" : ""}"><div class="sub-inner">
    <div class="panel window"><div class="panel-row"><span class="panel-label">Workout window</span><span class="panel-icon">${ICON.hourglass}</span></div>
    ${barHTML(windowFrac())}</div></div></div>`;
}
function donePanel(text) {
  return `<div class="sub-wrap open"><div class="sub-inner">
    <div class="panel done"><div class="panel-row"><span class="panel-label">${text || "Workout complete.\nRest and recover."}</span><span class="panel-icon">${ICON.clock}</span></div></div></div></div>`;
}

/* ---------- sheets (sub-pages) ---------- */
const sheetStack = [];
function openSheet(id, accent, title, bodyFn, opts) {
  opts = opts || {};
  const el = document.createElement("section");
  el.className = "sheet" + (opts.cls ? " " + opts.cls : ""); el.dataset.id = id;
  if (accent) el.setAttribute("style", accentVars(accent));
  el._render = () => {
    const scroll = el.scrollTop;
    const t = typeof title === "function" ? title() : title;
    el.innerHTML = `<div class="sheet-head"><button class="back" aria-label="Back">${ICON.back}</button><div class="sheet-title">${t}</div></div>` + bodyFn(el);
    $(".back", el).onclick = () => (opts.onBack ? opts.onBack(el) : closeSheet());
    if (opts.bind) opts.bind(el);
    el.scrollTop = scroll;
    animateRings(el);
  };
  el._render();
  $("#sheets").appendChild(el);
  sheetStack.push(el);
  document.body.classList.add("sheet-open");
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("in")));
  return el;
}
function closeSheet() {
  const el = sheetStack.pop();
  if (!el) return;
  if (el._onClose) el._onClose();
  el.classList.remove("in");
  setTimeout(() => el.remove(), 340);
  if (!sheetStack.length) document.body.classList.remove("sheet-open");
  renderTab();
  const below = sheetStack[sheetStack.length - 1];
  if (below) below._render();
}
function closeAllSheets() { while (sheetStack.length) closeSheet(); }

/* ---------- sound & vibration ---------- */
let audioCtx = null;
function primeAudio() {
  try { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === "suspended") audioCtx.resume(); } catch (e) { /* no audio */ }
}
function beep() {
  if (S.settings.vibrate && navigator.vibrate) { try { navigator.vibrate([180, 90, 180]); } catch (e) {} }
  if (!S.settings.sound || !audioCtx) return;
  try {
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "sine"; o.frequency.value = i === 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.18);
      o.connect(g).connect(audioCtx.destination); o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.2);
    });
  } catch (e) {}
}

/* ---------- log labels ---------- */
function logLabel(l) {
  if (l.cat === "strength") return `Strength · Week ${l.week} ${DAY_NAMES[l.idx] || ""}`;
  const names = { walk: "Walk", incline: "Incline walk", meditation: "Meditation", stretch: "Stretch", mobility: "Mobility" };
  return `${names[l.type] || cap(l.type || l.cat)} · ${l.minutes} min`;
}
