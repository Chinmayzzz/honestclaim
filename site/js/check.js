// HonestClaim: free check and ₹99 kit payment.
// 1. Shows only the questions that fit the answers so far.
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

  // ---------- Show the right questions ----------
  var started = false;
  function refresh() {
    var type = val('claim_type');
    Array.prototype.forEach.call(form.querySelectorAll('[data-for]'), function (el) {
      var f = el.getAttribute('data-for');
      el.hidden = !type || (f !== 'any' && f !== type);
    });
    var items = Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (i) { return i.value; });
    var reason = val('reason');
    var show = { room_limit: type === 'short_paid' && items.indexOf('room_rent') > -1,
                 addon: type === 'short_paid' && items.indexOf('non_payable') > -1,
                 accident: type === 'rejected' && (reason === 'waiting_initial' || reason === 'waiting_ped') };
    Object.keys(show).forEach(function (k) { var el = form.querySelector('[data-show="' + k + '"]'); if (el) el.hidden = !show[k]; });
  }
  form.addEventListener('change', function () {
    if (!started) { started = true; event('check_start'); }
    refresh();
  });
  refresh();

  function showError(msg) {
    errorBox.textContent = msg; errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- Submit ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorBox.hidden = true;
    var type = val('claim_type');
    if (!type) return showError('Choose whether the claim was paid less or rejected.');
    var items = type === 'short_paid'
      ? Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (i) { return i.value; })
      : (val('reason') ? [val('reason')] : []);
    var answers = {
      claim_type: type, items: items,
      cashless: val('cashless') === 'yes' ? true : val('cashless') === 'no' ? false : null,
      bill: form.bill.value, paid: type === 'short_paid' ? form.paid.value : 0,
      cover: val('cover'), accident: val('accident'), room_limit: val('room_limit'), addon: val('addon'), clause_named: val('clause_named')
    };
    if (!form.insurer.value.trim()) return showError("Enter your insurer's name.");
    if (!(Number(answers.bill) >= 100)) return showError('Enter the hospital bill amount.');
    if (type === 'short_paid' && !(Number(answers.paid) >= 0 && form.paid.value !== '')) return showError('Enter the amount the insurer paid.');
    if (type === 'short_paid' && Number(answers.paid) > Number(answers.bill)) return showError('The amount paid should be less than the bill.');
    if (!items.length) return showError(type === 'short_paid' ? 'Tick at least one deduction you see on the letter.' : 'Choose the reason the letter gives.');
    if (!form.name.value.trim()) return showError('Enter your name.');
    if (!/^[6-9]\d{9}$/.test(form.whatsapp.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, ''))) return showError('Enter a 10-digit Indian mobile number for WhatsApp.');
    if (!form.consent.checked || !form.owner.checked) return showError('Please tick both boxes to continue.');

    sendBtn.disabled = true; sendBtn.textContent = 'Checking…';
    post('case', {
      action: 'check', name: form.name.value, whatsapp: form.whatsapp.value, insurer: form.insurer.value,
      consent: true, consent_version: CONSENT_VERSION, website: form.website.value,
      answers: answers, source: src().s, campaign: src().c || null
    }).then(function (d) {
      var saved = { ref: d.ref, secret: d.secret, name: form.name.value.trim(), result: d.result, insurer: form.insurer.value.trim() };
      try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e) {}
      show(saved);
    }).catch(function (err) {
      showError(err.message);
    }).then(function () { sendBtn.disabled = false; sendBtn.textContent = 'See my result'; });
  });

  // ---------- Result ----------
  var LABEL = { challengeable: 'Often challengeable', depends: 'Depends on your documents', valid: 'Usually valid' };
  var TICK = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-tick"/></svg>';
  function show(c) {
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
    form.hidden = true; head.hidden = true; result.hidden = false;
    result.focus(); window.scrollTo({ top: 0 });
    document.getElementById('pay').addEventListener('click', function () { pay(c); });
    document.getElementById('again').addEventListener('click', function () { try { localStorage.removeItem(STORE); } catch (e) {} });
  }

  // ---------- Payment ----------
  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = ok; s.onerror = function () { fail(new Error('Payment could not load. Check your connection and try again.')); };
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
        payNote(esc(err.message) + ' <a href="' + wa('Hi HonestClaim, my case reference is ' + c.ref + '. I would like the ₹99 audit kit.') + '">Message us on WhatsApp</a>.');
      } else payNote(esc(err.message));
    });
  }

  // Came back to the page with a check already done: show it again.
  try {
    var saved = JSON.parse(localStorage.getItem(STORE));
    if (saved && saved.ref && saved.result && !/[?&]new/.test(location.search)) show(saved);
  } catch (e) {}
})();
