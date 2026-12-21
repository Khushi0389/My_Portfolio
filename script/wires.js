/* The hero is a small circuit board. Every wire is routed live with a
   shortest-path search that keeps clear of the text, the portrait and the
   wires already placed, the same job a chip-design router does. */
{
  const hero = document.querySelector('.hero');
  const canvas = document.getElementById('wires');
  const ctx = canvas.getContext('2d');
  const portrait = hero.querySelector('.portrait');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#141013', RED = '#e3203f', BLUSH = '#f7c6d3';
  const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const MAX_ADDED = 24;

  let W, H, G, cols, rows, used, wires, ticks, queue, visible = true, raf = 0;

  const at = (x, y) => y * cols + x;
  const free = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows && !used[at(x, y)];
  const cell = v => Math.floor(v / G);
  const mid = c => (c + .5) * G;

  function boxOf(el, pad) {
    const h = hero.getBoundingClientRect(), b = el.getBoundingClientRect();
    return [cell(b.left - h.left - pad), cell(b.top - h.top - pad), cell(b.right - h.left + pad), cell(b.bottom - h.top + pad)];
  }
  function block([x0, y0, x1, y1]) {
    for (let y = Math.max(0, y0); y <= Math.min(rows - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(cols - 1, x1); x++) used[at(x, y)] = 1;
  }

  /* Dijkstra over (cell, direction), so bends can be made expensive. */
  function route(start, isGoal) {
    const cost = new Float64Array(cols * rows * 8).fill(Infinity);
    const from = new Int32Array(cols * rows * 8).fill(-1);
    const heap = [];
    const push = (c, s) => {
      let i = heap.push([c, s]) - 1;
      while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ;) {
          let c = 2 * i + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[i][0] <= heap[c][0]) break;
          [heap[i], heap[c]] = [heap[c], heap[i]]; i = c;
        }
      }
      return top;
    };
    for (let d = 0; d < 8; d++) {
      if (start.dir !== undefined && start.dir !== d) continue;
      const s = at(start.x, start.y) * 8 + d; cost[s] = 0; push(0, s);
    }
    while (heap.length) {
      const [c, s] = pop();
      if (c > cost[s]) continue;
      const d = s & 7, i = s >> 3, x = i % cols, y = (i / cols) | 0;
      if (c && isGoal(x, y)) {
        const cells = [];
        for (let k = s; k >= 0; k = from[k]) cells.push([(k >> 3) % cols, ((k >> 3) / cols) | 0]);
        return cells.reverse();
      }
      for (let turn = -1; turn <= 1; turn++) {
        const nd = (d + turn + 8) & 7, [dx, dy] = DIRS[nd], nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (used[at(nx, ny)] && !isGoal(nx, ny)) continue;
        if (dx && dy && !free(x + dx, y) && !free(x, y + dy)) continue;
        const n = at(nx, ny) * 8 + nd, nc = c + (dx && dy ? 1.414 : 1) + (turn ? 1.6 : 0);
        if (nc < cost[n]) { cost[n] = nc; from[n] = s; push(nc, n); }
      }
    }
    return null;
  }

  function add(cells, extra) {
    const line = new Path2D();
    let len = 0;
    cells.forEach(([x, y], i) => {
      used[at(x, y)] = 2;
      if (!i) return line.moveTo(mid(x), mid(y));
      len += Math.hypot(mid(x) - mid(cells[i - 1][0]), mid(y) - mid(cells[i - 1][1]));
      line.lineTo(mid(x), mid(y));
    });
    const [ex, ey] = cells[cells.length - 1], [sx, sy] = cells[0];
    wires.push({ line, len, cells, extra, born: performance.now(), sx: mid(sx), sy: mid(sy), ex: mid(ex), ey: mid(ey), phase: Math.random() * 6000 });
  }

  function setup() {
    const r = hero.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; G = W < 700 ? 13 : 17;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / G); rows = Math.ceil(H / G);
    used = new Uint8Array(cols * rows); wires = []; ticks = []; queue = [];
    hero.querySelectorAll('[data-block]').forEach(el => block(boxOf(el, 8)));
    const box = boxOf(portrait, 0), [x0, y0, x1, y1] = box;
    block(box);
    const h = hero.getBoundingClientRect(), p = portrait.getBoundingClientRect();
    const L = p.left - h.left, T = p.top - h.top, R = p.right - h.left, B = p.bottom - h.top;

    /* Pins on all four sides of the portrait, each aimed at the nearest edge. */
    const pin = (x, y, dir, edge, tick) => { if (free(x, y)) { queue.push({ x, y, dir, edge }); ticks.push(tick); } };
    for (let y = y0 + 2; y < y1 - 1; y += 3) {
      pin(x1 + 1, y, 0, y < (y0 + y1) / 2 ? 'right' : 'rightlow', [R, mid(y), mid(x1 + 1), mid(y)]);
      pin(x0 - 1, y, 4, 'any', [L, mid(y), mid(x0 - 1), mid(y)]);
    }
    for (let x = x0 + 2; x < x1 - 1; x += 3) {
      pin(x, y0 - 1, 6, 'top', [mid(x), T, mid(x), mid(y0 - 1)]);
      pin(x, y1 + 1, 2, 'bottom', [mid(x), B, mid(x), mid(y1 + 1)]);
    }
    const order = { right: 0, rightlow: 0, top: 1, bottom: 1, any: 2 };
    queue.sort((a, b) => order[a.edge] - order[b.edge]);
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    queue.forEach(q => {
      q.goal = {
        right: [cols - 1, Math.round(q.y - (y1 - q.y) * .1)], rightlow: [cols - 1, Math.min(rows - 2, q.y + 4)],
        top: [Math.round(q.x + (q.x - x0) * .5 - 4), 0], bottom: [Math.round(x0 - 6 + (q.x - x0) * 1.4), rows - 1],
        any: null
      }[q.edge];
      q.pick = rnd();
    });
  }

  function anyPad(q) {
    /* A free cell somewhere left of the portrait, away from everything else. */
    for (let k = 0; k < 60; k++) {
      const x = 1 + Math.floor(((q.pick + k * .377) % 1) * (q.x - 2));
      const y = 1 + Math.floor(((q.pick * 3.1 + k * .619) % 1) * (rows - 3));
      let ok = true;
      for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1; b++) if (!free(x + a, y + b)) { ok = false; break; }
      if (ok && Math.hypot(x - q.x, y - q.y) > 8) return [x, y];
    }
    return null;
  }
  function placeNext() {
    const q = queue.shift();
    if (!q || !free(q.x, q.y)) return;
    const g = q.goal || anyPad(q);
    if (!g) return;
    const cells = route(q, (x, y) => q.goal
      ? (g[0] === cols - 1 ? x === cols - 1 && Math.abs(y - g[1]) < 3 : y === g[1] && Math.abs(x - g[0]) < 4) && !used[at(x, y)]
      : x === g[0] && y === g[1]);
    if (cells) add(cells, false);
  }

  function frame(now) {
    raf = 0;
    if (queue.length) placeNext();
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath();
    for (const [a, b, c, d] of ticks) { ctx.moveTo(a, b); ctx.lineTo(c, d); }
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (const w of wires) {
      const p = still ? 1 : 1 - (1 - Math.min(1, (now - w.born) / (500 + w.len * 1.6))) ** 3;
      ctx.strokeStyle = INK; ctx.fillStyle = BLUSH;
      ctx.setLineDash(p < 1 ? [p * w.len, w.len + 9] : []); ctx.lineDashOffset = 0;
      ctx.stroke(w.line);
      ctx.setLineDash([]);
      if (w.extra) dot(w.sx, w.sy, 5, RED);
      if (p === 1) { if (w.extra) dot(w.ex, w.ey, 3.2, INK); else ring(w.ex, w.ey); }
      if (p === 1 && !still) {
        const t = ((now + w.phase) % 6000) / 6000 * 3;
        if (t < 1) {
          ctx.strokeStyle = RED; ctx.lineWidth = 3;
          ctx.setLineDash([26, w.len + 60]); ctx.lineDashOffset = 26 - t * (w.len + 26);
          ctx.stroke(w.line); ctx.setLineDash([]); ctx.lineWidth = 1.5;
        }
      }
    }
    if ((!still || queue.length) && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const dot = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
  const ring = (x, y) => { ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.stroke(); };
  const wake = () => { if (!raf && visible && queue) raf = requestAnimationFrame(frame); };

  hero.addEventListener('click', e => {
    if (e.target.closest('a,.intro')) return;
    const h = hero.getBoundingClientRect(), x = cell(e.clientX - h.left), y = cell(e.clientY - h.top);
    if (!free(x, y)) return;
    const added = wires.filter(w => w.extra);
    if (added.length >= MAX_ADDED) {
      const old = added[0];
      wires.splice(wires.indexOf(old), 1);
      old.cells.slice(0, -1).forEach(([a, b]) => { used[at(a, b)] = 0; });
    }
    const cells = route({ x, y }, (a, b) => used[at(a, b)] === 2);
    if (cells) add(cells, true);
    wake();
  });

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(hero);
  document.addEventListener('visibilitychange', wake);
  let lastW = 0, timer;
  addEventListener('resize', () => {
    if (innerWidth === lastW) return;
    lastW = innerWidth; clearTimeout(timer);
    timer = setTimeout(() => { setup(); wake(); }, 150);
  });
  const ready = portrait.complete ? Promise.resolve() : new Promise(r => { portrait.onload = portrait.onerror = r; });
  Promise.all([document.fonts.ready, ready]).then(() => { lastW = innerWidth; setup(); wake(); });
}
