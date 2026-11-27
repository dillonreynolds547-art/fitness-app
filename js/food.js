/* Fitness — Food tab: targets, meal log, my foods, staples, water, weekly averages. */
"use strict";

/* Approximate values per typical serving (Australian staples). Check labels for exact numbers. */
const STAPLES = [
  ["Weet-Bix (2 biscuits)", 107, 3.8, 20, 0.4], ["Rolled oats (40 g, dry)", 150, 5, 24, 3.5],
  ["Full cream milk (250 ml)", 165, 8.5, 12, 9], ["Skim milk (250 ml)", 90, 9, 12.5, 0.3],
  ["Greek yoghurt, plain (170 g)", 160, 15, 8, 7], ["Banana (medium)", 105, 1.3, 27, 0.4], ["Apple (medium)", 95, 0.5, 25, 0.3],
  ["Eggs (2 large)", 140, 12, 1, 10], ["Wholemeal bread (2 slices)", 180, 8, 30, 2.5], ["Vegemite toast (2 slices, butter)", 260, 9, 32, 10],
  ["Peanut butter (1 tbsp)", 120, 5, 3, 10], ["Chicken breast, cooked (150 g)", 250, 46, 0, 5.5], ["Lean beef mince, cooked (150 g)", 260, 36, 0, 12],
  ["Kangaroo steak (150 g)", 165, 34, 0, 2], ["Barramundi fillet (150 g)", 150, 31, 0, 2.5], ["Salmon fillet (150 g)", 310, 31, 0, 20],
  ["Tuna in springwater (95 g can)", 100, 23, 0, 1], ["White rice, cooked (1 cup)", 240, 4.5, 53, 0.5], ["Pasta, cooked (1 cup)", 220, 8, 43, 1.3],
  ["Sweet potato (200 g)", 170, 3, 40, 0.2], ["Potato, boiled (200 g)", 155, 4, 34, 0.2], ["Mixed vegetables (1 cup)", 60, 3, 12, 0.5],
  ["Avocado (half)", 160, 2, 8.5, 15], ["Cheddar cheese (2 slices)", 165, 10, 0.5, 13.5], ["Almonds (30 g)", 175, 6, 2, 15],
  ["Whey protein shake (1 scoop, water)", 120, 24, 3, 1.5], ["Liquid breakfast drink (250 ml)", 190, 8, 30, 4], ["Flat white (regular, full cream)", 120, 7, 10, 6],
  ["Chicken & salad wrap", 400, 30, 40, 12], ["Sushi hand roll (chicken)", 230, 9, 40, 3], ["Meat pie (175 g)", 440, 15, 37, 25],
  ["Sausage sizzle (sausage in bread, onion)", 300, 11, 25, 17], ["BBQ beef sausage (1)", 180, 8, 4, 15], ["Fish and chips (1 serve)", 900, 35, 80, 48],
  ["Chocolate-coated biscuit (1)", 95, 1, 12, 5]
].map(([name, kcal, protein, carbs, fat]) => ({ name, kcal, protein, carbs, fat, staple: true }));

let foodDate = null;
const fd = () => foodDate || today();

function ringCard(key, accent, icon, title, line, prog, extra) {
  return `<div class="card" style="${accentVars(accent)}"><div class="card-row"><div style="min-width:0"><div class="card-title">${title}</div><div class="card-sub">${line}</div>${extra || ""}</div>${ringHTML(key, icon, prog)}</div></div>`;
}
function weeklyHTML() {
  const tg = targets(), t = today(), days = [];
  for (let i = 6; i >= 0; i--) { const d = addDays(t, -i); days.push({ d, ...totals(d) }); }
  const logged = days.filter((x) => x.n);
  const avgK = logged.length ? logged.reduce((a, x) => a + x.kcal, 0) / logged.length : 0;
  const avgP = logged.length ? logged.reduce((a, x) => a + x.protein, 0) / logged.length : 0;
  const max = Math.max(tg.kcal * 1.25, ...days.map((x) => x.kcal));
  const W = 320, H = 120, bw = 26, gap = (W - bw * 7) / 6, ty = H - (tg.kcal / max) * H;
  const bars = days.map((x, i) => { const bh = (x.kcal / max) * H; return `<rect x="${i * (bw + gap)}" y="${H - bh}" width="${bw}" height="${Math.max(bh, x.n ? 2 : 0)}" rx="4" fill="${x.kcal > tg.kcal * 1.08 ? "var(--pink-ring)" : "var(--teal-ring)"}" opacity="${x.d === t ? 1 : 0.75}"/>
    <text x="${i * (bw + gap) + bw / 2}" y="${H + 16}" text-anchor="middle">${DAY_NAMES[dayIdx(parseYmd(x.d))].slice(0, 1)}</text>`; }).join("");
  return `<div class="card info-card"><div class="stats" style="margin-bottom:12px">
      <div class="stat sm" style="--accent:var(--teal)"><b>${num(avgK)}</b><span>Avg kcal</span></div>
      <div class="stat sm" style="--accent:var(--lav)"><b>${Math.round(avgP)} g</b><span>Avg protein</span></div>
      <div class="stat sm"><b>${logged.length}/7</b><span>Days logged</span></div></div>
    <svg class="chart" viewBox="0 0 ${W} ${H + 22}" width="100%">${bars}<line x1="0" x2="${W}" y1="${ty}" y2="${ty}" stroke="#c9d3dc" stroke-dasharray="4 4" stroke-width="1" opacity=".6"/><text x="${W}" y="${ty - 5}" text-anchor="end">target</text></svg>
    <div class="hint">${logged.length ? `Average ${avgK >= tg.kcal ? num(avgK - tg.kcal) + " kcal over" : num(tg.kcal - avgK) + " kcal under"} target on logged days.` : "Log a few days to see averages."}</div></div>`;
}

function recentFoods() {
  const seen = new Set(), out = [];
  Object.keys(S.food).sort().reverse().slice(0, 30).forEach((d) => S.food[d].slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).forEach((f) => {
    const k = f.name.toLowerCase();
    if (seen.has(k) || /^quick add/i.test(f.name)) return; seen.add(k);
    const q = f.qty || 1;
    out.push({ name: f.name, kcal: f.kcal / q, protein: f.protein / q, carbs: (f.carbs || 0) / q, fat: (f.fat || 0) / q });
  }));
  return out.slice(0, 20);
}
function addFoodEntry(meal, food, qty) {
  const d = fd(), q = Number(qty) || 1, r1 = (v) => Math.round((Number(v) || 0) * q * 10) / 10;
  (S.food[d] = S.food[d] || []).push({ id: uid(), meal, name: food.name, qty: q, kcal: Math.round((Number(food.kcal) || 0) * q), protein: r1(food.protein), carbs: r1(food.carbs), fat: r1(food.fat), ts: now().getTime() });
  save();
}
function openAddFood(meal) {
  const st = { tab: recentFoods().length ? "recent" : "staples", q: "", qty: 1, meal };
  openSheet("addfood", "teal", "Add food", () => {
    const lists = { recent: recentFoods(), mine: S.myFoods, staples: STAPLES };
    let h = `<div class="block"><div class="seg">${MEALS.map(([k, n]) => `<button data-meal="${k}" class="${st.meal === k ? "on" : ""}">${n}</button>`).join("")}</div></div>`;
    h += `<div class="block"><div class="seg" style="margin-bottom:10px">${[["recent", "Recent"], ["mine", "My foods"], ["staples", "Staples"], ["custom", "Custom"]].map(([k, n]) => `<button data-ft="${k}" class="${st.tab === k ? "on" : ""}">${n}</button>`).join("")}</div>`;
    if (st.tab === "custom") {
      h += `<div class="field"><label>Name</label><input id="cName" style="width:190px;text-align:left" placeholder="e.g. Chicken burrito"></div>
        <div class="field"><label>Calories</label><input id="cKcal" type="number" inputmode="decimal" placeholder="kcal"></div>
        <div class="field"><label>Protein</label><input id="cPro" type="number" inputmode="decimal" placeholder="g"></div>
        <div class="field"><label>Carbs<small>Optional</small></label><input id="cCarb" type="number" inputmode="decimal" placeholder="g"></div>
        <div class="field"><label>Fat<small>Optional</small></label><input id="cFat" type="number" inputmode="decimal" placeholder="g"></div>
        <div class="field"><label>Save to My foods</label><button class="toggle on" id="cSave" aria-pressed="true"><i></i></button></div></div>
        <div class="sheet-foot"><button class="btn" id="cAdd">Add to ${MEALS.find((m) => m[0] === st.meal)[1]}</button></div>`;
      return h;
    }
    h += `<input class="search" id="fq" placeholder="Search" value="${esc(st.q)}">
      <div class="qty"><span>Servings</span><div class="chips">${[0.5, 1, 1.5, 2].map((q) => `<button class="chip ${st.qty === q ? "on" : ""}" data-qty="${q}">${q}</button>`).join("")}</div></div></div>`;
    const list = lists[st.tab].filter((f) => !st.q || f.name.toLowerCase().includes(st.q.toLowerCase()));
    h += `<div class="block" id="flist">${list.length ? list.map((f, i) => `<div class="food-row"><button class="food-pick" data-pick="${i}"><div class="food-name">${esc(f.name)}</div>
        <div class="food-mac">${num(f.kcal)} kcal · P ${num(f.protein, 1)} g${f.carbs ? ` · C ${num(f.carbs, 1)}` : ""}${f.fat ? ` · F ${num(f.fat, 1)}` : ""}</div></button>
        ${st.tab === "mine" ? `<button class="x" data-delmine="${f.id}" aria-label="Delete">×</button>` : `<button class="add-mini" data-pick="${i}" aria-label="Add">${ICON.plus}</button>`}</div>`).join("")
      : `<div class="empty">${st.tab === "recent" ? "Foods you log show up here." : st.tab === "mine" ? "Save custom foods to reuse them." : "No matches."}</div>`}</div>`;
    if (st.tab === "staples") h += `<div class="note">Staples are approximate values per typical serving. Check the label for exact numbers.</div>`;
    return h;
  }, {
    bind: (el) => {
      const lists = { recent: recentFoods(), mine: S.myFoods, staples: STAPLES };
      $$("[data-meal]", el).forEach((b) => b.onclick = () => { st.meal = b.dataset.meal; el._render(); });
      $$("[data-ft]", el).forEach((b) => b.onclick = () => { st.tab = b.dataset.ft; st.q = ""; el._render(); });
      $$("[data-qty]", el).forEach((b) => b.onclick = () => { st.qty = Number(b.dataset.qty); $$("[data-qty]", el).forEach((x) => x.classList.toggle("on", x === b)); });
      const q = $("#fq", el); if (q) q.oninput = () => { st.q = q.value; const pos = q.selectionStart; el._render(); const n = $("#fq", el); n.focus(); n.setSelectionRange(pos, pos); };
      $$("[data-pick]", el).forEach((b) => b.onclick = () => {
        const list = lists[st.tab].filter((f) => !st.q || f.name.toLowerCase().includes(st.q.toLowerCase()));
        const f = list[Number(b.dataset.pick)]; addFoodEntry(st.meal, f, st.qty);
        toast(`Added ${f.name}`); renderTab();
      });
      $$("[data-delmine]", el).forEach((b) => b.onclick = () => { if (!confirm("Delete from My foods?")) return; S.myFoods = S.myFoods.filter((f) => f.id !== b.dataset.delmine); save(); el._render(); });
      const tg = $("#cSave", el); if (tg) tg.onclick = () => { tg.classList.toggle("on"); tg.setAttribute("aria-pressed", tg.classList.contains("on")); };
      const add = $("#cAdd", el);
      if (add) add.onclick = () => {
        const f = { name: $("#cName", el).value.trim(), kcal: Number($("#cKcal", el).value), protein: Number($("#cPro", el).value) || 0, carbs: Number($("#cCarb", el).value) || 0, fat: Number($("#cFat", el).value) || 0 };
        if (!f.name || !(f.kcal >= 0) || $("#cKcal", el).value === "") { toast("Add a name and calories"); return; }
        if ($("#cSave", el).classList.contains("on") && !S.myFoods.some((m) => m.name.toLowerCase() === f.name.toLowerCase())) S.myFoods.push(Object.assign({ id: uid() }, f));
        addFoodEntry(st.meal, f, 1); toast(`Added ${f.name}`); closeSheet();
      };
    }
  });
}
