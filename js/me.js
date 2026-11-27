/* Fitness — Me tab: profile, settings, reminders, history, backup. */
"use strict";

function logRow(l) {
  const color = CATS[l.cat] ? CATS[l.cat].color : "#fff";
  let detail = "";
  if (l.cat === "strength") {
    detail = (l.focus ? esc(titleCase(l.focus)) : "") + (l.guided ? ` · guided${l.durationSec ? " · " + fmtDur(l.durationSec) : ""}${l.volume ? " · " + num(l.volume) + " kg volume" : ""}` : "") + "<br>" +
      (l.exercises || []).map((e) => {
        const sets = Array.isArray(e.sets) ? e.sets.filter((s) => s.done) : [];
        const tail = sets.length && sets.some((s) => s.reps) ? " · " + sets.map((s) => (s.reps || s.secs + "s") + (s.kg ? "×" + s.kg : "")).join(", ") : e.weight != null && e.weight !== "" ? " @ " + e.weight + " kg" : "";
        return `${e.done ? "✓" : "–"} ${esc(e.name)} ${esc(e.reps)}${tail}`;
      }).join("<br>");
  } else if (l.from === "strength") detail = "From strength session";
  return `<div class="log"><span class="dot" style="background:${color}"></span><div class="log-main"><div class="log-title">${esc(logLabel(l))}</div>${detail ? `<div class="log-detail">${detail}</div>` : ""}</div>
    <div class="log-time">${fmtTime(l.ts)}</div><button class="x" data-del="${l.id}" aria-label="Delete">×</button></div>`;
}
function bindDeletes(el) {
  $$("[data-del]", el).forEach((b) => b.onclick = () => {
    if (!confirm("Delete this entry?")) return;
    S.logs = S.logs.filter((l) => l.id !== b.dataset.del); save(); el._render(); renderTab();
  });
}
function openHistory() {
  openSheet("history", null, "History", () => {
    const t = today(), weekFrom = ymd(mondayOf(parseYmd(t)));
    const thisWeek = (cat) => new Set(S.logs.filter((l) => l.cat === cat && l.date >= weekFrom).map((l) => l.date)).size;
    let h = `<div class="sheet-sub">Days active this week (Week ${weekLetter(t)})</div><div class="stats">
      ${Object.keys(CATS).map((k) => `<div class="stat" style="--accent:${CATS[k].color}"><b>${thisWeek(k)}</b><span>${CATS[k].title.replace(" Workout", "")}</span></div>`).join("")}</div>`;
    const byDate = {};
    S.logs.slice().sort((a, b) => b.ts - a.ts).forEach((l) => { (byDate[l.date] = byDate[l.date] || []).push(l); });
    const dates = Object.keys(byDate).sort().reverse();
    if (!dates.length) h += `<div class="block"><div class="empty">No sessions yet. Start one from Today.</div></div>`;
    dates.slice(0, 60).forEach((d) => { h += `<div class="date-h">${fmtDate(d)}</div><div class="block">${byDate[d].map(logRow).join("")}</div>`; });
    return h;
  }, { bind: bindDeletes });
}

/* ---------- reminders ---------- */
const notifSupported = () => "Notification" in window;
async function showNotif(title, body) {
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg && reg.showNotification) return reg.showNotification(title, { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "workout-window" });
    new Notification(title, { body, icon: "icons/icon-192.png", tag: "workout-window" });
  } catch (e) { /* not supported */ }
}
function checkReminder() {
  const s = S.settings;
  if (!s.reminders || !notifSupported() || Notification.permission !== "granted") return;
  const t = today(), left = minutesLeftToday();
  if (s.lastReminder === t || doneToday("strength") || left > s.remindBefore || left <= 0) return;
  s.lastReminder = t; save();
  const pd = planDay(t);
  showNotif("Workout window closing", `${Math.floor(left / 60)}h ${pad(left % 60)}m left for ${titleCase(pd.day.focus)} (~${estMinutes(pd.day)} min).`);
}
async function toggleReminders() {
  const s = S.settings;
  if (s.reminders) { s.reminders = false; save(); renderTab(); return; }
  if (!notifSupported()) { toast("This browser doesn't support notifications"); return; }
  let p = Notification.permission;
  if (p === "default") p = await Notification.requestPermission();
  if (p !== "granted") { toast("Notifications are blocked for this site"); return; }
  s.reminders = true; save(); renderTab(); toast("Reminder on: once a day, only if you haven't trained");
}

/* ---------- backup ---------- */
function exportBackup() {
  download("fitness-backup-" + today() + ".json", JSON.stringify(Object.assign({ app: "fitness", exportedAt: new Date().toISOString(), appVersion: VERSION }, S)));
  toast("Backup downloaded");
}
function importBackup() {
  pickFile("application/json,.json", (files) => {
    if (!files[0]) return;
    files[0].text().then((txt) => {
      try {
        const d = JSON.parse(txt);
        if (!d.settings || !Array.isArray(d.logs)) throw new Error("not a backup");
        if (!confirm("Replace everything on this device with this backup?")) return;
        delete d.app; delete d.exportedAt; delete d.appVersion;
        S = migrate(d);
        if (!save()) return;
        lastLevels = null; closeAllSheets(); renderTab(); toast("Backup restored");
      } catch (e) { toast("That file isn't a Fitness backup"); }
    });
  });
}

function bindMe(el) {
  const s = S.settings;
  const bindVal = (id, fn) => { const i = $(id, el); if (i) i.onchange = () => { fn(i.value); save(); renderTab(); }; };
  bindVal("#sName", (v) => s.name = v.trim() || "You");
  bindVal("#sCardio", (v) => s.cardioGoal = Math.max(1, Number(v) || 30));
  bindVal("#sFocus", (v) => s.focusGoal = Math.max(1, Number(v) || 10));
  bindVal("#sWin", (v) => s.windowStart = Number(v));
  bindVal("#sRestH", (v) => s.restHeavy = Number(v));
  bindVal("#sRestL", (v) => s.restLight = Number(v));
  bindVal("#sRemB", (v) => s.remindBefore = Number(v));
  $("#sSound", el).onclick = () => { s.sound = !s.sound; if (s.sound) { primeAudio(); beep(); } save(); renderTab(); };
  $("#sVib", el).onclick = () => { s.vibrate = !s.vibrate; save(); renderTab(); };
  $("#sRem", el).onclick = toggleReminders;
  const rt = $("#sRemTest", el); if (rt) rt.onclick = () => showNotif("Workout window closing", "This is what your reminder looks like.");
  $$("[data-week]", el).forEach((b) => b.onclick = () => {
    const mon = mondayOf(now()); if (b.dataset.week === "B") mon.setDate(mon.getDate() - 7);
    s.startMonday = ymd(mon); save(); renderTab(); toast("This week is Week " + b.dataset.week);
  });
  $("#sPhoto", el).onclick = () => pickFile("image/*", async (files) => {
    if (!files[0]) return;
    const big = await compressImage(files[0], 400, 0.85);
    const img = new Image(); img.src = big; await img.decode();
    const c = document.createElement("canvas"), n = 160, k = Math.min(img.width, img.height); c.width = c.height = n;
    c.getContext("2d").drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, n, n);
    s.avatar = c.toDataURL("image/jpeg", 0.85); save(); renderTab();
  });
  const del = $("#sPhotoDel", el); if (del) del.onclick = () => { s.avatar = ""; save(); renderTab(); };
  $("#sExport", el).onclick = exportBackup;
  $("#sImport", el).onclick = importBackup;
  $("#sReset", el).onclick = () => {
    if (!confirm("Delete all sessions, food, body log, photos and settings on this device?")) return;
    localStorage.removeItem(LS_KEY); S = defaults(); save(); lastLevels = null; renderTab(); toast("All data reset");
  };
}
