// HonestClaim: small progressive enhancements only. The page works without JS.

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
