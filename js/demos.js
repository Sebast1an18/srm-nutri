// Animaciones de demostración de cada ejercicio (figura que se mueve en loop).
// Cada pose usa ángulos en grados: 0 = hacia abajo, 90 = hacia adelante (derecha), 180 = hacia arriba.
// t: tronco (cadera→cuello) · ua/fa: brazo y antebrazo · th/sh: muslo y pierna · [cerca, lejos]
(() => {
  const P = (t, u1, u2, f1, f2, t1, t2, s1, s2, x = {}) => ({ t, ua: [u1, u2], fa: [f1, f2], th: [t1, t2], sh: [s1, s2], ...x });
  const STAND = P(180, 0, 0, 0, 0, 0, 0, 0, 0);
  const PLANK = P(100, 0, 0, 0, 0, -80, -80, -80, -80);

  // a: punto fijo (foot = pie, hand = mano, hip = cadera) · ax: posición x del punto fijo
  // front: vista de frente · ms: duración de cada movimiento · prop: objeto (chair, wall, bag, door)
  window.DEMOS = {
    sentadilla: { a: 'foot', ax: 110, k: [STAND, P(150, 90, 90, 90, 90, 80, 80, -25, -25)] },
    sumo: { a: 'foot', ax: 110, k: [P(180, 20, 20, 120, 120, 0, 0, 0, 0), P(165, 30, 30, 130, 130, 70, 70, -10, -10)] },
    zancada: { a: 'foot', ax: 130, k: [P(180, 0, 0, 0, 0, 25, -20, 0, -20), P(180, 0, 0, 0, 0, 85, -10, -5, -85)] },
    puente: { a: 'foot', ax: 150, k: [P(270, 90, 90, 90, 90, 135, 135, 20, 20), P(300, 90, 90, 90, 90, 110, 110, 0, 0)] },
    pantorrilla: { a: 'foot', ax: 100, ms: 700, k: [STAND, P(180, 0, 0, 0, 0, 0, 0, 0, 0, { lift: 9 })] },
    pared: { a: 'foot', ax: 115, prop: 'wall', ms: 1400, k: [P(180, 90, 90, 90, 90, 90, 90, 0, 0), P(180, 80, 80, 90, 90, 90, 90, 0, 0)] },
    flexion: { a: 'hand', ax: 150, k: [PLANK, P(94, -60, -60, 30, 30, -86, -86, -86, -86)] },
    flexionrodilla: { a: 'hand', ax: 145, k: [P(110, 0, 0, 0, 0, -55, -55, -110, -110), P(100, -60, -60, 30, 30, -62, -62, -110, -110)] },
    fondos: { a: 'hand', ax: 70, prop: 'chair', k: [P(185, -15, -15, -5, -5, 80, 80, 10, 10), P(178, -75, -75, 15, 15, 70, 70, 20, 20)] },
    superman: { a: 'hip', ax: 100, k: [P(90, 90, 90, 90, 90, -90, -90, -90, -90), P(105, 110, 110, 110, 110, -105, -105, -105, -105)] },
    remosilla: { a: 'foot', ax: 95, prop: 'bag', k: [P(110, 0, 0, 0, 0, 15, 15, -5, -5), P(110, -120, -120, 0, 0, 15, 15, -5, -5)] },
    plancha: { a: 'foot', ax: 40, ms: 1500, k: [P(95, 0, 0, 90, 90, -85, -85, -85, -85), P(97, 0, 0, 90, 90, -83, -83, -83, -83)] },
    planchalateral: { a: 'foot', ax: 40, ms: 1300, k: [P(118, 0, 180, 90, 180, -62, -62, -62, -62), P(124, 0, 180, 90, 180, -56, -56, -56, -56)] },
    crunch: { a: 'hip', ax: 110, k: [P(270, 110, 110, 110, 110, 135, 135, 20, 20), P(238, 100, 100, 100, 100, 135, 135, 20, 20)] },
    bicicleta: { a: 'hip', ax: 100, k: [P(245, 225, 225, 135, 135, 130, 95, 30, 95), P(245, 225, 225, 135, 135, 95, 130, 95, 30)] },
    piernas: { a: 'hip', ax: 100, ms: 1100, k: [P(270, 90, 90, 90, 90, 95, 95, 95, 95), P(270, 90, 90, 90, 90, 180, 180, 180, 180)] },
    birddog: { a: 'hip', ax: 85, ms: 1100, k: [P(90, 0, 0, 0, 0, 0, 0, -90, -90), P(90, 90, 0, 90, 0, 0, -90, -90, -90)] },
    escalador: { a: 'hand', ax: 155, ms: 400, k: [P(100, 0, 0, 0, 0, 40, -80, -60, -80), P(100, 0, 0, 0, 0, -80, 40, -80, -60)] },
    tijera: { a: 'hip', ax: 100, front: 1, ms: 450, k: [P(180, 10, -10, 5, -5, 5, -5, 5, -5), P(180, 150, -150, 165, -165, 20, -20, 20, -20, { lift: 10 })] },
    rodillas: { a: 'hip', ax: 100, ms: 380, k: [P(180, -30, 40, 60, 120, 90, 0, 0, 0, { lift: 4 }), P(180, 40, -30, 120, 60, 0, 90, 0, 0, { lift: 4 })] },
    marcha: { a: 'hip', ax: 100, ms: 600, k: [P(180, -25, 30, 0, 60, 60, 0, 0, 0), P(180, 30, -25, 60, 0, 0, 60, 0, 0)] },
    boxeo: { a: 'hip', ax: 95, ms: 380, k: [P(175, 90, 30, 90, 160, 12, -15, 0, -5), P(175, 30, 90, 160, 90, 12, -15, 0, -5)] },
    burpee: { a: 'hip', ax: 100, ms: 550, k: [P(180, 180, 180, 180, 180, 0, 0, 0, 0, { lift: 14 }), STAND, P(140, 40, 40, 20, 20, 100, 100, -40, -40), PLANK, P(140, 40, 40, 20, 20, 100, 100, -40, -40)] },
    sentadillagolpe: { a: 'foot', ax: 100, ms: 700, k: [P(150, 30, 30, 160, 160, 80, 80, -25, -25), P(180, 90, 30, 90, 160, 0, 0, 0, 0)] },
    pasolateral: { a: 'hip', ax: 90, front: 1, ms: 600, k: [P(180, 60, -60, 140, -140, 30, -30, 5, -5), P(180, 60, -60, 140, -140, 12, -12, -5, 5, { dx: 25 })] },
    gatovaca: { a: 'hip', ax: 80, ms: 1400, k: [P(90, 0, 0, 0, 0, 0, 0, -90, -90, { hd: 120, bow: 7 }), P(92, 0, 0, 0, 0, 0, 0, -90, -90, { hd: 30, bow: -9 })] },
    nino: { a: 'hip', ax: 65, ms: 1600, k: [P(72, 85, 85, 90, 90, 75, 75, -95, -95), P(68, 88, 88, 90, 90, 75, 75, -95, -95)] },
    isquios: { a: 'hip', ax: 60, ms: 1300, k: [P(160, 100, 100, 100, 100, 90, 90, 90, 90), P(118, 95, 95, 95, 95, 90, 90, 90, 90)] },
    cuadriceps: { a: 'hip', ax: 100, ms: 1500, k: [P(180, -12, 90, -12, 90, 2, 0, 196, 0), P(180, -14, 95, -14, 95, 6, 0, 200, 0)] },
    pecho: { a: 'foot', ax: 90, prop: 'door', ms: 1500, k: [P(180, 90, 0, 180, 0, 0, 0, 0, 0), P(186, 90, 0, 180, 0, 0, 0, 0, 0)] },
    cuello: { a: 'hip', ax: 100, front: 1, ms: 1200, k: [P(180, 5, -5, 5, -5, 4, -4, 4, -4, { hd: 160 }), P(180, 5, -5, 5, -5, 4, -4, 4, -4, { hd: 200 })] },
  };

  const L = { t: 50, ua: 26, fa: 24, th: 34, sh: 34, hd: 13 };
  const GROUND = 180;
  const dir = (a) => [Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180)];
  const add = (p, a, len) => { const d = dir(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  function mix(A, B, t) {
    const o = {};
    for (const k of ['t', 'hd', 'bow', 'lift', 'dx']) o[k] = lerp(A[k] ?? (k === 'hd' ? A.t : 0), B[k] ?? (k === 'hd' ? B.t : 0), t);
    for (const k of ['ua', 'fa', 'th', 'sh']) o[k] = [lerp(A[k][0], B[k][0], t), lerp(A[k][1], B[k][1], t)];
    return o;
  }
  function pose(p, d) {
    const hip = [0, 0], neck = add(hip, p.t, L.t), head = add(neck, p.hd ?? p.t, L.hd);
    const el = [add(neck, p.ua[0], L.ua), add(neck, p.ua[1], L.ua)];
    const ha = [add(el[0], p.fa[0], L.fa), add(el[1], p.fa[1], L.fa)];
    const kn = [add(hip, p.th[0], L.th), add(hip, p.th[1], L.th)];
    const ft = [add(kn[0], p.sh[0], L.sh), add(kn[1], p.sh[1], L.sh)];
    const pts = [hip, neck, ...el, ...ha, ...kn, ...ft, [head[0], head[1] + 10]];
    const low = Math.max(...pts.map((q) => q[1]));
    const ref = d.a === 'hand' ? ha[0] : d.a === 'foot' ? ft[0] : hip;
    const ox = (d.ax ?? 100) + (p.dx || 0) - ref[0], oy = GROUND - low - (p.lift || 0);
    const m = (q) => [q[0] + ox, q[1] + oy];
    return { hip: m(hip), neck: m(neck), head: m(head), el: el.map(m), ha: ha.map(m), kn: kn.map(m), ft: ft.map(m), bow: p.bow || 0 };
  }
  const f = (n) => Math.round(n * 10) / 10;
  const seg = (a, b, c) => `<polyline points="${f(a[0])},${f(a[1])} ${f(b[0])},${f(b[1])} ${f(c[0])},${f(c[1])}"/>`;
  function draw(d, s) {
    const far = d.front ? 'demo-limb' : 'demo-limb demo-far';
    const nx = s.neck[0] - s.hip[0], ny = s.neck[1] - s.hip[1], len = Math.hypot(nx, ny) || 1;
    const cx = (s.hip[0] + s.neck[0]) / 2 + (-ny / len) * s.bow, cy = (s.hip[1] + s.neck[1]) / 2 + (nx / len) * s.bow;
    let prop = '';
    if (d.prop === 'chair') prop = `<path class="demo-prop" d="M${f(s.ha[0][0] - 26)} ${f(s.ha[0][1] + 2)}h34M${f(s.ha[0][0] - 22)} ${f(s.ha[0][1] + 2)}V${GROUND}M${f(s.ha[0][0] + 4)} ${f(s.ha[0][1] + 2)}V${GROUND}"/>`;
    if (d.prop === 'wall') prop = `<path class="demo-prop" d="M${f(Math.min(s.hip[0], s.neck[0]) - 7)} 40V${GROUND}"/>`;
    if (d.prop === 'door') prop = `<path class="demo-prop" d="M${f(s.ha[0][0] + 5)} 30V${GROUND}"/>`;
    if (d.prop === 'bag') prop = `<rect class="demo-bag" x="${f(s.ha[0][0] - 8)}" y="${f(s.ha[0][1] - 2)}" width="16" height="18" rx="4"/>`;
    return `<line class="demo-ground" x1="8" y1="${GROUND + 1}" x2="192" y2="${GROUND + 1}"/>${prop}
      <g class="${far}">${seg(s.neck, s.el[1], s.ha[1])}${seg(s.hip, s.kn[1], s.ft[1])}</g>
      <g class="demo-limb"><path d="M${f(s.hip[0])} ${f(s.hip[1])}Q${f(cx)} ${f(cy)} ${f(s.neck[0])} ${f(s.neck[1])}"/>${seg(s.hip, s.kn[0], s.ft[0])}${seg(s.neck, s.el[0], s.ha[0])}</g>
      <circle class="demo-head" cx="${f(s.head[0])}" cy="${f(s.head[1])}" r="10"/>`;
  }
  function frame(d, now) {
    const ms = d.ms || 900, n = d.k.length, i = Math.floor(now / ms) % n;
    let t = (now % ms) / ms;
    t = Math.min(1, Math.max(0, (t - 0.15) / 0.7));
    t = t * t * (3 - 2 * t);
    return draw(d, pose(mix(d.k[i], d.k[(i + 1) % n], t), d));
  }

  // HTML de una demo: <svg class="demo" data-demo="sentadilla">
  window.demoSVG = (id, cls = '') => window.DEMOS[id]
    ? `<svg class="demo ${cls}" data-demo="${id}" viewBox="0 0 200 190" role="img" aria-label="Demostración">${frame(window.DEMOS[id], 0)}</svg>` : '';

  // Anima todas las demos visibles (~30 cuadros por segundo)
  let last = 0;
  function loop(now) {
    requestAnimationFrame(loop);
    if (now - last < 33 || document.hidden) return;
    last = now;
    document.querySelectorAll('svg.demo[data-demo]').forEach((el) => {
      const d = window.DEMOS[el.dataset.demo];
      if (d && el.getBoundingClientRect().bottom > 0) el.innerHTML = frame(d, now);
    });
  }
  requestAnimationFrame(loop);
})();
