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
      var bar = mode === 'dark' ? '#0A1226' : '#EEF1F7';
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

// ---------- Cursor glow and tilt ----------
// Sets --gx/--gy (viewport px) for the highlighter glow in the page background.
(function () {
  'use strict';

  var root = document.documentElement;
  var x = 0, y = 0, queued = false;

  function apply() {
    queued = false;
    root.style.setProperty('--gx', x + 'px');
    root.style.setProperty('--gy', y + 'px');
  }
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function move(cx, cy) {
    x = cx; y = cy;
    if (!queued) { queued = true; window.requestAnimationFrame(apply); }
  }
  window.addEventListener('pointermove', function (e) { move(e.clientX, e.clientY); }, { passive: true });
  // On touch screens the glow follows the finger, including while scrolling.
  window.addEventListener('touchstart', function (e) { var t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });

  // Cards marked data-tilt lean toward the cursor while it is over them.
  if (calm) return;
  Array.prototype.forEach.call(document.querySelectorAll('[data-tilt]'), function (el) {
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = el.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty('--ry', (px * 16).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (py * -12).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', function () {
      el.style.removeProperty('--ry');
      el.style.removeProperty('--rx');
    });
  });
})();

// ---------- Hero bill: fit the screen, tap to straighten ----------
(function () {
  'use strict';

  var stage = document.querySelector('.hero__stage');
  var scene = document.querySelector('.bill-scene');
  var bill = document.querySelector('.bill');
  if (!stage || !scene || !bill) return;

  function fit() {
    var wide = window.matchMedia('(min-width: 60rem)').matches;
    var scale;
    if (wide) {
      // Laptop: the tilted sheet needs about 930px beside the text.
      var room = window.innerWidth - stage.getBoundingClientRect().left - 24;
      scale = Math.max(0.35, Math.min(1, room / 930));
      stage.style.removeProperty('--stage-h');
    } else {
      // Phone and tablet: the bill spans the column under the text.
      scale = Math.max(0.3, Math.min(0.9, stage.clientWidth / 960));
    }
    scene.style.setProperty('--fit', scale.toFixed(3));
    if (!wide) {
      // Make the space as tall as the tilted bill, so nothing overlaps.
      var top = stage.getBoundingClientRect().top;
      var r = bill.getBoundingClientRect();
      stage.style.setProperty('--stage-h', Math.ceil(r.bottom - top + 20) + 'px');
    }
  }

  stage.addEventListener('click', function () {
    var flat = !stage.classList.contains('is-flat');
    if (flat) {
      // Stop floating from where the bill is now, then ease it back to rest.
      var now = getComputedStyle(scene).translate;
      stage.classList.add('is-flat');
      scene.style.translate = now === 'none' ? '' : now;
      void scene.offsetWidth;
      scene.classList.add('is-settling');
      scene.style.translate = '0px 0px';
    } else {
      scene.classList.remove('is-settling');
      scene.style.removeProperty('translate');
      stage.classList.remove('is-flat');
    }
    stage.title = flat ? 'Tap to tilt the bill' : 'Tap to straighten the bill';
    setTimeout(fit, 650);
  });
  window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  window.addEventListener('load', fit);
  fit();
})();

// ---------- Swipe rows: dots under the What we check cards on phones ----------
(function () {
  'use strict';

  var row = document.querySelector('.flips');
  var dots = document.querySelectorAll('.flips__hint i');
  if (!row || !dots.length) return;
  var cards = row.querySelectorAll('.flip');
  var queued = false;

  function mark() {
    queued = false;
    var box = row.getBoundingClientRect(), mid = box.left + box.width / 2, best = 0, bestD = Infinity;
    Array.prototype.forEach.call(cards, function (c, i) {
      var r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    Array.prototype.forEach.call(dots, function (dot, i) { dot.classList.toggle('on', i === best); });
  }
  row.addEventListener('scroll', function () {
    if (!queued) { queued = true; window.requestAnimationFrame(mark); }
  }, { passive: true });
  mark();
})();

// ---------- Ticker: tap or click to pause and resume ----------
(function () {
  'use strict';

  var ticker = document.querySelector('.ticker');
  if (!ticker) return;
  ticker.addEventListener('click', function () { ticker.classList.toggle('is-paused'); });
})();

// ---------- Flip cards ----------
// Hover flips them on a laptop (CSS). A tap, click or key press toggles them.
(function () {
  'use strict';

  Array.prototype.forEach.call(document.querySelectorAll('.flip'), function (card) {
    card.addEventListener('click', function () {
      card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
    });
  });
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

// ---------- Document stack ----------
// Clicking the stack sends the top document over and under the others.
// Clicking a document's name on the left brings that document to the top.
(function () {
  'use strict';

  var stack = document.querySelector('.stack');
  var buttons = document.querySelectorAll('.doc');
  if (!stack || !buttons.length) return;

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var order = Array.prototype.slice.call(stack.querySelectorAll('.sheet')); // bottom to top
  var busy = false, wanted = null;

  function top() { return order[order.length - 1]; }

  function place() {
    order.forEach(function (sheet, i) { sheet.style.setProperty('--i', i); });
    var name = top().getAttribute('data-doc');
    buttons.forEach(function (b) {
      b.parentNode.classList.toggle('is-active', b.getAttribute('data-doc') === name);
    });
  }

  function turn() {
    if (busy) return;
    var sheet = order.pop();
    order.unshift(sheet);

    function done() {
      sheet.classList.remove('is-flipping');
      busy = false;
      if (wanted && top().getAttribute('data-doc') !== wanted) turn(); else wanted = null;
    }

    var visible = stack.offsetParent !== null;
    if (!visible) { place(); done(); return; }

    busy = true;
    sheet.classList.add('is-flipping');
    // The others rise while the flipped sheet travels; it lands at the bottom.
    order.forEach(function (s, i) { if (s !== sheet) s.style.setProperty('--i', i); });
    sheet.addEventListener('animationend', function () {
      place();
      done();
    }, { once: true });
    var name = top().getAttribute('data-doc');
    buttons.forEach(function (b) {
      b.parentNode.classList.toggle('is-active', b.getAttribute('data-doc') === name);
    });
  }

  stack.addEventListener('click', function () { wanted = null; turn(); });
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      var name = b.getAttribute('data-doc');
      if (top().getAttribute('data-doc') === name && !busy) return;
      wanted = name;
      turn();
    });
  });
  place();
})();

// ---------- Scroll-linked effects ----------
// The 29 day-pages stand up one by one, and the document stack opens.
(function () {
  'use strict';

  var days = document.querySelector('.days__ticks');
  var ticks = days ? days.children : [];
  var stack = document.querySelector('.stack');
  var scene = document.querySelector('.stack-scene');
  if (!days && !stack) return;

  var queued = false, shown = 0, opened = 0.15;
  function clamp(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }

  function update() {
    queued = false;
    var vh = window.innerHeight;

    if (days) {
      var d = days.getBoundingClientRect();
      // Once a day-page has stood up it stays up, even when scrolling back.
      var n = Math.max(shown, Math.round(clamp((vh * 0.9 - d.top) / (vh * 0.45)) * ticks.length));
      if (n !== shown) {
        for (var i = 0; i < ticks.length; i++) ticks[i].classList.toggle('on', i < n);
        shown = n;
      }
    }
    if (stack && scene) {
      var s = scene.getBoundingClientRect();
      // The stack opens as it comes into view and stays open.
      opened = Math.max(opened, 0.15 + clamp((vh * 0.95 - s.top) / (vh * 0.6)) * 0.85);
      stack.style.setProperty('--open', opened.toFixed(3));
    }
  }
  function queue() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();

// ---------- Health props: move with the scroll ----------
// Each section's props shift up or down a little as it passes (--p, -0.5 to 0.5).
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var groups = Array.prototype.slice.call(document.querySelectorAll('.props'));
  if (!groups.length) return;
  var queued = false;

  function update() {
    queued = false;
    var vh = window.innerHeight;
    groups.forEach(function (g) {
      var r = g.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var p = (vh - r.top) / (vh + r.height) - 0.5;
      g.style.setProperty('--p', Math.max(-0.6, Math.min(0.6, p)).toFixed(3));
    });
  }
  function queue() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();

// ---------- Reveal: on phones and tablets, blocks fade up as they arrive ----------
(function () {
  'use strict';

  if (!window.matchMedia('(max-width: 59.99rem)').matches) return;
  if (!('IntersectionObserver' in window)) return;

  var items = document.querySelectorAll('.head, .vow, .receipt, .days, .ledger, .faq, .docs, .start__lead, .stack-scene');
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
  var ends = [document.querySelector('.start__act'), document.querySelector('.foot')].filter(Boolean);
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
