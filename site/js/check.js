// HonestClaim: free check (one question per screen) and ₹99 kit payment.
// 1. Shows one question at a time with a progress bar; tap answers move on by themselves.
// 2. Sends the answers to the "case" Edge Function, which works out the verdicts and records the case.
// 3. Shows the result, with the ₹99 kit offer. Payment opens Razorpay on this page;
//    after the server confirms the payment it sends the customer straight into their kit.

(function () {
  'use strict';

  var BASE = 'https://ostelutjsqabugyabqtf.supabase.co/functions/v1/';
  var CONSENT_VERSION = '2026-11-21';
  var WA = '917428078267';
  var STORE = 'hc_case';

  var form = document.getElementById('check');
  if (!form) return;
  var errorBox = document.getElementById('check-error');
  var sendBtn = document.getElementById('check-send');
  var result = document.getElementById('result');
  var head = document.getElementById('check-head');
  var bar = document.getElementById('qbar');
  var prog = document.querySelector('.qprog');
  var count = document.getElementById('qcount');
  var back = document.getElementById('qback');
  var cutLine = document.getElementById('qcut');
  var waOk = document.getElementById('wa-ok');

  function src() { return window.hcSource || { s: 'direct', c: null }; }
  function post(fn, body) {
    return fetch(BASE + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) { var e = new Error(d.error || 'Something went wrong. Please try again.'); e.status = r.status; throw e; }
          return d;
        });
      });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rupees(n) { return '₹' + Math.round(n || 0).toLocaleString('en-IN'); }
  function val(name) { var el = form.querySelector('[name="' + name + '"]:checked'); return el ? el.value : null; }
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }
  function event(kind) {
    try { post('case', { action: 'event', kind: kind, source: src().s, campaign: src().c || null }).catch(function () {}); } catch (e) {}
  }
  function digits(v) { return String(v || '').replace(/\D/g, ''); }
  function amount(name) { var d = digits(form[name].value); return d === '' ? null : Number(d); }
  function phoneOk() { return /^[6-9]\d{9}$/.test(digits(form.whatsapp.value).replace(/^(91|0)(?=\d{10}$)/, '')); }

  // ---------- Amount fields: Indian commas as you type ----------
  Array.prototype.forEach.call(form.querySelectorAll('[data-money]'), function (inp) {
    inp.addEventListener('input', function () {
      var d = digits(inp.value).slice(0, 9);
      inp.value = d ? Number(d).toLocaleString('en-IN') : '';
      showCut();
    });
  });
  function showCut() {
    var type = val('claim_type'), bill = amount('bill'), paid = amount('paid');
    cutLine.classList.remove('is-warn');
    if (!bill) { cutLine.hidden = true; return; }
    if (type === 'rejected') { cutLine.innerHTML = '<b>' + rupees(bill) + '</b> claimed and rejected'; cutLine.hidden = false; return; }
    if (paid == null) { cutLine.hidden = true; return; }
    if (paid > bill) { cutLine.textContent = 'The amount paid looks higher than the bill. Please check.'; cutLine.classList.add('is-warn'); cutLine.hidden = false; return; }
    cutLine.innerHTML = '<b>' + rupees(bill - paid) + '</b> was cut, ' + Math.round((bill - paid) / bill * 100) + '% of your bill';
    cutLine.hidden = false;
  }

  // ---------- WhatsApp number: a green tick when it looks right ----------
  form.whatsapp.addEventListener('input', function () {
    var ok = phoneOk();
    waOk.hidden = !ok;
    form.whatsapp.closest('.field').classList.toggle('is-ok', ok);
  });

  // ---------- Steps ----------
  var screens = {};
  Array.prototype.forEach.call(form.querySelectorAll('.q'), function (q) { screens[q.getAttribute('data-q')] = q; });
  function order() {
    return ['type', 'insurer', 'cashless', 'amounts', val('claim_type') === 'rejected' ? 'reason' : 'items', 'clause', 'cover', 'contact'];
  }
  var at = 0, started = false;
  // Tap screens move on by themselves. When someone comes back to one they already
  // answered, tapping the same answer changes nothing, so give those screens a Next button.
  Object.keys(screens).forEach(function (k) {
    var q = screens[k];
    if (!q.hasAttribute('data-auto')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn q__next q__again'; b.textContent = 'Next'; b.hidden = true;
    q.appendChild(b);
  });
  function answered(k) {
    var name = { type: 'claim_type', cashless: 'cashless', reason: 'reason', clause: 'clause_named', cover: 'cover' }[k];
    return !!(name && val(name));
  }

  function show(i, focus) {
    var list = order();
    at = Math.max(0, Math.min(list.length - 1, i));
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== list[at]; });
    // The bar starts a little filled so the first screen doesn't feel like a long road.
    bar.style.width = (12 + Math.round(88 * at / (list.length - 1))) + '%';
    count.textContent = at === 0 ? 'Free claim check' : 'Question ' + (at + 1) + ' of ' + list.length;
    back.hidden = at === 0;
    errorBox.hidden = true;
    refresh();
    var again = screens[list[at]].querySelector('.q__again');
    var rNext = screens.reason.querySelector('.q__next:not(.q__again)');
    if (again) again.hidden = !answered(list[at]) || (list[at] === 'reason' && rNext && !rNext.hidden);
    if (focus !== false) {
      window.scrollTo({ top: 0 });
      var t = screens[list[at]].querySelector('.q__title');
      if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
    }
  }

  function refresh() {
    var type = val('claim_type');
    var items = Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (i) { return i.value; });
    var reason = val('reason');
    var paidField = form.querySelector('[data-for="short_paid"]');
    if (paidField) paidField.hidden = type === 'rejected';
    var showQ = {
      room_limit: items.indexOf('room_rent') > -1,
      addon: items.indexOf('non_payable') > -1,
      accident: reason === 'waiting_initial' || reason === 'waiting_ped'
    };
    Object.keys(showQ).forEach(function (k) { var el = form.querySelector('[data-show="' + k + '"]'); if (el) el.hidden = !showQ[k]; });
    // "Why rejected" moves on by itself unless the accident question needs an answer.
    var rNext = screens.reason.querySelector('.q__next:not(.q__again)');
    if (rNext) rNext.hidden = !showQ.accident;
    var rAgain = screens.reason.querySelector('.q__again');
    if (rAgain && showQ.accident) rAgain.hidden = true;
    showCut();
  }

  function fail(msg) {
    errorBox.textContent = msg; errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Can we leave this screen? Returns an error message, or '' when fine.
  function problem(key) {
    var type = val('claim_type');
    if (key === 'type' && !type) return 'Choose whether the claim was paid less or rejected.';
    if (key === 'insurer' && form.insurer.value.trim().length < 2) return "Enter your insurer's name, or tap one below.";
    if (key === 'cashless' && !val('cashless')) return 'Choose how the claim was made.';
    if (key === 'amounts') {
      var bill = amount('bill'), paid = amount('paid');
      if (!(bill >= 100)) return 'Enter the hospital bill amount.';
      if (type === 'short_paid' && paid == null) return 'Enter the amount the insurer paid.';
      if (type === 'short_paid' && paid > bill) return 'The amount paid should be less than the bill.';
    }
    if (key === 'items' && !form.querySelector('[name="items"]:checked')) return 'Tick at least one deduction you see on the letter.';
    if (key === 'reason' && !val('reason')) return 'Choose the reason the letter gives.';
    if (key === 'clause' && !val('clause_named')) return 'Choose an answer.';
    if (key === 'cover' && !val('cover')) return 'Choose an answer.';
    return '';
  }
  function next() {
    var p = problem(order()[at]);
    if (p) return fail(p);
    show(at + 1);
  }

  form.addEventListener('click', function (e) {
    var b = e.target.closest('.q__next');
    if (b) { e.preventDefault(); next(); return; }
    var chip = e.target.closest('.qchip');
    if (chip) { form.insurer.value = chip.getAttribute('data-fill'); next(); }
  });
  back.addEventListener('click', function () { show(at - 1); });

  form.addEventListener('change', function (e) {
    if (!started) { started = true; event('check_start'); }
    refresh();
    var q = e.target.closest('.q');
    if (!q || !q.hasAttribute('data-auto') || e.target.type !== 'radio') return;
    if (e.target.closest('.q__more')) return;           // a follow-up answer: wait for Next
    if (q.getAttribute('data-q') === 'reason' && !screens.reason.querySelector('.q__next:not(.q__again)').hidden) return;
    // Let the choice show as selected for a moment, then move on.
    setTimeout(function () { if (order()[at] === q.getAttribute('data-q')) next(); }, 220);
  });

  // Enter in a text field moves on (or goes to the next field on the last screen).
  form.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox' || e.target.type === 'radio') return;
    if (order()[at] === 'contact') {
      if (e.target.name === 'name') { e.preventDefault(); form.whatsapp.focus(); }
      return;
    }
    e.preventDefault(); next();
  });

  // ---------- Submit ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;
    var type = val('claim_type');
    var list = order();
    for (var i = 0; i < list.length - 1; i++) {
      var p = problem(list[i]);
      if (p) { show(i); return fail(p); }
    }
    var items = type === 'short_paid'
      ? Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (x) { return x.value; })
      : [val('reason')];
    var answers = {
      claim_type: type, items: items,
      cashless: val('cashless') === 'yes' ? true : val('cashless') === 'no' ? false : null,
      bill: amount('bill'), paid: type === 'short_paid' ? amount('paid') : 0,
      cover: val('cover'), accident: val('accident'), room_limit: val('room_limit'), addon: val('addon'), clause_named: val('clause_named')
    };
    if (!form.name.value.trim()) return fail('Enter your name.');
    if (!phoneOk()) return fail('Enter a 10-digit Indian mobile number for WhatsApp.');
    if (!form.consent.checked || !form.owner.checked) return fail('Please tick both boxes to continue.');

    sendBtn.disabled = true; sendBtn.textContent = 'Checking…';
    post('case', {
      action: 'check', name: form.name.value, whatsapp: form.whatsapp.value, insurer: form.insurer.value,
      consent: true, consent_version: CONSENT_VERSION, website: form.website.value,
      answers: answers, source: src().s, campaign: src().c || null
    }).then(function (d) {
      var saved = { ref: d.ref, secret: d.secret, name: form.name.value.trim(), result: d.result, insurer: form.insurer.value.trim() };
      try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e2) {}
      showResult(saved);
    }).catch(function (err) {
      fail(err.message);
    }).then(function () { sendBtn.disabled = false; sendBtn.textContent = 'See my result'; });
  });

  // ---------- Result ----------
  var LABEL = { challengeable: 'Often challengeable', depends: 'Depends on your documents', valid: 'Usually valid' };
  var TICK = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-tick"/></svg>';
  function showResult(c) {
    var r = c.result;
    var headline = r.overall === 'worth_challenging' ? 'Some of this looks worth challenging'
      : r.overall === 'maybe' ? 'It depends on what your documents say' : 'These cuts look like they follow the rules';
    var intro = r.overall === 'likely_valid'
      ? 'From your answers, the deductions look like standard policy terms. The kit checks them line by line, but it may not find anything to recover. If you are unsure, ask us on WhatsApp first.'
      : 'Here is what your answers suggest. The kit checks every line against your policy and IRDAI rules, and writes your grievance letter.';
    var pts = r.points.map(function (p) {
      return '<div class="verdict"><div class="verdict__head"><span>' + esc(p.title) + '</span><span class="tag tag--' + p.verdict + '">' + LABEL[p.verdict] + '</span></div><p>' + esc(p.why) + '</p></div>';
    }).join('');
    var quiet = r.overall === 'likely_valid';
    result.innerHTML =
      '<div class="result__head"><h2>' + headline + '</h2><p>Your case reference is <b class="done__ref">' + esc(c.ref) + '</b>. ' + intro + '</p></div>' +
      (r.disputed > 0 ? '<div class="figure"><span>Amount in dispute</span><b>' + rupees(r.disputed) + '</b><span>Bill minus what the insurer paid. Not all of it may be recoverable.</span></div>' : '') +
      '<div class="verdicts">' + pts + '</div>' +
      '<div class="offer' + (quiet ? ' offer--quiet' : '') + '" id="offer">' +
        '<h3>Your full report and grievance letter</h3>' +
        '<p class="offer__price">₹99 <span>one time, no share of what you recover</span></p>' +
        '<ul class="ticks">' +
          '<li>' + TICK + 'Enter the figures from your letter and bill; the kit checks every line against your policy and IRDAI rules</li>' +
          '<li>' + TICK + 'Tells you which cuts are valid, so you only argue what the rules support</li>' +
          '<li>' + TICK + 'A grievance letter in your name, ready to send, plus the next steps and dates</li>' +
          '<li>' + TICK + 'Instant, on this website. Use it for 30 days.</li>' +
        '</ul>' +
        '<button class="btn" type="button" id="pay">Pay ₹99 and open the kit</button>' +
        '<p class="offer__small" id="pay-note">Secure payment by Razorpay: UPI, cards, net banking. You file the complaint yourself; no one can promise the outcome.</p>' +
      '</div>' +
      '<a class="btn btn--wa" href="' + wa('Hi HonestClaim, my case reference is ' + c.ref + '. I have a question about my claim.') + '" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-chat"/></svg>Questions? Message us on WhatsApp</a>' +
      '<p class="claim__small"><a href="/check" id="again">Check another claim</a></p>';
    form.hidden = true; head.hidden = true; if (prog) prog.hidden = true; result.hidden = false;
    result.focus(); window.scrollTo({ top: 0 });
    document.getElementById('pay').addEventListener('click', function () { pay(c); });
    document.getElementById('again').addEventListener('click', function () { try { localStorage.removeItem(STORE); } catch (e) {} });
  }

  // ---------- Payment ----------
  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (ok, no) {
      var s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = ok; s.onerror = function () { no(new Error('Payment could not load. Check your connection and try again.')); };
      document.head.appendChild(s);
    });
  }
  function payNote(html) { var n = document.getElementById('pay-note'); if (n) n.innerHTML = html; }
  function pay(c) {
    var btn = document.getElementById('pay');
    btn.disabled = true; btn.textContent = 'Opening payment…';
    event('checkout_open');
    Promise.all([loadCheckout(), post('pay', { action: 'order', ref: c.ref, secret: c.secret })]).then(function (res) {
      var o = res[1];
      var rz = new window.Razorpay({
        key: o.key, order_id: o.order_id, amount: o.amount, currency: 'INR',
        name: 'HonestClaim', description: 'Audit kit · ' + o.ref,
        prefill: { name: o.name, contact: o.contact }, notes: { ref: o.ref },
        theme: { color: '#0E1B3D' },
        handler: function (resp) {
          payNote('Payment received. Opening your kit…');
          post('pay', { action: 'verify', ref: c.ref, secret: c.secret, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature })
            .then(function (d) { try { localStorage.removeItem(STORE); } catch (e) {} location.href = d.kit_url; })
            .catch(function (err) {
              payNote(esc(err.message) + ' <a href="' + wa('Hi HonestClaim, I paid for the kit for case ' + c.ref + ' (payment ' + resp.razorpay_payment_id + ') but could not open it.') + '">Message us on WhatsApp</a> and we will send your kit link.');
            });
        },
        modal: { ondismiss: function () { btn.disabled = false; btn.textContent = 'Pay ₹99 and open the kit'; } }
      });
      rz.on('payment.failed', function () { payNote('The payment did not go through. You have not been charged twice; try again, or message us on WhatsApp.'); });
      rz.open();
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = 'Pay ₹99 and open the kit';
      if (err.status === 409 || err.status === 503) {
        payNote(esc(err.message) + ' <a href="' + wa('Hi HonestClaim, my case reference is ' + c.ref + '. I would like the ₹99 audit kit.') + '">Open WhatsApp</a>');
      } else payNote(esc(err.message));
    });
  }

  // Came back to the page with a check already done: show it again.
  var restored = false;
  try {
    var saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.ref && saved.result && !/[?&]new/.test(location.search)) { showResult(saved); restored = true; }
  } catch (e) {}
  if (!restored) show(0, false);
})();
