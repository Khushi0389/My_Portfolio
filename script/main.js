{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;

  /* Name: letters grow heavier near the pointer, and once on arrival. */
  const letters = $$('h1 i').map((el, i) => ({ el, i, w: still ? 500 : 900, set: 0 }));
  let px = -1e4, py = -1e4, raf = 0;
  function weigh() {
    raf = 0;
    let busy = false;
    const spots = letters.map(l => l.el.getBoundingClientRect());
    letters.forEach((l, i) => {
      const r = spots[i], d = Math.hypot(px - r.left - r.width / 2, (py - r.top - r.height / 2) * .8);
      const to = 420 + 480 * Math.max(0, 1 - d / 330) ** 1.4;
      l.w += (to - l.w) * (.035 + (letters.length - l.i) * .004);
      if (Math.abs(to - l.w) > 1) busy = true;
      if (Math.abs(l.w - l.set) > 1) { l.set = l.w; l.el.style.fontWeight = Math.round(l.w); }
    });
    if (busy) raf = requestAnimationFrame(weigh);
  }
  const kick = () => { if (!raf && !still) raf = requestAnimationFrame(weigh); };
  if (!still) {
    document.fonts.ready.then(kick);
    $('.hero').addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; kick(); } });
    $('.hero').addEventListener('pointerleave', () => { px = py = -1e4; kick(); });
  }

  /* Sections settle into place as they arrive. Text stays readable throughout. */
  if (!still) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('far'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -25% 0px' });
    $$('.work,.skills,.about,.certs,.contact').forEach(s => { s.classList.add('far'); io.observe(s); });
  }

  /* Reading line in the header, current section, and the career line. */
  const links = $$('nav a'), targets = links.map(a => $(a.hash)), path = $('.path'), stops = $$('li', path);
  function onScroll() {
    root.style.setProperty('--read', scrollY / Math.max(1, root.scrollHeight - innerHeight));
    let cur = -1;
    targets.forEach((t, i) => { if (t.getBoundingClientRect().top < innerHeight * .4) cur = i; });
    links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    const line = still ? 1e9 : innerHeight * .72, r = path.getBoundingClientRect();
    path.style.setProperty('--run', Math.max(0, Math.min(1, (line - r.top - 14) / (r.height - 58))));
    stops.forEach(s => s.classList.toggle('lit', s.getBoundingClientRect().top + 14 < line));
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* Skills pinout */
  const names = Object.fromEntries($$('.step').map(s => [s.id, $('h3', s).textContent]));
  const pins = $$('.pins button'), read = $('.read');
  $$('.pins').forEach(ul => $$('li', ul).forEach((li, i) => li.style.setProperty('--n', i)));
  function show(b) {
    pins.forEach(p => p.setAttribute('aria-pressed', p === b));
    $('b', read).textContent = b.textContent;
    const box = $('p', read), used = b.dataset.used;
    box.textContent = '';
    if (used[0] === '=') box.textContent = used.slice(1);
    else used.split(' ').forEach(id => { const a = document.createElement('a'); a.href = '#' + id; a.textContent = names[id]; box.append(a); });
    read.classList.remove('swap'); void read.offsetWidth; read.classList.add('swap');
  }
  let held = false; /* hovering previews a pin until one is clicked */
  pins.forEach(b => {
    b.addEventListener('click', () => { held = true; show(b); });
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !held) show(b); });
  });
  show(pins[0]);

  /* Certificates open in place */
  const viewer = $('#viewer');
  $$('.cert').forEach(a => a.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const img = $('img', viewer), from = $('img', a);
    img.src = from.src; img.alt = from.alt; viewer.showModal();
  }));
  viewer.addEventListener('click', e => { if (e.target.tagName !== 'IMG') viewer.close(); });

  /* Contact form, sent with the same EmailJS service and template as before */
  const form = $('#contact-form'), status = $('.status', form), send = $('button', form);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    send.disabled = true; status.textContent = 'Sending…';
    try {
      await emailjs.sendForm('service_ricwxlt', 'template_o4lmbuo', form, { publicKey: '4vF2vCpRubD31lrYF' });
      form.reset();
      status.textContent = 'Message sent. Thank you, I’ll write back soon.';
    } catch (err) {
      console.error('Message not sent', err);
      status.textContent = 'That didn’t send. Please email me at khushigupta10857@gmail.com instead.';
    }
    send.disabled = false;
  });
}
