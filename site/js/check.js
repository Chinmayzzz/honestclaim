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
  var side = document.getElementById('qside');
  var sumList = document.getElementById('sumlist');
  var sumTitle = document.getElementById('sum-title');
  var tip = document.getElementById('tip');
  var stepper = document.getElementById('stepper');
  var picked = document.getElementById('picked');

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
  function event(kind, step) {
    try { post('case', { action: 'event', kind: kind, step: step || null, source: src().s, campaign: src().c || null }).catch(function () {}); } catch (e) {}
  }
  // Each question is counted once per visit, so the dashboard can show where people stop.
  var seenSteps = {};
  function stepSeen(k) { if (!started || seenSteps[k]) return; seenSteps[k] = true; event('check_step', k); }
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
    var cut = bill - paid, pc = Math.round(cut / bill * 100);
    cutLine.innerHTML = '<div class="qcut__top"><p><b>' + rupees(cut) + '</b> was cut, ' + pc + '% of your bill</p><span class="qcut__live">Calculated as you type</span></div>' +
      '<div class="qcut__bar" aria-hidden="true"><i style="width:' + (100 - pc) + '%"></i><i></i></div>' +
      '<div class="qcut__key"><span><i class="k-paid"></i>Paid ' + rupees(paid) + '</span><span><i class="k-cut"></i>Cut ' + rupees(cut) + '</span></div>';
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
    // Four screens. Questions that only matter for some answers appear as follow-ups on screen 3.
    return ['type', 'amounts', val('claim_type') === 'rejected' ? 'reason' : 'items', 'contact'];
  }
  var at = 0, started = false;
  // Tap screens move on by themselves. When someone comes back to one they already
  // answered, tapping the same answer changes nothing, so give those screens a Next button.
  Object.keys(screens).forEach(function (k) {
    var q = screens[k];
    if (!q.hasAttribute('data-auto')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn q__next q__again'; b.hidden = true;
    b.innerHTML = 'Continue <svg class="arr" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>';
    var foot = q.querySelector('.qfoot');
    if (!foot) { foot = document.createElement('div'); foot.className = 'qfoot qfoot--again'; foot.innerHTML = '<span></span>'; q.appendChild(foot); }
    foot.appendChild(b);
  });
  function answered(k) {
    var name = { type: 'claim_type' }[k];
    return !!(name && val(name));
  }

  function show(i, focus) {
    var list = order();
    at = Math.max(0, Math.min(list.length - 1, i));
    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== list[at]; });
    // The bar starts a little filled so the first screen doesn't feel like a long road.
    bar.style.width = (12 + Math.round(88 * at / (list.length - 1))) + '%';
    var left = list.length - at - 1;
    count.textContent = 'Question ' + (at + 1) + ' of ' + list.length + ' · ' +
      (left === 0 ? 'last step' : left >= 2 ? 'about 1 min left' : 'under a minute left');
    back.hidden = at === 0;
    errorBox.hidden = true;
    refresh();
    summary();
    tips(list[at]);
    var again = screens[list[at]].querySelector('.q__again');
    if (again) again.hidden = !answered(list[at]);
    stepSeen(list[at]);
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
    var showQ = need();
    Object.keys(showQ).forEach(function (k) { var el = form.querySelector('[data-show="' + k + '"]'); if (el) el.hidden = !showQ[k]; });
    showCut();
    if (picked) picked.textContent = items.length + ' selected';
    if (side) summary();
  }

  // Which follow-up questions apply. Each one changes the verdict only in these cases (see case/check.ts).
  function need() {
    var items = Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (i) { return i.value; });
    var reason = val('reason');
    return {
      room_limit: items.indexOf('room_rent') > -1,
      addon: items.indexOf('non_payable') > -1,
      accident: reason === 'waiting_initial' || reason === 'waiting_ped',
      cover: reason === 'waiting_initial' || reason === 'waiting_ped' || reason === 'non_disclosure',
      cashless: reason === 'documents'
    };
  }
  function clause() { return val('claim_type') === 'rejected' ? val('clause_named2') : val('clause_named'); }

  // ---------- Running summary (laptops and tablets) ----------
  var NAMES = {
    claim_type: { short_paid: 'Paid less than bill', rejected: 'Rejected' },
    cashless: { yes: 'Cashless', no: 'Reimbursement' },
    items: { room_rent: 'Room rent', non_payable: 'Non-payable', reasonable_customary: 'R&C', copay: 'Co-pay', deductible: 'Deductible', sub_limit: 'Sub-limit', other: 'Other' },
    reason: { waiting_ped: 'Waiting period / PED', waiting_initial: 'First 30 days', non_disclosure: 'Non-disclosure', not_justified: 'Not needed', exclusion: 'Exclusion', documents: 'Documents', other: 'Other' },
    yn: { yes: 'Yes', no: 'No', unsure: 'Not sure' },
    cover: { lt1: 'Under 1 year', '1to3': '1 to 3 years', '3to5': '3 to 5 years', '5plus': '5+ years' }
  };
  function summary() {
    if (!sumList) return;
    var list = order(), type = val('claim_type'), bill = amount('bill'), paid = amount('paid');
    var items = Array.prototype.map.call(form.querySelectorAll('[name="items"]:checked'), function (i) { return NAMES.items[i.value]; });
    var rows = [
      ['type', 'What happened', type ? NAMES.claim_type[type] : ''],
      ['amounts', type === 'rejected' ? 'Amount claimed' : 'Bill · Paid', bill ? (type === 'rejected' ? rupees(bill) : rupees(bill) + (paid != null ? ' · ' + rupees(paid) : '')) : '']
    ];
    if (type !== 'rejected' && bill && paid != null && paid <= bill) rows.push(['amounts', 'Amount cut', '<mark>' + rupees(bill - paid) + ' (' + Math.round((bill - paid) / bill * 100) + '%)</mark>', true]);
    if (type === 'rejected') rows.push(['reason', 'Reason', val('reason') ? NAMES.reason[val('reason')] : '']);
    else rows.push(['items', 'What was cut', items.join(', ')]);
    var sc = type === 'rejected' ? 'reason' : 'items', nq = need();
    if (val('room_limit') && nq.room_limit) rows.push(['items', 'Room-rent limit', NAMES.yn[val('room_limit')]]);
    if (nq.cover) rows.push(['reason', 'Insured without break', val('cover') ? NAMES.cover[val('cover')] : '']);
    if (nq.cashless) rows.push(['reason', 'How it was claimed', val('cashless') ? NAMES.cashless[val('cashless')] : '']);
    rows.push([sc, 'Clause named', clause() ? NAMES.yn[clause()] : '']);
    rows.push(['contact', 'Insurer', form.insurer.value.trim()]);
    var cur = list[at];
    sumTitle.textContent = cur === 'contact' ? 'Review your answers' : 'Your claim so far';
    sumList.innerHTML = rows.map(function (r) {
      var i = list.indexOf(r[0]);
      var v = r[2] ? (r[3] ? r[2] : esc(r[2])) : (r[0] === cur ? '<em class="is-now">Filling in…</em>' : '<em>—</em>');
      var edit = r[2] && i > -1 && i !== at ? ' <button type="button" class="sumlist__edit" data-go="' + i + '">Edit</button>' : '';
      return '<div><dt>' + r[1] + '</dt><dd>' + v + edit + '</dd></div>';
    }).join('');
  }
  if (sumList) sumList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-go]'); if (b) show(Number(b.getAttribute('data-go')));
  });

  // ---------- A tip beside each question ----------
  var TIPS = {
    type: ['i-file', 'Keep your settlement letter handy', 'That’s all you need for the free check. No bill or policy yet, and nothing to upload.'],
    amounts: ['letter', 'Where to find it', ''],
    items: ['i-help', 'Don’t know a term?', 'Tick what looks closest. Insurers should also name the clause behind each cut; when none is named, that’s often worth asking about.'],
    reason: ['i-help', 'Not sure which one?', 'Pick the closest. A short follow-up may appear: waiting periods and some exclusions depend on how long you’ve been insured.'],
    contact: ['i-clock', 'Your result appears instantly', 'On this screen, with a case reference you can use with us on WhatsApp. If a TPA (like Medi Assist) sent the letter, type the insurer named on it, or the TPA.']
  };
  function tips(k) {
    if (!tip) return;
    var t = TIPS[k] || TIPS.type;
    if (t[0] === 'letter') {
      tip.innerHTML = '<p class="tip__title">Where to find it</p><div class="mapl" aria-hidden="true"><small>Settlement letter</small>' +
        '<span><em>Policy no.</em><em>••••2291</em></span><span class="is-on"><em>Amount claimed <i>1</i></em><em>1,84,300</em></span><span><em>Deductions</em><em>70,630</em></span><span class="is-on"><em>Amount approved <i>2</i></em><em>1,13,670</em></span><span><em>Mode</em><em>Cashless</em></span></div>' +
        '<p class="tip__note">Labels vary by insurer. Look for the total claimed and the final settled amount.</p>';
      return;
    }
    tip.innerHTML = '<p class="tip__title"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#' + t[0] + '"/></svg>' + t[1] + '</p><p class="tip__note">' + t[2] + '</p>';
  }

  function fail(msg) {
    errorBox.textContent = msg; errorBox.hidden = false;
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // Can we leave this screen? Returns an error message, or '' when fine.
  function problem(key) {
    var type = val('claim_type');
    if (key === 'type' && !type) return 'Choose whether the claim was paid less or rejected.';
    if (key === 'amounts') {
      var bill = amount('bill'), paid = amount('paid');
      if (!(bill >= 100)) return 'Enter the hospital bill amount.';
      if (type === 'short_paid' && paid == null) return 'Enter the amount the insurer paid.';
      if (type === 'short_paid' && paid > bill) return 'The amount paid should be less than the bill.';
    }
    if (key === 'items' && !form.querySelector('[name="items"]:checked')) return 'Tick at least one deduction you see on the letter.';
    if (key === 'reason' && !val('reason')) return 'Choose the reason the letter gives.';
    if (key === 'reason' && need().cover && !val('cover')) return 'Choose how long you’ve been insured without a break.';
    if (key === 'reason' && need().cashless && !val('cashless')) return 'Choose whether the claim was cashless or reimbursement.';
    if ((key === 'items' || key === 'reason') && !clause()) return 'Say whether the letter names a policy clause (“Not sure” is fine).';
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
    if (chip) { form.insurer.value = chip.getAttribute('data-fill'); form.name.focus(); summary(); }
  });
  back.addEventListener('click', function () { show(at - 1); });

  form.addEventListener('change', function (e) {
    if (!started) { started = true; event('check_start'); }
    errorBox.hidden = true;   // an answer was just given, so the old message no longer applies
    refresh();
    var q = e.target.closest('.q');
    if (!q || !q.hasAttribute('data-auto') || e.target.type !== 'radio') return;
    if (e.target.closest('.q__more')) return;           // a follow-up answer: wait for Next
    // Let the choice show as selected for a moment, then move on.
    setTimeout(function () { if (order()[at] === q.getAttribute('data-q')) next(); }, 220);
  });

  // Enter in a text field moves on (or goes to the next field on the last screen).
  form.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.type === 'checkbox' || e.target.type === 'radio') return;
    if (order()[at] === 'contact') {
      if (e.target.name === 'insurer') { e.preventDefault(); form.name.focus(); }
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
    // Only answers to questions that were on screen are sent (a follow-up hidden by a later change is dropped).
    var nq = need();
    var answers = {
      claim_type: type, items: items,
      cashless: !nq.cashless ? null : val('cashless') === 'yes' ? true : val('cashless') === 'no' ? false : null,
      bill: amount('bill'), paid: type === 'short_paid' ? amount('paid') : 0,
      cover: nq.cover ? val('cover') : null, accident: nq.accident ? val('accident') : null,
      room_limit: nq.room_limit ? val('room_limit') : null, addon: nq.addon ? val('addon') : null, clause_named: clause()
    };
    if (form.insurer.value.trim().length < 2) return fail("Enter your insurer's name, or tap one above.");
    if (!form.name.value.trim()) return fail('Enter your name.');
    if (!phoneOk()) return fail('Enter a 10-digit Indian mobile number for WhatsApp.');
    if (!form.consent.checked || !form.owner.checked) return fail('Please tick both boxes to continue.');

    sendBtn.disabled = true; sendBtn.textContent = 'Checking…';
    post('case', {
      action: 'check', name: form.name.value, whatsapp: form.whatsapp.value, insurer: form.insurer.value,
      consent: true, consent_version: CONSENT_VERSION, website: form.website.value,
      answers: answers, source: src().s, campaign: src().c || null
    }).then(function (d) {
      var saved = { ref: d.ref, secret: d.secret, name: form.name.value.trim(), result: d.result, insurer: form.insurer.value.trim(), bill: amount('bill') };
      try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (e2) {}
      showResult(saved);
    }).catch(function (err) {
      fail(err.message);
    }).then(function () { sendBtn.disabled = false; sendBtn.innerHTML = 'See my result ' + ARROW; });
  });

  // ---------- Result ----------
  var LABEL = { challengeable: 'Often challengeable', depends: 'Depends on your documents', valid: 'Usually valid' };
  var CHIP = { challengeable: 'amber', depends: 'lav', valid: 'green' };
  var RANK = { challengeable: 0, depends: 1, valid: 2 };
  var TICK = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-tick"/></svg>';
  var ARROW = '<svg class="arr" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>';
  function gauge(overall) {
    // Needle: green (left) = usually valid, lavender (top) = depends, amber (right) = worth challenging.
    var ang = overall === 'worth_challenging' ? 38 : overall === 'maybe' ? 0 : -38;
    return '<svg class="gauge" viewBox="0 0 120 70" aria-hidden="true">' +
      '<path d="M14 62a46 46 0 0 1 25-41" class="g-green"/><path d="M45 18a46 46 0 0 1 30 0" class="g-lav"/><path d="M81 21a46 46 0 0 1 25 41" class="g-amber"/>' +
      '<g transform="rotate(' + ang + ' 60 62)"><path d="M60 62L60 26" class="g-needle"/></g><circle cx="60" cy="62" r="4" class="g-hub"/></svg>';
  }
  function showResult(c) {
    var r = c.result, quiet = r.overall === 'likely_valid';
    var counts = r.counts || { challengeable: 0, depends: 0, valid: 0 };
    r.points.forEach(function (p) { if (!r.counts) counts[p.verdict] = (counts[p.verdict] || 0) + 1; });
    var total = Math.max(1, counts.challengeable + counts.depends + counts.valid);
    var headline = r.overall === 'worth_challenging' ? 'Some of this looks worth challenging'
      : r.overall === 'maybe' ? 'It depends on what your documents say' : 'These cuts look like they follow the rules';
    var intro = r.overall === 'worth_challenging'
      ? 'Based on your answers, part of the ' + (r.disputed ? rupees(r.disputed) + ' ' : '') + 'cut may not follow the rules. Other parts look fair, and we’ll say so. Here’s what we found.'
      : r.overall === 'maybe'
      ? 'Your answers don’t settle it either way. Whether the cuts hold up depends on what your bill and policy say. Here’s what we found.'
      : 'From your answers, the deductions look like standard policy terms. The kit checks them line by line, but it may not find anything to recover. If you’re unsure, ask us on WhatsApp first.';
    var gaugeText = r.overall === 'worth_challenging' ? 'Worth challenging' : r.overall === 'maybe' ? 'Depends on your papers' : 'Likely valid';
    var pts = r.points.slice().sort(function (x, y) { return RANK[x.verdict] - RANK[y.verdict]; }).map(function (p) {
      return '<article class="rv rv--' + CHIP[p.verdict] + '"><div class="rv__head"><h3>' + esc(p.title) + '</h3><span class="vchip vchip--' + CHIP[p.verdict] + '">' + LABEL[p.verdict] + '</span></div><p>' + esc(p.why) + '</p></article>';
    }).join('');
    var mix = ['challengeable', 'depends', 'valid'].map(function (k) {
      return '<li><span class="vchip vchip--' + CHIP[k] + '">' + LABEL[k].replace(' on your documents', '') + '</span><i class="mixbar mixbar--' + CHIP[k] + '" style="--w:' + Math.round((counts[k] || 0) / total * 100) + '%"></i><b>' + (counts[k] || 0) + '</b></li>';
    }).join('');
    var paidPc = r.disputed && c.bill ? Math.round((c.bill - r.disputed) / c.bill * 100) : null;
    result.innerHTML =
      '<div class="res">' +
      '<div class="res__main">' +
        '<p class="res__meta"><span class="pill-note pill-note--green">✓ Check complete</span>Case reference <code class="done__ref">' + esc(c.ref) + '</code><span>saved for 90 days</span></p>' +
        '<h1 class="res__title">' + headline + '</h1>' +
        '<p class="res__intro">' + intro + '</p>' +
        '<div class="card overview">' +
          (r.disputed > 0 ? '<div class="ov ov--amt"><small>Amount in dispute</small><b>' + rupees(r.disputed) + '</b><p>Bill minus what the insurer paid. Not all of it may be recoverable.</p>' +
            (paidPc != null ? '<div class="qcut__bar" aria-hidden="true"><i style="width:' + paidPc + '%"></i><i></i></div><div class="qcut__key"><span>Paid ' + paidPc + '%</span><span>Cut ' + (100 - paidPc) + '%</span></div>' : '') + '</div>' : '') +
          '<div class="ov ov--mix"><small>What we found</small><ul class="mix">' + mix + '</ul></div>' +
          '<div class="ov ov--gauge">' + gauge(r.overall) + '<b>' + gaugeText + '</b><small>Overall, from your answers</small></div>' +
        '</div>' +
        '<a class="btn m-only res__jump" href="#offer" id="jump">' + (quiet ? 'See what the ₹99 kit includes' : 'Get my audit kit · ₹99') + ' ' + ARROW + '</a>' +
        '<div class="res__sec"><h2>Each type of cut, explained</h2><span>Sorted by what’s worth your attention</span></div>' +
        '<div class="rvs">' + pts + '</div>' +
        '<h2 class="res__h">What happens next</h2>' +
        '<ol class="card nexts"><li><small>01 · Now</small><b>Open the audit kit</b><p>₹99 once. Opens instantly after payment.</p></li><li><small>02 · 15–20 min</small><b>Type in your figures</b><p>From your bill, letter and policy. We check each line.</p></li><li><small>03 · Same day</small><b>Send your letter</b><p>To the insurer’s grievance officer, in your name.</p></li></ol>' +
      '</div>' +
      '<aside class="res__side">' +
        '<div class="card offer' + (quiet ? ' offer--quiet' : '') + '" id="offer">' +
          '<p class="offer__eyebrow">' + (quiet ? 'If you still want to be sure' : 'Recommended next step') + '</p>' +
          '<h3>Find out exactly what you can recover</h3>' +
          '<p class="offer__price">₹99 <span>one time · no share of recovery</span></p>' +
          '<div class="offer__peek" aria-hidden="true"><span class="offer__lock">Worked out in the kit</span><span><em>May be recoverable</em><i></i></span><span><em>Lines to challenge</em><i></i></span><span><em>Reply due from insurer</em><i></i></span></div>' +
          '<ul class="ticks">' +
            '<li>' + TICK + 'Every line of your bill checked against your policy and IRDAI rules</li>' +
            '<li>' + TICK + 'Which cuts are valid, so you only argue what the rules support</li>' +
            '<li>' + TICK + 'Grievance letter in your name, ready to send</li>' +
            '<li>' + TICK + 'Next steps and deadlines, 30 days access</li>' +
          '</ul>' +
          '<button class="btn" type="button" id="pay">Get my audit kit · ₹99 ' + ARROW + '</button>' +
          '<p class="offer__small" id="pay-note"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-lock"/></svg>Secure payment by Razorpay · UPI, cards, net banking</p>' +
        '</div>' +
        '<a class="card unsure" href="' + wa('Hi HonestClaim, my case reference is ' + c.ref + '. I have a question about my claim.') + '" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-chat"/></svg><span><b>Not sure yet?</b> Ask us on WhatsApp with ' + esc(c.ref) + '</span></a>' +
        '<p class="claim__small">You file the complaint yourself. No one can promise the outcome; we make sure your case is stated correctly.</p>' +
        '<p class="claim__small"><a href="/check?new" id="again">Check another claim</a></p>' +
      '</aside>' +
      '</div>';
    document.getElementById('qlayout').hidden = true; if (prog) prog.hidden = true; result.hidden = false;
    if (stepper) Array.prototype.forEach.call(stepper.children, function (li, i) { li.className = i === 0 ? 'is-done' : i === 1 ? 'is-on' : ''; if (i === 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    result.focus(); window.scrollTo({ top: 0 });
    document.getElementById('pay').addEventListener('click', function () { showCheckout(c); });
    var jump = document.getElementById('jump'); if (jump && !quiet) jump.addEventListener('click', function (e) { e.preventDefault(); showCheckout(c); });
    document.getElementById('again').addEventListener('click', function () { try { localStorage.removeItem(STORE); } catch (e) {} });
  }


  // ---------- Checkout: what ₹99 buys, then Razorpay ----------
  function setStep(n) {
    if (!stepper) return;
    Array.prototype.forEach.call(stepper.children, function (li, i) { li.className = i < n - 1 ? 'is-done' : i === n - 1 ? 'is-on' : ''; if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
  }
  function showCheckout(c) {
    var r = c.result, rej = (c.result.points || []).length && c.bill && !r.disputed;
    var CH = { challengeable: ['amber', 'Challenge'], depends: ['lav', 'Depends'], valid: ['green', 'Valid'] };
    var lines = r.points.slice(0, 3).map(function (p) { return '<span><em>' + esc(p.title) + '</em><i class="vchip vchip--' + CH[p.verdict][0] + '">' + CH[p.verdict][1] + '</i></span>'; }).join('');
    var Y = '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-tick"/></svg>', N = '<span class="co__no">—</span>';
    var rows = [['Which types of cut may be worth challenging', 1], ['Every bill line checked against your policy', 0], ['Exact amount that may be recoverable', 0], ['Grievance letter in your name', 0], ['Deadlines and escalation path', 0]];
    result.innerHTML =
      '<div class="co">' +
      '<div class="co__main">' +
        '<button type="button" class="qback" id="co-back"><span aria-hidden="true">‹</span> Back to your result</button>' +
        '<h1 class="co__title">Your audit kit: everything you need to challenge the cut</h1>' +
        '<p class="co__lead">For case <code class="done__ref">' + esc(c.ref) + '</code>. Type in the figures from your papers and the kit checks every line, works out what may be recoverable, and writes your letter.</p>' +
        '<div class="deliv">' +
          '<div class="card dl"><div class="dl__art" aria-hidden="true"><div class="mdoc"><p class="mdoc__top"><b>Claim audit report</b><span>Preview</span></p>' +
            '<div class="mdoc__kpi"><span><small>Amount cut</small><b>' + (r.disputed ? rupees(r.disputed) : '—') + '</b></span><span class="is-hl"><small>May be recoverable</small><b class="blur">₹00,000</b></span></div>' + lines + '</div></div>' +
            '<div class="dl__txt"><small>01</small><b>Line-by-line audit report</b><p>Every deduction checked against your policy and IRDAI rules, with the reason in plain words.</p></div></div>' +
          '<div class="card dl"><div class="dl__art" aria-hidden="true"><div class="mdoc"><p class="mdoc__to">To: Grievance Officer</p><p class="mdoc__re"><b>Re: ' + (r.disputed ? 'Short settlement' : 'Rejection') + ' of claim</b></p><i class="ln"></i><i class="ln y"></i><i class="ln"></i><i class="ln s"></i><p class="mdoc__sig">' + esc(c.name || '') + '</p></div></div>' +
            '<div class="dl__txt"><small>02</small><b>Grievance letter</b><p>In your name, citing the right rules. Ready to email or print.</p></div></div>' +
          '<div class="card dl"><div class="dl__art" aria-hidden="true"><div class="mdoc mdoc--steps"><span class="on"><em>Send to insurer</em><small>Today</small></span><span><em>Reply due</em><small>14 days</small></span><span><em>Bima Bharosa</em><small>If needed</small></span><span><em>Ombudsman</em><small>Within 1 yr</small></span></div></div>' +
            '<div class="dl__txt"><small>03</small><b>Next steps and dates</b><p>Exactly where to send it and what to do if there’s no reply.</p></div></div>' +
        '</div>' +
        '<div class="card cotable"><table><thead><tr><th>What you get</th><th>Free check</th><th>Audit kit · ₹99</th></tr></thead><tbody>' +
          rows.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + (x[1] ? Y : N) + '</td><td>' + Y + '</td></tr>'; }).join('') + '</tbody></table></div>' +
      '</div>' +
      '<aside class="co__side">' +
        '<div class="card order">' +
          '<p class="order__top"><b>Order summary</b><code>' + esc(c.ref) + '</code></p>' +
          '<p class="order__row"><span>Audit kit: report and grievance letter</span><b>₹99</b></p>' +
          '<p class="order__row"><span>Share of what you recover</span><b class="ok">₹0, ever</b></p>' +
          '<p class="order__total"><span>Total today</span><b>₹99</b></p>' +
          '<fieldset class="methods"><legend class="sr">Payment method</legend>' +
            '<label><input type="radio" name="method" value="upi" checked><span>UPI</span><small>Any UPI app</small></label>' +
            '<label><input type="radio" name="method" value="card"><span>Debit or credit card</span><small>All major cards</small></label>' +
            '<label><input type="radio" name="method" value="netbanking"><span>Net banking</span><small>All major banks</small></label>' +
          '</fieldset>' +
          '<button class="btn" type="button" id="pay">Pay ₹99 and open my kit ' + ARROW + '</button>' +
          '<p class="offer__small" id="pay-note"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-lock"/></svg>Processed securely by Razorpay</p>' +
          '<ul class="order__promise">' +
            '<li><b>Opens instantly</b> on this site after payment. 30 days access.</li>' +
            '<li><b>Still no uploads.</b> You type only the figures needed.</li>' +
            '<li><b>Honest output.</b> If nothing is worth challenging, the kit says so and won’t suggest a letter.</li>' +
          '</ul>' +
        '</div>' +
        '<p class="claim__small">Have your item-wise hospital bill and policy document ready. Most people finish in 15–20 minutes. <a href="/refunds">Refunds and delivery</a></p>' +
      '</aside>' +
      '</div>';
    setStep(3); window.scrollTo({ top: 0 }); result.focus({ preventScroll: true });
    document.getElementById('co-back').addEventListener('click', function () { showResult(c); });
    document.getElementById('pay').addEventListener('click', function () { pay(c); });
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
        prefill: { name: o.name, contact: o.contact, method: (document.querySelector('input[name="method"]:checked') || {}).value || undefined }, notes: { ref: o.ref },
        theme: { color: '#5641E5' },
        handler: function (resp) {
          payNote('Payment received. Opening your kit…');
          post('pay', { action: 'verify', ref: c.ref, secret: c.secret, razorpay_order_id: resp.razorpay_order_id, razorpay_payment_id: resp.razorpay_payment_id, razorpay_signature: resp.razorpay_signature })
            .then(function (d) { try { localStorage.removeItem(STORE); } catch (e) {} location.href = d.kit_url; })
            .catch(function (err) {
              payNote(esc(err.message) + ' <a href="' + wa('Hi HonestClaim, I paid for the kit for case ' + c.ref + ' (payment ' + resp.razorpay_payment_id + ') but could not open it.') + '">Message us on WhatsApp</a> and we will send your kit link.');
            });
        },
        modal: { ondismiss: function () { btn.disabled = false; btn.innerHTML = 'Pay ₹99 and open my kit ' + ARROW; } }
      });
      rz.on('payment.failed', function () { payNote('The payment did not go through. You have not been charged twice; try again, or message us on WhatsApp.'); });
      rz.open();
    }).catch(function (err) {
      btn.disabled = false; btn.innerHTML = 'Pay ₹99 and open my kit ' + ARROW;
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
