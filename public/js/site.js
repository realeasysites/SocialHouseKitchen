(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const D = window.SHK || { hours: {} };

  // ----- live open / closed (always Saco, ME time) -----
  const nowME = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'long', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map(x => [x.type, x.value]));
    return { day: p.weekday.toLowerCase(), min: (+p.hour % 24) * 60 + +p.minute };
  };
  const mins = t => { const m = String(t).match(/(\d+):(\d+)\s*(AM|PM)/i); if (!m) return null; let h = +m[1] % 12; if (/pm/i.test(m[3])) h += 12; return h * 60 + +m[2]; };
  const fmt = t => String(t).replace(':00', '').replace(/\s*(AM|PM)/i, (_, x) => x.toLowerCase());
  function nextOpen(n, skipToday) {
    const i = DAYS.indexOf(n.day);
    for (let k = skipToday ? 1 : 0; k <= 7; k++) {
      const d = DAYS[(i + k) % 7], h = D.hours[d] || [];
      if (!h.length) continue;
      if (k === 0) { if (n.min < mins(h[0])) return `Opens today at ${fmt(h[0])}`; continue; }
      return `Opens ${k === 1 ? 'tomorrow' : d[0].toUpperCase() + d.slice(1)} at ${fmt(h[0])}`;
    }
    return 'Closed';
  }
  function status() {
    const n = nowME();
    if (D.closed) return ['closed', 'Closed today'];
    const today = D.hours[n.day] || [];
    if (today.length) {
      const o = mins(today[0]), c = mins(today[1]);
      if (n.min >= o && n.min < c) return c - n.min <= 30 ? ['soon', `Open · closes ${fmt(today[1])}`] : ['open', `Open now · till ${fmt(today[1])}`];
      if (n.min < o) return ['closed', nextOpen(n, false)];
    }
    return ['closed', `Closed · ${nextOpen(n, true).replace('Opens', 'opens')}`];
  }
  function paint() {
    const [cls, txt] = status();
    $$('[data-status]').forEach(el => { el.classList.remove('open', 'soon', 'closed'); el.classList.add(cls); el.textContent = txt; });
    const d = nowME().day;
    $$('.week li').forEach(li => li.classList.toggle('today', li.dataset.day === d));
  }
  paint(); setInterval(paint, 60000);

  // ----- mobile nav sheet -----
  let lastFocus = null;
  const close = () => { $$('[data-sheet]').forEach(s => s.hidden = true); document.body.style.overflow = ''; if (lastFocus) lastFocus.focus(); };
  $$('[data-open]').forEach(b => b.addEventListener('click', () => {
    const sh = $(`[data-sheet="${b.dataset.open}"]`); if (!sh) return;
    lastFocus = b; sh.hidden = false; document.body.style.overflow = 'hidden'; $('.sheet-in', sh).focus();
  }));
  $$('[data-sheet]').forEach(sh => {
    sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('[data-close]')) close(); });
    $$('a', sh).forEach(a => a.addEventListener('click', () => setTimeout(close, 50)));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  // ----- letterboard tabs -----
  const board = $('[data-board]');
  if (board) {
    const tabs = $$('[role=tab]', board);
    const pick = t => {
      tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
        const n = tabs[(i + k + tabs.length) % tabs.length]; pick(n); n.focus();
      });
    });
  }

  // ----- menu chips: highlight current section -----
  const chips = $$('.chips a');
  if (chips.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      chips.forEach(c => c.classList.toggle('on', c.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-35% 0px -60% 0px' });
    $$('.mcat').forEach(s => io.observe(s));
  }

  // ----- Facebook page feed (loads when scrolled near) -----
  const fb = $('[data-fb]');
  if (fb) {
    const load = () => {
      const w = Math.min(500, Math.max(280, Math.round(fb.clientWidth)));
      fb.innerHTML = `<iframe title="Social House Kitchen on Facebook" loading="lazy" allow="encrypted-media" src="https://www.facebook.com/plugins/page.php?href=${encodeURIComponent(fb.dataset.fb)}&tabs=timeline&width=${w}&height=520&small_header=true&adapt_container_width=true&hide_cover=false&show_facepile=false"></iframe>`;
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: '400px' });
      io.observe(fb);
    } else load();
  }

  // ----- gentle reveal -----
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const els = $$('.board, .tag-card, .growler-photo, .room-photo, .receipt, .gift, .faq details, .pillars article, .story-photos figure, .mcat');
    els.forEach(el => el.classList.add('rv'));
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
    els.forEach(el => io.observe(el));
  }
})();
