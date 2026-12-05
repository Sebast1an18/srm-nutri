/* SRM Nutri — control estricto de comidas (PWA para iPhone) */
(() => {
  'use strict';

  // ---------- Constantes ----------
  const KEY = 'smr-nutri-v1';
  const MEALS = [
    { id: 'desayuno', n: 'Desayuno', e: '☀️', pct: 0.25 },
    { id: 'almuerzo', n: 'Almuerzo', e: '🍽️', pct: 0.35 },
    { id: 'cena', n: 'Cena', e: '🌙', pct: 0.30 },
    { id: 'snack', n: 'Snacks', e: '🍎', pct: 0.10 },
  ];
  const ACT = [
    { v: 1.2, n: 'Sedentario', d: 'Poco o nada de ejercicio' },
    { v: 1.375, n: 'Ligero', d: 'Ejercicio 1–3 días/semana' },
    { v: 1.55, n: 'Moderado', d: 'Ejercicio 3–5 días/semana' },
    { v: 1.725, n: 'Activo', d: 'Ejercicio 6–7 días/semana' },
    { v: 1.9, n: 'Muy activo', d: 'Trabajo físico + entrenamiento' },
  ];
  const STRICT = {
    estricto: { n: 'Estricto', e: '🔒', d: 'Bloquea cualquier alimento que te haga pasar de tus calorías, carbohidratos o grasa. Te sugiere la porción máxima permitida.' },
    normal: { n: 'Normal', e: '⚠️', d: 'Te advierte antes de pasarte y te pide confirmar.' },
    flexible: { n: 'Flexible', e: '🌿', d: 'Solo registra, sin bloqueos ni avisos.' },
  };
  const LIMITS = [
    { key: 'k', n: 'calorías', u: 'kcal' },
    { key: 'c', n: 'carbohidratos', u: 'g' },
    { key: 'g', n: 'grasa', u: 'g' },
  ];

  // ---------- Utilidades ----------
  const $ = (s, r = document) => r.querySelector(s);
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => keyOf(new Date());
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); };
  const r0 = (n) => Math.round(n || 0);
  const r1 = (n) => Math.round((n || 0) * 10) / 10;
  const fmt = (n) => String(r0(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NL = String.fromCharCode(10);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function dateLabel(k, long = false) {
    const t = todayKey();
    if (k === t) return 'Hoy';
    if (k === addDays(t, -1)) return 'Ayer';
    const d = parseKey(k);
    return d.toLocaleDateString('es', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' });
  }

  // ---------- Estado ----------
  const DEFAULT = {
    profile: null,
    goals: null,
    customGoals: false,
    settings: { theme: 'auto', strict: 'estricto', water: 8, level: 0 },
    log: {},
    customFoods: [],
    customRecipes: [],
    favRecipes: [],
    shopping: [],
    pantry: [],
    weeklySeen: null,
  };
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!raw) return structuredClone(DEFAULT);
      return { ...structuredClone(DEFAULT), ...raw, settings: { ...DEFAULT.settings, ...(raw.settings || {}) } };
    } catch { return structuredClone(DEFAULT); }
  }
  let S = load();
  const save = () => localStorage.setItem(KEY, JSON.stringify(S));

  const ui = { tab: 'hoy', date: todayKey(), histRange: 7, recView: 'all', recCat: 'todas', recQ: '', recMax: 0 };

  // ---------- Cálculos ----------
  function calcGoals(p) {
    const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex === 'm' ? 5 : -161);
    const tdee = bmr * p.activity;
    let kcal = tdee;
    if (p.goal === 'bajar') kcal -= p.rate;
    if (p.goal === 'subir') kcal += 300;
    const floor = p.sex === 'm' ? 1500 : 1200; // mínimo seguro
    kcal = Math.max(floor, Math.round(kcal / 10) * 10);
    const protPerKg = p.goal === 'bajar' ? 2 : p.goal === 'subir' ? 1.8 : 1.6;
    const prot = Math.round(p.weight * protPerKg);
    const fat = Math.round((kcal * 0.25) / 9);
    const carb = Math.max(50, Math.round((kcal - prot * 4 - fat * 9) / 4));
    return { k: kcal, p: prot, c: carb, g: fat, tdee: Math.round(tdee), bmr: Math.round(bmr), floored: kcal === floor };
  }
  const G = () => S.goals || { k: 2000, p: 120, c: 225, g: 55 };

  const getDay = (k) => S.log[k] || { entries: [], water: 0 };
  function ensureDay(k) { if (!S.log[k]) S.log[k] = { entries: [], water: 0 }; return S.log[k]; }
  function totals(k, excludeId) {
    const t = { k: 0, p: 0, c: 0, g: 0, fi: 0, sa: 0, na: 0, az: 0, nd: 0 };
    for (const e of getDay(k).entries) {
      if (e.id === excludeId) continue;
      t.k += e.k; t.p += e.p; t.c += e.c; t.g += e.g;
      const m = entryMicro(e);
      if (m) { t.fi += m.fi; t.sa += m.sa; t.na += m.na; t.az += m.az; } else t.nd++;
    }
    return t;
  }

  // ----- Fibra, grasa saturada, sodio, azúcar -----
  const MICROS = [
    { key: 'fi', n: 'Fibra', u: 'g', e: '🌾', min: true },
    { key: 'sa', n: 'Grasa saturada', u: 'g', e: '🧈' },
    { key: 'na', n: 'Sodio', u: 'mg', e: '🧂' },
    { key: 'az', n: 'Azúcar', u: 'g', e: '🍬' },
  ];
  const mvec = (a, f = 1) => (a ? { fi: a[0] * f, sa: a[1] * f, na: a[2] * f, az: a[3] * f } : null);
  const foodMicro = (f, grams) => mvec(f.mi || (window.MICRO || {})[f.id], grams / 100);
  function entryMicro(e) {
    if (e.fid && e.grams) { const f = foodById(e.fid); return f ? foodMicro(f, e.grams) : null; }
    if (e.rid) { const cr = (S.customRecipes || []).find((x) => x.id === e.rid); return mvec(cr ? cr.mi : (window.RMICRO || {})[e.rid], e.srv || 1); }
    return null;
  }
  // Límites recomendados (OMS / guías): fibra 14 g por cada 1000 kcal, saturada y azúcar < 10% de las kcal, sodio < 2000 mg
  const microGoals = () => {
    const k = G().k;
    return { fi: Math.max(25, Math.round((14 * k) / 1000)), sa: Math.round((k * 0.1) / 9), na: 2000, az: Math.round((k * 0.1) / 4) };
  };
  const mfmt = (m, v) => (m.u === 'mg' ? fmt(v) : r1(v));
  const mealTotal = (k, m) => getDay(k).entries.filter((e) => e.meal === m).reduce((a, e) => a + e.k, 0);

  const allFoods = () => S.customFoods.concat(window.FOODS);
  const foodById = (id) => allFoods().find((f) => f.id === id);
  const nutr = (f, grams) => ({ k: f.k * grams / 100, p: f.p * grams / 100, c: f.c * grams / 100, g: f.g * grams / 100 });

  function streak() {
    const goal = G().k;
    let k = todayKey(), n = 0;
    const ok = (key) => { const d = getDay(key); return d.entries.length > 0 && totals(key).k <= goal; };
    if (!getDay(k).entries.length) k = addDays(k, -1);
    while (ok(k)) { n++; k = addDays(k, -1); }
    return n;
  }

  // ----- Calorías de referencia: basal, mantenimiento, déficit, máximo -----
  function energy() {
    const p = S.profile; if (!p) return null;
    const base = calcGoals({ ...p, goal: 'mantener' });
    const floor = p.sex === 'm' ? 1500 : 1200;
    const r10 = (v) => Math.max(floor, Math.round(v / 10) * 10);
    return { bmr: base.bmr, tdee: base.tdee, d250: r10(base.tdee - 250), d500: r10(base.tdee - 500), d750: r10(base.tdee - 750), sup: Math.round((base.tdee + 300) / 10) * 10, max: G().k, floor };
  }

  // ----- Resumen semanal -----
  const weekStart = (k) => { const d = parseKey(k); return addDays(k, -((d.getDay() + 6) % 7)); };
  function dayCheck(k) {
    const g = G(), t = totals(k), day = getDay(k), has = day.entries.length > 0;
    const f = { k: t.k <= g.k, c: t.c <= g.c, g: t.g <= g.g, p: t.p >= g.p * 0.9 };
    return { k, t, has, f, all: has && f.k && f.c && f.g && f.p, day };
  }
  function weekReport(start) {
    const g = G(), E = energy();
    const days = Array.from({ length: 7 }, (_, i) => dayCheck(addDays(start, i)));
    const reg = days.filter((d) => d.has);
    const sum = (fn) => reg.reduce((a, d) => a + fn(d), 0);
    const avg = (fn) => (reg.length ? sum(fn) / reg.length : 0);
    const foods = {};
    let big = null, wk = 0, wkMin = 0, wkKcal = 0;
    for (const d of days) {
      for (const e of d.day.entries) {
        const f = (foods[e.n] = foods[e.n] || { n: e.n, e: e.e, x: 0, k: 0 });
        f.x++; f.k += e.k;
        if (!big || e.k > big.e.k) big = { e, k: d.k };
      }
      for (const w of d.day.workouts || []) { wk++; wkMin += w.min || 0; wkKcal += w.kcal || 0; }
    }
    const allOk = days.filter((d) => d.all).length;
    const n = days.filter((d) => d.k <= todayKey()).length || 7; // días transcurridos
    const score = (reg.length / n) * 30 + (allOk / n) * 50 + Math.min(1, (wk * 7) / (3 * n)) * 20;
    const balance = E ? sum((d) => E.tdee - d.t.k) : null;
    const over = reg.filter((d) => !d.f.k).sort((a, b) => b.t.k - a.t.k);
    const best = reg.filter((d) => d.all).sort((a, b) => b.t.p - a.t.p)[0];
    return {
      start, days, reg, allOk, n, kOk: reg.filter((d) => d.f.k).length, wk, wkMin, wkKcal, big, balance, best, worst: over[0],
      avg: { k: avg((d) => d.t.k), p: avg((d) => d.t.p), c: avg((d) => d.t.c), g: avg((d) => d.t.g), fi: avg((d) => d.t.fi), sa: avg((d) => d.t.sa), na: avg((d) => d.t.na), az: avg((d) => d.t.az) },
      water: avg((d) => d.day.water || 0),
      top: Object.values(foods).sort((a, b) => b.x - a.x || b.k - a.k).slice(0, 5),
      nota: Math.round((1 + (6 * score) / 100) * 10) / 10, g,
    };
  }

  // Revisión estricta: ¿esta adición rompe algún límite?
  function check(add, excludeId) {
    const t = totals(ui.date, excludeId);
    const g = G();
    const viol = [];
    for (const L of LIMITS) {
      const after = t[L.key] + add[L.key];
      if (add[L.key] > 0.5 && after > g[L.key]) viol.push({ ...L, over: after - g[L.key], wasOver: t[L.key] >= g[L.key] });
    }
    return { viol, t, g };
  }
  // Máxima cantidad (gramos) de un alimento que cabe en lo que resta
  function maxGrams(food, excludeId) {
    const t = totals(ui.date, excludeId), g = G();
    let max = Infinity;
    for (const L of LIMITS) {
      const per = food[L.key] / 100;
      if (per > 0) max = Math.min(max, (g[L.key] - t[L.key]) / per);
    }
    if (!isFinite(max)) return 9999;
    return Math.max(0, Math.floor(max / 5) * 5);
  }
  function guessMeal() {
    const h = new Date().getHours() + new Date().getMinutes() / 60;
    if (h < 10.5) return 'desayuno';
    if (h < 12) return 'snack';
    if (h < 16) return 'almuerzo';
    if (h < 18.5) return 'snack';
    return 'cena';
  }

  // ---------- Tema ----------
  const mq = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    let t = S.settings.theme;
    if (t === 'auto') t = mq.matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
    $('#themeColor').setAttribute('content', t === 'dark' ? '#0b0716' : '#f5f3fa');
    const icons = {
      light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
      dark: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
      auto: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17A8.5 8.5 0 0 0 12 3.5Z" fill="currentColor"/></svg>',
    };
    $('#themeBtn').innerHTML = icons[S.settings.theme];
  }
  mq.addEventListener?.('change', applyTheme);

  // ---------- Toast & hoja ----------
  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2300);
  }
  let sheetOnClose = null;
  function openSheet(html, onClose) {
    $('#sheetBody').innerHTML = html;
    $('#sheetBody').scrollTop = 0;
    $('#sheet').classList.add('open');
    $('#backdrop').classList.add('open');
    sheetOnClose = onClose || null;
  }
  function closeSheet() {
    $('#sheet').classList.remove('open');
    $('#backdrop').classList.remove('open');
    const cb = sheetOnClose; sheetOnClose = null; cb && cb();
  }
  const sheetTitle = (t, closable = true) =>
    `<div class="sheet-title"><span>${t}</span>${closable ? '<button class="close-x" data-action="close-sheet" aria-label="Cerrar">✕</button>' : ''}</div>`;

  // ---------- Render principal ----------
  function render() {
    document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === ui.tab));
    $('#fab').classList.toggle('hidden', ui.tab !== 'hoy');
    const view = $('#view');
    const map = { hoy: renderHoy, historial: renderHist, recetas: renderRecetas, ejercicio: renderEjercicio, ajustes: renderAjustes };
    view.innerHTML = map[ui.tab]();
    view.style.animation = 'none'; void view.offsetWidth; view.style.animation = '';
    const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
    $('#topSub').textContent = ui.tab === 'hoy' ? cap(dateLabel(ui.date, true)) : { historial: 'Tu progreso', recetas: 'Qué cocinar hoy', ejercicio: 'Entrena en casa', ajustes: 'Perfil y ajustes' }[ui.tab];
  }

  // ===== HOY =====
  function ring(consumed, goal) {
    const R = 62, C = 2 * Math.PI * R;
    const pct = goal ? consumed / goal : 0;
    const color = pct > 1 ? 'var(--bad)' : pct > 0.9 ? 'var(--warn)' : 'var(--ok)';
    const off = C * (1 - Math.min(pct, 1));
    const rem = goal - consumed;
    return `<div class="ring">
      <svg viewBox="0 0 150 150"><circle class="track" cx="75" cy="75" r="${R}"/>
      <circle class="prog" cx="75" cy="75" r="${R}" stroke="${color}" stroke-dasharray="${C}" stroke-dashoffset="${off}"/></svg>
      <div class="center-txt"><div class="big" style="color:${rem < 0 ? 'var(--bad)' : 'inherit'}">${fmt(Math.abs(rem))}</div>
      <div class="lbl">${rem < 0 ? 'kcal de exceso' : 'kcal restantes'}</div></div></div>`;
  }
  function macroBar(name, val, goal, color, isMin) {
    const pct = goal ? Math.min(100, (val / goal) * 100) : 0;
    const over = !isMin && val > goal;
    const sub = isMin
      ? (val >= goal ? '✓ Meta cumplida' : `Faltan ${r0(goal - val)} g`)
      : (over ? `Te pasaste ${r0(val - goal)} g` : `Quedan ${r0(goal - val)} g`);
    return `<div class="macro"><div class="m-top"><span class="m-name">${name}</span><span class="muted">${r0(val)}/${r0(goal)}</span></div>
      <div class="bar"><i style="width:${pct}%;background:${over ? 'var(--bad)' : color}"></i></div>
      <div class="m-sub" style="${over ? 'color:var(--bad)' : ''}">${sub}</div></div>`;
  }

  function microCell(m, val, goal) {
    const pct = goal ? Math.min(100, (val / goal) * 100) : 0;
    const over = !m.min && val > goal;
    const col = m.min ? (val >= goal ? 'var(--ok)' : 'var(--brand)') : over ? 'var(--bad)' : val > goal * 0.9 ? 'var(--warn)' : 'var(--ok)';
    return `<div class="mc"><div class="mc-top"><span>${m.e} ${m.n}</span></div>
      <div class="mc-val" style="${over ? 'color:var(--bad)' : ''}">${mfmt(m, val)}<span class="muted"> / ${mfmt(m, goal)} ${m.u}</span></div>
      <div class="bar thin"><i style="width:${pct}%;background:${col}"></i></div>
      <div class="tiny muted">${m.min ? (val >= goal ? '✓ Meta cumplida' : 'Mínimo recomendado') : over ? `Te pasaste ${mfmt(m, val - goal)} ${m.u}` : 'Máximo recomendado'}</div></div>`;
  }
  // Fila de nutrientes extra para una porción
  const microRow = (m) => (m ? `<div class="nutri-grid mini">${MICROS.map((x) => `<div class="ng"><b>${mfmt(x, m[x.key])}<small>${x.u}</small></b><span>${x.n === 'Grasa saturada' ? 'G. saturada' : x.n}</span></div>`).join('')}</div>` : '');

  function openEnergy() {
    openSheet(`${sheetTitle('Tus calorías')}${energyHTML()}`);
  }
  function energyHTML() {
    const E = energy();
    if (!E) return '<p class="muted">Completa tu perfil para calcular tus calorías.</p>';
    const p = S.profile;
    const row = (ico, name, val, desc, cur) => `<div class="en-row ${cur ? 'cur' : ''}"><div class="en-ico">${ico}</div>
      <div class="grow"><div class="bold">${name}${cur ? ' <span class="tag ok">Tu meta</span>' : ''}</div><div class="tiny muted">${desc}</div></div>
      <div class="en-val">${fmt(val)}<span>kcal</span></div></div>`;
    const cur = G().k;
    return `<div class="card en-card">
      ${row('🛌', 'Metabolismo basal', E.bmr, 'Lo que gasta tu cuerpo en reposo total')}
      ${row('⚖️', 'Mantenimiento', E.tdee, 'Comer esto = mantener tu peso actual', cur === E.tdee)}
      ${row('⛔', 'Máximo diario', E.max, 'Tu tope en la app. El modo estricto no te deja pasarlo')}
      <div class="en-sep">📉 Déficit calórico (para bajar de peso)</div>
      ${row('🟢', 'Déficit leve', E.d250, '≈ ¼ kg menos por semana', cur === E.d250)}
      ${row('🟡', 'Déficit moderado', E.d500, '≈ ½ kg menos por semana (recomendado)', cur === E.d500)}
      ${row('🔴', 'Déficit fuerte', E.d750, '≈ ¾ kg menos por semana', cur === E.d750)}
      <div class="en-sep">📈 Superávit (para ganar masa)</div>
      ${row('💪', 'Superávit', E.sup, 'Mantenimiento + 300 kcal', cur === E.sup)}
      </div>
      <p class="tiny muted" style="margin:4px 4px 0">Calculado con tu peso (${p.weight} kg), estatura, edad y actividad (fórmula Mifflin-St Jeor). Nunca bajamos de ${fmt(E.floor)} kcal, el mínimo seguro. 1 kg de grasa ≈ 7.700 kcal.</p>`;
  }

  function renderHoy() {
    const k = ui.date, g = G(), t = totals(k), day = getDay(k), E = energy(), mg = microGoals();
    const isToday = k === todayKey();
    const pct = t.k / g.k;
    let pill;
    if (!day.entries.length) pill = `<span class="status-pill st-ok">✨ Día limpio — registra tu primera comida</span>`;
    else if (pct > 1) pill = `<span class="status-pill st-bad">⛔ Te pasaste por ${fmt(t.k - g.k)} kcal</span>`;
    else if (pct > 0.9) pill = `<span class="status-pill st-warn">⚠️ Cerca del límite — cuidado</span>`;
    else pill = `<span class="status-pill st-ok">✅ Vas bien · ${r0(pct * 100)}% de tu meta</span>`;

    const meals = MEALS.map((m) => {
      const items = day.entries.filter((e) => e.meal === m.id);
      const mk = items.reduce((a, e) => a + e.k, 0);
      const budget = g.k * m.pct;
      const mp = Math.min(100, (mk / budget) * 100);
      const col = mk > budget ? 'var(--bad)' : mk > budget * 0.9 ? 'var(--warn)' : 'var(--ok)';
      return `<div class="card meal">
        <div class="meal-head">
          <div class="meal-ico">${m.e}</div>
          <div class="grow"><div class="meal-name">${m.n}</div>
          <div class="meal-budget" style="${mk > budget ? 'color:var(--bad)' : ''}">${fmt(mk)} / ${fmt(budget)} kcal</div></div>
          <button class="add-mini" data-action="open-add" data-meal="${m.id}" aria-label="Agregar a ${m.n}">+</button>
        </div>
        <div class="meal-bar"><i style="width:${mp}%;background:${col}"></i></div>
        ${items.map((e) => `<div class="entry">
            <div class="entry-e">${esc(e.e || '🍽️')}</div>
            <button class="grow" style="text-align:left" data-action="edit-entry" data-id="${e.id}">
              <div class="entry-n">${esc(e.n)}</div>
              <div class="entry-d">${e.grams ? r0(e.grams) + ' g · ' : e.srv ? e.srv + ' porción · ' : ''}P ${r0(e.p)} · C ${r0(e.c)} · G ${r0(e.g)}</div>
            </button>
            <div class="entry-k">${fmt(e.k)}</div>
            <button class="del" data-action="del-entry" data-id="${e.id}" aria-label="Eliminar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          </div>`).join('')}
      </div>`;
    }).join('');

    const wGoal = S.settings.water;
    const water = Array.from({ length: wGoal }, (_, i) =>
      `<button class="glass ${i < day.water ? 'full' : ''}" data-action="water" data-n="${i + 1}" aria-label="Vaso ${i + 1}"></button>`).join('');

    return `
      <div class="datenav">
        <button class="dn-btn" data-action="day-prev" aria-label="Día anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="dn-label">${dateLabel(k)} <span class="muted">▾</span>
          <input type="date" id="datePick" value="${k}" max="${todayKey()}" aria-label="Elegir fecha"/></div>
        <button class="dn-btn" data-action="day-next" ${isToday ? 'disabled' : ''} aria-label="Día siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>

      <div class="card">
        <div class="hero">
          ${ring(t.k, g.k)}
          <div class="hero-stats">
            <div class="hs"><div class="hs-ico">🎯</div><div><div class="hs-val">${fmt(g.k)}</div><div class="hs-lbl">Meta diaria</div></div></div>
            <div class="hs"><div class="hs-ico">🍽️</div><div><div class="hs-val">${fmt(t.k)}</div><div class="hs-lbl">Consumido</div></div></div>
            <div class="hs"><div class="hs-ico">🔥</div><div><div class="hs-val">${streak()} ${streak() === 1 ? 'día' : 'días'}</div><div class="hs-lbl">Racha en meta</div></div></div>
          </div>
        </div>
        ${pill}
      </div>

      ${E ? `<button class="card energy-strip" data-action="open-energy">
        <div class="es"><b>${fmt(E.tdee)}</b><span>⚖️ Mantenimiento</span></div>
        <div class="es"><b>${fmt(E.d500)}</b><span>📉 Déficit</span></div>
        <div class="es"><b>${fmt(E.max)}</b><span>⛔ Máximo</span></div>
        ${day.entries.length ? `<div class="es-bal ${t.k <= E.tdee ? 'ok' : 'bad'}">${t.k <= E.tdee ? `Hoy vas en <b>déficit de ${fmt(E.tdee - t.k)} kcal</b>` : `Hoy estás <b>${fmt(t.k - E.tdee)} kcal sobre tu mantenimiento</b>`} <span class="muted">ⓘ</span></div>` : ''}
      </button>` : ''}

      <div class="card">
        <div class="macros">
          ${macroBar('Proteína', t.p, g.p, 'var(--prot)', true)}
          ${macroBar('Carbos', t.c, g.c, 'var(--carb)', false)}
          ${macroBar('Grasa', t.g, g.g, 'var(--fat)', false)}
        </div>
        <div class="micro-grid">${MICROS.map((m) => microCell(m, t[m.key], mg[m.key])).join('')}</div>
        ${t.nd ? `<p class="tiny muted" style="margin:8px 0 0">${t.nd} ${t.nd === 1 ? 'registro rápido no tiene' : 'registros rápidos no tienen'} fibra, sodio ni azúcar.</p>` : ''}
      </div>

      ${meals}

      <div class="card">
        <div class="row between"><div class="bold">💧 Agua</div><div class="muted small">${day.water} / ${wGoal} vasos</div></div>
        <div class="water">${water}</div>
      </div>
      <div class="card">
        <div class="row between"><div class="bold">🏋️ Ejercicio</div>
          <div class="muted small">${(day.workouts || []).length ? fmt((day.workouts || []).reduce((a, w) => a + w.kcal, 0)) + ' kcal quemadas' : ''}</div></div>
        ${(day.workouts || []).length ? (day.workouts || []).map((w) => `<div class="entry" style="padding:10px 0 0;border:0">
            <div class="entry-e">${esc(w.e)}</div>
            <div class="grow"><div class="entry-n">${esc(w.n)}</div><div class="entry-d">${w.min} min · ${fmt(w.kcal)} kcal</div></div>
            <button class="del" data-action="del-workout" data-id="${w.id}" aria-label="Eliminar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('')
          : `<p class="muted small" style="margin:6px 0 12px">${isToday ? 'Aún no entrenas hoy. Toca para ver tu rutina del día.' : 'No entrenaste este día.'}</p>
             ${isToday ? '<button class="btn secondary" data-action="goto-tab" data-t="ejercicio">▶ Ir a entrenar</button>' : ''}`}
      </div>
      <p class="center muted tiny">Modo de control: ${STRICT[S.settings.strict].e} ${STRICT[S.settings.strict].n}</p>`;
  }

  // ===== Agregar comida =====
  const addState = { meal: 'almuerzo', tab: 'recientes', q: '', brand: '' };

  function recents() {
    const seen = new Set(), out = [];
    const keys = Object.keys(S.log).sort().reverse();
    for (const k of keys) {
      for (const e of [...S.log[k].entries].reverse()) {
        if (e.fid && !seen.has(e.fid)) {
          const f = foodById(e.fid);
          if (f) { seen.add(e.fid); out.push(f); }
        }
        if (out.length >= 20) return out;
      }
    }
    return out;
  }

  function foodListHTML() {
    let list;
    const q = norm(addState.q);
    if (q) list = allFoods().filter((f) => norm(f.n + ' ' + (f.alt || '')).includes(q));
    else if (addState.tab === 'recientes') list = recents();
    else if (addState.tab === 'mios') list = S.customFoods;
    else if (addState.tab === 'chile') list = window.FOODS.filter((f) => f.cat === 'chile');
    else if (addState.tab === 'marcas') list = window.FOODS.filter((f) => f.b && (!addState.brand || f.b === addState.brand));
    else if (['prep', 'dulces', 'bebidas', 'cecinas', 'carnes', 'mar', 'legumbres', 'frutaverdura'].includes(addState.tab)) list = window.FOODS.filter((f) => f.cat === addState.tab);
    else list = allFoods();
    if (!list.length) {
      const msg = q ? 'No encontré ese alimento. Créalo abajo 👇'
        : addState.tab === 'recientes' ? 'Aún no tienes alimentos recientes. Busca o mira la pestaña "Todos".'
        : 'Aún no creas alimentos propios.';
      return `<div class="empty"><div class="ee">🔎</div>${msg}</div>`;
    }
    const brands = !q && addState.tab === 'marcas' ? [...new Set(window.FOODS.filter((f) => f.b).map((f) => f.b))].sort((a, b) => a.localeCompare(b, 'es')) : null;
    return `${brands ? `<div class="chips scroll" style="margin-bottom:10px">${['', ...brands].map((b) => `<button class="chip ${(addState.brand || '') === b ? 'on' : ''}" data-action="food-brand" data-b="${esc(b)}">${b ? esc(b) : 'Todas las marcas'}</button>`).join('')}</div>` : ''}<div class="list">${list.slice(0, 150).map((f) => {
      const pk = f.k * f.por / 100;
      return `<button class="li" data-action="pick-food" data-id="${f.id}">
        <div class="li-e">${esc(f.e || '🍽️')}</div>
        <div class="grow"><div class="li-n">${esc(f.n)}</div><div class="li-d">${esc(f.pn || 'porción')}${/ml/.test(f.pn || '') ? '' : ` (${r0(f.por)} g)`}</div></div>
        <div class="li-k">${fmt(pk)} <small>kcal</small></div></button>`;
    }).join('')}</div>`;
  }

  function openAdd(meal) {
    addState.meal = meal || guessMeal();
    addState.q = '';
    addState.tab = recents().length ? 'recientes' : 'prep';
    renderAddSheet();
  }
  function renderAddSheet() {
    const rem = G().k - totals(ui.date).k;
    openSheet(`${sheetTitle('Agregar comida')}
      <div class="chips" style="margin-bottom:12px">${MEALS.map((m) => `<button class="chip ${m.id === addState.meal ? 'on' : ''}" data-action="add-meal" data-meal="${m.id}">${m.e} ${m.n}</button>`).join('')}</div>
      <div class="alert ${rem < 0 ? 'bad' : rem < G().k * 0.1 ? 'warn' : ''}" style="${rem >= G().k * 0.1 ? 'background:var(--card);border:1px solid var(--line)' : ''}">
        ${rem < 0 ? `⛔ Ya te pasaste ${fmt(-rem)} kcal hoy.` : `Te quedan <b style="display:inline">${fmt(rem)} kcal</b> para ${dateLabel(ui.date).toLowerCase()}.`}
      </div>
      <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input class="input" id="foodSearch" placeholder="Buscar alimento…" autocomplete="off" value="${esc(addState.q)}"/></div>
      <div class="chips scroll" id="foodTabs" style="margin-bottom:12px">
        ${[['recientes', '🕒 Recientes'], ['marcas', '🏷️ Marcas'], ['prep', '🍳 Preparaciones'], ['chile', '🇨🇱 Chilenas'], ['carnes', '🥩 Carnes'], ['mar', '🐟 Pescados y mariscos'], ['legumbres', '🫘 Legumbres'], ['frutaverdura', '🥦 Frutas y verduras'], ['cecinas', '🥓 Cecinas y paté'], ['dulces', '🍫 Dulces y snacks'], ['bebidas', '⚡ Bebidas'], ['todos', 'Todos'], ['mios', '⭐ Mis alimentos']].map(([id, n]) => `<button class="chip ${addState.tab === id ? 'on' : ''}" data-action="food-tab" data-t="${id}">${n}</button>`).join('')}
      </div>
      <div id="foodList">${foodListHTML()}</div>
      <div class="btn-row" style="margin-top:14px">
        <button class="btn secondary" data-action="new-food">＋ Crear alimento propio</button>
        <button class="btn secondary" data-action="quick-add">⚡ Registro rápido (solo calorías)</button>
      </div>`);
  }

  // ----- Porción -----
  const ps = { food: null, unit: 'por', qty: 1, meal: 'almuerzo', editId: null };

  function openFood(food, opts = {}) {
    ps.food = food; ps.editId = opts.editId || null;
    ps.meal = opts.meal || addState.meal;
    if (opts.grams) { ps.unit = 'g'; ps.qty = r0(opts.grams); } else { ps.unit = 'por'; ps.qty = 1; }
    openSheet(`${sheetTitle(ps.editId ? 'Editar' : 'Porción')}
      <div class="food-hero"><div class="fe">${esc(food.e || '🍽️')}</div><div class="fn">${esc(food.n)}</div>
        <div class="muted small">${r0(food.k)} kcal por 100 g · ${esc(food.pn || 'porción')} = ${r0(food.por)} g</div>
        ${food.off ? '<div class="tiny" style="color:var(--warn);margin-top:4px">Dato de la comunidad (Open Food Facts). Revisa la etiqueta.</div>' : ''}${food.est ? '<div class="tiny" style="color:var(--warn);margin-top:4px">≈ Valores estimados para este tipo de producto. Revisa la etiqueta.</div>' : ''}</div>
      <div class="seg" id="unitSeg">
        <button data-action="unit" data-u="por" class="${ps.unit === 'por' ? 'on' : ''}">Porciones</button>
        <button data-action="unit" data-u="g" class="${ps.unit === 'g' ? 'on' : ''}">Gramos</button>
      </div>
      <div class="stepper">
        <button data-action="step" data-d="-1">−</button>
        <input class="input grow" id="qty" type="number" inputmode="decimal" min="0" step="any" value="${ps.qty}"/>
        <button data-action="step" data-d="1">+</button>
      </div>
      <div class="chips" id="quickQty" style="margin-top:10px"></div>
      <div class="nutri-grid" id="nGrid"></div>
      <div id="mGrid"></div>
      <div class="impact" id="impact"></div>
      <div id="strictBox"></div>
      <div class="field"><label>Comida</label>
        <div class="chips">${MEALS.map((m) => `<button class="chip ${m.id === ps.meal ? 'on' : ''}" data-action="ps-meal" data-meal="${m.id}">${m.e} ${m.n}</button>`).join('')}</div></div>
      <div class="btn-row" id="psBtns"></div>
      ${ps.editId ? '<button class="btn danger" style="margin-top:10px" data-action="del-entry" data-id="' + ps.editId + '">Eliminar registro</button>' : ''}`);
    updatePortion();
  }
  const psGrams = () => Math.max(0, (parseFloat(ps.qty) || 0) * (ps.unit === 'por' ? ps.food.por : 1));

  function updatePortion() {
    const f = ps.food, grams = psGrams(), n = nutr(f, grams);
    $('#quickQty').innerHTML = (ps.unit === 'por' ? [0.5, 1, 1.5, 2, 3] : [50, 100, 150, 200, 250])
      .map((v) => `<button class="chip ${Number(ps.qty) === v ? 'on' : ''}" data-action="set-qty" data-v="${v}">${ps.unit === 'por' ? (v === 0.5 ? '½' : v === 1.5 ? '1½' : v) : v + ' g'}</button>`).join('');
    $('#nGrid').innerHTML = `
      <div class="ng"><b>${fmt(n.k)}</b><span>kcal</span></div>
      <div class="ng"><b style="color:var(--prot)">${r1(n.p)}</b><span>Proteína</span></div>
      <div class="ng"><b style="color:var(--carb)">${r1(n.c)}</b><span>Carbos</span></div>
      <div class="ng"><b style="color:var(--fat)">${r1(n.g)}</b><span>Grasa</span></div>`;
    $('#mGrid').innerHTML = microRow(foodMicro(f, grams));
    const { viol, t, g } = check(n, ps.editId);
    const cur = Math.min(100, (t.k / g.k) * 100);
    const addW = Math.max(0, Math.min(100 - cur, (n.k / g.k) * 100));
    const after = t.k + n.k;
    $('#impact').innerHTML = `<div class="row between small"><span class="bold">Impacto en tu día</span><span class="muted">${r0(grams)} g</span></div>
      <div class="bar"><i style="width:${cur}%;background:var(--ok)"></i><i class="add" style="left:${cur}%;width:${addW}%;background:${after > g.k ? 'var(--bad)' : 'var(--brand)'}"></i></div>
      <div class="small ${after > g.k ? '' : 'muted'}" style="${after > g.k ? 'color:var(--bad);font-weight:600' : ''}">Después: ${fmt(after)} / ${fmt(g.k)} kcal · ${after > g.k ? 'excedes ' + fmt(after - g.k) : 'quedan ' + fmt(g.k - after)}</div>`;
    renderStrict(viol, 'confirm-food', () => maxGrams(f, ps.editId));
  }

  // Caja de alerta + botones según el modo de control
  function renderStrict(viol, action, maxFn, unitLabel = 'g') {
    const mode = S.settings.strict;
    const box = $('#strictBox'), btns = $('#psBtns');
    const lines = viol.map((v) => `• ${v.key === 'k' ? `Te pasarías <b style="display:inline">${fmt(v.over)} kcal</b> de tu meta diaria` : `Superarías tu límite de ${v.n} por <b style="display:inline">${r0(v.over)} g</b>`}`).join('<br>');
    const label = ps.editId ? 'Guardar cambios' : 'Agregar';
    if (!viol.length || mode === 'flexible') {
      box.innerHTML = viol.length ? `<div class="alert warn"><b>Fuera de tu meta</b>${lines}</div>` : '';
      btns.innerHTML = `<button class="btn" data-action="${action}">${label}</button>`;
      return;
    }
    if (mode === 'estricto') {
      const mx = maxFn ? maxFn() : 0;
      box.innerHTML = `<div class="alert bad"><b>🔒 Bloqueado por modo estricto</b>${lines}
        ${mx > 0 ? `<br><br>Lo máximo que puedes comer de esto hoy: <b style="display:inline">${mx} ${unitLabel}</b>.` : '<br><br>Ya no te queda espacio para esto hoy. Prueba algo más ligero (verduras, café, agua).'}</div>`;
      btns.innerHTML = (mx > 0 && maxFn ? `<button class="btn" data-action="use-max" data-v="${mx}">Ajustar a ${mx} ${unitLabel}</button>` : '')
        + `<button class="btn" disabled>🔒 No permitido</button>`;
      return;
    }
    // normal
    box.innerHTML = `<div class="alert warn"><b>⚠️ Cuidado</b>${lines}</div>`;
    btns.innerHTML = `<button class="btn danger" data-action="${action}">${label} de todas formas</button>`;
  }

  function addEntry(entry) {
    const day = ensureDay(ui.date);
    if (entry.id) {
      const i = day.entries.findIndex((e) => e.id === entry.id);
      if (i >= 0) day.entries[i] = entry; else day.entries.push(entry);
    } else { entry.id = uid(); entry.t = Date.now(); day.entries.push(entry); }
    save(); closeSheet(); render();
    const rem = G().k - totals(ui.date).k;
    toast(rem >= 0 ? `✓ Registrado · te quedan ${fmt(rem)} kcal` : `Registrado · excedido ${fmt(-rem)} kcal`);
  }

  function confirmFood() {
    const f = ps.food, grams = psGrams();
    if (grams <= 0) return toast('Ingresa una cantidad');
    const n = nutr(f, grams);
    const { viol } = check(n, ps.editId);
    if (viol.length && S.settings.strict === 'estricto') return toast('🔒 Bloqueado por modo estricto');
    addEntry({ id: ps.editId || undefined, fid: f.id, n: f.n, e: f.e, grams, meal: ps.meal, ...n, t: Date.now() });
  }

  // ----- Registro rápido -----
  function openQuick() {
    ps.editId = null; ps.food = null; ps.meal = addState.meal;
    openSheet(`${sheetTitle('Registro rápido')}
      <div class="field"><label>¿Qué comiste?</label><input class="input" id="qName" placeholder="Ej: almuerzo en restaurante"/></div>
      <div class="field"><label>Calorías (kcal)</label><input class="input" id="qK" type="number" inputmode="numeric" placeholder="0"/></div>
      <div class="grid3">
        <div class="field"><label>Proteína g</label><input class="input" id="qP" type="number" inputmode="decimal" placeholder="0"/></div>
        <div class="field"><label>Carbos g</label><input class="input" id="qC" type="number" inputmode="decimal" placeholder="0"/></div>
        <div class="field"><label>Grasa g</label><input class="input" id="qG" type="number" inputmode="decimal" placeholder="0"/></div>
      </div>
      <div class="field"><label>Comida</label>
        <div class="chips">${MEALS.map((m) => `<button class="chip ${m.id === ps.meal ? 'on' : ''}" data-action="ps-meal" data-meal="${m.id}">${m.e} ${m.n}</button>`).join('')}</div></div>
      <div id="strictBox"></div><div class="btn-row" id="psBtns"></div>`);
    updateQuick();
  }
  const quickVals = () => ({ k: +$('#qK').value || 0, p: +$('#qP').value || 0, c: +$('#qC').value || 0, g: +$('#qG').value || 0 });
  function updateQuick() { renderStrict(check(quickVals()).viol, 'confirm-quick', null); }
  function confirmQuick() {
    const v = quickVals();
    if (!v.k) return toast('Ingresa las calorías');
    if (check(v).viol.length && S.settings.strict === 'estricto') return toast('🔒 Bloqueado por modo estricto');
    addEntry({ n: $('#qName').value.trim() || 'Registro rápido', e: '⚡', meal: ps.meal, ...v });
  }

  // ----- Alimento propio -----
  function openNewFood() {
    openSheet(`${sheetTitle('Crear alimento')}
      <p class="muted small" style="margin-top:-6px">Copia los datos de la etiqueta nutricional. Se guardará en “Mis alimentos”.</p>
      <div class="grid2" style="grid-template-columns:70px 1fr">
        <div class="field"><label>Ícono</label><input class="input center" id="nfE" maxlength="2" value="🍽️"/></div>
        <div class="field"><label>Nombre</label><input class="input" id="nfN" placeholder="Ej: Arepa de huevo"/></div>
      </div>
      <div class="grid2">
        <div class="field"><label>Porción (g o ml)</label><input class="input" id="nfPor" type="number" inputmode="decimal" value="100"/></div>
        <div class="field"><label>Nombre porción</label><input class="input" id="nfPn" placeholder="1 unidad"/></div>
      </div>
      <p class="small bold" style="margin:4px 4px 8px">Valores por porción</p>
      <div class="grid2">
        <div class="field"><label>Calorías</label><input class="input" id="nfK" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Proteína (g)</label><input class="input" id="nfP" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Carbohidratos (g)</label><input class="input" id="nfC" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Grasa (g)</label><input class="input" id="nfG" type="number" inputmode="decimal"/></div>
      </div>
      <p class="small bold" style="margin:4px 4px 8px">Opcional</p>
      <div class="grid2">
        <div class="field"><label>Fibra (g)</label><input class="input" id="nfFi" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Grasa saturada (g)</label><input class="input" id="nfSa" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Sodio (mg)</label><input class="input" id="nfNa" type="number" inputmode="decimal"/></div>
        <div class="field"><label>Azúcares (g)</label><input class="input" id="nfAz" type="number" inputmode="decimal"/></div>
      </div>
      <button class="btn" data-action="save-food">Guardar alimento</button>`);
  }
  function saveFood() {
    const n = $('#nfN').value.trim(), por = +$('#nfPor').value, k = +$('#nfK').value;
    if (!n || !por || !(k >= 0) || $('#nfK').value === '') return toast('Completa nombre, porción y calorías');
    const f100 = (v) => r1(((+v || 0) / por) * 100);
    const food = { id: 'c' + uid(), n, e: $('#nfE').value.trim() || '🍽️', por, pn: $('#nfPn').value.trim() || 'porción', k: f100(k), p: f100($('#nfP').value), c: f100($('#nfC').value), g: f100($('#nfG').value), custom: true };
    if (['#nfFi', '#nfSa', '#nfNa', '#nfAz'].some((s) => $(s).value !== '')) food.mi = ['#nfFi', '#nfSa', '#nfNa', '#nfAz'].map((s) => f100($(s).value));
    S.customFoods.unshift(food); save();
    toast('Alimento guardado');
    openFood(food, { meal: addState.meal });
  }

  // ===== HISTORIAL =====
  function renderHist() {
    const n = ui.histRange, g = G(), today = todayKey();
    const days = Array.from({ length: n }, (_, i) => addDays(today, i - n + 1));
    const vals = days.map((k) => ({ k, v: totals(k).k, has: getDay(k).entries.length > 0 }));
    const logged = vals.filter((d) => d.has);
    const avg = logged.length ? logged.reduce((a, d) => a + d.v, 0) / logged.length : 0;
    const inGoal = logged.filter((d) => d.v <= g.k).length;

    const W = 340, H = 170, top = 10, bottom = 22, left = 4;
    const maxV = Math.max(g.k * 1.25, ...vals.map((d) => d.v));
    const bw = (W - left) / n;
    const y = (v) => top + (H - top - bottom) * (1 - v / maxV);
    const DOW = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    const bars = vals.map((d, i) => {
      const x = left + i * bw + bw * 0.18, w = bw * 0.64;
      const col = !d.has ? 'var(--track)' : d.v > g.k ? 'var(--bad)' : d.v > g.k * 0.9 ? 'var(--warn)' : 'var(--ok)';
      const h = d.has ? Math.max(3, H - bottom - y(d.v)) : 3;
      const lbl = n <= 7 ? DOW[parseKey(d.k).getDay()] : (i % 5 === 4 || i === n - 1 ? parseKey(d.k).getDate() : '');
      return `<rect x="${x}" y="${H - bottom - h}" width="${w}" height="${h}" rx="${Math.min(6, w / 2)}" fill="${col}"/>
        <text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${lbl}</text>`;
    }).join('');
    const gy = y(g.k);

    const list = Object.keys(S.log).filter((k) => S.log[k].entries.length).sort().reverse().slice(0, 60);

    let wr = weekReport(weekStart(today)), wLbl = 'Esta semana';
    if (!wr.reg.length) { wr = weekReport(addDays(weekStart(today), -7)); wLbl = 'Semana pasada'; }
    return `
      <button class="card week-cta" data-action="open-week" data-k="${wr.start}">
        <div class="wc-ico">📊</div>
        <div class="grow"><div class="bold">Resumen semanal</div><div class="tiny muted">${wLbl}: ${wr.allOk} ${wr.allOk === 1 ? 'día' : 'días'} cumpliendo todo · ${wr.reg.length}/${wr.n} registrados</div></div>
        <div class="wc-nota" style="color:${notaColor(wr.nota)}">${wr.nota.toFixed(1)}</div>
      </button>
      <div class="seg">
        <button data-action="hist-range" data-n="7" class="${n === 7 ? 'on' : ''}">7 días</button>
        <button data-action="hist-range" data-n="30" class="${n === 30 ? 'on' : ''}">30 días</button>
      </div>
      <div class="stats3">
        <div class="stat"><b>${fmt(avg)}</b><span>Promedio kcal</span></div>
        <div class="stat"><b style="color:var(--ok)">${inGoal}/${logged.length}</b><span>Días en meta</span></div>
        <div class="stat"><b>🔥 ${streak()}</b><span>Racha actual</span></div>
      </div>
      <div class="card">
        <div class="row between" style="margin-bottom:8px"><span class="bold">Calorías por día</span><span class="muted tiny">--- meta ${fmt(g.k)}</span></div>
        <svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
          <line class="gl" x1="0" x2="${W}" y1="${H - bottom}" y2="${H - bottom}"/>
          ${bars}
          <line class="goal" x1="0" x2="${W}" y1="${gy}" y2="${gy}"/>
        </svg>
      </div>
      <div class="section-title">Días registrados</div>
      ${list.length ? `<div class="list">${list.map((k) => {
        const t = totals(k); const over = t.k > g.k; const near = t.k > g.k * 0.9;
        return `<button class="day-row" data-action="goto-day" data-k="${k}">
          <span class="day-dot" style="background:${over ? 'var(--bad)' : near ? 'var(--warn)' : 'var(--ok)'}"></span>
          <div class="grow"><div class="bold" style="text-transform:capitalize">${dateLabel(k, true)}</div>
          <div class="tiny muted">${getDay(k).entries.length} registros${(getDay(k).workouts || []).length ? ' · 🏋️ ' + getDay(k).workouts.length : ''} · P ${r0(t.p)} · C ${r0(t.c)} · G ${r0(t.g)}</div></div>
          <div class="center"><div class="bold" style="${over ? 'color:var(--bad)' : ''}">${fmt(t.k)}</div><div class="tiny muted">/ ${fmt(g.k)}</div></div>
        </button>`;
      }).join('')}</div>` : `<div class="card empty"><div class="ee">📅</div>Cuando registres comidas, aquí verás cada día guardado.</div>`}`;
  }

  // ===== RESUMEN SEMANAL =====
  const notaColor = (n) => (n >= 6 ? 'var(--ok)' : n >= 4 ? 'var(--warn)' : 'var(--bad)');
  function openWeek(start) {
    const W = weekReport(start), g = W.g, mg = microGoals(), today = todayKey();
    const end = addDays(start, 6);
    const d0 = parseKey(start), d1 = parseKey(end);
    const range = `${d0.getDate()}${d0.getMonth() !== d1.getMonth() ? ' ' + d0.toLocaleDateString('es', { month: 'short' }) : ''} al ${d1.getDate()} ${d1.toLocaleDateString('es', { month: 'short' })}`;
    const isCur = start === weekStart(today);
    const msg = !W.reg.length ? 'No registraste comidas esta semana.'
      : W.nota >= 6.5 ? '¡Semana brutal! Seguiste tu plan casi perfecto. 🏆'
      : W.nota >= 5.5 ? 'Muy buena semana, vas por buen camino. 💪'
      : W.nota >= 4 ? 'Semana aprobada, pero se puede mejorar. 👊'
      : 'Semana difícil. La próxima la sacamos adelante. 🙌';
    const DN = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const dayRows = W.days.map((d) => {
      const dd = parseKey(d.k);
      const future = d.k > today;
      let ico, txt, col = '';
      if (future) { ico = '·'; txt = 'Aún no llega'; }
      else if (!d.has) { ico = '—'; txt = 'Sin registro'; }
      else if (d.all) { ico = '✅'; txt = 'Cumpliste todo'; col = 'var(--ok)'; }
      else {
        const fails = [];
        if (!d.f.k) fails.push(`+${fmt(d.t.k - g.k)} kcal`);
        if (!d.f.c) fails.push('carbos');
        if (!d.f.g) fails.push('grasa');
        if (!d.f.p) fails.push('poca proteína');
        ico = d.f.k ? '⚠️' : '⛔'; txt = (d.f.k ? 'Casi: ' : 'Te pasaste: ') + fails.join(', '); col = d.f.k ? 'var(--warn)' : 'var(--bad)';
      }
      return `<button class="wk-day" data-action="goto-day" data-k="${d.k}" ${!d.has ? 'disabled' : ''}>
        <span class="wk-dn">${DN[dd.getDay()]} ${dd.getDate()}</span><span class="wk-ico">${ico}</span>
        <span class="grow small" style="color:${col || 'var(--muted)'}">${txt}</span>
        <span class="bold small">${d.has ? fmt(d.t.k) : ''}</span></button>`;
    }).join('');
    const avgRow = (name, v, goal, u, min) => {
      const bad = min ? v < goal : v > goal;
      return `<div class="wk-avg"><span>${name}</span><span class="bold" style="color:${bad ? 'var(--bad)' : 'var(--ok)'}">${u === 'mg' ? fmt(v) : r0(v)} ${u}</span><span class="tiny muted">${min ? 'mín' : 'máx'} ${u === 'mg' ? fmt(goal) : r0(goal)}</span></div>`;
    };
    const tips = [];
    if (W.reg.length) {
      if (W.reg.length < 5) tips.push('📝 Registra todos los días: lo que no se anota, no se controla.');
      if (W.avg.p < g.p * 0.9) tips.push(`🍗 Te faltó proteína (promedio ${r0(W.avg.p)} g de ${g.p} g). Suma huevo, pollo, atún o legumbres.`);
      if (W.avg.fi < mg.fi * 0.7) tips.push('🌾 Comiste poca fibra. Agrega verduras, fruta, avena o legumbres.');
      if (W.avg.na > mg.na) tips.push('🧂 Mucho sodio. Ojo con cecinas, pan, snacks salados y sopas de sobre.');
      if (W.avg.az > mg.az) tips.push('🍬 Mucha azúcar. Cambia bebidas y galletas por versiones zero o fruta.');
      if (W.avg.sa > mg.sa) tips.push('🧈 Mucha grasa saturada. Prefiere carnes magras y menos frituras.');
      if (W.wk < 2) tips.push('🏋️ Entrena al menos 3 veces: la sección Ejercicio tiene rutinas de 15–25 min.');
      if (!tips.length) tips.push('⭐ Todo en orden. ¡Repite esta semana!');
    }
    openSheet(`${sheetTitle('Resumen semanal')}
      <div class="datenav" style="margin-top:-6px">
        <button class="dn-btn" data-action="open-week" data-k="${addDays(start, -7)}" aria-label="Semana anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="dn-label" style="text-transform:none">Semana del ${range}</div>
        <button class="dn-btn" data-action="open-week" data-k="${addDays(start, 7)}" ${isCur ? 'disabled' : ''} aria-label="Semana siguiente"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="card wk-hero">
        <div class="wk-nota" style="color:${notaColor(W.nota)}">${W.nota.toFixed(1)}</div>
        <div class="tiny muted">Nota de la semana (1 a 7)${isCur ? ' · en curso' : ''}</div>
        <div class="bold" style="margin-top:6px">${msg}</div>
      </div>
      <div class="stats3">
        <div class="stat"><b style="color:var(--ok)">${W.allOk}/${W.n}</b><span>Días cumpliendo todo</span></div>
        <div class="stat"><b>${W.kOk}/${W.reg.length}</b><span>Días en meta kcal</span></div>
        <div class="stat"><b>${fmt(W.avg.k)}</b><span>Promedio kcal</span></div>
      </div>
      ${W.balance != null && W.reg.length ? `<div class="alert ${W.balance >= 0 ? 'ok' : 'bad'}" style="margin-bottom:12px">
        ${W.balance >= 0 ? `<b>📉 Déficit total: ${fmt(W.balance)} kcal</b>Comparado con tu mantenimiento. Equivale a ≈ <b style="display:inline">${r1(W.balance / 7700)} kg</b> de grasa menos.`
          : `<b>📈 Superávit total: ${fmt(-W.balance)} kcal</b>Comiste sobre tu mantenimiento. Equivale a ≈ <b style="display:inline">${r1(-W.balance / 7700)} kg</b> de más.`}</div>` : ''}
      <div class="card"><div class="bold" style="margin-bottom:6px">Día a día</div>${dayRows}</div>
      ${W.reg.length ? `
      <div class="card"><div class="bold" style="margin-bottom:6px">Lo destacado</div>
        ${W.best ? `<div class="wk-hl">🏆 <span>Mejor día: <b>${dateLabel(W.best.k, true)}</b> · ${fmt(W.best.t.k)} kcal y ${r0(W.best.t.p)} g de proteína</span></div>` : ''}
        ${W.worst ? `<div class="wk-hl">😬 <span>Día más pasado: <b>${dateLabel(W.worst.k, true)}</b> · ${fmt(W.worst.t.k)} kcal (+${fmt(W.worst.t.k - g.k)})</span></div>` : ''}
        ${W.big ? `<div class="wk-hl">🔥 <span>Lo que más calorías te sumó: <b>${esc(W.big.e.n)}</b> · ${fmt(W.big.e.k)} kcal (${dateLabel(W.big.k)})</span></div>` : ''}
        <div class="wk-hl">🏋️ <span>${W.wk ? `${W.wk} ${W.wk === 1 ? 'entrenamiento' : 'entrenamientos'} · ${W.wkMin} min · ${fmt(W.wkKcal)} kcal quemadas` : 'No registraste entrenamientos'}</span></div>
        <div class="wk-hl">💧 <span>Agua: ${r1(W.water)} vasos al día en promedio</span></div>
      </div>
      <div class="card"><div class="bold" style="margin-bottom:6px">Lo que más comiste</div>
        ${W.top.map((f) => `<div class="wk-top"><span>${esc(f.e || '🍽️')}</span><span class="grow">${esc(f.n)}</span><span class="tiny muted">${f.x}× · ${fmt(f.k)} kcal</span></div>`).join('')}</div>
      <div class="card"><div class="bold" style="margin-bottom:6px">Promedio diario</div>
        ${avgRow('🔥 Calorías', W.avg.k, g.k, 'kcal')}
        ${avgRow('🍗 Proteína', W.avg.p, g.p, 'g', true)}
        ${avgRow('🍚 Carbohidratos', W.avg.c, g.c, 'g')}
        ${avgRow('🥑 Grasa', W.avg.g, g.g, 'g')}
        ${MICROS.map((m) => avgRow(`${m.e} ${m.n}`, W.avg[m.key], mg[m.key], m.u, m.min)).join('')}</div>
      <div class="card"><div class="bold" style="margin-bottom:6px">Para la próxima semana</div>
        ${tips.map((t) => `<div class="wk-hl">${t}</div>`).join('')}</div>` : ''}
      <p class="center tiny muted">“Cumplir todo” = no pasarte de calorías, carbos ni grasa y llegar al 90% de tu proteína.</p>`);
  }
  // Mostrar automáticamente el resumen de la semana pasada una vez por semana
  function maybeWeekly() {
    if (!S.profile) return;
    const cur = weekStart(todayKey());
    if (S.weeklySeen === cur) return;
    const prev = addDays(cur, -7);
    const had = Array.from({ length: 7 }, (_, i) => getDay(addDays(prev, i)).entries.length).some(Boolean);
    S.weeklySeen = cur; save();
    if (had && !$('#sheet').classList.contains('open')) { openWeek(prev); toast('📊 Tu resumen de la semana pasada'); }
  }

  // ===== RECETAS =====
  const RCATS = [
    ['todas', 'Todas'], ['fav', '❤️ Favoritas'], ['chilena', '🇨🇱 Chilenas'], ['ensalada', '🥗 Ensaladas'], ['sopa', '🍲 Sopas y cremas'],
    ['vegetariana', '🌱 Vegetarianas'], ['huevos', '🍳 Huevos'], ['desayuno', '☀️ Desayunos'], ['almuerzo', '🍽️ Almuerzos'], ['cena', '🌙 Cenas'],
    ['snack', '🍎 Colaciones'], ['postre', '🍓 Postres'], ['rapidas', '⚡ Rápidas'], ['mias', '⭐ Mis recetas'],
  ];
  const canon = (x) => { const n = norm(x); return (window.ALIASES || {})[n] || n; };
  const haveSet = () => new Set(S.pantry.map(canon));
  const pantrySel = () => new Set(S.pantry.map(norm));
  const allRecipes = () => (S.customRecipes || []).concat(window.RECIPES);
  const MEAT = new Set(['pollo', 'carne molida', 'vacuno', 'cerdo', 'cordero', 'mariscos', 'atún', 'salmón', 'pescado blanco', 'camarones', 'jurel', 'jamón', 'salchichas', 'vienesas', 'paté', 'salame'].map(canon));
  const isVeg = (r) => !r.ing.some((x) => MEAT.has(canon(x.i)));
  const isFav = (id) => (S.favRecipes || []).includes(id);
  function scoreRecipe(r) {
    const have = haveSet();
    const req = r.ing.filter((x) => !x.opt);
    const missing = req.filter((x) => !have.has(canon(x.i)));
    const total = req.length || 1;
    return { have: req.length - missing.length, total: req.length, missing, score: req.length ? (req.length - missing.length) / total : 0 };
  }
  function inCat(r, c) {
    if (c === 'todas') return true;
    if (c === 'rapidas') return r.t <= 15;
    if (c === 'mias') return !!r.custom;
    if (c === 'fav') return isFav(r.id);
    if (c === 'vegetariana') return isVeg(r);
    return (r.cat || []).includes(c);
  }
  function recListHTML() {
    const rem = G().k - totals(todayKey()).k;
    const hasPantry = S.pantry.length > 0;
    const cat = ui.recCat || 'todas';
    const q = norm(ui.recQ || '');
    const pool = allRecipes().filter((r) => inCat(r, cat)
      && (!ui.recMax || r.k <= ui.recMax)
      && (!q || norm(r.n + ' ' + r.ing.map((x) => x.i).join(' ')).includes(q)));
    let recs = pool.map((r) => ({ r, s: scoreRecipe(r), fits: r.k <= rem }));
    if (ui.recView === 'mine') {
      recs.sort((a, b) => (b.s.score - a.s.score) || (b.fits - a.fits) || (b.r.p - a.r.p));
      if (hasPantry && cat !== 'mias' && cat !== 'fav' && !q) recs = recs.filter((x) => x.s.score >= 0.5);
    } else recs.sort((a, b) => a.r.n.localeCompare(b.r.n));

    if (!recs.length) {
      if (cat === 'mias') return `<div class="card empty"><div class="ee">⭐</div>Aún no tienes recetas propias.<br>Crea las que cocinas siempre y regístralas con un toque.</div>`;
      if (cat === 'fav') return `<div class="card empty"><div class="ee">🤍</div>Aún no tienes favoritas.<br>Abre una receta y toca “Agregar a favoritas”.</div>`;
      if (q) return `<div class="card empty"><div class="ee">🔎</div>No encontré recetas con “${esc(ui.recQ)}”.</div>`;
      return `<div class="card empty"><div class="ee">🥲</div>Con lo que tienes no completo ninguna receta de esta categoría. Agrega ingredientes a tu despensa o toca “Ver todas”.</div>`;
    }
    return `<p class="muted tiny" style="margin:0 4px 8px">${recs.length} ${recs.length === 1 ? 'receta' : 'recetas'}</p>` + recs.map(({ r, s, fits }) => `
      <button class="card recipe" data-action="open-recipe" data-id="${esc(r.id)}">
        <div class="recipe-e">${esc(r.e)}</div>
        <div class="grow">
          <div class="recipe-n">${esc(r.n)}${isFav(r.id) ? ' ❤️' : ''}${r.custom ? ' <span class="tag">⭐ mía</span>' : ''}</div>
          <div class="tags">
            <span class="tag ${fits ? 'ok' : 'bad'}">${fits ? '✓ Cabe hoy' : 'Te pasarías'}</span>
            <span class="tag">${fmt(r.k)} kcal</span><span class="tag">P ${r1(r.p)} g</span><span class="tag">⏱ ${r.t} min</span>
            ${isVeg(r) ? '<span class="tag">🌱</span>' : ''}
            ${hasPantry && s.total ? `<span class="tag ${s.score === 1 ? 'ok' : 'warn'}">${s.score === 1 ? '¡Tienes todo!' : `Tienes ${s.have}/${s.total}`}</span>` : ''}
          </div>
          ${hasPantry && s.total ? `<div class="match"><i style="width:${s.score * 100}%"></i></div>` : ''}
        </div>
      </button>`).join('');
  }

  function renderRecetas() {
    const rem = G().k - totals(todayKey()).k;
    const hasPantry = S.pantry.length > 0;
    const cat = ui.recCat || 'todas';
    const pending = (S.shopping || []).filter((x) => !x.done).length;
    return `
      <div class="card">
        <div class="row between"><div><div class="bold">🧺 Mi despensa</div><div class="muted small">${S.pantry.length} ingredientes a la mano</div></div>
          <button class="chip on" data-action="edit-pantry">Editar</button></div>
        ${hasPantry ? `<div class="chips" style="margin-top:12px">${S.pantry.slice(0, 18).map((p) => `<span class="chip">${esc(p)}</span>`).join('')}${S.pantry.length > 18 ? `<span class="chip">+${S.pantry.length - 18}</span>` : ''}</div>`
          : `<p class="muted small" style="margin-bottom:0">Marca lo que tienes en tu cocina y te recomendaré platos que puedes hacer ya mismo, dentro de tus calorías.</p>`}
      </div>
      <button class="card row between" style="width:100%;text-align:left" data-action="open-shop">
        <div><div class="bold">🛒 Lista de compras</div><div class="muted small">${(S.shopping || []).length ? `${pending} por comprar` : 'Vacía · agrega lo que te falta desde una receta'}</div></div>
        <span class="chip on">Ver</span>
      </button>
      <div class="alert" style="background:var(--card);border:1px solid var(--line)">
        ${rem > 0 ? `Hoy te quedan <b style="display:inline">${fmt(rem)} kcal</b>. Te marco en verde lo que cabe.` : `⛔ Hoy ya no te quedan calorías. Úsalas para planear mañana.`}
      </div>
      <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
        <input class="input" id="recSearch" placeholder="Buscar receta o ingrediente…" autocomplete="off" value="${esc(ui.recQ || '')}"/></div>
      <div class="chips scroll" style="margin-bottom:10px">${RCATS.map(([id, n]) => `<button class="chip ${cat === id ? 'on' : ''}" data-action="rec-cat" data-v="${id}">${n}</button>`).join('')}</div>
      <div class="chips" style="margin-bottom:12px">${[[0, 'Cualquier kcal'], [300, '🔥 Hasta 300 kcal'], [500, 'Hasta 500 kcal']].map(([v, n]) => `<button class="chip ${(ui.recMax || 0) === v ? 'on' : ''}" data-action="rec-max" data-v="${v}">${n}</button>`).join('')}</div>
      <div class="seg">
        <button data-action="rec-view" data-v="mine" class="${ui.recView === 'mine' ? 'on' : ''}">Con mi despensa</button>
        <button data-action="rec-view" data-v="all" class="${ui.recView === 'all' ? 'on' : ''}">Ver todas</button>
      </div>
      <div id="recList">${recListHTML()}</div>
      <button class="btn secondary" style="margin-top:4px" data-action="new-recipe">＋ Crear mi propia receta</button>`;
  }

  // ----- Lista de compras -----
  function addToShopping(items) {
    S.shopping = S.shopping || [];
    const have = new Set(S.shopping.filter((x) => !x.done).map((x) => norm(x.i)));
    let n = 0;
    for (const i of items) if (!have.has(norm(i))) { S.shopping.push({ i, done: false }); have.add(norm(i)); n++; }
    save();
    return n;
  }
  function openShopping() {
    const list = S.shopping || [];
    const done = list.filter((x) => x.done).length;
    openSheet(`${sheetTitle('🛒 Lista de compras')}
      <div class="row" style="margin-bottom:12px"><input class="input grow" id="shopNew" placeholder="Agregar algo a la lista"/><button class="chip on" data-action="shop-add">Agregar</button></div>
      ${list.length ? `<div class="list">${list.map((x, i) => `<div class="li ${x.done ? 'shop-done' : ''}">
          <button class="chk ${x.done ? 'on' : ''}" data-action="shop-toggle" data-i="${i}" aria-label="Comprado">${x.done ? '✓' : ''}</button>
          <div class="grow li-n">${esc(x.i)}</div>
          <button class="del" data-action="shop-del" data-i="${i}" aria-label="Quitar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
        </div>`).join('')}</div>` : `<div class="card empty"><div class="ee">🛒</div>Tu lista está vacía.<br>Abre una receta y toca “Agregar lo que me falta”.</div>`}
      <div class="btn-row" style="margin-top:14px">
        ${list.length ? '<button class="btn" data-action="shop-share">📤 Compartir lista</button>' : ''}
        ${done ? `<button class="btn secondary" data-action="shop-to-pantry">🧺 Pasar ${done} comprados a mi despensa</button>
          <button class="btn danger" data-action="shop-clear-done">Borrar comprados</button>` : ''}
      </div>`, () => render());
  }
  async function shareShopping() {
    const text = '🛒 Lista de compras (SRM Nutri)\n' + (S.shopping || []).filter((x) => !x.done).map((x) => '• ' + x.i).join('\n');
    try {
      if (navigator.share) { await navigator.share({ text }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Lista copiada 📋'); } catch { toast('No se pudo compartir'); }
  }

  // ----- Mis recetas (crear / editar) -----
  const RFORM_CATS = [['chilena', '🇨🇱 Chilena'], ['huevos', '🍳 Huevos'], ['desayuno', '☀️ Desayuno'], ['almuerzo', '🍽️ Almuerzo'], ['cena', '🌙 Cena'], ['snack', '🍎 Colación'], ['ensalada', '🥗 Ensalada'], ['sopa', '🍲 Sopa'], ['postre', '🍓 Postre']];
  const rf = { id: null, cats: [], items: [], srv: 1, q: '', manual: null };
  function openRecipeForm(id) {
    const r = id ? (S.customRecipes || []).find((x) => x.id === id) : null;
    rf.id = r ? r.id : null;
    rf.cats = r ? [...(r.cat || [])] : [];
    rf.srv = r ? r.srv || 1 : 1;
    rf.q = '';
    rf.manual = r ? { k: r.k, p: r.p, c: r.c, g: r.g } : null;
    rf.items = r ? r.ing.map((x) => (x.fid && foodById(x.fid) ? { fid: x.fid, gr: x.gr || 100 } : { name: x.i, q: x.q, legacy: true })) : [];
    openSheet(`${sheetTitle(r ? 'Editar receta' : 'Nueva receta')}
      <div class="grid2" style="grid-template-columns:70px 1fr">
        <div class="field"><label>Ícono</label><input class="input center" id="rfE" maxlength="2" value="${esc(r ? r.e : '🍽️')}"/></div>
        <div class="field"><label>Nombre</label><input class="input" id="rfN" value="${esc(r ? r.n : '')}" placeholder="Ej: Pollo con arroz"/></div>
      </div>
      <div class="field"><label>Categoría (puedes elegir varias)</label>
        <div class="chips" id="rfCats">${RFORM_CATS.map(([v, n]) => `<button class="chip ${rf.cats.includes(v) ? 'on' : ''}" data-action="rf-cat" data-v="${v}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Ingredientes y cantidades</label>
        <div id="rfItems"></div>
        <div class="search" style="margin-top:8px"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>
          <input class="input" id="rfSearch" placeholder="Buscar ingrediente para agregar…" autocomplete="off"/></div>
        <div id="rfResults"></div></div>
      <div class="set-row card" style="margin-bottom:12px"><span class="bold">¿Para cuántas porciones?</span>
        <div class="stepper"><button data-action="rf-srv" data-d="-1">−</button><b id="rfSrv" style="min-width:26px;text-align:center">${rf.srv}</b><button data-action="rf-srv" data-d="1">+</button></div></div>
      <div id="rfTotals"></div>
      <div class="field"><label>Preparación (un paso por línea)</label>
        <button class="btn secondary" style="margin-bottom:8px" data-action="rf-gen">✨ Generar preparación automática</button>
        <textarea class="input" id="rfSteps" rows="6" placeholder="Agrega los ingredientes y toca “Generar preparación”, o escríbela tú">${esc(r ? r.steps.join('\n') : '')}</textarea></div>
      <div class="field"><label>Tiempo (min)</label><input class="input" id="rfT" type="number" inputmode="numeric" value="${r ? r.t : 15}"/></div>
      <div class="btn-row">
        <button class="btn" data-action="save-recipe">Guardar receta</button>
        ${r ? `<button class="btn danger" data-action="del-recipe" data-id="${esc(r.id)}">Eliminar receta</button>` : ''}
      </div>`);
    rfRenderItems();
  }

  // Suma de todos los ingredientes (receta completa)
  function rfSum() {
    const t = { k: 0, p: 0, c: 0, g: 0, fi: 0, sa: 0, na: 0, az: 0, n: 0 };
    for (const it of rf.items) {
      if (it.legacy) continue;
      const f = foodById(it.fid); if (!f) continue;
      const n = nutr(f, it.gr), m = foodMicro(f, it.gr) || { fi: 0, sa: 0, na: 0, az: 0 };
      for (const k of ['k', 'p', 'c', 'g']) t[k] += n[k];
      for (const k of ['fi', 'sa', 'na', 'az']) t[k] += m[k];
      t.n++;
    }
    return t;
  }
  function rfRenderItems() {
    $('#rfItems').innerHTML = rf.items.length ? `<div class="rf-list">${rf.items.map((it, i) => {
      if (it.legacy) return `<div class="rf-it legacy"><span class="rf-e">❔</span><div class="grow"><div class="rf-n">${esc(it.name)}${it.q ? ` <span class="muted">· ${esc(it.q)}</span>` : ''}</div>
        <div class="tiny" style="color:var(--warn)">Sin datos: búscalo para que sume</div></div>
        <button class="chip" data-action="rf-find" data-i="${i}">🔎 Buscar</button><button class="del" data-action="rf-del" data-i="${i}" aria-label="Quitar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
      const f = foodById(it.fid);
      return `<div class="rf-it"><span class="rf-e">${esc(f.e || '🍽️')}</span><div class="grow"><div class="rf-n">${esc(f.n)}</div>
        <div class="tiny muted" data-rfk="${i}">${fmt(f.k * it.gr / 100)} kcal · P ${r0(f.p * it.gr / 100)} g</div></div>
        <input class="input rf-gr" type="number" inputmode="decimal" min="0" data-rfi="${i}" value="${r0(it.gr)}"/><span class="tiny muted">g</span>
        <button class="del" data-action="rf-del" data-i="${i}" aria-label="Quitar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`;
    }).join('')}</div>` : '<p class="muted small" style="margin:0 4px">Busca abajo cada ingrediente que vas a usar y ajusta los gramos 👇</p>';
    rfRenderResults(); rfRenderTotals();
  }
  function rfRenderResults() {
    const q = norm(rf.q || '');
    if (!q) { $('#rfResults').innerHTML = ''; return; }
    const list = allFoods().filter((f) => norm(f.n + ' ' + (f.alt || '')).includes(q))
      .sort((a, b) => (norm(a.n).startsWith(q) ? 0 : 1) - (norm(b.n).startsWith(q) ? 0 : 1)).slice(0, 8);
    $('#rfResults').innerHTML = list.length ? `<div class="list" style="margin-top:8px">${list.map((f) => `<button class="li" data-action="rf-add" data-id="${f.id}">
      <div class="li-e">${esc(f.e || '🍽️')}</div><div class="grow"><div class="li-n">${esc(f.n)}</div><div class="li-d">${esc(f.pn || 'porción')} (${r0(f.por)} g) · ${r0(f.k)} kcal/100 g</div></div>
      <div class="li-k">＋</div></button>`).join('')}</div>` : '<p class="muted small" style="margin:8px 4px">No lo encontré. Prueba otra palabra o créalo en “Agregar comida → Crear alimento”.</p>';
  }
  function rfRenderTotals() {
    const t = rfSum(), s = rf.srv || 1, legacy = rf.items.filter((x) => x.legacy).length;
    const useManual = !t.n && rf.manual;
    const per = useManual ? rf.manual : { k: t.k / s, p: t.p / s, c: t.c / s, g: t.g / s };
    $('#rfTotals').innerHTML = `<div class="card rf-tot">
      <div class="row between"><span class="bold">Por porción</span><span class="tiny muted">${useManual ? 'valores guardados antes' : `Receta completa: ${fmt(t.k)} kcal · ${s} ${s === 1 ? 'porción' : 'porciones'}`}</span></div>
      <div class="nutri-grid" style="margin:10px 0">
        <div class="ng"><b>${fmt(per.k)}</b><span>kcal</span></div>
        <div class="ng"><b style="color:var(--prot)">${r1(per.p)}</b><span>Proteína</span></div>
        <div class="ng"><b style="color:var(--carb)">${r1(per.c)}</b><span>Carbos</span></div>
        <div class="ng"><b style="color:var(--fat)">${r1(per.g)}</b><span>Grasa</span></div></div>
      ${t.n ? microRow({ fi: t.fi / s, sa: t.sa / s, na: t.na / s, az: t.az / s }) : ''}
      ${legacy ? `<p class="tiny" style="color:var(--warn);margin:8px 0 0">${legacy} ${legacy === 1 ? 'ingrediente no tiene' : 'ingredientes no tienen'} datos y no ${legacy === 1 ? 'suma' : 'suman'}. Búscalos para reemplazarlos.</p>` : ''}
    </div>`;
  }
  // Nombre genérico del ingrediente (para la despensa y la lista de compras)
  function pantryName(f) {
    const hay = ' ' + norm(f.n + ' ' + (f.alt || '')).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    let best = '';
    for (const it of window.PANTRY_ITEMS.flatMap((g) => g.items)) {
      const n = norm(it);
      if (hay.includes(' ' + n + ' ') && n.length > best.length) best = it;
    }
    return best || f.n.replace(/\s*\(.*?\)\s*/g, ' ').trim().toLowerCase();
  }

  // ----- Preparación automática -----
  const KW = {
    cecina: /\b(jamon|vienesa|salame|longaniza|chorizo|tocino|pate|mortadela|lomito|salchicha|salchichon|arrollado|jamonada)\b/,
    huevo: /\b(huevo|huevos|clara|omelette)/, ave: /\b(pollo|pavo|trutro|pechuga|alitas|ala)\b/,
    carne: /\b(vacuno|carne|bistec|lomo|cerdo|chuleta|costillar|cordero|filete|posta|plateada|entrana|hamburguesa|molida|pulpa|osobuco|punta|asado|pernil|malaya|tapapecho)\b/,
    pescado: /\b(salmon|pescado|merluza|reineta|congrio|corvina|tilapia)\b|jurel fresco/, marisco: /\b(camaron|camarones|calamar|pulpo|choritos|almejas|machas|ostiones|jaiba|locos)\b/,
    lata: /\b(atun|sardinas|en lata|jurel natural|lata)\b/,
    arroz: /\barroz\b/, pasta: /\b(pasta|fideos|espagueti|spaghetti|tallarines|corbatitas)\b/, papa: /\b(papa|camote|yuca)\b(?! fritas)/,
    quinoa: /\b(quinoa|cuscus)\b/, legumbre: /\b(porotos|poroto|lentejas|garbanzos|arvejas|habas|soya|lupines)\b(?! verdes)/,
    avena: /\b(avena|granola|cereal|chocapic|fitness|trix|zucaritas|corn flakes)\b/, pan: /\b(pan|marraqueta|hallulla|tortilla de trigo|tortillas de trigo|tortilla de maiz|arepa)\b/,
    cruda: /\b(lechuga|tomate|pepino|rucula|palta|aguacate|repollo|apio|betarraga|palmitos)\b/,
    cocer: /\b(cebolla|pimiento|zanahoria|zapallo|brocoli|coliflor|espinaca|acelga|champinones|berenjena|porotos verdes|choclo|esparragos|ajo|calabacin)\b/,
    fruta: /\b(manzana|platano|banano|naranja|frutillas|fresas|arandanos|papaya|pina|mango|uvas|sandia|durazno|pera|kiwi|mandarina|ciruela|cerezas|frambuesas|chirimoya|melon|damasco|tuna|pasas)\b/,
    leche: /\b(leche|yogur|yoghurt|chamyto)\b/, queso: /\b(queso|quesillo|mozzarella|cheddar|cottage|gauda)\b/,
    grasa: /\b(aceite|mantequilla)\b(?! de mani)/, semilla: /\b(mani|almendras|nueces|chia|mantequilla de mani)\b/,
    dulce: /\b(miel|azucar|manjar)\b/, salsa: /\b(salsa|pomarola|mayonesa|ketchup|mostaza|pebre)\b/,
  };
  const joinY = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  function autoSteps() {
    const items = rf.items.filter((x) => !x.legacy).map((x) => ({ f: foodById(x.fid), gr: x.gr })).filter((x) => x.f);
    if (!items.length) return null;
    const G0 = {}; const used = new Set();
    for (const it of items) {
      const h = norm(it.f.n + ' ' + (it.f.alt || ''));
      let role = null;
      for (const [k, re] of Object.entries(KW)) if (re.test(h)) { role = k; break; }
      if (!role && it.f.cat === 'frutaverdura') role = 'cocer';
      if (!role && it.f.cat === 'cecinas') role = 'cecina';
      if (!role && it.f.cat === 'carnes') role = 'carne';
      role = role || 'otro';
      (G0[role] = G0[role] || []).push(it);
    }
    const has = (r) => (G0[r] || []).length > 0;
    const nm = (r) => (G0[r] || []).map((x) => pantryName(x.f));
    const proteinRoles = ['ave', 'carne', 'pescado', 'marisco'];
    const cookedCarb = ['arroz', 'pasta', 'papa', 'quinoa'].some(has);
    const meat = proteinRoles.some(has);
    const steps = []; let time = 5;
    const S1 = (t, min = 0) => { steps.push(t); time = Math.max(time, min + 5); };

    // Batido: solo frutas + leche/yogur (+ avena/semillas)
    if ((has('fruta') || has('leche')) && !meat && !cookedCarb && !has('huevo') && !has('cocer') && !has('cruda') && !has('pan') && has('leche') && has('fruta') && !has('avena')) {
      S1(`Lava y pela ${joinY(nm('fruta'))}; córtalo en trozos.`);
      S1(`Pon en la licuadora la fruta con ${joinY(nm('leche'))}${has('semilla') ? ' y ' + joinY(nm('semilla')) : ''}${has('dulce') ? ' y ' + joinY(nm('dulce')) : ''}.`);
      S1('Licúa 1 minuto hasta que quede cremoso y sirve frío.');
      return { steps, time: 5 };
    }
    // Desayuno con avena / yogur / fruta
    if ((has('avena') || (has('leche') && has('fruta')) || (has('fruta') && Object.keys(G0).every((r) => ['fruta', 'semilla', 'dulce', 'leche'].includes(r)))) && !meat && !cookedCarb && !has('huevo')) {
      if (has('avena') && has('leche')) S1(`Calienta ${joinY(nm('leche'))} y agrega ${joinY(nm('avena'))}; cocina 3–4 minutos revolviendo (o mézclalos en frío y deja toda la noche en el refri).`, 5);
      else if (has('avena')) S1(`Pon ${joinY(nm('avena'))} en un bowl.`);
      else if (has('leche')) S1(`Pon ${joinY(nm('leche'))} en un bowl.`);
      if (has('fruta')) S1(`Lava y pica ${joinY(nm('fruta'))} y agrégalo por encima.`);
      if (has('semilla') || has('dulce')) S1(`Termina con ${joinY([...nm('semilla'), ...nm('dulce')])}.`);
      S1('Sirve de inmediato.');
      return { steps, time };
    }
    // Pasos de preparación base
    const yaCocidos = ['arroz', 'pasta', 'quinoa', 'papa'].flatMap((r) => G0[r] || []).filter((x) => /cocid/.test(norm(x.f.n))).map((x) => `${r0(x.gr)} g de ${pantryName(x.f)}`);
    if (yaCocidos.length) S1(`Ojo: ${joinY(yaCocidos)} es el peso ya cocido (en crudo se usa bastante menos).`);
    if (has('arroz'))S1(`Lava el arroz y sofríelo 1 minuto con unas gotas de aceite; agrega el doble de agua caliente con sal y cocina tapado a fuego bajo 18–20 minutos.`, 20);
    if (has('pasta')) S1(`Hierve abundante agua con sal y cuece ${joinY(nm('pasta'))} 8–10 minutos; cuela.`, 12);
    if (has('papa')) S1(`Pela y corta ${joinY(nm('papa'))} en cubos; cuécelos en agua con sal 15–20 minutos (o al horno 30 min a 200 °C).`, 25);
    if (has('quinoa')) S1(`Lava bien ${joinY(nm('quinoa'))} y cuécela en el doble de agua con sal 15 minutos.`, 15);
    const cook = nm('cocer');
    if (cook.length) S1(`Lava y pica ${joinY(cook)}.`);
    const raw = nm('cruda');
    const isSalad = raw.length > 0 && !meat && !has('arroz') && !has('pasta') && !has('pan') && !has('salsa') && (!has('huevo') || raw.length >= 2) && (!has('papa') || has('lata') || raw.length >= 2);
    // Huevos (tortilla / revuelto)
    if (has('huevo') && !meat && !cookedCarb && !isSalad) {
      if (cook.length) S1(`Saltea ${joinY(cook)} en un sartén con unas gotas de aceite 3–4 minutos.`, 8);
      if (has('cecina')) S1(`Pica ${joinY(nm('cecina'))} y agrégalo al sartén 1 minuto.`);
      S1(`Bate ${joinY(nm('huevo'))} con sal y pimienta y viértelos al sartén a fuego medio.`, 8);
      S1(has('queso') ? `Cuando estén casi listos, agrega ${joinY(nm('queso'))} para que se derrita.` : 'Revuelve suave (o tapa para hacer tortilla) hasta que cuajen, 3–4 minutos.');
      if (has('pan')) S1(`Tuesta ${joinY(nm('pan'))} y sirve los huevos encima o al lado.`);
      if (raw.length) S1(`Acompaña con ${joinY(raw)} fresco, lavado y picado.`);
      return { steps, time };
    }
    // Ensalada
    if (isSalad) {
      if (has('huevo')) S1('Cuece los huevos 10 minutos en agua hirviendo, enfríalos, pélalos y córtalos.', 12);
      if (cook.length) S1(`Cuece al vapor o en agua con sal ${joinY(cook)} 5–7 minutos (choclo, porotos verdes, brócoli) y enfría.`, 10);
      S1(`Lava, seca y pica ${joinY(raw)}.`);
      if (has('lata')) S1(`Escurre ${joinY(nm('lata'))}.`);
      const extras = [...nm('lata'), ...nm('legumbre'), ...nm('queso'), ...nm('cecina'), ...nm('semilla'), ...nm('otro')];
      S1(`Mezcla todo en un bowl${extras.length ? ': ' + joinY([...raw, ...extras]) : ''}.`);
      S1(`Aliña con ${has('grasa') ? joinY(nm('grasa')) : 'aceite de oliva'}, limón y sal justo antes de servir.`);
      return { steps, time };
    }
    // Sándwich / pan (sin carne cruda ni huevos)
    if (has('pan') && !meat && !cookedCarb && !has('huevo')) {
      S1(`Abre y tuesta ${joinY(nm('pan'))}.`);
      const palta = raw.filter((x) => /palta|aguacate/.test(norm(x))), otherRaw = raw.filter((x) => !palta.includes(x));
      const hot = nm('cecina').filter((x) => /vienesa|longaniza|chorizo|salchicha/.test(norm(x)));
      if (hot.length) S1(`Calienta ${joinY(hot)} en agua hirviendo o a la plancha 5 minutos.`, 8);
      if (palta.length) S1('Muele la palta con un tenedor, sal y unas gotas de limón.');
      if (otherRaw.length) S1(`Lava y corta en láminas ${joinY(otherRaw)}.`);
      if (cook.length) S1(`Saltea ${joinY(cook)} 3–4 minutos con unas gotas de aceite.`, 8);
      const fill = [...(palta.length ? ['la palta'] : []), ...nm('cecina'), ...nm('queso'), ...nm('lata'), ...otherRaw, ...cook, ...nm('salsa'), ...nm('otro')];
      S1(fill.length ? `Arma el pan con ${joinY(fill)}.` : 'Sirve el pan tibio.');
      S1('Sirve de inmediato.');
      return { steps, time };
    }
    // Proteína
    if (has('ave')) S1(`Condimenta ${joinY(nm('ave'))} con sal, pimienta y comino; dóralo en un sartén con unas gotas de aceite 6–8 minutos por lado hasta que esté bien cocido por dentro.`, 15);
    if (has('carne')) S1(`Condimenta ${joinY(nm('carne'))} con sal y pimienta y cocínalo en sartén bien caliente${/molida/.test(nm('carne').join(' ')) ? ', desarmándola con una cuchara, 8–10 minutos' : ' 3–5 minutos por lado según el punto que te guste'}.`, 12);
    if (has('pescado')) S1(`Sazona ${joinY(nm('pescado'))} con sal, pimienta y limón; cocínalo a la plancha 3–4 minutos por lado.`, 10);
    if (has('marisco')) S1(`Saltea ${joinY(nm('marisco'))} con ajo picado y un poco de aceite 3–4 minutos.`, 8);
    if (has('cecina')) S1(`Corta ${joinY(nm('cecina'))} y dóralo en el sartén 2 minutos.`);
    if (has('huevo')) S1(`Fríe o revuelve ${joinY(nm('huevo'))} en un sartén con unas gotas de aceite.`, 8);
    if (cook.length) S1(`En el mismo sartén, saltea ${joinY(cook)} 4–5 minutos${meat ? ' y vuelve a juntar con la proteína' : ''}.`, 10);
    if (has('legumbre')) S1(`Agrega ${joinY(nm('legumbre'))} ya cocidos y calienta 5 minutos con un poco de agua o caldo.`, 10);
    if (has('lata')) S1(`Escurre ${joinY(nm('lata'))} y agrégalo al final.`);
    if (has('salsa')) S1(`Incorpora ${joinY(nm('salsa'))} y cocina 3–5 minutos más.`, 8);
    if (has('queso')) S1(`Agrega ${joinY(nm('queso'))} al final para que se derrita.`);
    if (has('pan')) S1(`Tuesta ${joinY(nm('pan'))} y arma${meat || has('cecina') ? ' el sándwich con la preparación' : ''}.`);
    if (raw.length) S1(`Lava y pica ${joinY(raw)} y sírvelo fresco como acompañamiento.`);
    if (has('otro')) S1(`Suma ${joinY(nm('otro'))} al plato.`);
    const base = [...nm('arroz'), ...nm('pasta'), ...nm('papa'), ...nm('quinoa')];
    if (base.length) S1(`Sirve ${joinY(base)} con lo preparado encima.`);
    else S1('Rectifica la sal y sirve caliente.');
    return { steps, time };
  }

  function saveRecipe() {
    const n = $('#rfN').value.trim();
    if (!n) return toast('Ponle un nombre a la receta');
    const t = rfSum(), s = rf.srv || 1;
    if (!t.n && !rf.manual) return toast('Agrega al menos un ingrediente');
    const per = t.n ? { k: r0(t.k / s), p: r1(t.p / s), c: r1(t.c / s), g: r1(t.g / s) } : rf.manual;
    const ing = rf.items.map((it) => {
      if (it.legacy) return { i: it.name, q: it.q || '' };
      const f = foodById(it.fid);
      return { i: pantryName(f), q: `${r0(it.gr)} g`, fid: it.fid, gr: it.gr };
    });
    const steps = $('#rfSteps').value.split('\n').map((l) => l.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);
    const meal = ['desayuno', 'almuerzo', 'cena', 'snack'].find((m) => rf.cats.includes(m)) || 'almuerzo';
    const rec = {
      id: rf.id || 'u' + uid(), custom: true, n, e: $('#rfE').value.trim() || '🍽️', t: +$('#rfT').value || 15,
      ...per, srv: s, cat: rf.cats.length ? [...rf.cats] : ['almuerzo'], meal, ing, steps,
      ...(t.n ? { mi: [r1(t.fi / s), r1(t.sa / s), r0(t.na / s), r1(t.az / s)] } : {}),
    };
    S.customRecipes = S.customRecipes || [];
    const i = S.customRecipes.findIndex((x) => x.id === rec.id);
    if (i >= 0) S.customRecipes[i] = rec; else S.customRecipes.unshift(rec);
    save(); closeSheet(); ui.tab = 'recetas'; ui.recCat = 'mias'; render();
    toast(i >= 0 ? 'Receta actualizada' : `Receta guardada ⭐ · ${fmt(per.k)} kcal por porción`);
  }

  function openPantry() {
    const sel = pantrySel();
    const known = new Set(window.PANTRY_ITEMS.flatMap((g) => g.items).map(norm));
    const extra = S.pantry.filter((p) => !known.has(norm(p)));
    openSheet(`${sheetTitle('Mi despensa')}
      <p class="muted small" style="margin-top:-6px">Toca lo que tienes. Sal, aceite y especias se asumen siempre.</p>
      ${window.PANTRY_ITEMS.map((g) => `<div class="section-title" style="margin-top:14px">${g.g}</div>
        <div class="chips">${g.items.map((i) => `<button class="chip ${sel.has(norm(i)) ? 'on' : ''}" data-action="toggle-pantry" data-i="${esc(i)}">${esc(i)}</button>`).join('')}</div>`).join('')}
      <div class="section-title" style="margin-top:14px">Otros</div>
      <div class="chips" style="margin-bottom:10px">${extra.map((i) => `<button class="chip on" data-action="toggle-pantry" data-i="${esc(i)}">${esc(i)} ✕</button>`).join('') || '<span class="muted small">—</span>'}</div>
      <div class="row"><input class="input grow" id="pantryNew" placeholder="Agregar otro ingrediente"/><button class="chip on" data-action="add-pantry">Agregar</button></div>
      <div class="btn-row" style="margin-top:16px">
        <button class="btn" data-action="close-sheet">Listo</button>
        <button class="btn secondary" data-action="clear-pantry">Vaciar despensa</button>
      </div>`, () => render());
  }
  function togglePantry(i) {
    const n = norm(i);
    const idx = S.pantry.findIndex((p) => norm(p) === n);
    if (idx >= 0) S.pantry.splice(idx, 1); else S.pantry.push(i);
    save();
  }

  const rs = { r: null, srv: 1, meal: 'almuerzo' };
  function openRecipe(id) {
    const r = allRecipes().find((x) => x.id === id);
    if (!r) return;
    rs.r = r; rs.srv = 1; rs.meal = r.meal; ps.editId = null;
    if (ui.date !== todayKey()) ui.date = todayKey();
    const have = haveSet();
    openSheet(`${sheetTitle('')}
      <div class="food-hero" style="margin-top:-30px"><div class="fe">${esc(r.e)}</div><div class="fn">${esc(r.n)}</div><div class="muted small">⏱ ${r.t} min · 1 porción</div>
        <div class="chips" style="justify-content:center;margin-top:10px">
          <button class="chip ${isFav(r.id) ? 'on' : ''}" data-action="fav-recipe" data-id="${esc(r.id)}">${isFav(r.id) ? '❤️ En favoritas' : '🤍 Agregar a favoritas'}</button>
          ${r.custom ? `<button class="chip on" data-action="edit-recipe" data-id="${esc(r.id)}">✏️ Editar</button>` : ''}
          ${isVeg(r) ? '<span class="tag ok">🌱 Vegetariana</span>' : ''}</div></div>
      <div class="nutri-grid">
        <div class="ng"><b>${fmt(r.k)}</b><span>kcal</span></div>
        <div class="ng"><b style="color:var(--prot)">${r1(r.p)}</b><span>Proteína</span></div>
        <div class="ng"><b style="color:var(--carb)">${r.c}</b><span>Carbos</span></div>
        <div class="ng"><b style="color:var(--fat)">${r.g}</b><span>Grasa</span></div>
      </div>
      ${microRow(mvec(r.mi || (window.RMICRO || {})[r.id]))}
      <div class="card"><div class="bold" style="margin-bottom:4px">Ingredientes${r.srv > 1 ? ` <span class="muted small">(para ${r.srv} porciones)</span>` : ''}</div>
        <ul class="ing-list">${r.ing.map((x) => {
          const ok = have.has(canon(x.i));
          return `<li><span>${S.pantry.length ? `<span class="${ok ? 'have' : x.opt ? 'muted' : 'miss'}">${ok ? '✓' : x.opt ? '○' : '✗'}</span> ` : ''}${esc(x.i)}${x.opt ? ' <span class="muted tiny">(opcional)</span>' : ''}</span><span class="muted">${esc(x.q)}</span></li>`;
        }).join('')}</ul>
        <button class="btn secondary" style="margin-top:12px" data-action="add-missing" data-id="${esc(r.id)}">🛒 ${S.pantry.length ? 'Agregar lo que me falta a la lista' : 'Agregar ingredientes a la lista de compras'}</button></div>
      ${r.steps.length ? `<div class="card"><div class="bold" style="margin-bottom:8px">Preparación</div>
        <ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></div>` : ''}
      <div class="field"><label>Porciones que comerás</label>
        <div class="chips" id="srvChips"></div></div>
      <div class="field"><label>Registrar en</label>
        <div class="chips">${MEALS.map((m) => `<button class="chip ${m.id === rs.meal ? 'on' : ''}" data-action="rs-meal" data-meal="${m.id}">${m.e} ${m.n}</button>`).join('')}</div></div>
      <div id="strictBox"></div><div class="btn-row" id="psBtns"></div>`);
    updateRecipe();
  }
  const recipeN = () => ({ k: rs.r.k * rs.srv, p: rs.r.p * rs.srv, c: rs.r.c * rs.srv, g: rs.r.g * rs.srv });
  function updateRecipe() {
    $('#srvChips').innerHTML = [0.5, 1, 1.5, 2].map((v) => `<button class="chip ${rs.srv === v ? 'on' : ''}" data-action="rs-srv" data-v="${v}">${v === 0.5 ? '½' : v === 1.5 ? '1½' : v}</button>`).join('');
    const n = recipeN();
    const { viol } = check(n);
    // Si no cabe, sugerir media porción
    const halfFits = rs.srv > 0.5 && !check({ k: rs.r.k / 2, p: 0, c: rs.r.c / 2, g: rs.r.g / 2 }).viol.length;
    renderStrict(viol, 'confirm-recipe', halfFits ? () => 0.5 : null, 'porción');
    const useMax = $('#psBtns [data-action="use-max"]');
    if (useMax) { useMax.dataset.action = 'rs-srv'; useMax.textContent = 'Comer solo ½ porción'; }
    const btn = $('#psBtns .btn:not([disabled]):not([data-action="rs-srv"])');
    if (btn) btn.textContent = `${btn.classList.contains('danger') ? 'Registrar de todas formas' : 'Registrar'} · ${fmt(n.k)} kcal`;
  }
  function confirmRecipe() {
    const n = recipeN();
    if (check(n).viol.length && S.settings.strict === 'estricto') return toast('🔒 Bloqueado por modo estricto');
    ui.date = todayKey();
    addEntry({ rid: rs.r.id, n: rs.r.n, e: rs.r.e, srv: rs.srv, meal: rs.meal, ...n });
    ui.tab = 'hoy'; render();
  }

  // ===== AJUSTES / PERFIL =====
  function renderAjustes() {
    const p = S.profile, g = G();
    const ini = p?.name ? p.name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase() : 'SRM';
    const goalTxt = p ? { bajar: `Bajar ${p.rate === 250 ? '¼' : p.rate === 500 ? '½' : '¾'} kg/semana`, mantener: 'Mantener peso', subir: 'Ganar masa' }[p.goal] : 'Sin perfil';
    return `
      <div class="card">
        <div class="profile-head">
          <div class="avatar">${esc(ini)}</div>
          <div class="grow"><div class="bold" style="font-size:18px">${esc(p?.name || 'Tu perfil')}</div>
            <div class="muted small">${p ? `${p.weight} kg · ${p.height} cm · ${p.age} años` : 'Configura tus datos'}</div>
            <div class="small" style="color:var(--brand);font-weight:600">${goalTxt}</div></div>
          <button class="chip on" data-action="edit-profile">Editar</button>
        </div>
      </div>

      <div class="section-title">Metas diarias ${S.customGoals ? '(personalizadas)' : ''}</div>
      <div class="card">
        <div class="grid2" style="grid-template-columns:repeat(4,1fr);gap:8px">
          <div class="ng"><b>${fmt(g.k)}</b><span>kcal</span></div>
          <div class="ng"><b style="color:var(--prot)">${g.p}</b><span>Prot. mín</span></div>
          <div class="ng"><b style="color:var(--carb)">${g.c}</b><span>Carb. máx</span></div>
          <div class="ng"><b style="color:var(--fat)">${g.g}</b><span>Grasa máx</span></div>
        </div>
        <div class="tiny muted" style="margin:10px 0 0">Además: fibra mín. ${microGoals().fi} g · saturada máx. ${microGoals().sa} g · sodio máx. ${fmt(microGoals().na)} mg · azúcar máx. ${microGoals().az} g</div>
        <button class="btn secondary" style="margin-top:12px" data-action="edit-goals">Ajustar metas manualmente</button>
      </div>

      ${S.profile ? `<div class="section-title">Tus calorías</div>${energyHTML()}` : ''}

      <div class="section-title">Modo de control</div>
      ${Object.entries(STRICT).map(([id, m]) => `
        <button class="strict-opt ${S.settings.strict === id ? 'on' : ''}" data-action="set-strict" data-v="${id}">
          <div class="so-e">${m.e}</div><div><div class="bold">${m.n}</div><div class="muted small">${m.d}</div></div>
        </button>`).join('')}

      <div class="section-title">Apariencia</div>
      <div class="seg">
        ${[['auto', 'Automático'], ['light', '☀️ Claro'], ['dark', '🌙 Oscuro']].map(([v, n]) => `<button data-action="set-theme" data-v="${v}" class="${S.settings.theme === v ? 'on' : ''}">${n}</button>`).join('')}
      </div>

      <div class="section-title">Agua</div>
      <div class="card"><div class="set-row"><span>Meta de vasos al día</span>
        <div class="stepper"><button data-action="water-goal" data-d="-1">−</button><b style="min-width:26px;text-align:center">${S.settings.water}</b><button data-action="water-goal" data-d="1">+</button></div></div></div>

      <div class="section-title">Tus datos</div>
      <div class="card">
        <p class="muted small" style="margin-top:0">Todo se guarda solo en tu iPhone. Haz una copia de seguridad de vez en cuando.</p>
        <div class="btn-row">
          <button class="btn secondary" data-action="export">⬇️ Exportar copia de seguridad</button>
          <label class="btn secondary">⬆️ Importar copia<input type="file" id="importFile" accept="application/json,.json" hidden/></label>
          <button class="btn danger" data-action="reset">Borrar todos los datos</button>
        </div>
      </div>

      <div class="section-title">Instalar en el iPhone</div>
      <div class="card small" style="line-height:1.6">
        1. Abre esta página en <b>Safari</b>.<br>
        2. Toca el botón <b>Compartir</b> (cuadro con flecha ↑).<br>
        3. Elige <b>“Agregar a pantalla de inicio”</b>.<br>
        4. Ábrela desde el ícono <b>SRM Nutri</b>: funciona como app y sin internet.
      </div>
      <div class="credit">
        <img class="logo-light" src="icons/srm_icono_claro.svg" alt="SRM"/><img class="logo-dark" src="icons/srm_icono_dorado.svg" alt="SRM"/>
        <div><b>SRM Nutri</b><br>Creada por <b>Sebastián Rojas Matus</b><br>© ${new Date().getFullYear()} · Todos los derechos reservados</div>
      </div>
      <p class="center muted tiny">Parte de los productos de marcas vienen de <b>Open Food Facts</b> (openfoodfacts.org, licencia ODbL), aportados por la comunidad, y de las tablas nutricionales publicadas por los fabricantes en supermercados.<br>Los valores nutricionales son aproximados.<br>Consulta a un profesional de salud para un plan personalizado.</p>`;
  }

  // ----- Perfil / bienvenida -----
  const pf = {};
  function openProfile(first = false) {
    Object.assign(pf, S.profile || { name: '', sex: 'm', age: 25, height: 170, weight: 70, activity: 1.375, goal: 'bajar', rate: 500 });
    openSheet(`${first ? `<div class="welcome"><img class="logo-light" src="icons/srm_logo_claro.svg" alt="SRM"/><img class="logo-dark" src="icons/srm_logo_dorado.svg" alt="SRM"/><h2>Bienvenido a SRM Nutri</h2>
        <p class="muted small" style="margin:0 0 4px">Cuéntame de ti para calcular tu límite diario exacto.</p>
        <p class="muted tiny" style="margin:0 0 16px">Creada por Sebastián Rojas Matus</p></div>` : sheetTitle('Tu perfil')}
      <div class="field"><label>Nombre</label><input class="input" data-pf="name" value="${esc(pf.name)}" placeholder="Tu nombre"/></div>
      <div class="field"><label>Sexo</label><div class="seg" style="margin:0">
        <button data-action="pf-set" data-k="sex" data-v="m" class="${pf.sex === 'm' ? 'on' : ''}">Hombre</button>
        <button data-action="pf-set" data-k="sex" data-v="f" class="${pf.sex === 'f' ? 'on' : ''}">Mujer</button></div></div>
      <div class="grid3">
        <div class="field"><label>Edad</label><input class="input" type="number" inputmode="numeric" data-pf="age" value="${pf.age}"/></div>
        <div class="field"><label>Estatura cm</label><input class="input" type="number" inputmode="numeric" data-pf="height" value="${pf.height}"/></div>
        <div class="field"><label>Peso kg</label><input class="input" type="number" inputmode="decimal" data-pf="weight" value="${pf.weight}"/></div>
      </div>
      <div class="field"><label>Actividad física</label>
        <select class="select" data-pf="activity">${ACT.map((a) => `<option value="${a.v}" ${pf.activity === a.v ? 'selected' : ''}>${a.n} — ${a.d}</option>`).join('')}</select></div>
      <div class="field"><label>Objetivo</label><div class="seg" style="margin:0">
        ${[['bajar', 'Bajar peso'], ['mantener', 'Mantener'], ['subir', 'Ganar masa']].map(([v, n]) => `<button data-action="pf-set" data-k="goal" data-v="${v}" class="${pf.goal === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="field" id="rateField" style="${pf.goal === 'bajar' ? '' : 'display:none'}"><label>Ritmo</label><div class="seg" style="margin:0">
        ${[[250, '¼ kg/sem'], [500, '½ kg/sem'], [750, '¾ kg/sem']].map(([v, n]) => `<button data-action="pf-set" data-k="rate" data-v="${v}" class="${pf.rate === v ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="result-box" id="pfResult"></div>
      <button class="btn" data-action="save-profile">${first ? 'Empezar' : 'Guardar'}</button>`, first ? () => { if (!S.profile) setTimeout(() => openProfile(true), 300); } : null);
    updateProfilePreview();
  }
  function readProfileInputs() {
    document.querySelectorAll('[data-pf]').forEach((el) => {
      const k = el.dataset.pf;
      pf[k] = k === 'name' ? el.value : parseFloat(el.value) || 0;
    });
  }
  function updateProfilePreview() {
    readProfileInputs();
    const box = $('#pfResult'); if (!box) return;
    if (!(pf.age > 0 && pf.height > 0 && pf.weight > 0)) { box.innerHTML = 'Completa tus datos'; return; }
    const g = calcGoals(pf);
    box.innerHTML = `<div class="small" style="opacity:.9">Tu límite diario</div><b>${fmt(g.k)} kcal</b>
      <div class="small" style="opacity:.9">Proteína ${g.p} g · Carbos ${g.c} g · Grasa ${g.g} g</div>
      ${g.floored ? '<div class="tiny" style="margin-top:6px;opacity:.9">Ajustado al mínimo seguro recomendado.</div>' : ''}`;
    $('#rateField').style.display = pf.goal === 'bajar' ? '' : 'none';
  }
  function saveProfile() {
    readProfileInputs();
    if (!(pf.age >= 12 && pf.age <= 100 && pf.height >= 100 && pf.height <= 250 && pf.weight >= 30 && pf.weight <= 300))
      return toast('Revisa edad, estatura y peso');
    S.profile = { ...pf };
    S.goals = calcGoals(S.profile); S.customGoals = false;
    save(); sheetOnClose = null; closeSheet(); render();
    toast(`Meta: ${fmt(S.goals.k)} kcal al día`);
  }

  function openGoals() {
    const g = G();
    openSheet(`${sheetTitle('Metas manuales')}
      <p class="muted small" style="margin-top:-6px">Si tu nutricionista te dio números exactos, ponlos aquí.</p>
      <div class="grid2">
        <div class="field"><label>Calorías</label><input class="input" id="gk" type="number" inputmode="numeric" value="${g.k}"/></div>
        <div class="field"><label>Proteína mín (g)</label><input class="input" id="gp" type="number" inputmode="numeric" value="${g.p}"/></div>
        <div class="field"><label>Carbos máx (g)</label><input class="input" id="gc" type="number" inputmode="numeric" value="${g.c}"/></div>
        <div class="field"><label>Grasa máx (g)</label><input class="input" id="gg" type="number" inputmode="numeric" value="${g.g}"/></div>
      </div>
      <div class="btn-row"><button class="btn" data-action="save-goals">Guardar metas</button>
      ${S.profile ? '<button class="btn secondary" data-action="reset-goals">Volver a las calculadas</button>' : ''}</div>`);
  }

  // ----- Exportar / importar -----
  async function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const name = `smr-nutri-${todayKey()}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Copia SRM Nutri' }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function importData(file) {
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const d = JSON.parse(rd.result);
        if (!d || typeof d.log !== 'object') throw 0;
        if (!confirm('¿Reemplazar tus datos actuales con esta copia?')) return;
        S = { ...structuredClone(DEFAULT), ...d, settings: { ...DEFAULT.settings, ...(d.settings || {}) } };
        save(); applyTheme(); render(); toast('Copia restaurada');
      } catch { toast('Archivo no válido'); }
    };
    rd.readAsText(file);
  }

  // ===== EJERCICIO =====
  const LEVELS = ['Principiante', 'Intermedio', 'Avanzado'];
  const lvl = () => S.settings.level || 0;
  const routineById = (id) => window.ROUTINES.find((r) => r.id === id);
  function routineSteps(r, L = lvl()) {
    const list = r.ex.map((it) => {
      let x = it.x, v = it.v[L];
      if (!v && it.alt) { x = it.alt; v = it.altv[L]; }
      return { ...window.EXERCISES[x], id: x, v };
    }).filter((e) => e.v > 0);
    const rounds = r.rounds[L], rest = r.rest[L], steps = [];
    for (let k = 0; k < rounds; k++) {
      list.forEach((e, i) => {
        steps.push({ kind: 'ex', ex: e, round: k + 1, rounds });
        const last = k === rounds - 1 && i === list.length - 1;
        if (!last) steps.push({ kind: 'rest', secs: i === list.length - 1 ? rest * 2 : rest });
      });
    }
    return { list, steps, rounds, rest };
  }
  const stepSecs = (s) => s.kind !== 'ex' ? s.secs : s.ex.type === 'time' ? s.ex.v : s.ex.v * 3;
  const routineMin = (r, L = lvl()) => Math.max(1, Math.round(routineSteps(r, L).steps.reduce((a, s) => a + stepSecs(s), 0) / 60));
  const burnKcal = (met, min) => met * (S.profile?.weight || 70) * (min / 60);
  const workoutsOf = (k) => getDay(k).workouts || [];
  const exAmount = (e) => e.type === 'time' ? `${e.v} s` : `x${e.v}`;

  function renderEjercicio() {
    const L = lvl(), today = todayKey();
    const plan = routineById(window.WEEK_PLAN[new Date().getDay()]);
    const doneToday = workoutsOf(today);
    const monday = addDays(today, -((new Date().getDay() + 6) % 7));
    const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    const all = week.flatMap(workoutsOf);
    const wMin = all.reduce((a, w) => a + w.min, 0), wKcal = all.reduce((a, w) => a + w.kcal, 0);
    const pm = routineMin(plan, L);
    return `
      <div class="seg">${LEVELS.map((n, i) => `<button data-action="set-level" data-v="${i}" class="${L === i ? 'on' : ''}">${n}</button>`).join('')}</div>

      <div class="card">
        <div class="tiny muted bold" style="letter-spacing:.6px">HOY TE TOCA</div>
        <div class="row" style="margin-top:10px">
          <div class="recipe-e">${plan.e}</div>
          <div class="grow"><div class="recipe-n">${plan.n}</div>
            <div class="muted small">~${pm} min · ~${fmt(burnKcal(plan.met, pm))} kcal · ${LEVELS[L].toLowerCase()}</div></div>
        </div>
        ${doneToday.length ? `<div class="status-pill st-ok">✅ Hoy ya entrenaste: ${doneToday.map((w) => esc(w.n)).join(', ')}</div>` : ''}
        <div class="btn-row" style="margin-top:14px">
          <button class="btn" data-action="start-routine" data-id="${plan.id}">▶ Empezar ahora</button>
          <button class="btn secondary" data-action="open-routine" data-id="${plan.id}">Ver ejercicios</button>
        </div>
      </div>

      <div class="card">
        <div class="row between"><span class="bold">Esta semana</span><span class="muted small">${all.length} entrenamientos · ${wMin} min · ${fmt(wKcal)} kcal</span></div>
        <div class="week">${week.map((k, i) => {
          const n = workoutsOf(k).length;
          return `<div class="wd ${n ? 'done' : ''} ${k === today ? 'today' : ''}"><span>${'LMXJVSD'[i]}</span><b>${n ? '✓' : parseKey(k).getDate()}</b></div>`;
        }).join('')}</div>
        <p class="muted tiny" style="margin:10px 0 0">Meta recomendada: 3 a 5 días por semana.</p>
      </div>

      <div class="section-title">Rutinas para casa (sin máquinas)</div>
      ${window.ROUTINES.map((r) => {
        const m = routineMin(r, L);
        return `<button class="card recipe" data-action="open-routine" data-id="${r.id}">
          <div class="recipe-e">${r.e}</div>
          <div class="grow"><div class="recipe-n">${r.n}</div>
            <div class="muted small" style="margin-top:2px">${r.desc}</div>
            <div class="tags"><span class="tag">⏱ ~${m} min</span><span class="tag">🔥 ~${fmt(burnKcal(r.met, m))} kcal</span><span class="tag">${routineSteps(r, L).list.length} ejercicios</span>
            ${r.id === plan.id ? '<span class="tag ok">Hoy</span>' : ''}</div>
          </div></button>`;
      }).join('')}

      <div class="alert" style="background:var(--card);border:1px solid var(--line);font-size:13px">
        🔒 <b style="display:inline">Modo estricto:</b> las calorías que quemas <u>no</u> se suman a tu meta de comida. El ejercicio es un extra para bajar más rápido, no un permiso para comer más.
      </div>
      <p class="center muted tiny">Calienta 2–3 minutos antes. Si tienes alguna lesión o condición médica, consulta antes de entrenar. Detente si sientes dolor, mareo o falta de aire.</p>`;
  }

  function openRoutine(id) {
    const r = routineById(id), L = lvl(), { list, rounds, rest } = routineSteps(r, L), m = routineMin(r, L);
    openSheet(`${sheetTitle(`${r.e} ${r.n}`)}
      <p class="muted small" style="margin-top:-6px">${r.desc}</p>
      <div class="seg">${LEVELS.map((n, i) => `<button data-action="routine-level" data-id="${r.id}" data-v="${i}" class="${L === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="nutri-grid">
        <div class="ng"><b>${rounds}</b><span>vueltas</span></div>
        <div class="ng"><b>${rest}s</b><span>descanso</span></div>
        <div class="ng"><b>~${m}</b><span>minutos</span></div>
        <div class="ng"><b>~${fmt(burnKcal(r.met, m))}</b><span>kcal</span></div>
      </div>
      <div class="list" style="margin-bottom:14px">${list.map((e) => `
        <details class="exd"><summary class="li">
          <div class="li-e">${e.e}</div>
          <div class="grow"><div class="li-n">${e.n}</div><div class="li-d">${e.m}</div></div>
          <div class="li-k">${exAmount(e)}</div></summary>
          <div class="exd-body"><div class="exd-demo">${window.demoSVG(e.id)}</div><p>${e.how}</p>${e.easy ? `<p class="muted"><b>Más fácil:</b> ${e.easy}</p>` : ''}</div>
        </details>`).join('')}</div>
      <p class="muted tiny" style="margin:-4px 4px 12px">Toca un ejercicio para ver cómo se hace. Haz las ${rounds} vueltas completas; entre vueltas el descanso es el doble.</p>
      <button class="btn" data-action="start-routine" data-id="${r.id}">▶ Empezar rutina</button>`);
  }

  // ----- Entrenador guiado -----
  const wo = { r: null, steps: [], i: 0, left: 0, timer: null, paused: false, start: 0, pausedAt: 0, pausedMs: 0, sound: true, ac: null, lock: null };
  function beep(freq = 880, dur = 0.12) {
    if (!wo.sound) return;
    try {
      wo.ac = wo.ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = wo.ac.createOscillator(), g = wo.ac.createGain();
      o.frequency.value = freq; o.connect(g); g.connect(wo.ac.destination);
      g.gain.setValueAtTime(0.25, wo.ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, wo.ac.currentTime + dur);
      o.start(); o.stop(wo.ac.currentTime + dur);
    } catch {}
  }
  function say(t) {
    if (!wo.sound || !window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'es-ES'; u.rate = 1.05; speechSynthesis.speak(u); } catch {}
  }
  async function startRoutine(id) {
    const r = routineById(id);
    closeSheet();
    wo.r = r; wo.steps = [{ kind: 'ready', secs: 5 }, ...routineSteps(r).steps];
    wo.i = 0; wo.paused = false; wo.start = Date.now(); wo.pausedMs = 0;
    beep(660, 0.05); // desbloquea el audio en iPhone (requiere un toque)
    try { wo.lock = await navigator.wakeLock?.request('screen'); } catch {}
    let el = $('#player');
    if (!el) { el = document.createElement('section'); el.id = 'player'; el.className = 'player'; document.body.appendChild(el); }
    el.style.display = '';
    goStep(0);
  }
  function goStep(i) {
    clearInterval(wo.timer);
    if (i >= wo.steps.length) return finishWorkout(true);
    wo.i = Math.max(0, i);
    const s = wo.steps[wo.i];
    wo.left = s.kind === 'ex' && s.ex.type === 'reps' ? null : stepSecs(s);
    if (s.kind === 'ready') say(`Prepárate. Primero: ${wo.steps[1].ex.n}`);
    else if (s.kind === 'rest') { const nx = wo.steps[wo.i + 1]; say(`Descansa ${s.secs} segundos.${nx ? ' Después: ' + nx.ex.n : ''}`); }
    else { beep(990, 0.18); say(`${s.ex.n}. ${s.ex.type === 'time' ? s.ex.v + ' segundos' : s.ex.v + ' repeticiones'}`); }
    renderPlayer();
    if (wo.left !== null) wo.timer = setInterval(tick, 1000);
  }
  function tick() {
    if (wo.paused) return;
    wo.left--;
    if (wo.left > 0 && wo.left <= 3) beep(880, 0.1);
    if (wo.left <= 0) { beep(1320, 0.25); goStep(wo.i + 1); return; }
    const t = $('#plTime'); if (t) t.textContent = wo.left;
    const ring = $('#plRing');
    if (ring) { const s = wo.steps[wo.i], C = 2 * Math.PI * 88; ring.style.strokeDashoffset = C * (1 - wo.left / stepSecs(s)); }
  }
  function renderPlayer() {
    const s = wo.steps[wo.i], el = $('#player');
    const prog = (wo.i / wo.steps.length) * 100;
    const nextEx = wo.steps.slice(wo.i + 1).find((x) => x.kind === 'ex');
    const C = 2 * Math.PI * 88;
    const timer = (secs, color) => `<div class="pl-ring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="track"/>
      <circle id="plRing" cx="100" cy="100" r="88" class="prog" stroke="${color}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - wo.left / secs)}"/></svg>
      <div class="pl-ring-txt"><b id="plTime">${wo.left}</b><span>segundos</span></div></div>`;
    let main;
    if (s.kind === 'ready') {
      main = `<div class="pl-label">PREPÁRATE</div><div class="pl-demo sm">${window.demoSVG(wo.steps[1].ex.id)}</div><div class="pl-name">${wo.steps[1].ex.n}</div>${timer(s.secs, 'var(--warn)')}`;
    } else if (s.kind === 'rest') {
      main = `<div class="pl-label">DESCANSO</div><div class="pl-emoji">😮‍💨</div>${timer(s.secs, 'var(--ok)')}
        ${nextEx ? `<div class="pl-next">Siguiente: <b>${nextEx.ex.e} ${nextEx.ex.n}</b> · ${exAmount(nextEx.ex)}</div>` : ''}`;
    } else {
      const e = s.ex;
      main = `<div class="pl-label">VUELTA ${s.round} DE ${s.rounds}</div>
        <div class="pl-demo">${window.demoSVG(e.id)}</div><div class="pl-name">${e.n}</div><div class="muted small">${e.m}</div>
        ${e.type === 'time' ? timer(e.v, 'var(--brand)') : `<div class="pl-reps"><b>${e.v}</b><span>repeticiones</span></div>`}
        <p class="pl-how">${e.how}</p>
        ${e.easy ? `<p class="pl-how"><b>Más fácil:</b> ${e.easy}</p>` : ''}`;
    }
    const isReps = s.kind === 'ex' && s.ex.type === 'reps';
    el.innerHTML = `
      <div class="pl-top">
        <button class="close-x" data-action="quit-workout" aria-label="Terminar">✕</button>
        <div class="pl-prog"><i style="width:${prog}%"></i></div>
        <button class="close-x" data-action="toggle-sound" aria-label="Sonido">${wo.sound ? '🔊' : '🔇'}</button>
      </div>
      <div class="pl-main">${main}</div>
      <div class="pl-ctrl">
        <button data-action="wo-prev" aria-label="Anterior">⏮</button>
        ${isReps ? `<button class="main" data-action="wo-next" aria-label="Listo">✓</button>`
          : `<button class="main" data-action="wo-pause" aria-label="Pausa">${wo.paused ? '▶' : '⏸'}</button>`}
        <button data-action="wo-next" aria-label="Saltar">⏭</button>
      </div>
      <div class="center muted tiny" style="margin-top:10px">${isReps ? 'Toca ✓ cuando termines las repeticiones' : s.kind === 'rest' ? 'Toca ⏭ para saltar el descanso' : ''}</div>`;
  }
  function closePlayer() {
    clearInterval(wo.timer);
    try { speechSynthesis.cancel(); } catch {}
    try { wo.lock?.release(); } catch {}
    const el = $('#player'); if (el) el.style.display = 'none';
  }
  function finishWorkout(completed) {
    clearInterval(wo.timer);
    const elapsed = (Date.now() - wo.start - wo.pausedMs - (wo.paused ? Date.now() - wo.pausedAt : 0)) / 60000;
    const min = Math.max(1, Math.round(elapsed));
    const kcal = Math.round(burnKcal(wo.r.met, min));
    const day = ensureDay(todayKey());
    day.workouts = day.workouts || [];
    day.workouts.push({ id: uid(), rid: wo.r.id, n: wo.r.n + (completed ? '' : ' (parcial)'), e: wo.r.e, min, kcal, t: Date.now() });
    save();
    if (completed) { beep(1046, 0.2); setTimeout(() => beep(1318, 0.3), 220); say('¡Rutina completada! Excelente trabajo.'); }
    try { wo.lock?.release(); } catch {}
    $('#player').innerHTML = `<div class="pl-main">
        <div class="pl-emoji">${completed ? '🏆' : '👍'}</div>
        <div class="pl-name">${completed ? '¡Rutina completada!' : 'Entrenamiento guardado'}</div>
        <div class="nutri-grid" style="width:100%;max-width:360px;grid-template-columns:repeat(2,1fr)">
          <div class="ng"><b>${min}</b><span>minutos</span></div><div class="ng"><b>${kcal}</b><span>kcal quemadas</span></div></div>
        <p class="pl-how">Racha: ${workoutStreak()} ${workoutStreak() === 1 ? 'día' : 'días'} entrenando. Recuerda tomar agua 💧<br>Estas calorías no se suman a tu meta de comida.</p>
      </div>
      <button class="btn" data-action="close-player">Listo</button>`;
  }
  function workoutStreak() {
    let k = todayKey(), n = 0;
    if (!workoutsOf(k).length) k = addDays(k, -1);
    while (workoutsOf(k).length) { n++; k = addDays(k, -1); }
    return n;
  }

  // ---------- Eventos ----------
  const actions = {
    'close-sheet': closeSheet,
    'cycle-theme': () => {
      const order = ['auto', 'light', 'dark'];
      S.settings.theme = order[(order.indexOf(S.settings.theme) + 1) % 3];
      save(); applyTheme(); if (ui.tab === 'ajustes') render();
      toast({ auto: 'Tema automático', light: 'Modo claro', dark: 'Modo oscuro' }[S.settings.theme]);
    },
    'day-prev': () => { ui.date = addDays(ui.date, -1); render(); },
    'day-next': () => { if (ui.date < todayKey()) { ui.date = addDays(ui.date, 1); render(); } },
    'water': (el) => {
      const d = ensureDay(ui.date), n = +el.dataset.n;
      d.water = d.water === n ? n - 1 : n; save(); render();
    },
    'open-add': (el) => openAdd(el.dataset.meal),
    'add-meal': (el) => { addState.meal = el.dataset.meal; el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el)); },
    'food-tab': (el) => {
      addState.tab = el.dataset.t; addState.q = ''; $('#foodSearch').value = '';
      $('#foodTabs').querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b === el));
      $('#foodList').innerHTML = foodListHTML();
    },
    'food-brand': (el) => { addState.brand = el.dataset.b; $('#foodList').innerHTML = foodListHTML(); },
    'pick-food': (el) => openFood(foodById(el.dataset.id), { meal: addState.meal }),
    'unit': (el) => {
      const g = psGrams(); ps.unit = el.dataset.u;
      ps.qty = ps.unit === 'g' ? r0(g) : r1(g / ps.food.por);
      $('#qty').value = ps.qty;
      $('#unitSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      updatePortion();
    },
    'step': (el) => {
      const d = +el.dataset.d, inc = ps.unit === 'por' ? 0.5 : 10;
      ps.qty = Math.max(0, r1((parseFloat(ps.qty) || 0) + d * inc)); $('#qty').value = ps.qty; updatePortion();
    },
    'set-qty': (el) => { ps.qty = +el.dataset.v; $('#qty').value = ps.qty; updatePortion(); },
    'use-max': (el) => {
      ps.unit = 'g'; ps.qty = +el.dataset.v; $('#qty').value = ps.qty;
      $('#unitSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.u === 'g'));
      updatePortion();
    },
    'ps-meal': (el) => { ps.meal = el.dataset.meal; el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el)); },
    'confirm-food': confirmFood,
    'quick-add': openQuick,
    'confirm-quick': confirmQuick,
    'new-food': openNewFood,
    'save-food': saveFood,
    'edit-entry': (el) => {
      const e = getDay(ui.date).entries.find((x) => x.id === el.dataset.id);
      if (!e) return;
      const f = e.fid && foodById(e.fid);
      if (f) openFood(f, { editId: e.id, grams: e.grams, meal: e.meal });
      else openSheet(`${sheetTitle(esc(e.e || '') + ' ' + esc(e.n))}
        <div class="nutri-grid"><div class="ng"><b>${fmt(e.k)}</b><span>kcal</span></div><div class="ng"><b>${r1(e.p)}</b><span>Proteína</span></div>
        <div class="ng"><b>${r1(e.c)}</b><span>Carbos</span></div><div class="ng"><b>${r1(e.g)}</b><span>Grasa</span></div></div>
        <button class="btn danger" data-action="del-entry" data-id="${e.id}">Eliminar registro</button>`);
    },
    'del-entry': (el) => {
      const d = getDay(ui.date);
      d.entries = d.entries.filter((e) => e.id !== el.dataset.id);
      save(); if ($('#sheet').classList.contains('open')) closeSheet(); render(); toast('Registro eliminado');
    },
    'hist-range': (el) => { ui.histRange = +el.dataset.n; render(); },
    'goto-tab': (el) => { ui.tab = el.dataset.t; render(); window.scrollTo(0, 0); },
    'del-workout': (el) => {
      if (!confirm('¿Eliminar este entrenamiento?')) return;
      const d = getDay(ui.date); d.workouts = (d.workouts || []).filter((w) => w.id !== el.dataset.id); save(); render();
    },
    'set-level': (el) => { S.settings.level = +el.dataset.v; save(); render(); },
    'routine-level': (el) => { S.settings.level = +el.dataset.v; save(); openRoutine(el.dataset.id); render(); },
    'open-routine': (el) => openRoutine(el.dataset.id),
    'start-routine': (el) => startRoutine(el.dataset.id),
    'wo-next': () => goStep(wo.i + 1),
    'wo-prev': () => goStep(wo.i - 1),
    'wo-pause': () => {
      wo.paused = !wo.paused;
      if (wo.paused) { wo.pausedAt = Date.now(); try { speechSynthesis.cancel(); } catch {} } else wo.pausedMs += Date.now() - wo.pausedAt;
      renderPlayer();
    },
    'toggle-sound': () => { wo.sound = !wo.sound; if (!wo.sound) { try { speechSynthesis.cancel(); } catch {} } renderPlayer(); },
    'quit-workout': () => {
      const mins = (Date.now() - wo.start - wo.pausedMs) / 60000;
      if (mins >= 2) {
        if (confirm('¿Terminar ahora? Se guardará lo que alcanzaste a hacer.')) finishWorkout(false);
      } else if (confirm('¿Salir del entrenamiento? No se guarda porque duró menos de 2 minutos.')) { closePlayer(); render(); }
    },
    'close-player': () => { closePlayer(); ui.tab = 'ejercicio'; render(); },
    'goto-day': (el) => { if ($('#sheet').classList.contains('open')) closeSheet(); ui.date = el.dataset.k; ui.tab = 'hoy'; render(); window.scrollTo(0, 0); },
    'open-week': (el) => openWeek(el.dataset.k),
    'open-energy': openEnergy,
    'edit-pantry': openPantry,
    'toggle-pantry': (el) => {
      togglePantry(el.dataset.i);
      if (el.textContent.includes('✕')) { el.remove(); return; }
      el.classList.toggle('on');
    },
    'add-pantry': () => {
      const v = $('#pantryNew').value.trim().toLowerCase();
      if (!v) return;
      if (!pantrySel().has(norm(v))) { S.pantry.push(v); save(); }
      openPantry();
    },
    'clear-pantry': () => { S.pantry = []; save(); openPantry(); },
    'rec-view': (el) => { ui.recView = el.dataset.v; render(); },
    'rec-cat': (el) => { ui.recCat = el.dataset.v; render(); },
    'rec-max': (el) => { ui.recMax = +el.dataset.v; render(); },
    'fav-recipe': (el) => {
      const id = el.dataset.id; S.favRecipes = S.favRecipes || [];
      const i = S.favRecipes.indexOf(id);
      if (i >= 0) S.favRecipes.splice(i, 1); else S.favRecipes.push(id);
      save(); el.classList.toggle('on', i < 0); el.textContent = i < 0 ? '❤️ En favoritas' : '🤍 Agregar a favoritas';
      toast(i < 0 ? 'Agregada a favoritas ❤️' : 'Quitada de favoritas');
    },
    'add-missing': (el) => {
      const r = allRecipes().find((x) => x.id === el.dataset.id); if (!r) return;
      const have = haveSet();
      const need = r.ing.filter((x) => !x.opt && !(S.pantry.length && have.has(canon(x.i)))).map((x) => x.i);
      const n = addToShopping(need);
      toast(n ? `🛒 ${n} ${n === 1 ? 'ingrediente agregado' : 'ingredientes agregados'} a la lista` : 'Ya tienes todo o ya estaba en la lista ✓');
    },
    'open-shop': openShopping,
    'shop-toggle': (el) => { const it = S.shopping[+el.dataset.i]; it.done = !it.done; save(); openShopping(); },
    'shop-del': (el) => { S.shopping.splice(+el.dataset.i, 1); save(); openShopping(); },
    'shop-add': () => { const v = $('#shopNew').value.trim(); if (v) { addToShopping([v]); openShopping(); } },
    'shop-clear-done': () => { S.shopping = S.shopping.filter((x) => !x.done); save(); openShopping(); },
    'shop-to-pantry': () => {
      const done = S.shopping.filter((x) => x.done);
      for (const x of done) if (!pantrySel().has(norm(x.i))) S.pantry.push(x.i);
      S.shopping = S.shopping.filter((x) => !x.done); save(); openShopping();
      toast(`🧺 ${done.length} a tu despensa`);
    },
    'shop-share': shareShopping,
    'new-recipe': () => openRecipeForm(null),
    'edit-recipe': (el) => openRecipeForm(el.dataset.id),
    'rf-cat': (el) => {
      const v = el.dataset.v, i = rf.cats.indexOf(v);
      if (i >= 0) rf.cats.splice(i, 1); else rf.cats.push(v);
      el.classList.toggle('on', i < 0);
    },
    'save-recipe': saveRecipe,
    'rf-add': (el) => {
      const f = foodById(el.dataset.id); if (!f) return;
      rf.items.push({ fid: f.id, gr: f.por || 100 }); rf.q = ''; $('#rfSearch').value = '';
      rfRenderItems(); toast(`＋ ${f.n}`);
    },
    'rf-del': (el) => { rf.items.splice(+el.dataset.i, 1); rfRenderItems(); },
    'rf-find': (el) => {
      const it = rf.items[+el.dataset.i]; rf.items.splice(+el.dataset.i, 1);
      rf.q = it.name; $('#rfSearch').value = it.name; rfRenderItems(); $('#rfSearch').focus();
    },
    'rf-srv': (el) => { rf.srv = Math.min(20, Math.max(1, (rf.srv || 1) + +el.dataset.d)); $('#rfSrv').textContent = rf.srv; rfRenderTotals(); },
    'rf-gen': () => {
      const r = autoSteps();
      if (!r) return toast('Primero agrega ingredientes con la búsqueda');
      const per = rfSum().k / (rf.srv || 1);
      $('#rfSteps').value = r.steps.map((x, i) => `${i + 1}. ${x}`).join(NL) + NL + `${r.steps.length + 1}. ${rf.srv === 1 ? `Rinde 1 porción de ≈ ${fmt(per)} kcal.` : `Rinde ${rf.srv} porciones de ≈ ${fmt(per)} kcal cada una.`}`;
      $('#rfT').value = r.time; toast('✨ Preparación generada, puedes editarla');
    },
    'del-recipe': (el) => {
      if (!confirm('¿Eliminar esta receta?')) return;
      S.customRecipes = (S.customRecipes || []).filter((r) => r.id !== el.dataset.id);
      save(); closeSheet(); render(); toast('Receta eliminada');
    },
    'open-recipe': (el) => openRecipe(el.dataset.id),
    'rs-srv': (el) => { rs.srv = +el.dataset.v || 0.5; updateRecipe(); },
    'rs-meal': (el) => { rs.meal = el.dataset.meal; el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el)); },
    'confirm-recipe': confirmRecipe,
    'edit-profile': () => openProfile(false),
    'pf-set': (el) => {
      const k = el.dataset.k; pf[k] = k === 'rate' ? +el.dataset.v : el.dataset.v;
      el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b === el));
      updateProfilePreview();
    },
    'save-profile': saveProfile,
    'edit-goals': openGoals,
    'save-goals': () => {
      const v = { k: +$('#gk').value, p: +$('#gp').value, c: +$('#gc').value, g: +$('#gg').value };
      if (!(v.k >= 800 && v.p > 0 && v.c > 0 && v.g > 0)) return toast('Valores no válidos (mín. 800 kcal)');
      S.goals = { ...G(), ...v }; S.customGoals = true; save(); closeSheet(); render(); toast('Metas guardadas');
    },
    'reset-goals': () => { S.goals = calcGoals(S.profile); S.customGoals = false; save(); closeSheet(); render(); },
    'set-strict': (el) => { S.settings.strict = el.dataset.v; save(); render(); toast(`Modo ${STRICT[el.dataset.v].n}`); },
    'set-theme': (el) => { S.settings.theme = el.dataset.v; save(); applyTheme(); render(); },
    'water-goal': (el) => { S.settings.water = Math.min(16, Math.max(4, S.settings.water + +el.dataset.d)); save(); render(); },
    'export': exportData,
    'reset': () => {
      if (!confirm('¿Borrar TODOS tus datos? Esto no se puede deshacer.')) return;
      localStorage.removeItem(KEY); S = load(); ui.date = todayKey(); ui.tab = 'hoy'; render(); openProfile(true);
    },
  };

  document.addEventListener('click', (ev) => {
    const tab = ev.target.closest('[data-tab]');
    if (tab) { ui.tab = tab.dataset.tab; if (ui.tab === 'hoy' && !S.log[ui.date]) ui.date = todayKey(); render(); window.scrollTo(0, 0); return; }
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    const fn = actions[el.dataset.action];
    if (fn) { ev.preventDefault(); fn(el); }
  });
  $('#backdrop').addEventListener('click', () => { if (S.profile) closeSheet(); });

  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.id === 'recSearch') { ui.recQ = t.value; $('#recList').innerHTML = recListHTML(); return; }
    if (t.id === 'rfSearch') { rf.q = t.value; rfRenderResults(); return; }
    if (t.dataset.rfi != null) {
      const i = +t.dataset.rfi, it = rf.items[i]; it.gr = Math.max(0, parseFloat(t.value) || 0);
      const f = foodById(it.fid); const el = document.querySelector(`[data-rfk="${i}"]`);
      if (el) el.textContent = `${fmt(f.k * it.gr / 100)} kcal · P ${r0(f.p * it.gr / 100)} g`;
      rfRenderTotals(); return;
    }
    if (t.id === 'foodSearch') { addState.q = t.value; $('#foodList').innerHTML = foodListHTML(); }
    else if (t.id === 'qty') { ps.qty = t.value; updatePortion(); }
    else if (['qK', 'qP', 'qC', 'qG'].includes(t.id)) updateQuick();
    else if (t.dataset.pf) updateProfilePreview();
  });
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.id === 'datePick' && t.value) { ui.date = t.value > todayKey() ? todayKey() : t.value; render(); }
    else if (t.id === 'importFile' && t.files[0]) importData(t.files[0]);
    else if (t.dataset.pf) updateProfilePreview();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && ev.target.id === 'pantryNew') actions['add-pantry']();
    if (ev.key === 'Enter' && ev.target.id === 'shopNew') actions['shop-add']();
    if (ev.key === 'Escape' && S.profile) closeSheet();
  });

  // Gesto: deslizar hacia abajo para cerrar la hoja
  (() => {
    const sh = $('#sheet'); let y0 = null, dy = 0;
    sh.addEventListener('touchstart', (e) => { if ($('#sheetBody').scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
    sh.addEventListener('touchmove', (e) => {
      if (y0 === null) return; dy = e.touches[0].clientY - y0;
      if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; }
    }, { passive: true });
    sh.addEventListener('touchend', () => {
      sh.style.transition = ''; sh.style.transform = '';
      if (y0 !== null && dy > 110 && S.profile) closeSheet();
      y0 = null;
    });
  })();

  // Al volver a la app otro día, saltar a hoy
  let lastDay = todayKey();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && todayKey() !== lastDay) { lastDay = todayKey(); ui.date = lastDay; render(); maybeWeekly(); }
  });

  // ---------- Inicio ----------
  applyTheme();
  render();
  if (!S.profile) openProfile(true); else maybeWeekly();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
