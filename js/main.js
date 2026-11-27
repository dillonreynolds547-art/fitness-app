/* Fitness — event delegation, keyboard, boot. One screen, dropdowns, plus full-screen sheets for big flows. */
"use strict";

const MAIN_DROP = { strength: "strength", cardio: "cardio", focus: "focus", body: "bmi", calorie: "calorie" };
const ACTIONS = {
  guided: () => startGuided(),
  strength: () => openStrength(),
  jump: (a) => { if (openKey !== a) toggleDrop(a); },
  week: (a) => { trainWeekOffset = Number(a); renderHome(); },
  day: (a, el) => openStrength(Number(a), el.dataset.letter),
  planEditor: () => openPlanEditor(),
  history: () => openHistory(),
  fday: (a) => { const d = addDays(fd(), Number(a)); foodDate = d >= today() ? null : d; renderHome(); },
  water: (a) => { const d = fd(); S.water[d] = Math.max(0, (S.water[d] || 0) + Number(a)); save(); renderHome(); },
  addFood: (a) => openAddFood(a),
  delFood: (a) => { const d = fd(); if (!confirm("Remove this food?")) return; S.food[d] = foodOn(d).filter((f) => f.id !== a); save(); renderHome(); },
  lift: (a) => { progLift = a; renderHome(); },
  photo: (a) => openPhoto(a),
  calsub: (a) => { calSub = calSub === a ? null : a; renderHome(); }
};

document.addEventListener("click", (e) => {
  const act = e.target.closest("[data-act]");
  if (act && !act.disabled) { const fn = ACTIONS[act.dataset.act]; if (fn) fn(act.dataset.arg, act); return; }
  if (e.target.closest(".drop-in")) return;           // taps inside an open dropdown never toggle it
  const hotEl = e.target.closest("#main [data-drop]");
  if (hotEl) toggleDrop(hotEl.dataset.drop);
});
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, select, textarea")) { if (e.key === "Escape") e.target.blur(); return; }
  if (sheetStack.length) { if (e.key === "Escape") { e.preventDefault(); $(".back", sheetStack[sheetStack.length - 1]).click(); } return; }
  if (e.key === "Escape") { closeDrop(); return; }
  if (e.target.closest && e.target.closest(".drop-in")) return;
  const i = CARD_KEYS.indexOf(S.selected);
  const go = (k) => { if (openKey) closeDrop(); selectCard(k); const c = $(`#main .card[data-card="${k}"]`); if (c) c.scrollIntoView({ block: "nearest", behavior: "smooth" }); };
  if (e.key === "ArrowDown") { e.preventDefault(); go(CARD_KEYS[Math.min(CARD_KEYS.length - 1, i + 1)]); }
  if (e.key === "ArrowUp") { e.preventDefault(); go(CARD_KEYS[Math.max(0, i - 1)]); }
  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleDrop(MAIN_DROP[S.selected] || "strength"); }
});

/* ---------- boot ---------- */
if (S.guided && S.guided.date !== today()) { S.guided = null; }
if (CARD_KEYS.indexOf(S.selected) === -1) S.selected = "strength";
renderHome();
save();
setInterval(() => {
  $$("#main [data-drop$='-win'] .panel.window .bar > i").forEach((b) => { b.style.width = (windowFrac() * 100).toFixed(1) + "%"; });
  checkReminder();
}, 30000);
let lastDay = today();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (today() !== lastDay) { lastDay = today(); renderHome(); }
  checkReminder();
});
setTimeout(checkReminder, 3000);

if ("serviceWorker" in navigator && location.protocol !== "file:" && !window.__NO_SW) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { scope: "./" }).catch(() => {}));
}
window.FitnessApp = { state: () => S, renderHome, toggleDrop, version: VERSION };
