/* The column beside the portrait is this site's own source code, written line
   by line. Words show as bars, and turn into readable code near the pointer. */
{
  const canvas = document.getElementById('source');
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#141013', SOFT = '#c98c9d', WHITE = '#ffffff', RED = '#e3203f';
  const KEYWORDS = /^(const|let|for|if|else|return|function|new|of|in|while|continue)$/;
  const ROW = 15, CHAR = 6.1, SPEED = 95;

  let W = 0, H = 0, lines = [], visible = true, raf = 0, begun = 0, mx = -1e4, my = -1e4;

  /* Split a line into words with their column, length and colour. */
  function parse(text) {
    const comment = /^\s*(\/\*|\*|\/\/)/.test(text) || (/^ {3}\S/.test(text) && !/[;{}]/.test(text));
    const parts = [...text.matchAll(/'[^']*'|[\w.$]+|[^\s\w]+/g)].map(m => ({
      at: m.index, text: m[0],
      color: comment ? WHITE : /^['\d]/.test(m[0]) ? RED : KEYWORDS.test(m[0]) ? INK : /^\w/.test(m[0]) ? SOFT : null
    }));
    return { parts, length: text.length };
  }
  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function draw(now) {
    raf = 0;
    if (!lines.length || !W) return;
    begun ||= now;
    const rows = Math.floor(H / ROW);
    /* Start with the column mostly written, then keep typing. */
    const typed = lines.start + (still ? 0 : (now - begun) / 1000 * SPEED);
    const total = lines.total, pos = typed % total;
    let cur = lines.findIndex(l => l.from + l.length + 6 > pos);
    if (cur < 0) cur = lines.length - 1;
    const part = Math.max(0, pos - lines[cur].from);
    const shift = Math.min(1, part / 14);
    ctx.clearRect(0, 0, W, H);
    ctx.font = '500 10.2px ui-monospace,Menlo,Consolas,monospace';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= rows; i++) {
      const l = lines[(cur - i + lines.length) % lines.length];
      const y = H - ROW * (i + shift) + ROW / 2 - 2;
      const near = Math.abs(my - y) < ROW * 2.6 && mx > -20 && mx < W + 20;
      for (const p of l.parts) {
        const x = p.at * CHAR;
        if (i === 0 && p.at > part) break;
        if (x > W) break;
        const n = i === 0 ? Math.min(p.text.length, part - p.at) : p.text.length;
        if (near) { ctx.fillStyle = INK; ctx.fillText(p.text.slice(0, Math.ceil(n)), x, y); }
        else if (p.color) { ctx.fillStyle = p.color; ctx.fillRect(x, y - 3, Math.min(n * CHAR - 2, W - x), 6); }
      }
      if (i === 0 && !still) { ctx.fillStyle = INK; ctx.fillRect(Math.min(W - 2, Math.min(part, l.length) * CHAR + 2), y - 6, 2, 12); }
    }
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(draw);
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(draw); };

  canvas.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); });
  canvas.addEventListener('pointerleave', () => { mx = my = -1e4; wake(); });
  document.addEventListener('visibilitychange', wake);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
  new ResizeObserver(() => { size(); wake(); }).observe(canvas);

  fetch('script/main.js').then(r => r.ok ? r.text() : '').then(text => {
    lines = text.split('\n').filter(l => l.trim()).map(parse);
    let from = 0;
    lines.forEach(l => { l.from = from; from += l.length + 6; });
    lines.total = from;
    lines.start = lines[Math.min(70, lines.length - 1)]?.from || 0;
    wake();
  }).catch(() => {});
}
