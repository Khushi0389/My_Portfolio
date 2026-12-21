/* One set of 900 dots draws every project. Each shape below places some of the
   dots on a 1000 by 1000 board; the rest sit back on the board's grid. */
{
  const canvas = document.getElementById('dots');
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const N = 900, SIDE = 30, TAU = Math.PI * 2;
  const DIM = 0, PINK = 1, WHITE = 2, RED = 3, INK = 4;
  const COLORS = ['#4b3b42', '#f7c6d3', '#ffffff', '#ff4460', '#141013'];
  const QR = '1fc46e7f,10486a41,1752445d,1749775d,1749e25d,10476f41,1fd5557f,12ce00,1df18bc4,a8b19c9,ac70c27,1f3d99a2,846bdeb,a8611c9,f60593b,5aee90a,9d58b6b,217304d,177b8453,ebddeba,11eeebf0,163117,1fd88b5b,105eef1b,175d6df0,174792b7,175748b9,1051bd92,1fd37183'
    .split(',').map(h => parseInt(h, 16));

  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) / 2;
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };

  const dots = Array.from({ length: N }, (_, i) => {
    const hx = 20 + (i % SIDE) * 960 / (SIDE - 1), hy = 20 + Math.floor(i / SIDE) * 960 / (SIDE - 1);
    return { hx, hy, x: hx, y: hy, s: 5, tx: hx, ty: hy, ts: 5, c: DIM, q: 0, lag: .5 + rnd() };
  });
  const order = dots.map((_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }

  let k = 0;
  /* Place the next dot: centre, size, colour, square or round. */
  const P = (x, y, s, c, square) => {
    if (k >= N) return;
    const d = dots[order[k++]];
    d.tx = x; d.ty = y; d.ts = s; d.c = c; d.q = square ? 1 : 0;
  };
  const line = (x1, y1, x2, y2, n, s, c) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; P(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, s, c); } };
  const circle = (x, y, r, n, s, c, turn = 0) => { for (let i = 0; i < n; i++) { const a = turn + i / n * TAU; P(x + Math.cos(a) * r, y + Math.sin(a) * r, s, c); } };
  const frame = (x, y, w, h, n, s, c) => {
    const per = 2 * (w + h);
    for (let i = 0; i < n; i++) {
      let d = i / n * per;
      if (d < w) P(x + d, y, s, c); else if ((d -= w) < h) P(x + w, y + d, s, c);
      else if ((d -= h) < w) P(x + w - d, y + h, s, c); else P(x, y + h - (d - w), s, c);
    }
  };

  /* Fixed sample data */
  const centres = [[230, 250, 95], [690, 210, 80], [480, 520, 105], [200, 780, 85], [770, 740, 110]];
  const quakes = Array.from({ length: 330 }, (_, i) => {
    if (i >= 290) return [rnd() * 920 + 40, rnd() * 920 + 40, -1];
    const g = i % 5, [x, y, r] = centres[g];
    return [x + gauss() * r * 1.5, y + gauss() * r * 1.5, g];
  });
  const words = Array.from({ length: 18 }, () => { const a = 3 + Math.floor(rnd() * 4); return [a, 9 - a]; });
  const marks = Array.from({ length: 110 }, () => { const v = rnd(); return v < .82 ? PINK : v < .93 ? RED : WHITE; });

  /* Walking, standing and sitting, blended over time */
  const act = t => { const p = (t / 4) % 3, i = Math.floor(p), f = ease((p - i) * 5); const to = [0, 0, 0], prev = [0, 0, 0]; to[i] = 1; prev[(i + 2) % 3] = 1; return to.map((v, j) => prev[j] + (v - prev[j]) * f); };

  const shapes = {
    lead(t) {
      for (let i = 0; i < N; i++) {
        const d = dots[order[i]], r = Math.hypot(d.hx - 500, d.hy - 500), w = Math.sin(r / 70 - t * 2.2);
        P(d.hx, d.hy, 7 + w * 6 + 5, w > .55 ? PINK : w > .1 ? WHITE : DIM);
      }
    },
    http(t) {
      const speed = [.2, .27, .16, .23];
      for (let l = 0; l < 4; l++) {
        const y = 170 + l * 220;
        let busy = 0;
        for (let n = 0; n < 3; n++) {
          const p = (t * speed[l] + n / 3 + l * .13) % 1, x = 10 + p * 980, inside = x > 400 && x < 600;
          if (inside) busy = 1;
          for (let i = 0; i < 15; i++) P(x + (i % 5) * 17 - 34, y + (Math.floor(i / 5) - 1) * 17, inside ? 0 : 13, x < 500 ? WHITE : PINK, 1);
        }
        frame(415, y - 80, 170, 160, 52, 9, PINK);
        for (let i = 0; i < 25; i++) P(456 + (i % 5) * 22, y - 44 + Math.floor(i / 5) * 22, busy ? 10 + 8 * Math.abs(Math.sin(t * 6 + i)) : 6, busy ? RED : DIM, 1);
      }
    },
    move(t) {
      const [walk, stand, sit] = act(t), g = t * 5.2, up = walk + stand;
      const bend = (x, y, a, l) => [x + Math.sin(a) * l, y + Math.cos(a) * l];
      const hx = 500, hy = 330 + sit * 60 + Math.abs(Math.sin(g)) * 8 * walk;
      const chest = [hx, hy - 150];
      for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 38; P(chest[0] + Math.cos(a) * r, chest[1] - 62 + Math.sin(a) * r, 18, WHITE); }
      line(...chest, hx, hy, 20, 26, WHITE);
      for (const s of [1, -1]) {
        const swing = Math.sin(g) * s * walk, thigh = swing * .55 + sit * 1.45 + stand * .06 * s;
        const knee = bend(hx, hy, thigh, 112), shin = thigh * up - Math.max(0, Math.cos(g) * -s) * .8 * walk;
        line(hx, hy, ...knee, 16, 23, s > 0 ? WHITE : PINK);
        line(...knee, ...bend(...knee, shin, 112), 16, 20, s > 0 ? WHITE : PINK);
        const arm = -swing * .6 + sit * .5, elbow = bend(...chest, arm, 78);
        line(...chest, ...elbow, 11, 18, s > 0 ? WHITE : PINK);
        line(...elbow, ...bend(...elbow, arm + .35 * walk + sit * .8, 72), 11, 16, s > 0 ? WHITE : PINK);
      }
      line(330, 575, 670, 575, 30, 6, DIM);
      for (let a = 0; a < 3; a++) for (let i = 0; i < 150; i++) {
        const x = 20 + i * 6.44, when = Math.max(0, t - (150 - i) * .018), m = act(when);
        const y = 690 + a * 110 + (m[0] * (Math.sin(when * 10.4 + a * 1.7) * 34 + Math.sin(when * 23 + a) * 13) + (1 - m[0]) * Math.sin(when * 3 + a) * 5);
        P(x, y, i > 146 ? 13 : 7, i > 146 ? RED : [PINK, WHITE, PINK][a]);
      }
    },
    match(t) {
      const pairs = [[1, 2], [3, 0], [5, 6], [7, 4]], on = (t / 1.3) % 6;
      for (const side of [0, 1]) {
        const x0 = side ? 600 : 50;
        frame(x0 - 25, 120, 400, 760, 90, 7, PINK);
        for (let r = 0; r < 9; r++) {
          const hit = pairs.findIndex(p => p[side] === r), lit = hit >= 0 && on > hit, w = words[r + side * 9];
          for (let i = 0; i < 12; i++) { const second = i >= w[0]; P(x0 + 10 + i * 27 + (second ? 24 : 0), 185 + r * 78, 14, lit && !second ? RED : WHITE, 1); }
        }
      }
      pairs.forEach(([a, b], n) => {
        const go = ease(on - n), y1 = 185 + a * 78, y2 = 185 + b * 78;
        for (let i = 0; i < 34; i++) { const u = i / 33 * go, e = u * u * (3 - 2 * u); P(60 + words[a][0] * 27 + u * (548 - words[a][0] * 27), y1 + (y2 - y1) * e, go ? 7 : 0, RED); }
      });
    },
    cluster(t) {
      const c = t % 9, tone = [PINK, WHITE, RED, WHITE, PINK];
      for (const [x, y, g] of quakes) {
        const d = g < 0 ? 0 : Math.hypot(x - centres[g][0], y - centres[g][1]);
        const got = g >= 0 && c * 70 - 60 > d;
        P(x, y, got ? 14 : 9, got ? tone[g] : DIM);
      }
      centres.forEach(([x, y, r], g) => circle(x, y, r * 1.35 * ease((c - 1.2) / 1.4) + .1, 60, c > 1.2 ? 7 : 0, tone[g], t * .12));
    },
    teach(t) {
      const sweep = (t * 3.2) % 16;
      for (let r = 0; r < 10; r++) {
        const y = 85 + r * 92;
        for (let i = 0; i < 5; i++) P(30 + i * 26, y, i < 3 + r % 3 ? 15 : 0, WHITE, 1);
        for (let c = 0; c < 11; c++) {
          const done = sweep > c, near = Math.abs(sweep - c - .3) < .5;
          P(222 + c * 74, y, done ? (near ? 62 : 50) : 12, done ? marks[r * 11 + c] : DIM, 1);
        }
      }
    },
    snap(t) {
      frame(250, 20, 500, 960, 150, 9, WHITE);
      for (let i = 0; i < 4; i++) { circle(325 + i * 117, 110, 40, 24, 7, i ? PINK : RED, t * (i % 2 ? -.8 : .8)); for (let j = 0; j < 7; j++) P(325 + i * 117 + (j ? Math.cos(j) * 15 : 0), 110 + (j ? Math.sin(j) * 15 : 0), 14, WHITE); }
      for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) {
        const x = 286 + c * 30.6, y = 206 + r * 30.6, sun = Math.hypot(c - 10, r - 4.2) < 2.7;
        const hill = r > 9.4 + 2.3 * Math.sin(c / 2.6 + 1), sea = r > 12 + .8 * Math.sin(c / 1.4 + t * 1.6);
        P(x, y, sun || hill || sea ? 23 : 7 + 3 * Math.sin(t + c * .6 + r), sun ? RED : sea ? WHITE : hill ? PINK : DIM, 1);
      }
      const beat = 1 + .13 * Math.max(0, Math.sin(t * 4)) ** 3;
      for (let i = 0; i < 90; i++) {
        const a = i * 2.4, f = Math.sqrt(i / 90) * 4.6 * beat;
        P(360 + 16 * Math.sin(a) ** 3 * f, 795 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * f, 13, RED);
      }
      for (let r = 0; r < 3; r++) for (let i = 0; i < 11 - r * 2; i++) P(490 + i * 21, 755 + r * 42, 12, r ? PINK : WHITE, 1);
    },
    log(t) {
      frame(120, 40, 760, 920, 170, 9, PINK);
      for (let i = 0; i < 11; i++) circle(120, 110 + i * 78, 17, 8, 6, WHITE);
      const total = 420, wrote = Math.min(total, (t % 11) * 48);
      let px = 210, py = 170;
      for (let i = 0; i < total; i++) {
        const row = Math.floor(i / 60), u = i % 60, gap = (u + row * 3) % 11 > 8;
        const x = 205 + u * 10.3, y = 180 + row * 112 + Math.sin(u * .95 + row) * 17 + Math.sin(u * .37 + row * 2) * 9;
        const on = i < wrote;
        if (on) { px = x; py = y; }
        P(x, y, on && !gap ? 9 : 0, WHITE);
      }
      line(px, py, px + 85, py - 120, 22, 15, RED);
    },
    chat(t) {
      const c = t % 10;
      const say = [[60, 60, 13, 4, 0], [390, 270, 13, 3, 1], [60, 450, 11, 4, 2], [510, 660, 9, 3, 3]];
      say.forEach(([x, y, w, h, n]) => {
        const p = ease((c - n * 1.7) * 2.4), mine = n % 2;
        for (let r = 0; r < h; r++) for (let i = 0; i < w; i++) {
          const corner = (r === 0 || r === h - 1) && (i === 0 || i === w - 1);
          const text = r > 0 && r < h - 1 && i > 0 && i < w - 1 && (i + r * 5) % 6 !== 0;
          P(x + i * 42 * p + (mine ? (1 - p) * w * 42 : 0), y + r * 42, p < .02 ? 0 : corner ? 22 : text ? 14 : 33, text ? (mine ? WHITE : RED) : mine ? RED : PINK, !corner);
        }
      });
      for (let i = 0; i < 3; i++) P(90 + i * 48, 900 - Math.max(0, Math.sin(t * 6 - i * .8)) * 26, 30, WHITE);
      frame(40, 850, 200, 100, 44, 8, PINK);
    },
    qr() {
      const m = 25.5, o = 500 - 14 * m;
      QR.forEach((bits, r) => { for (let c = 0; c < 29; c++) if (bits >> (28 - c) & 1) P(o + c * m, o + r * m, m + .4, INK, 1); });
      frame(18, 18, 964, 964, 120, 8, PINK);
    }
  };

  let W, H, S, ox, oy, name = 'lead', since = 0, panel = 0, last = 0, visible = false, raf = 0;
  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W, H) * .9 / 1000; ox = (W - 1000 * S) / 2; oy = (H - 1000 * S) / 2;
  }
  function draw(now) {
    raf = 0;
    const dt = Math.min(50, now - last || 16) / 16.7; last = now;
    const t = still ? 6.2 : (now - since) / 1000, settle = clamp((now - since) / 1500);
    k = 0; shapes[name](t);
    while (k < N) { const d = dots[order[k++]]; d.tx = d.hx; d.ty = d.hy; d.ts = name === 'qr' ? 0 : 5; d.c = DIM; d.q = 0; }
    panel += ((name === 'qr' ? 1 : 0) - panel) * (still ? 1 : 1 - .88 ** dt);
    ctx.clearRect(0, 0, W, H);
    if (panel > .01) { const e = 840 * S * panel; ctx.fillStyle = COLORS[PINK]; ctx.fillRect(W / 2 - e / 2, H / 2 - e / 2, e, e); }
    const paths = COLORS.map(() => new Path2D());
    for (const d of dots) {
      /* Slow and staggered while a shape forms, then quick enough to follow it. */
      const f = still ? 1 : 1 - (1 - (.05 * d.lag + settle ** 3 * .5)) ** dt;
      d.x += (d.tx - d.x) * f; d.y += (d.ty - d.y) * f; d.s += (d.ts - d.s) * f;
      const s = d.s * S;
      if (s < .3) continue;
      const x = ox + d.x * S, y = oy + d.y * S;
      if (d.q) paths[d.c].rect(x - s / 2, y - s / 2, s, s);
      else { paths[d.c].moveTo(x + s / 2, y); paths[d.c].arc(x, y, s / 2, 0, TAU); }
    }
    paths.forEach((p, i) => { ctx.fillStyle = COLORS[i]; ctx.fill(p); });
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf && W) raf = requestAnimationFrame(draw); };

  /* The project nearest the reading line decides the shape. */
  const steps = [...document.querySelectorAll('.lead,.step')];
  function choose() {
    const small = innerWidth <= 820, y = innerHeight * (small ? .72 : .54);
    let best = steps[0], gap = Infinity;
    for (const s of steps) {
      const r = s.getBoundingClientRect(), g = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
      if (g < gap) { gap = g; best = s; }
    }
    const next = best.dataset.shape || 'lead';
    if (next === name) return;
    name = next; since = performance.now();
    steps.forEach(s => s.classList.toggle('on', s === best));
    wake();
  }
  addEventListener('scroll', choose, { passive: true });
  addEventListener('resize', () => { size(); choose(); wake(); });
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
  size(); choose(); wake();
}
