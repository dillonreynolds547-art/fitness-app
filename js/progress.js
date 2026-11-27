/* Fitness — Progress tab: streak, heatmap, lift charts, PRs, body log, photos. */
"use strict";

let progLift = null;

function lineChart(series, opts) {
  opts = opts || {};
  const W = 326, H = opts.h || 150, padL = 34, padR = opts.right ? 32 : 8, padT = 12, padB = 22;
  const all = series.filter((s) => !s.right).flatMap((s) => s.pts), allR = series.filter((s) => s.right).flatMap((s) => s.pts);
  if (!all.length) return `<div class="empty" style="padding:28px 0;text-align:center">${opts.empty || "No data yet"}</div>`;
  const xs = series.flatMap((s) => s.pts.map((p) => p.x));
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) { x0 -= DAY_MS * 3; x1 += DAY_MS * 3; }
  const scale = (pts) => { let lo = Math.min(...pts.map((p) => p.y)), hi = Math.max(...pts.map((p) => p.y)); const pad = Math.max((hi - lo) * 0.15, opts.minPad || 1); return [lo - pad, hi + pad]; };
  const nice = (x) => { const e = Math.pow(10, Math.floor(Math.log10(x))), f = x / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
  let [y0, y1] = scale(all);
  const step = nice(Math.max((y1 - y0) / 3, 0.1)); y0 = Math.floor(y0 / step) * step; y1 = y0 + step * 3; while (y1 < Math.max(...all.map((p) => p.y))) y1 += step;
  const ticks = Math.round((y1 - y0) / step);
  const dec = step < 1 ? 1 : 0;
  const [r0, r1] = allR.length ? scale(allR.map((p) => ({ y: p.y }))) : [0, 1];
  const X = (x) => padL + ((x - x0) / (x1 - x0)) * (W - padL - padR);
  const Y = (y, right) => { const [a, b] = right ? [r0, r1] : [y0, y1]; return padT + (1 - (y - a) / (b - a)) * (H - padT - padB); };
  let g = "";
  for (let i = 0; i <= ticks; i++) {
    const v = y0 + step * i, y = Y(v);
    g += `<line x1="${padL}" x2="${W - padR}" y1="${y}" y2="${y}" stroke="#1d2024" stroke-width="1"/><text x="${padL - 6}" y="${y + 3.5}" text-anchor="end">${v.toFixed(dec)}</text>`;
    if (opts.right && allR.length) { const rv = r0 + ((r1 - r0) * i) / ticks; g += `<text x="${W - padR + 6}" y="${y + 3.5}" fill="${opts.rightColor}">${rv.toFixed(1)}</text>`; }
  }
  const fmtX = (x) => { const d = new Date(x); return d.getDate() + " " + monShort(d); };
  g += `<text x="${padL}" y="${H - 5}">${fmtX(Math.min(...xs))}</text><text x="${W - padR}" y="${H - 5}" text-anchor="end">${fmtX(Math.max(...xs))}</text>`;
  series.forEach((s) => {
    if (!s.pts.length) return;
    const pts = s.pts.slice().sort((a, b) => a.x - b.x);
    const d = pts.map((p, i) => (i ? "L" : "M") + X(p.x).toFixed(1) + " " + Y(p.y, s.right).toFixed(1)).join(" ");
    g += `<path ${s.dash ? 'stroke-dasharray="4 4"' : 'class="draw" pathLength="1"'} d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash ? 1.8 : 2.4}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (!s.dash) pts.forEach((p) => { g += `<circle cx="${X(p.x).toFixed(1)}" cy="${Y(p.y, s.right).toFixed(1)}" r="3" fill="#020203" stroke="${s.color}" stroke-width="2"/>`; });
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" width="100%">${g}</svg>
    <div class="legend">${series.map((s) => `<span><i style="background:${s.color}"></i>${s.label}</span>`).join("")}</div>`;
}

function heatmapHTML() {
  const t = today(), weeks = 12, start = addDays(ymd(mondayOf(parseYmd(t))), -(weeks - 1) * 7);
  const score = {};
  S.logs.forEach((l) => { if (!CATS[l.cat] || l.date < start) return; score[l.date] = score[l.date] || { s: 0, c: 0, f: 0 }; if (l.cat === "strength") score[l.date].s = 2; if (l.cat === "cardio") score[l.date].c = 1; if (l.cat === "focus") score[l.date].f = 1; });
  const shades = ["#15171b", "rgba(200,143,186,.32)", "rgba(200,143,186,.55)", "rgba(220,170,205,.8)", "#efc9e5"];
  let cols = "", months = "";
  for (let w = 0; w < weeks; w++) {
    let cells = "";
    const wkStart = addDays(start, w * 7), d0 = parseYmd(wkStart);
    if (w === 0 || d0.getDate() <= 7) months += `<span style="left:${w * 24}px">${monShort(d0)}</span>`;
    for (let i = 0; i < 7; i++) {
      const d = addDays(wkStart, i), sc = score[d] ? Math.min(4, score[d].s + score[d].c + score[d].f) : 0;
      cells += d > t ? `<i class="fut"></i>` : `<i style="background:${shades[sc]}" title="${fmtShort(d)}" class="${d === t ? "now" : ""}"></i>`;
    }
    cols += `<div class="hm-col">${cells}</div>`;
  }
  return `<div class="hm-months">${months}</div><div class="hm"><div class="hm-days"><span>M</span><span></span><span>W</span><span></span><span>F</span><span></span><span>S</span></div>${cols}</div>
    <div class="legend" style="margin-top:10px"><span>Less</span>${shades.map((c) => `<i class="sq" style="background:${c}"></i>`).join("")}<span>More</span><span class="muted" style="margin-left:auto">Strength counts double</span></div>`;
}

/* ---------- body log ---------- */
function addBodyEntry(e) {
  const ex = S.body.find((b) => b.date === e.date && !(e.photo && b.photo));
  if (ex) { if (e.weightKg) ex.weightKg = e.weightKg; if (e.waistCm) ex.waistCm = e.waistCm; if (e.photo) ex.photo = e.photo; }
  else S.body.push(Object.assign({ id: uid() }, e));
  const w = latestWeight(); if (w) S.settings.weightKg = w;
}
function storageLine() {
  const b = storageBytes(), pct = b / STORAGE_LIMIT;
  return `<div class="storage ${pct > 0.7 ? "warn" : ""}">Storage: ${(b / 1048576).toFixed(2)} MB of about 5 MB${pct > 0.7 ? " · nearly full: export a backup and remove old photos" : ""}${barHTML(pct, "height:6px;margin-top:6px;--bar:" + (pct > 0.7 ? "#e46d6d" : "var(--teal-bar)") + ";--track:#15171b")}</div>`;
}
function openPhoto(id) {
  const p = S.body.find((b) => b.id === id); if (!p) return;
  openSheet("photo", null, fmtDate(p.date), () => `<img src="${p.photo}" alt="" style="width:100%;border-radius:14px;display:block">
    <div class="note" style="text-align:center;padding-top:12px">${p.weightKg ? p.weightKg + " kg" : ""}${p.waistCm ? " · waist " + p.waistCm + " cm" : ""}</div>
    <div class="sheet-foot"><button class="btn danger" id="phDel">Delete photo</button></div>`, {
    bind: (el) => { $("#phDel", el).onclick = () => { if (!confirm("Delete this photo?")) return; delete p.photo; if (!p.weightKg && !p.waistCm) S.body = S.body.filter((b) => b !== p); save(); closeSheet(); }; }
  });
}
