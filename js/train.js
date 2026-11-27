/* Fitness — Train tab: week plan, quick log, guided workout, rest timer, summary, plan editor. */
"use strict";

let trainWeekOffset = 0;

/* ---------- strength overview + quick log ---------- */
function getDraft() {
  const t = today();
  if (!S.drafts[t]) S.drafts[t] = { idx: dayIdx(parseYmd(t)), ex: {} };
  return S.drafts[t];
}
function openStrength(previewIdx, previewLetter) {
  const preview = previewIdx != null && (previewLetter !== weekLetter(today()) || false);
  openSheet("strength", "pink", "Strength Workout", () => {
    const t = today(), done = logsOn("strength", t), dr = getDraft();
    if (previewIdx != null && !preview) dr.idx = previewIdx;
    const pd = preview ? planDay(t, previewIdx, previewLetter) : planDay(t, dr.idx), li = levelInfo("strength");
    const todayIdx = dayIdx(parseYmd(t));
    let h = `<div class="sheet-sub">Week ${pd.letter} · ${DAY_LONG[pd.idx]} · ${esc(titleCase(pd.day.focus))}<br>${isWorkDay(pd.day) ? "Work day" : "Day off"} · ~${estMinutes(pd.day)} min${pd.day.hint ? " · " + esc(pd.day.hint) : ""}</div>`;
    if (preview) h += `<div class="note">Preview of next week's session.</div>`;
    else {
      h += levelCardHTML("strength", "s-strength", "heart", done.length > 0, done.length ? "Logged " + fmtTime(done[0].ts) : timeLeft(), `${li.n}/14 days`, li);
      h += `<button class="btn" data-guided style="margin-bottom:8px">${S.guided && S.guided.date === t ? "Resume guided workout" : "Start guided workout"}</button>`;
      h += `<div class="block"><h3>Session</h3><div class="chips days">${DAY_NAMES.map((n, i) => `<button class="chip ${i === pd.idx ? "on" : ""} ${i === todayIdx ? "today" : ""}" data-day="${i}">${n}</button>`).join("")}</div>
        <div class="note" style="padding:10px 2px 0">${pd.idx === todayIdx ? "Today's session from your Week " + pd.letter + " plan." : "Doing " + DAY_LONG[pd.idx] + "'s session today instead."}</div></div>`;
    }
    h += `<div class="block"><h3>${preview ? esc(pd.day.focus) : "Quick log · " + esc(pd.day.focus)}</h3>`;
    pd.day.exercises.forEach((ex, i) => {
      const d = dr.ex[ex.name] || {}, m = exMeta(ex.name), tg = parseTarget(ex.reps);
      const sug = suggestWeight(ex.name);
      const w = d.weight != null ? d.weight : sug.kg;
      const hasW = tg.kind === "sets" && !(m.bw && !/pull/i.test(ex.name)) ;
      h += `<div class="ex ${d.done ? "done" : ""}">
        ${preview ? "" : `<button class="tick ${d.done ? "on" : ""}" data-tick="${i}" aria-label="Done">${ICON.check}</button>`}
        <div class="ex-main"><div class="ex-name">${esc(ex.name)}</div>${ex.note ? `<div class="ex-note">${esc(ex.note)}</div>` : ""}
        ${!preview && sug.why === "up" && !d.weightTouched ? `<div class="ex-note" style="color:var(--accent)">↑ +${m.inc} kg: you hit every rep last time</div>` : ""}</div>
        <div style="text-align:right"><div class="ex-reps">${esc(ex.reps)}</div>
        ${hasW && !preview ? `<div class="wfield" style="margin-top:6px"><input type="number" inputmode="decimal" step="0.5" min="0" data-w="${i}" value="${w === "" ? "" : w}" placeholder="${m.bw ? "BW" : "0"}"><span>kg</span></div>` : ""}</div></div>`;
    });
    h += `</div>`;
    if (!preview) {
      h += `<div class="note">Quick log ticks off whole exercises. Guided mode logs every set with a rest timer. Ticked walks and stretches also count toward Cardio and Focus.</div>`;
      if (done.length) h += `<div class="block"><h3>Logged today</h3>${done.map(logRow).join("")}</div>`;
      h += `<div class="sheet-foot"><button class="btn ghost" id="finish">${done.length ? "Log again (quick)" : "Finish quick log"}</button></div>`;
    } else h += `<div class="sheet-foot"><button class="btn" data-guided-preview>Do this session today</button></div>`;
    return h;
  }, {
    bind: (el) => {
      const t = today();
      const g = $("[data-guided]", el); if (g) g.onclick = () => startGuided(getDraft().idx);
      const gp = $("[data-guided-preview]", el); if (gp) gp.onclick = () => { closeSheet(); startGuided(previewIdx, previewLetter); };
      $$("[data-day]", el).forEach((b) => b.onclick = () => { getDraft().idx = Number(b.dataset.day); previewIdx = null; save(); el._render(); });
      $$("[data-tick]", el).forEach((b) => b.onclick = () => {
        const dr = getDraft(), ex = planDay(t, dr.idx).day.exercises[Number(b.dataset.tick)];
        const d = dr.ex[ex.name] = dr.ex[ex.name] || {};
        d.done = !d.done; save();
        b.classList.toggle("on", d.done); b.closest(".ex").classList.toggle("done", d.done);
      });
      $$("input[data-w]", el).forEach((inp) => inp.oninput = () => {
        const dr = getDraft(), ex = planDay(t, dr.idx).day.exercises[Number(inp.dataset.w)];
        const d = dr.ex[ex.name] = dr.ex[ex.name] || {};
        d.weight = inp.value === "" ? "" : Number(inp.value); d.weightTouched = true; save();
      });
      bindDeletes(el);
      const f = $("#finish", el); if (f) f.onclick = () => finishQuick();
    }
  });
}
function autoMinuteLogs(name, reps, date, ts) {
  const tg = parseTarget(reps); if (tg.kind !== "duration") return;
  const n = name.toLowerCase();
  if (n.indexOf("walk") > -1) S.logs.push({ id: uid(), cat: "cardio", type: n.indexOf("incline") > -1 ? "incline" : "walk", minutes: tg.mins, date, ts: ts + 1, from: "strength" });
  else if (/stretch|mobility|medit/.test(n)) S.logs.push({ id: uid(), cat: "focus", type: n.indexOf("mobility") > -1 ? "mobility" : "stretch", minutes: tg.mins, date, ts: ts + 2, from: "strength" });
}
function finishQuick() {
  const t = today(), dr = getDraft(), pd = planDay(t, dr.idx);
  const exs = pd.day.exercises.map((ex) => {
    const d = dr.ex[ex.name] || {}, tg = parseTarget(ex.reps);
    const w = tg.kind === "sets" ? (d.weight != null ? d.weight : suggestWeight(ex.name).kg) : null;
    return { name: ex.name, reps: ex.reps, weight: w === "" || w == null ? null : Number(w), done: !!d.done };
  });
  const ticked = exs.filter((e) => e.done).length;
  if (ticked === 0 && !confirm("Nothing ticked yet. Log this session anyway?")) return;
  if (ticked > 0 && ticked < exs.length && !confirm(`${ticked}/${exs.length} exercises ticked. Finish anyway?`)) return;
  const ts = now().getTime();
  S.logs.push({ id: uid(), cat: "strength", date: t, ts, week: pd.letter, idx: pd.idx, focus: pd.day.focus, exercises: exs });
  exs.forEach((e) => { if (e.weight > 0) recordResult(e.name, e.weight, e.done); if (e.done) autoMinuteLogs(e.name, e.reps, t, ts); });
  delete S.drafts[t];
  save(); toast("Workout logged. Rest and recover."); closeSheet();
}

/* ---------- guided workout ---------- */
function buildGuided(idx, letter) {
  const t = today(), pd = planDay(t, idx, letter);
  return {
    date: t, idx: pd.idx, letter: pd.letter, focus: pd.day.focus, startTs: now().getTime(), cur: 0, rest: null,
    items: pd.day.exercises.map((ex) => {
      const tg = parseTarget(ex.reps), m = exMeta(ex.name), sug = suggestWeight(ex.name);
      const it = { name: ex.name, reps: ex.reps, note: ex.note || "", kind: tg.kind, target: tg, sug, done: false, sets: [] };
      if (tg.kind === "sets") it.sets = Array.from({ length: tg.sets }, () => ({ reps: tg.reps || "", kg: m.bw ? "" : sug.kg, done: false }));
      if (tg.kind === "timed") it.sets = Array.from({ length: tg.sets }, () => ({ secs: tg.secs, done: false }));
      if (tg.kind === "duration") it.timer = { left: tg.mins * 60, running: false, endTs: null };
      return it;
    })
  };
}
function startGuided(idx, letter) {
  primeAudio();
  const t = today();
  if (!S.guided || S.guided.date !== t || (idx != null && S.guided.idx !== idx && !S.guided.items.some((i) => i.done || i.sets.some((s) => s.done)))) {
    if (S.guided && S.guided.date === t && S.guided.idx !== idx && S.guided.items.some((i) => i.done || i.sets.some((s) => s.done)) && !confirm("You have a guided workout in progress. Start a new one?")) { openGuided(); return; }
    S.guided = buildGuided(idx == null ? dayIdx(parseYmd(t)) : idx, letter);
    save();
  }
  openGuided();
}
function restFor(item) { const r = exMeta(item.name).rest; return r === "heavy" ? S.settings.restHeavy : r === "light" ? S.settings.restLight : 0; }
function warmupHint(item, isFirst) {
  const m = exMeta(item.name);
  if (item.kind !== "sets") return "";
  const kg = Number(item.sets[0] && item.sets[0].kg) || 0;
  if (m.rest === "heavy" && kg > 0) {
    if (/deadlift/i.test(item.name)) return kg <= 50 ? `Warm-up: 40 kg × 5, then your work sets.` : `Warm-up: 40 kg × 5, ${round(kg * 0.6, 2.5)} kg × 3, ${round(kg * 0.8, 2.5)} kg × 2.`;
    if (kg <= 25) return "Warm-up: empty bar × 10, slow and smooth.";
    const a = round(kg * 0.5, 2.5), b = round(kg * 0.75, 2.5);
    return `Warm-up: empty bar × 10${a > 20 ? `, ${a} kg × 5` : ""}${b > a && b > 20 ? `, ${b} kg × 3` : ""}.`;
  }
  if (m.rest === "heavy") return "Warm-up: one easy set of 5 before your work sets.";
  return isFirst ? "Warm-up: one light set of 12–15 at about half the weight." : "";
}
function itemHit(it) {
  if (it.kind === "sets") return it.sets.length > 0 && it.sets.every((s) => s.done && (it.target.max ? Number(s.reps) > 0 : Number(s.reps) >= it.target.reps));
  if (it.kind === "timed") return it.sets.every((s) => s.done);
  return it.done;
}
function curSetIndex(it) { return it.sets.findIndex((s) => !s.done); }

let guidedTick = null;
function openGuided() {
  const el = openSheet("guided", "pink", () => {
    const g = S.guided; return g ? `Exercise ${Math.min(g.cur + 1, g.items.length)} of ${g.items.length}` : "Workout";
  }, () => guidedBody(), {
    cls: "guided",
    bind: bindGuided,
    onBack: () => { closeSheet(); toast("Workout paused. Resume from Today."); }
  });
  el._onClose = () => { clearInterval(guidedTick); guidedTick = null; };
  clearInterval(guidedTick);
  guidedTick = setInterval(() => tickGuided(el), 250);
}
function guidedBody() {
  const g = S.guided; if (!g) return "";
  const it = g.items[g.cur], m = exMeta(it.name);
  const doneSets = it.sets.filter((s) => s.done).length, totalSets = it.sets.length || 1;
  const prog = it.kind === "sets" || it.kind === "timed" ? doneSets / totalSets : it.done ? 1 : 0;
  const seg = g.items.map((x, i) => `<i class="${x.done ? "on" : ""} ${i === g.cur ? "cur" : ""}" data-goto="${i}"></i>`).join("");
  const firstKg = it.sets[0] && it.sets[0].kg;
  let targetLine = esc(it.reps);
  if (it.kind === "sets" && firstKg) targetLine += ` @ ${firstKg} kg`;
  const why = { up: `↑ +${m.inc} kg: you hit every rep last time`, repeat: "Same weight: finish every rep before going up", same: "Same weight as last time", start: "Starting weight from your plan", last: "Your last weight" }[it.sug && it.sug.why] || "";
  let h = `<div class="segs">${seg}</div>`;
  h += `<div class="card" style="margin-bottom:8px"><div class="card-row"><div style="min-width:0"><div class="card-title">${esc(it.name)}</div>
      <div class="card-sub">${targetLine}</div>${it.kind === "sets" && why ? `<div class="card-meta" style="color:var(--accent)">${why}</div>` : it.note ? `<div class="card-meta">${esc(it.note)}</div>` : ""}</div>
      ${ringHTML("g-" + g.cur, "heart", prog)}</div>
    <div class="sub-wrap open"><div class="sub-inner"><div class="panel window"><div class="panel-label" style="font-size:13px;opacity:.85;margin-bottom:4px">Form</div><div class="cue">${esc(m.cue)}</div></div></div></div>
    ${doneSets === 0 && warmupHint(it, g.cur === 0) ? `<div class="panel done warm" style="margin-top:8px;opacity:1;transform:none"><div class="panel-row"><span class="panel-label" style="font-size:15px">${esc(warmupHint(it, g.cur === 0))}</span><span class="panel-icon">${ICON.clock}</span></div></div>` : ""}
  </div>`;
  if (it.kind === "sets") {
    const ci = curSetIndex(it);
    h += `<div class="block sets"><h3>Sets · rest ${fmtClock(restFor(it))}</h3>${it.sets.map((s, i) => `
      <div class="set-row ${s.done ? "done" : ""} ${i === ci ? "cur" : ""}">
        <span class="set-n">Set ${i + 1}</span>
        <input type="number" inputmode="numeric" min="0" data-sr="${i}" value="${s.reps}" placeholder="${it.target.max ? "max" : it.target.reps}"><span class="set-x">reps ×</span>
        <input type="number" inputmode="decimal" step="0.5" min="0" data-sk="${i}" value="${s.kg}" placeholder="${m.bw ? "BW" : "kg"}"><span class="set-x">kg</span>
        <button class="tick ${s.done ? "on" : ""}" data-sd="${i}" aria-label="Log set">${ICON.check}</button></div>`).join("")}</div>`;
  } else if (it.kind === "timed") {
    const ci = curSetIndex(it);
    h += `<div class="block sets"><h3>Holds · rest ${fmtClock(restFor(it))}</h3>${it.sets.map((s, i) => `
      <div class="set-row ${s.done ? "done" : ""} ${i === ci ? "cur" : ""}"><span class="set-n">Set ${i + 1}</span><span class="hold" data-hold="${i}">${s.done ? s.secs + " s ✓" : (g.hold && g.hold.i === i ? fmtClock((g.hold.endTs - now().getTime()) / 1000) : s.secs + " s")}</span>
      <button class="tick ${s.done ? "on" : ""}" data-sd="${i}" aria-label="Done">${ICON.check}</button></div>`).join("")}</div>`;
  } else if (it.kind === "duration") {
    const left = it.timer.running ? (it.timer.endTs - now().getTime()) / 1000 : it.timer.left;
    h += `<div class="block" style="text-align:center"><h3>Timer</h3><div class="big-time" id="durTime">${fmtClock(left)}</div>
      <div class="chips" style="justify-content:center;margin-top:10px"><button class="chip on" id="durToggle">${it.timer.running ? "Pause" : left < it.target.mins * 60 ? "Resume" : "Start"}</button><button class="chip" id="durDone">${it.done ? "Done ✓" : "Mark done"}</button></div></div>`;
  } else {
    h += `<div class="block"><button class="btn ghost" id="chkDone">${it.done ? "Done ✓" : "Mark done"}</button></div>`;
  }
  const anyDone = g.items.some((x) => x.done || x.sets.some((s) => s.done));
  const isLast = g.cur === g.items.length - 1;
  let main;
  if (it.kind === "sets" || it.kind === "timed") {
    const ci = curSetIndex(it);
    main = ci === -1 ? (isLast ? "Finish workout" : "Next exercise") : it.kind === "timed" ? (g.hold ? "Holding…" : `Start hold ${ci + 1}`) : `Log set ${ci + 1}`;
  } else main = it.done ? (isLast ? "Finish workout" : "Next exercise") : "Mark done";
  h += `<div class="sheet-foot"><div class="foot-row"><button class="chip" id="gPrev" ${g.cur === 0 ? "disabled" : ""}>‹ Prev</button>
    <button class="chip" id="gSkip">${isLast ? "Finish now" : "Skip ›"}</button>${anyDone && !isLast ? `<button class="chip" id="gEnd">Finish now</button>` : ""}</div>
    <button class="btn" id="gMain">${main}</button></div>`;
  h += restOverlayHTML();
  return h;
}
function restOverlayHTML() {
  const g = S.guided; if (!g || !g.rest) return "";
  const left = (g.rest.endTs - now().getTime()) / 1000;
  const C = 2 * Math.PI * 88;
  return `<div class="rest-ov in" id="restOv"><div class="rest-box">
    <div class="rest-label">Rest</div>
    <div class="rest-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="96" fill="#0f1114"/><circle cx="100" cy="100" r="88" fill="none" stroke="#191b1f" stroke-width="9"/>
      <circle id="restArc" cx="100" cy="100" r="88" fill="none" stroke="var(--ring)" stroke-width="9" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - Math.max(0, left) / g.rest.total)}" transform="rotate(-90 100 100)"/></svg>
      <div class="rest-time" id="restTime">${fmtClock(left)}</div></div>
    <div class="rest-next">Next: ${esc(g.rest.next)}</div>
    <div class="panel window rest-cue"><div class="cue">${esc(g.rest.cue || "")}</div></div>
    <div class="foot-row" style="margin-top:16px"><button class="btn ghost" id="restPlus">+30s</button><button class="btn" id="restSkip">Skip rest</button></div>
  </div></div>`;
}
function startRest(sec, next, cue) {
  if (!(sec > 0)) return;
  S.guided.rest = { endTs: now().getTime() + sec * 1000, total: sec, next, cue };
}
function nextLabel(g) {
  const it = g.items[g.cur], ci = it.sets ? curSetIndex(it) : -1;
  if (ci > -1 && it.kind === "sets") { const s = it.sets[ci]; return `Set ${ci + 1} · ${s.reps || "max"} reps${s.kg ? " × " + s.kg + " kg" : ""}`; }
  if (ci > -1 && it.kind === "timed") return `Hold ${ci + 1} · ${it.sets[ci].secs} s`;
  return it.name;
}
function readSetInputs(el, it) {
  if (it.kind !== "sets") return;
  it.sets.forEach((s, i) => {
    const r = $(`[data-sr="${i}"]`, el), k = $(`[data-sk="${i}"]`, el);
    if (r) s.reps = r.value === "" ? "" : Number(r.value);
    if (k) s.kg = k.value === "" ? "" : Number(k.value);
  });
}
function logSet(el, i) {
  const g = S.guided, it = g.items[g.cur];
  primeAudio();
  readSetInputs(el, it);
  const s = it.sets[i];
  if (it.kind === "sets" && (s.reps === "" || s.reps == null)) { if (it.target.max) { toast("Enter the reps you did"); return; } s.reps = it.target.reps; }
  s.done = true; s.ts = now().getTime();
  afterSet(it);
}
function afterSet(it) {
  const g = S.guided;
  const remaining = curSetIndex(it);
  if (remaining === -1) {
    it.done = true;
    if (g.cur < g.items.length - 1) {
      const rest = restFor(it);
      g.cur++;
      startRest(rest, g.items[g.cur].name, exMeta(g.items[g.cur].name).cue);
    } else { save(); finishGuided(); return; }
  } else startRest(restFor(it), nextLabel(g), it.kind === "sets" && Number(it.sets[remaining - 1] && it.sets[remaining - 1].reps) < (it.target.reps || 0) ? "Missed reps? Same weight next set, focus on form." : exMeta(it.name).cue);
  save();
  const el = sheetStack[sheetStack.length - 1]; if (el) el._render();
}
function bindGuided(el) {
  const g = S.guided; if (!g) return;
  const it = g.items[g.cur];
  $$("[data-goto]", el).forEach((b) => b.onclick = () => { readSetInputs(el, it); g.cur = Number(b.dataset.goto); g.hold = null; save(); el._render(); });
  $$("[data-sk]", el).forEach((inp) => inp.onchange = () => {
    const i = Number(inp.dataset.sk), v = inp.value === "" ? "" : Number(inp.value);
    it.sets.forEach((s, j) => { if (j > i && !s.done) s.kg = v; });
    readSetInputs(el, it); it.sets[i].kg = v; save(); el._render();
  });
  $$("[data-sr]", el).forEach((inp) => inp.onchange = () => { readSetInputs(el, it); save(); });
  $$("[data-sd]", el).forEach((b) => b.onclick = () => {
    const i = Number(b.dataset.sd), s = it.sets[i];
    if (s.done) { s.done = false; it.done = false; save(); el._render(); return; }
    if (it.kind === "timed") { s.done = true; g.hold = null; afterSet(it); } else logSet(el, i);
  });
  const dt = $("#durToggle", el);
  if (dt) dt.onclick = () => {
    const tm = it.timer;
    if (tm.running) { tm.left = Math.max(0, (tm.endTs - now().getTime()) / 1000); tm.running = false; }
    else { primeAudio(); tm.endTs = now().getTime() + tm.left * 1000; tm.running = true; }
    save(); el._render();
  };
  const dd = $("#durDone", el); if (dd) dd.onclick = () => { it.done = !it.done; if (it.timer) it.timer.running = false; save(); el._render(); };
  const cd = $("#chkDone", el); if (cd) cd.onclick = () => { it.done = !it.done; save(); el._render(); };
  $("#gPrev", el).onclick = () => { if (g.cur > 0) { readSetInputs(el, it); g.cur--; g.hold = null; save(); el._render(); } };
  $("#gSkip", el).onclick = () => {
    readSetInputs(el, it);
    if (g.cur === g.items.length - 1) { if (confirm("Finish the workout now?")) finishGuided(); return; }
    g.cur++; g.hold = null; save(); el._render();
  };
  const ge = $("#gEnd", el); if (ge) ge.onclick = () => { readSetInputs(el, it); if (confirm("Finish the workout now? Unlogged sets won't count.")) finishGuided(); };
  $("#gMain", el).onclick = () => {
    const isLast = g.cur === g.items.length - 1;
    if (it.kind === "sets") { const ci = curSetIndex(it); if (ci > -1) return logSet(el, ci); }
    else if (it.kind === "timed") { const ci = curSetIndex(it); if (ci > -1) { if (!g.hold) { primeAudio(); g.hold = { i: ci, endTs: now().getTime() + it.sets[ci].secs * 1000 }; save(); el._render(); } return; } }
    else if (!it.done) { it.done = true; if (it.timer) it.timer.running = false; save(); el._render(); return; }
    if (isLast) finishGuided(); else { g.cur++; save(); el._render(); }
  };
  const rp = $("#restPlus", el); if (rp) rp.onclick = () => { g.rest.endTs += 30000; g.rest.total += 30; save(); };
  const rs = $("#restSkip", el); if (rs) rs.onclick = () => { g.rest = null; save(); el._render(); };
}
function tickGuided(el) {
  const g = S.guided; if (!g || !el.isConnected) return;
  const t = now().getTime();
  if (g.rest) {
    const left = (g.rest.endTs - t) / 1000;
    const tt = $("#restTime", el), arc = $("#restArc", el);
    if (tt) tt.textContent = fmtClock(left);
    if (arc) arc.setAttribute("stroke-dashoffset", 2 * Math.PI * 88 * (1 - Math.max(0, left) / g.rest.total));
    if (left <= 0) { g.rest = null; save(); beep(); toast("Rest over. Next set!"); el._render(); }
  }
  if (g.hold) {
    const it = g.items[g.cur], left = (g.hold.endTs - t) / 1000, sp = $(`[data-hold="${g.hold.i}"]`, el);
    if (sp) sp.textContent = fmtClock(left);
    if (left <= 0) { const s = it.sets[g.hold.i]; g.hold = null; if (s) { s.done = true; beep(); afterSet(it); } }
  }
  const it = g.items[g.cur];
  if (it && it.kind === "duration" && it.timer.running) {
    const left = (it.timer.endTs - t) / 1000, dt = $("#durTime", el);
    if (dt) dt.textContent = fmtClock(left);
    if (left <= 0) { it.timer.running = false; it.timer.left = 0; it.done = true; beep(); save(); el._render(); }
  }
}
function finishGuided() {
  const g = S.guided; if (!g) return;
  const ts = now().getTime(), t = today();
  const before = {};
  g.items.forEach((it) => { if (it.kind === "sets") { const h = liftHistory(it.name); before[it.name] = { top: Math.max(0, ...h.map((p) => p.top)), e1: Math.max(0, ...h.map((p) => p.e1rm)), n: h.length }; } });
  let volume = 0, setsDone = 0;
  const exercises = g.items.map((it) => {
    const sets = (it.sets || []).map((s) => ({ reps: s.reps === "" ? null : Number(s.reps), kg: s.kg === "" || s.kg == null ? null : Number(s.kg), secs: s.secs, done: !!s.done }));
    sets.forEach((s) => { if (s.done) { setsDone++; if (s.kg > 0 && s.reps > 0) volume += s.kg * s.reps; } });
    const workKg = sets.filter((s) => s.done && s.kg > 0).reduce((a, s) => Math.max(a, s.kg), 0);
    return { name: it.name, reps: it.reps, weight: workKg || null, done: itemHit(it), sets: it.kind === "duration" || it.kind === "check" ? undefined : sets };
  });
  const durationSec = Math.round((ts - g.startTs) / 1000);
  const log = { id: uid(), cat: "strength", date: t, ts, week: g.letter, idx: g.idx, focus: g.focus, guided: true, durationSec, volume: Math.round(volume), exercises };
  S.logs.push(log);
  const prs = [], next = [];
  g.items.forEach((it, i) => {
    const ex = exercises[i];
    if (ex.done) autoMinuteLogs(it.name, it.reps, t, ts);
    if (it.kind !== "sets") return;
    const anySet = it.sets.some((s) => s.done);
    if (!anySet) return;
    // "work weight" for progression = the weight used on the first working set
    const workKg = Number((it.sets.find((s) => s.done && Number(s.kg) > 0) || {}).kg) || 0;
    if (workKg > 0) recordResult(it.name, workKg, ex.done);
    const b = before[it.name], h = liftHistory(it.name), cur = h[h.length - 1];
    if (b && b.n > 0 && cur) {
      if (cur.top > b.top) prs.push(`${it.name}: ${cur.top} kg top set (was ${b.top} kg)`);
      else if (cur.e1rm > b.e1 + 0.05) prs.push(`${it.name}: est. 1RM ${cur.e1rm.toFixed(1)} kg`);
    }
    const sug = suggestWeight(it.name);
    if (workKg > 0) next.push({ name: it.name, kg: sug.kg, why: sug.why, inc: exMeta(it.name).inc });
  });
  delete S.drafts[t];
  S.guided = null;
  save();
  clearInterval(guidedTick); guidedTick = null;
  // replace guided sheet with summary
  const gs = sheetStack.findIndex((s) => s.dataset.id === "guided");
  if (gs > -1) { const el = sheetStack.splice(gs, 1)[0]; el.classList.remove("in"); setTimeout(() => el.remove(), 340); }
  openSummary(log, prs, next, setsDone);
  renderTab();
}
function openSummary(log, prs, next, setsDone) {
  openSheet("summary", "pink", "Workout complete", () => `
    <div class="sheet-sub">Week ${log.week} · ${DAY_LONG[log.idx]} · ${esc(titleCase(log.focus))}</div>
    <div class="card" style="margin-bottom:8px">${donePanel()}</div>
    <div class="stats"><div class="stat"><b>${fmtDur(log.durationSec)}</b><span>Time</span></div><div class="stat"><b>${num(log.volume)}</b><span>Volume (kg)</span></div><div class="stat"><b>${setsDone}</b><span>Sets</span></div></div>
    <div class="block"><h3>Personal records</h3>${prs.length ? prs.map((p) => `<div class="pr-row"><span class="pr-ico">${ICON.trophy}</span><span>${esc(p)}</span></div>`).join("") : `<div class="empty">No new PRs this time. Consistency builds them.</div>`}</div>
    <div class="block"><h3>Next time</h3>${next.length ? next.map((n) => `<div class="mini-log"><span>${esc(n.name)}</span><span style="color:${n.why === "up" ? "var(--accent)" : "var(--muted)"}">${n.kg} kg ${n.why === "up" ? "(+" + n.inc + ")" : n.why === "repeat" ? "(repeat: missed reps)" : "(same)"}</span></div>`).join("") : `<div class="empty">No weighted lifts logged.</div>`}</div>
    <div class="block"><h3>Exercises</h3>${log.exercises.map((e) => `<div class="mini-log"><span>${e.done ? "✓" : "–"} ${esc(e.name)}</span><span>${e.sets && e.sets.some((s) => s.done && s.reps) ? e.sets.filter((s) => s.done).map((s) => (s.reps || s.secs + "s") + (s.kg ? "×" + s.kg : "")).join(", ") : esc(e.reps)}</span></div>`).join("")}</div>
    <div class="sheet-foot"><button class="btn" id="sumDone">Done</button></div>`, { bind: (el) => { $("#sumDone", el).onclick = () => closeSheet(); } });
}

/* ---------- plan editor ---------- */
const DAY_TYPES = [["heavy", "Heavy lifting"], ["arms", "Arms + core"], ["pump", "Pull + pump"], ["walk", "Walk / cardio"], ["recovery", "Recovery"], ["rest", "Rest"]];
function openPlanEditor() {
  const ed = { draft: clone(getPlans()), L: weekLetter(today()), i: dayIdx(now()), dirty: false };
  const el = openSheet("plan", "pink", "Plan editor", () => {
    const day = ed.draft[ed.L].days[ed.i];
    let h = `<div class="sheet-sub">${S.plans ? "Custom plan" : "Default plan"}${ed.dirty ? " · unsaved changes" : ""}</div>`;
    h += `<div class="block"><div class="seg" style="margin-bottom:10px">${["A", "B"].map((x) => `<button data-pl="${x}" class="${ed.L === x ? "on" : ""}">Week ${x}</button>`).join("")}</div>
      <div class="chips days">${DAY_NAMES.map((n, i) => `<button class="chip ${i === ed.i ? "on" : ""}" data-pd="${i}">${n}</button>`).join("")}</div></div>`;
    h += `<div class="block"><h3>${DAY_LONG[ed.i]}</h3>
      <div class="field"><label>Focus</label><input id="pFocus" value="${esc(day.focus)}" style="width:170px;text-align:left"></div>
      <div class="field"><label>Day type</label><select id="pType" style="width:170px">${DAY_TYPES.map(([k, n]) => `<option value="${k}" ${day.type === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>
      <div class="field"><label>Schedule</label><div class="seg" style="width:170px"><button data-pw="off" class="${!isWorkDay(day) ? "on" : ""}">Day off</button><button data-pw="work" class="${isWorkDay(day) ? "on" : ""}">Work day</button></div></div>
      <div class="field"><label>Hint<small>Optional</small></label><input id="pHint" value="${esc(day.hint || "")}" placeholder="e.g. After work" style="width:170px;text-align:left"></div></div>`;
    h += `<div class="block"><h3>Exercises</h3>${day.exercises.map((ex, j) => `
      <div class="pe-row"><div class="pe-fields">
        <input class="pe-name" data-en="${j}" value="${esc(ex.name)}" placeholder="Exercise">
        <div style="display:flex;gap:6px"><input class="pe-reps" data-er="${j}" value="${esc(ex.reps)}" placeholder="3×8"><input class="pe-note" data-eo="${j}" value="${esc(ex.note || "")}" placeholder="Note (optional)"></div></div>
        <div class="pe-btns"><button data-eu="${j}" ${j === 0 ? "disabled" : ""} aria-label="Move up">${ICON.up}</button><button data-ed="${j}" ${j === day.exercises.length - 1 ? "disabled" : ""} aria-label="Move down">${ICON.down}</button><button data-ex="${j}" aria-label="Remove">${ICON.trash}</button></div></div>`).join("")}
      <button class="btn ghost" id="pAdd" style="margin-top:10px">+ Add exercise</button>
      <div class="note" style="padding:10px 0 0">Sets × reps like 3×8, 3×MAX, 3×45s, or minutes like 20 MIN.</div></div>`;
    h += `<div class="block"><h3>Import / export</h3>
      <div class="foot-row"><button class="btn ghost" id="pExA">Export Week A</button><button class="btn ghost" id="pExB">Export Week B</button></div>
      <button class="btn ghost" id="pImp" style="margin-top:8px">Import plan JSON</button>
      <button class="btn danger" id="pReset">Reset to default plan</button>
      <div class="note" style="padding:10px 0 0">Same format as the workout-guides plans (week-a.json / week-b.json).</div></div>`;
    h += `<div class="sheet-foot"><button class="btn" id="pSave">Save plan</button></div>`;
    return h;
  }, {
    onBack: () => { if (ed.dirty && !confirm("Discard unsaved plan changes?")) return; closeSheet(); },
    bind: (el) => {
      const day = ed.draft[ed.L].days[ed.i];
      const dirty = () => { ed.dirty = true; const s = $(".sheet-sub", el); if (s) s.textContent = (S.plans ? "Custom plan" : "Default plan") + " · unsaved changes"; };
      $$("[data-pl]", el).forEach((b) => b.onclick = () => { ed.L = b.dataset.pl; el._render(); });
      $$("[data-pd]", el).forEach((b) => b.onclick = () => { ed.i = Number(b.dataset.pd); el._render(); });
      $("#pFocus", el).oninput = (e) => { day.focus = e.target.value.toUpperCase(); dirty(); };
      $("#pType", el).onchange = (e) => { day.type = e.target.value; dirty(); };
      $("#pHint", el).oninput = (e) => { if (e.target.value) day.hint = e.target.value; else delete day.hint; dirty(); };
      $$("[data-pw]", el).forEach((b) => b.onclick = () => { day.badge = b.dataset.pw === "work" ? (isWorkDay(day) ? day.badge : "WORK DAY · 30 MIN") : "DAY OFF"; ed.dirty = true; el._render(); });
      $$("[data-en]", el).forEach((i) => i.oninput = () => { day.exercises[+i.dataset.en].name = i.value; dirty(); });
      $$("[data-er]", el).forEach((i) => i.oninput = () => { day.exercises[+i.dataset.er].reps = i.value.replace(/x/gi, "×").toUpperCase().replace(/(\d)S$/, "$1s"); dirty(); });
      $$("[data-eo]", el).forEach((i) => i.oninput = () => { const ex = day.exercises[+i.dataset.eo]; if (i.value) ex.note = i.value; else delete ex.note; dirty(); });
      const move = (j, d) => { const a = day.exercises; [a[j], a[j + d]] = [a[j + d], a[j]]; ed.dirty = true; el._render(); };
      $$("[data-eu]", el).forEach((b) => b.onclick = () => move(+b.dataset.eu, -1));
      $$("[data-ed]", el).forEach((b) => b.onclick = () => move(+b.dataset.ed, 1));
      $$("[data-ex]", el).forEach((b) => b.onclick = () => { day.exercises.splice(+b.dataset.ex, 1); ed.dirty = true; el._render(); });
      $("#pAdd", el).onclick = () => { day.exercises.push({ name: "New exercise", reps: "3×10" }); ed.dirty = true; el._render(); const ins = $$(".pe-name", el); const last = ins[ins.length - 1]; if (last) { last.focus(); last.select(); } };
      $("#pSave", el).onclick = () => {
        for (const L of ["A", "B"]) for (const d of ed.draft[L].days) { d.exercises = d.exercises.filter((x) => x.name.trim()); }
        S.plans = ed.draft; ed.dirty = false; save(); toast("Plan saved"); closeSheet();
      };
      $("#pExA", el).onclick = () => download("week-a.json", JSON.stringify(ed.draft.A, null, 2));
      $("#pExB", el).onclick = () => download("week-b.json", JSON.stringify(ed.draft.B, null, 2));
      $("#pImp", el).onclick = () => pickFile("application/json,.json", (files) => {
        Promise.all(files.map((f) => f.text())).then((texts) => {
          let n = 0;
          texts.forEach((txt) => {
            try {
              const p = JSON.parse(txt);
              const list = p.A && p.B ? [["A", p.A], ["B", p.B]] : [[String(p.week || (/b$/i.test(p.id || "") ? "B" : "A")).toUpperCase(), p]];
              list.forEach(([L, plan]) => {
                if (!plan || !Array.isArray(plan.days) || plan.days.length !== 7 || !plan.days.every((d) => Array.isArray(d.exercises))) throw new Error("bad");
                ed.draft[L === "B" ? "B" : "A"] = plan; n++;
              });
            } catch (e) { toast("Couldn't read one of those files"); }
          });
          if (n) { ed.dirty = true; el._render(); toast(`Imported ${n} week${n > 1 ? "s" : ""}. Tap Save plan.`); }
        });
      }, true);
      $("#pReset", el).onclick = () => { if (!confirm("Reset Week A and B to the default plan?")) return; S.plans = null; save(); ed.draft = clone(window.PLANS); ed.dirty = false; el._render(); toast("Default plan restored"); };
    }
  });
  return el;
}
