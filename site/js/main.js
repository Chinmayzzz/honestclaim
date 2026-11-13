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
// Sets --gx/--gy (viewport px) for the highlighter glow in the page background,
// and --tx/--ty (-1 to 1) for the hero bill and the document stack.
(function () {
  'use strict';

  var root = document.documentElement;
  var x = 0, y = 0, queued = false;

  function apply() {
    queued = false;
    root.style.setProperty('--gx', x + 'px');
    root.style.setProperty('--gy', y + 'px');
    if (!calm) {
      root.style.setProperty('--tx', ((x / window.innerWidth) * 2 - 1).toFixed(3));
      root.style.setProperty('--ty', ((y / window.innerHeight) * 2 - 1).toFixed(3));
    }
  }
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.addEventListener('pointermove', function (e) {
    x = e.clientX; y = e.clientY;
    if (!queued) { queued = true; window.requestAnimationFrame(apply); }
  }, { passive: true });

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

// ---------- Scroll-linked effects ----------
// The 29 day-pages stand up one by one, and the document stack opens.
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var days = document.querySelector('.days__ticks');
  var ticks = days ? days.children : [];
  var stack = document.querySelector('.stack');
  var scene = document.querySelector('.stack-scene');
  if (!days && !stack) return;

  var queued = false, shown = -1;
  function clamp(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }

  function update() {
    queued = false;
    var vh = window.innerHeight;

    if (days) {
      var d = days.getBoundingClientRect();
      var n = Math.round(clamp((vh * 0.9 - d.top) / (vh * 0.45)) * ticks.length);
      if (n !== shown) {
        for (var i = 0; i < ticks.length; i++) ticks[i].classList.toggle('on', i < n);
        shown = n;
      }
    }
    if (stack && scene) {
      var s = scene.getBoundingClientRect();
      stack.style.setProperty('--open', (0.15 + clamp((vh * 0.95 - s.top) / (vh * 0.6)) * 0.85).toFixed(3));
    }
  }
  function queue() { if (!queued) { queued = true; window.requestAnimationFrame(update); } }

  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
})();

// ---------- FAQ: answers slide open and closed ----------
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
