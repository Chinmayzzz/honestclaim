// HonestClaim: small progressive enhancements only. The page works without JS.

// ---------- Theme switch ----------
// The page follows the device's light or dark setting until the visitor taps
// the switch. Their choice is then remembered on this device.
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
    // Browser bar colour follows the theme in use.
    if (saved()) {
      var bar = mode === 'dark' ? '#0F2329' : '#EEF3F1';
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
    b.addEventListener('click', function () {
      choose(current() === 'dark' ? 'light' : 'dark');
    });
  });

  // If the visitor has not chosen, keep following the device as it changes.
  device.addEventListener('change', function () {
    if (!saved()) show(current());
  });

  show(current());
})();

// ---------- Scroll-linked effects ----------
// The step rail fills as you read "How it works", each step number lights up as
// the rail reaches it, and the 29-day strip fills in the privacy section.
// Plain scroll events, so it works in every browser, including older iPhones.
(function () {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var steps = document.querySelector('.steps');
  var rail = document.querySelector('.steps__rail');
  var nums = Array.prototype.slice.call(document.querySelectorAll('.step'));
  var days = document.querySelector('.days');
  if (!steps && !days) return;

  var queued = false;

  function clamp(n) { return n < 0 ? 0 : n > 1 ? 1 : n; }

  function update() {
    queued = false;
    var vh = window.innerHeight;

    if (steps && rail) {
      // The fill's leading edge follows a line 65% down the screen.
      var line = vh * 0.65;
      var r = rail.getBoundingClientRect();
      steps.style.setProperty('--p', clamp((line - r.top) / r.height).toFixed(4));
      nums.forEach(function (step) {
        var n = step.querySelector('.step__n').getBoundingClientRect();
        step.classList.toggle('is-on', n.top + n.height / 2 <= line + 1);
      });
    }

    if (days) {
      // Fills while the strip travels from the bottom of the screen to the middle.
      var d = days.getBoundingClientRect();
      days.style.setProperty('--p', clamp((vh * 0.92 - d.top) / (vh * 0.42)).toFixed(4));
    }
  }

  function queue() {
    if (!queued) { queued = true; window.requestAnimationFrame(update); }
  }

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

// ---------- Hero: example audit ----------
(function () {
  'use strict';

  var slip = document.getElementById('slip');
  if (!slip) return;

  var amount = document.getElementById('slip-amt');
  var result = document.getElementById('slip-result');
  var replay = document.getElementById('slip-replay');
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // With reduced motion the stylesheet already shows the finished audit.
  if (calm) return;

  var rupees = new Intl.NumberFormat('en-IN');
  var target = Number(amount.dataset.value);
  var frame;

  // Count the recoverable amount up when its panel appears.
  function countUp() {
    var start = performance.now();
    var length = 900;
    cancelAnimationFrame(frame);
    (function tick(now) {
      var t = Math.min((now - start) / length, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      amount.textContent = '₹' + rupees.format(Math.round(target * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    })(start);
  }

  result.addEventListener('animationstart', function (event) {
    if (event.animationName === 'slip-result') countUp();
  });

  function play() {
    slip.classList.remove('is-live');
    void slip.offsetWidth; // restart the CSS sequence
    slip.classList.add('is-live');
  }

  // Start the audit the first time the slip is properly on screen.
  if ('IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        play();
        seen.disconnect();
      }
    }, { threshold: 0.35 });
    seen.observe(slip);
  } else {
    play();
  }

  if (replay) replay.addEventListener('click', play);
})();
