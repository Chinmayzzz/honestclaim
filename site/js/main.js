// HonestClaim: progressive enhancements. The page reads and works without JS.

// ---------- Theme switch ----------
// Follows the device's light or dark setting until the visitor taps the switch.
// Their choice is then remembered on this device.
(function () {
  'use strict';

  var root = document.documentElement;
  var device = window.matchMedia('(prefers-color-scheme: dark)');
  var buttons = document.querySelectorAll('[data-theme-toggle]');
  var metas = document.querySelectorAll('meta[name="theme-color"]');
  var KEY = 'hc-theme';

  function saved() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function current() {
    var choice = saved();
    if (choice === 'light' || choice === 'dark') return choice;
    return device.matches ? 'dark' : 'light';
  }
  function show(mode) {
    root.setAttribute('data-theme-mode', mode);
    var label = mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    buttons.forEach(function (b) { b.setAttribute('aria-label', label); });
    if (saved()) {
      var bar = mode === 'dark' ? '#0E0C1D' : '#FAF9FE';
      metas.forEach(function (m) { m.setAttribute('content', bar); });
    }
  }
  function choose(mode) {
    try { localStorage.setItem(KEY, mode); } catch (e) {}
    root.classList.add('theme-fade');
    root.setAttribute('data-theme', mode);
    show(mode);
    setTimeout(function () { root.classList.remove('theme-fade'); }, 400);
  }

  buttons.forEach(function (b) {
    b.addEventListener('click', function () { choose(current() === 'dark' ? 'light' : 'dark'); });
  });
  device.addEventListener('change', function () { if (!saved()) show(current()); });
  show(current());
})();

// ---------- A soft glow that follows the cursor ----------
// Only for a mouse or trackpad; nothing on touch screens or when motion is reduced.
(function () {
  'use strict';
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var g = document.createElement('div'); g.className = 'glow'; g.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(g, document.body.firstChild);
  var x = 0, y = 0, queued = false;
  window.addEventListener('pointermove', function (e) {
    x = e.clientX; y = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; g.style.setProperty('--gx', x + 'px'); g.style.setProperty('--gy', y + 'px'); g.classList.add('is-on'); }); }
  }, { passive: true });
  document.addEventListener('pointerleave', function () { g.classList.remove('is-on'); });
})();

// ---------- Steps: pop up when the section scrolls into view ----------
(function () {
  'use strict';

  var steps = document.querySelector('.steps');
  if (!steps) return;
  var cards = Array.prototype.slice.call(steps.querySelectorAll('.step'));
  var dots = document.querySelectorAll('.steps__hint button');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = window.matchMedia('(max-width: 43.99rem)');

  // Phones: as the row is swiped, the side cards turn away and the middle one
  // faces you. The dots under the row show which step is in view.
  function turnCards() {
    // Phones now show one flat card at a time; only the dots and arrows follow the swipe.
    cards.forEach(function (c) { c.style.removeProperty('--ry'); c.style.removeProperty('--sc'); });
    if (!phone.matches) return;
    var box = steps.getBoundingClientRect();
    var mid = box.left + box.width / 2, best = 0, bestD = Infinity;
    cards.forEach(function (c, i) {
      var r = c.getBoundingClientRect();
      var d = (r.left + r.width / 2 - mid) / box.width;
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
    });
    current = best;
    Array.prototype.forEach.call(dots, function (dot, i) { dot.classList.toggle('on', i === best); dot.setAttribute('aria-current', i === best ? 'step' : 'false'); });
    if (prev) prev.disabled = best === 0;
    if (next) next.disabled = best === cards.length - 1;
  }
  var current = 0;
  var prev = document.querySelector('.steps__arrow[data-dir="-1"]');
  var next = document.querySelector('.steps__arrow[data-dir="1"]');
  function go(i) {
    i = Math.max(0, Math.min(cards.length - 1, i));
    steps.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: calm ? 'auto' : 'smooth' });
  }
  if (prev) prev.addEventListener('click', function () { go(current - 1); });
  if (next) next.addEventListener('click', function () { go(current + 1); });
  Array.prototype.forEach.call(dots, function (dot, i) { dot.addEventListener('click', function () { go(i); }); });
  var queued = false;
  steps.addEventListener('scroll', function () {
    if (!queued) { queued = true; window.requestAnimationFrame(function () { queued = false; turnCards(); }); }
  }, { passive: true });
  window.addEventListener('resize', turnCards);
  turnCards();

  if (!('IntersectionObserver' in window)) { steps.classList.add('is-in', 'is-ready'); return; }

  var seen = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    steps.classList.add('is-in');
    // After the entrance, drop the stagger so hover responds at once.
    setTimeout(function () { steps.classList.add('is-ready'); }, 900);
    turnCards();
    seen.disconnect();
  }, { threshold: 0.3 });
  seen.observe(steps);
})();

// ---------- Reveal: on phones and tablets, blocks fade up as they arrive ----------
(function () {
  'use strict';

  if (!window.matchMedia('(max-width: 59.99rem)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  var items = document.querySelectorAll('.head, .step, .ctable, .cuts, .plan, .prep__card, .qa, .cta');
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-seen'); seen.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  Array.prototype.forEach.call(items, function (el) { el.classList.add('reveal'); seen.observe(el); });
})();

// ---------- FAQ: answers slide open and closed ----------
(function () {
  'use strict';

  if (!Element.prototype.animate) return;

  Array.prototype.forEach.call(document.querySelectorAll('.faq details'), function (item) {
    var summary = item.querySelector('summary');
    var running = null;

    summary.addEventListener('click', function (event) {
      event.preventDefault();
      if (running) running.cancel();

      var from = item.offsetHeight;
      var opening = !item.open;
      if (opening) item.open = true;
      var to = opening ? item.scrollHeight : summary.offsetHeight;

      item.classList.toggle('is-closing', !opening);
      item.style.overflow = 'hidden';
      running = item.animate(
        { height: [from + 'px', to + 'px'] },
        { duration: 300, easing: 'cubic-bezier(.4, 0, .2, 1)' }
      );
      running.onfinish = function () {
        if (!opening) item.open = false;
        item.classList.remove('is-closing');
        item.style.overflow = '';
        running = null;
      };
    });
  });
})();

// ---------- Sticky "Free check" bar on phones ----------
// Appears once the landing area has scrolled away; steps aside when the last
// section's own button (or the footer) is on screen.
(function () {
  'use strict';
  var dock = document.getElementById('dock');
  var hero = document.querySelector('.hero');
  if (!dock || !hero || !('IntersectionObserver' in window)) return;
  var links = dock.querySelectorAll('a');
  var heroIn = true, endIn = false;
  function update() {
    var on = !heroIn && !endIn;
    dock.classList.toggle('is-on', on);
    dock.setAttribute('aria-hidden', on ? 'false' : 'true');
    Array.prototype.forEach.call(links, function (a) { a.tabIndex = on ? 0 : -1; });
  }
  document.body.classList.add('has-dock');
  new IntersectionObserver(function (e) { heroIn = e[0].isIntersecting; update(); }, { threshold: 0.15 }).observe(hero);
  var ends = [document.querySelector('.cta'), document.querySelector('.foot')].filter(Boolean);
  var seen = new Map();
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { seen.set(en.target, en.isIntersecting); });
    endIn = Array.from(seen.values()).some(Boolean); update();
  });
  ends.forEach(function (el) { io.observe(el); });
})();

// ---------- Visit counter (no cookies, no third parties) ----------
// Counts one visit per browser tab session: which page it started on, where the visitor
// came from (a ?utm_source link, or the site that linked here) and phone or computer.
// The source is kept in this tab's sessionStorage so an upload can say where it came from.
(function () {
  if (/^\/admin/.test(location.pathname)) return;
  var FN = 'https://ostelutjsqabugyabqtf.supabase.co/functions/v1/case';
  var KEY = 'hc_src';
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40); }

  var stored = null;
  try { stored = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
  if (stored && stored.s) { window.hcSource = stored; return; } // already counted this visit

  var p = new URLSearchParams(location.search);
  var src = norm(p.get('utm_source') || p.get('ref'));
  var med = norm(p.get('utm_medium'));
  var camp = norm(p.get('utm_campaign')).slice(0, 60);
  if (!src && p.get('gclid')) { src = 'google'; med = 'cpc'; }
  if (src && /^(cpc|ppc|paid)$/.test(med)) src = (src + '_ads').slice(0, 40);
  if (!src && document.referrer) {
    var host = '';
    try { host = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    if (host && !/honestclaim/.test(host)) {
      src = /(^|\.)(t\.co|x\.com|twitter\.com)$/.test(host) ? 'x'
        : /(^|\.)reddit\.com$/.test(host) ? 'reddit'
        : /(^|\.)google\./.test(host) ? 'google'
        : /(^|\.)bing\.com$/.test(host) ? 'bing'
        : /(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host) ? 'facebook'
        : /(^|\.)instagram\.com$/.test(host) ? 'instagram'
        : /(^|\.)(whatsapp\.com|wa\.me)$/.test(host) ? 'whatsapp'
        : /(^|\.)(linkedin\.com|lnkd\.in)$/.test(host) ? 'linkedin'
        : norm(host);
    }
  }
  var rec = { s: src || 'direct', c: camp };
  try { sessionStorage.setItem(KEY, JSON.stringify(rec)); } catch (e) {}
  window.hcSource = rec;

  var ua = navigator.userAgent || '';
  if (/bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(ua)) return;
  if (navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return;
  var mobile = /Mobi|Android|iPhone|iPad/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
  try {
    fetch(FN, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'visit', source: rec.s, campaign: rec.c || null, path: location.pathname.slice(0, 80), device: mobile ? 'mobile' : 'desktop' })
    }).catch(function () {});
  } catch (e) {}
})();

// Header menu on phones: close after choosing a link, on a tap outside, or with Escape.
(function () {
  var menu = document.querySelector('.tmenu');
  if (!menu) return;
  var summary = menu.querySelector('summary');
  function close(focus) { if (!menu.open) return; menu.open = false; if (focus) summary.focus(); }
  menu.addEventListener('toggle', function () { summary.setAttribute('aria-expanded', menu.open ? 'true' : 'false'); });
  summary.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', function (e) { if (e.target.closest('.tmenu__panel a')) close(false); });
  document.addEventListener('click', function (e) { if (!menu.contains(e.target)) close(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
})();
