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
