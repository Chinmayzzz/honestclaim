// HonestClaim: the ₹99 audit kit.
// The customer types what their settlement/rejection letter, bill and policy say, step by step.
// The "kit" Edge Function checks every line and returns the report and grievance letter.
// A draft is kept in this browser while they work; the server keeps the last generated version.

(function () {
  'use strict';

  var FN = 'https://ostelutjsqabugyabqtf.supabase.co/functions/v1/kit';
  var WA = '917428078267';
  var t = new URLSearchParams(location.search).get('t') || '';
  var intro = document.getElementById('kit-intro');
  var errBox = document.getElementById('kit-error');
  var nav = document.getElementById('kit-nav');
  var form = document.getElementById('kit-form');
  var report = document.getElementById('report');
  var help = document.getElementById('help');
  var layout = document.getElementById('kitlayout');
  var loading = document.getElementById('kit-loading');
  var live = document.getElementById('klive');
  var titleEl = document.getElementById('kit-title');
  var stepNo = document.getElementById('kit-step-no');
  var caseEl = document.getElementById('kit-case');
  var daysEl = document.getElementById('kit-days');
  var stepper = document.getElementById('stepper');
  var ARROW = '<svg class="arr" aria-hidden="true" viewBox="0 0 24 24"><use href="#i-arrow"/></svg>';
  function ic(id) { return '<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#' + id + '"/></svg>'; }
  var K = null, S = null, step = 0, DRAFT = 'hc_kit_' + t.slice(0, 24);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rupees(n) { return '₹' + Math.round(n || 0).toLocaleString('en-IN'); }
  function range(lo, hi) { return lo > 0 ? rupees(lo) + (hi > lo ? '–' + rupees(hi) : '') : 'Up to ' + rupees(hi); }
  function money(v) { var d = String(v == null ? '' : v).replace(/\D/g, '').slice(0, 9); return d ? Number(d).toLocaleString('en-IN') : ''; }
  function nice(iso) { if (!iso) return ''; var d = new Date(iso + 'T00:00:00'); return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function post(body) {
    return fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d; }); });
  }
  function fail(msg) { errBox.textContent = msg; errBox.hidden = false; if (loading) loading.hidden = true; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function wa(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text); }

  // ---------- small form builders ----------
  function get(path) { return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, S); }
  function set(path, v) {
    var ks = path.split('.'), o = S;
    for (var i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
    o[ks[ks.length - 1]] = v;
  }
  var uid = 0;
  function input(path, label, type, opts) {
    opts = opts || {}; var id = 'f' + (++uid); var v = get(path); v = v == null ? '' : v;
    var attrs = ' id="' + id + '" data-path="' + path + '"' + (opts.ph ? ' placeholder="' + esc(opts.ph) + '"' : '') + (opts.max ? ' maxlength="' + opts.max + '"' : '');
    var el = type === 'money'
      ? '<div class="field__rupee"><span aria-hidden="true">₹</span><input type="text" inputmode="numeric" autocomplete="off" data-money' + attrs + ' value="' + esc(money(v)) + '"></div>'
      : '<input type="' + (type || 'text') + '"' + (type === 'number' ? ' inputmode="decimal" min="0"' : '') + attrs + ' value="' + esc(v) + '">';
    return '<div class="field"' + (opts.show ? ' data-when="' + opts.show + '"' : '') + '><label for="' + id + '">' + esc(label) + '</label>' + el + (opts.help ? '<p class="field__help">' + esc(opts.help) + '</p>' : '') + '</div>';
  }
  function radios(path, label, options, opts) {
    opts = opts || {}; var id = 'q' + (++uid); var v = get(path);
    return '<div class="field"' + (opts.show ? ' data-when="' + opts.show + '"' : '') + '><span class="field__label" id="' + id + '">' + esc(label) + '</span><div class="choice' + (options.length === 3 ? ' choice--3' : '') + '" role="radiogroup" aria-labelledby="' + id + '">' +
      options.map(function (o) { return '<label class="choice__opt"><input type="radio" name="' + id + '" data-path="' + path + '" value="' + o[0] + '"' + (v === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>'; }).join('') +
      '</div>' + (opts.help ? '<p class="field__help">' + esc(opts.help) + '</p>' : '') + '</div>';
  }
  function yn(path, label, opts) { return radios(path, label, [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']], opts); }
  function select(path, label, options, opts) {
    opts = opts || {}; var id = 'f' + (++uid); var v = get(path) || '';
    return '<div class="field"' + (opts.show ? ' data-when="' + opts.show + '"' : '') + '><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '" data-path="' + path + '"><option value="">Choose…</option>' +
      options.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></div>';
  }
  function part(title, body, note) { return '<fieldset class="claim__part"><legend>' + esc(title) + '</legend>' + (note ? '<p class="claim__note">' + note + '</p>' : '') + body + '</fieldset>'; }

  // ---------- steps ----------
  var HEADS = [['room', 'Room charges'], ['icu', 'ICU charges'], ['doctor', 'Doctor / consultation'], ['nursing', 'Nursing'], ['surgeon', 'Surgeon'], ['anaesthetist', 'Anaesthetist'], ['ot', 'Operation theatre'], ['procedure', 'Procedure / package'], ['pharmacy', 'Pharmacy / medicines'], ['consumables', 'Consumables'], ['implants', 'Implants'], ['diagnostics', 'Tests (lab, scans)'], ['other', 'Other']];
  var TYPES = [['room_excess', 'Room rent above the limit'], ['proportionate', 'Proportionate deduction'], ['non_payable', 'Non-payable item / consumable'], ['rc', '“Reasonable and customary” cut'], ['copay', 'Co-payment'], ['deductible', 'Deductible'], ['sub_limit', 'Sub-limit'], ['discount', 'Hospital discount'], ['other', 'Something else']];
  var REASONS = [['waiting_ped', 'Pre-existing disease waiting period'], ['waiting_specific', 'Waiting period for a specific disease or surgery'], ['waiting_initial', 'First 30 days of the policy'], ['non_disclosure', 'Non-disclosure when buying the policy'], ['not_justified', 'Hospitalisation not needed / could be OPD'], ['exclusion', 'A policy exclusion'], ['documents', 'Missing documents or late intimation'], ['other', 'Something else']];

  function stepsFor() {
    var common = { title: 'Claim details', sub: 'Claim no., dates, hospital', lead: 'From your settlement or rejection letter. These go on your grievance letter.', html: function () {
      return part('The claim', '<div class="grid2">' +
          input('details.claim_no', 'Claim number', 'text', { max: 40 }) + input('details.policy_no', 'Policy number', 'text', { max: 40 }) +
          input('details.patient', 'Patient name', 'text', { max: 80 }) + input('details.holder', 'Your name (who signs the letter)', 'text', { max: 80 }) +
          input('details.relation', 'You are the…', 'text', { ph: 'Policyholder / son of the patient', max: 40 }) + input('details.letter_date', K.claim_type === 'rejected' ? 'Date of the rejection letter' : 'Date of the settlement letter', 'date') +
          input('details.hospital', 'Hospital', 'text', { max: 120 }) + input('details.city', 'City', 'text', { max: 60 }) +
          input('details.admit', 'Admission date', 'date') + input('details.discharge', 'Discharge date', 'date') +
        '</div>') +
        part('Where the letter goes', input('details.gro', "Insurer's grievance email or address (optional)", 'text', { help: 'Often printed on the settlement letter, or on the insurer’s “Grievance redressal” page.', max: 160 }) +
          '<div class="grid2">' + input('details.email', 'Your email (optional, shown on the letter)', 'email', { max: 120 }) + input('details.phone', 'Your phone (shown on the letter)', 'tel', { max: 20 }) + '</div>');
    } };
    if (K.claim_type === 'rejected') {
      return [common, { title: 'Rejection', sub: 'Reason, clause, your cover', lead: 'What the rejection letter says, and how long you’ve been insured.', html: function () {
        return part('What the letter says',
          select('reject.reason', 'Reason given for the rejection', REASONS) +
          input('details.reason_text', 'Reason in the letter’s own words (short)', 'text', { max: 300 }) +
          yn('reject.clause_named', 'Does the letter name a policy clause?') +
          input('reject.clause', 'Clause number, if named', 'text', { ph: 'e.g. 4.1 / Excl01', max: 120, show: 'reject.clause_named=yes' }) +
          input('reject.claimed', 'Amount you claimed', 'money')) +
        part('Your cover', input('policy.first_start', 'When did your cover first start (without a break, counting porting)?', 'date', { help: 'From your oldest policy schedule.' }) +
          yn('policy.cashless', 'Was it a cashless claim?')) +
        part('A few facts',
          yn('reject.diagnosed_before', 'Was the condition diagnosed or treated before your cover started?', { show: 'reject.reason=waiting_ped|waiting_specific' }) +
          input('reject.waiting_months', 'Waiting period the insurer says applies (months)', 'number', { show: 'reject.reason=waiting_ped|waiting_specific' }) +
          yn('reject.heart_bp_sugar', 'Is it a heart, blood pressure or diabetes condition?', { show: 'reject.reason=waiting_specific' }) +
          yn('reject.accident', 'Was the treatment because of an accident?', { show: 'reject.reason=waiting_initial' }) +
          yn('reject.disclosed', 'Did you mention the condition in the proposal form?', { show: 'reject.reason=non_disclosure' }) +
          yn('reject.tests_at_proposal', 'Did the insurer do medical tests before issuing the policy?', { show: 'reject.reason=non_disclosure' }) +
          yn('reject.specialist', 'Has the insurer shared a specialist doctor’s opinion against admission?', { show: 'reject.reason=not_justified' }) +
          yn('reject.day_care', 'Was it a day-care procedure (no overnight stay needed)?', { show: 'reject.reason=not_justified' }) +
          yn('reject.docs_asked', 'Did the insurer ask you in writing for the missing document?', { show: 'reject.reason=documents' }) +
          select('reject.exclusion', 'Is the exclusion about any of these? (otherwise leave blank)', K.lists.exclusions.map(function (e) { return [e.key, e.label]; }), { show: 'reject.reason=exclusion' }),
          'Answer the ones that apply. Leave the rest.');
      } }];
    }
    return [common,
      { title: 'Policy details', sub: 'Room limit, add-ons, co-pay', lead: 'From your policy schedule. We use these to check every cut.', html: function () {
        return part('Your policy schedule',
          radios('policy.room_limit', 'Room-rent limit in your policy', [['amount', 'A limit per day'], ['none', 'No limit'], ['unsure', 'Not sure']], { help: 'If the limit is a % of sum insured (e.g. 1%), work out the rupee amount per day.' }) +
          input('policy.room_limit_amount', 'Room-rent limit per day', 'money', { show: 'policy.room_limit=amount' }) +
          yn('policy.addon', 'Do you have a consumables or “non-payable items” add-on?') +
          yn('policy.network', 'Was the hospital in the insurer’s network?') +
          yn('policy.copay_in_policy', 'Does your policy have a co-payment?') +
          input('policy.copay_pct', 'Co-payment %', 'number', { show: 'policy.copay_in_policy=yes' }) +
          yn('policy.deductible_in_schedule', 'If a deductible was taken: is it in your policy schedule?'));
      } },
      { title: 'Hospital bill', sub: 'Bill by head, amount paid', lead: 'Copy the totals from the summary page of your final bill. We check them as you type.', html: function () {
        var heads = HEADS.map(function (h) { return input('bill.' + h[0], h[1], 'money'); }).join('');
        return part('The room', '<div class="grid2">' + input('stay.room_days', 'Days in the room (not ICU)', 'number') + input('stay.rent', 'Room rent per day you were charged', 'money') + '</div>' +
            yn('stay.flat_pricing', 'Does the hospital charge the same doctor, nursing and OT rates for every room type?', { help: 'The hospital’s tariff card shows this. Choose Not sure if you don’t know.' })) +
          part('Final hospital bill, by head', '<div class="heads">' + heads + '</div><p class="sum" id="bill-sum"></p>', 'Copy the totals from the summary page of the final bill. Leave a head empty if it is not on your bill.') +
          part('What the insurer paid', input('paid', 'Amount paid by the insurer', 'money'));
      } },
      { title: 'Deductions', sub: 'Each line the insurer cut', lead: 'One row for each line on the settlement letter. Each is checked as you type.', html: function () {
        var lines = (S.lines || []).map(function (l, n) { return lineHtml(n); }).join('');
        return part('Each deduction on the settlement letter', '<div id="lines" style="display:grid;gap:1rem">' + lines + '</div>' +
          '<button class="btn btn--ghost" type="button" id="add-line">Add a deduction</button><p class="sum" id="line-sum"></p>',
          'Add one row per line the insurer cut, with the amount. For non-payable items, add one row per item or group.');
      } }];
  }

  function lineHtml(n) {
    var p = 'lines.' + n + '.', l = S.lines[n] || {};
    var item = K.lists.items.filter(function (i) { return i.key === l.item; })[0];
    return '<div class="line" data-line="' + n + '"><div class="line__top"><span>Deduction ' + (n + 1) + '</span><button class="line__remove" type="button" data-remove="' + n + '">Remove</button></div>' +
      '<div class="grid2">' + select(p + 'type', 'Type', TYPES) + input(p + 'amount', 'Amount deducted', 'money') + '</div>' +
      input(p + 'label', 'Description on the letter', 'text', { max: 120, ph: 'e.g. Sterile gloves' }) +
      (l.type === 'non_payable' ? select(p + 'item', 'Which kind of item?', K.lists.items.map(function (i) { return [i.key, i.label]; })) +
        (item && item.when ? yn(p + 'cond', item.when) : '') : '') +
      (l.type === 'rc' ? yn(p + 'basis', 'Did the insurer give any comparison or basis for the cut?') : '') +
      (l.type === 'sub_limit' ? yn(p + 'in_policy', 'Is this cap written in your policy for this treatment?') : '') +
      '</div>';
  }


  // ---------- live total (runs the server's rules without saving) ----------
  var pvTimer = null, pvSeq = 0;
  function setStepper(n) {
    if (!stepper) return;
    Array.prototype.forEach.call(stepper.children, function (li, i) {
      li.className = i < n - 1 ? 'is-done' : i === n - 1 ? 'is-on' : '';
      if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  function facts() {
    var lim = Number(get('policy.room_limit_amount')) || 0, rent = Number(get('stay.rent')) || 0, mode = get('policy.room_limit');
    var rows = [];
    if (mode === 'none') rows.push(['Room-rent limit', 'No limit']);
    else if (lim) rows.push(['Room-rent limit', rupees(lim) + '/day']);
    if (rent) rows.push(['Room you stayed in', rupees(rent) + '/day']);
    if (lim && rent > lim) rows.push(['Proportion paid', (lim / rent * 100).toFixed(1) + '%']);
    if (get('policy.addon')) rows.push(['Consumables add-on', { yes: 'Yes', no: 'No', unsure: 'Not sure' }[get('policy.addon')]]);
    if (get('policy.copay_in_policy') === 'yes' && get('policy.copay_pct')) rows.push(['Co-pay', get('policy.copay_pct') + '%']);
    if (!rows.length) return '';
    return '<div class="card kfacts"><p class="kfacts__top">Policy facts we’re using</p><dl>' + rows.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' +
      (lim && rent > lim ? '<p class="kfacts__note mono">Only doctor, nursing, OT and procedure charges can be cut in proportion. Medicines, tests, implants and ICU are exempt.</p>' : '') + '</div>';
  }
  function liveHtml(p) {
    var rej = K.claim_type === 'rejected';
    if (!p) return '<div class="kcard"><div class="kcard__top"><span>May be recoverable</span></div><b class="kcard__amt">—</b><p class="kcard__sub">Fills in as you enter your bill and the deductions.</p></div>' + facts();
    var t = p.totals, rows = p.rows || [];
    var list = rows.filter(function (r) { return r.verdict !== 'valid' && r.recoverable > 0; }).slice(0, 6).map(function (r) {
      return '<li><span>' + esc(r.label) + '</span><b>' + rupees(r.recoverable) + '</b></li>'; }).join('');
    var validAmt = rows.filter(function (r) { return r.verdict === 'valid'; }).reduce(function (a, r) { return a + r.amount; }, 0);
    return '<div class="kcard"><div class="kcard__top"><span>May be recoverable</span><i class="kcard__live">Live</i></div>' +
      '<b class="kcard__amt">' + (t.high > 0 ? range(t.low, t.high) : '₹0') + '</b>' +
      '<p class="kcard__sub">' + (p.deducted ? 'of ' + rupees(p.deducted) + (rej ? ' claimed' : ' cut') + ' · ' : '') + 'updates as you type</p>' +
      (list ? '<ul class="kcard__list">' + list + '</ul>' : '') +
      (!rej && validAmt ? '<p class="kcard__valid"><span>Valid cuts, not worth arguing</span><b>' + rupees(validAmt) + '</b></p>' : '') + '</div>' + facts();
  }
  function preview() {
    if (!live) return;
    clearTimeout(pvTimer);
    var hasData = K.claim_type === 'rejected' ? Number(get('reject.claimed')) > 0 : (S.lines || []).some(function (l) { return Number(l.amount) > 0; });
    if (!hasData) { live.innerHTML = liveHtml(null); return; }
    pvTimer = setTimeout(function () {
      var my = ++pvSeq;
      live.classList.add('is-busy');
      post({ action: 'preview', t: t, inputs: S }).then(function (d) {
        if (my !== pvSeq) return; live.innerHTML = liveHtml(d.preview);
      }).catch(function () {}).then(function () { if (my === pvSeq) live.classList.remove('is-busy'); });
    }, 650);
  }

  // ---------- render and wire ----------
  function save() { try { localStorage.setItem(DRAFT, JSON.stringify(S)); } catch (e) {} }
  function whenOk(rule) {
    var m = rule.split('='); var v = get(m[0]);
    return m[1].split('|').indexOf(String(v)) > -1;
  }
  function applyWhen() {
    Array.prototype.forEach.call(form.querySelectorAll('[data-when]'), function (el) { el.hidden = !whenOk(el.getAttribute('data-when')); });
    var bs = document.getElementById('bill-sum');
    if (bs) { var tot = HEADS.reduce(function (a, h) { return a + (Number(get('bill.' + h[0])) || 0); }, 0); bs.textContent = tot ? 'Bill total: ' + rupees(tot) + (S.paid && tot >= Number(S.paid) ? ' · Deducted: ' + rupees(tot - Number(S.paid)) : '') : ''; }
    var ls = document.getElementById('line-sum');
    if (ls) { var sum = (S.lines || []).reduce(function (a, l) { return a + (Number(l.amount) || 0); }, 0); ls.textContent = sum ? 'Deductions entered: ' + rupees(sum) : ''; }
  }
  var steps;
  function render() {
    steps = stepsFor();
    nav.innerHTML = steps.map(function (s, i) {
      var st = i < step ? 'is-done' : i === step ? 'is-on' : '';
      return '<button type="button" class="kstep ' + st + '" data-step="' + i + '"' + (i === step ? ' aria-current="step"' : '') + '><i>' + (i < step ? '' : i + 1) + '</i><span><b>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></span></button>';
    }).join('') +
      '<button type="button" class="kstep' + (K.result ? ' is-ready' : '') + '" data-step="' + (K.result ? 'report' : 'last') + '"><i>' + (steps.length + 1) + '</i><span><b>Review &amp; generate</b><small>' + (K.result ? 'Report ready · open it' : 'Report and letter') + '</small></span></button>';
    stepNo.textContent = 'Step ' + (step + 1) + ' of ' + (steps.length + 1);
    titleEl.textContent = steps[step].title;
    intro.textContent = steps[step].lead;
    form.innerHTML = steps[step].html() +
      '<div class="qfoot kit__bar">' + (step > 0 ? '<button class="qback" type="button" data-go="-1"><span aria-hidden="true">‹</span> ' + esc(steps[step - 1].title) + '</button>' : '<span></span>') +
      (step < steps.length - 1 ? '<button class="btn" type="button" data-go="1">Continue ' + ARROW + '</button>' : '<button class="btn" type="submit" id="make"><span class="m-hide">Review &amp; generate report</span><span class="m-only">Generate report</span> ' + ARROW + '</button>') + '</div>';
    layout.hidden = false; report.hidden = true; if (loading) loading.hidden = true;
    setStepper(3);
    applyWhen();
    preview();
  }
  form.addEventListener('input', function (e) {
    var p = e.target.getAttribute('data-path'); if (!p) return;
    if (e.target.hasAttribute('data-money')) {
      // Keep plain digits in the saved answers; show Indian commas in the box.
      var d = e.target.value.replace(/\D/g, '').slice(0, 9);
      e.target.value = money(d);
      set(p, d);
    } else set(p, e.target.value);
    save(); applyWhen(); preview();
  });
  form.addEventListener('change', function (e) {
    var p = e.target.getAttribute('data-path'); if (!p) return;
    if (!e.target.hasAttribute('data-money')) set(p, e.target.value);
    save();
    if (/^lines\.\d+\.(type|item)$/.test(p)) { var y = window.scrollY; render(); window.scrollTo(0, y); } else { applyWhen(); preview(); }
  });
  form.addEventListener('click', function (e) {
    var gb = e.target.closest('[data-go]'); var go = gb && gb.getAttribute('data-go');
    if (go) { step = Math.max(0, Math.min(steps.length - 1, step + Number(go))); render(); window.scrollTo({ top: 0 }); return; }
    if (e.target.id === 'add-line') { S.lines = S.lines || []; S.lines.push({ type: '' }); save(); render(); var ls = form.querySelectorAll('.line'); if (ls.length) ls[ls.length - 1].scrollIntoView({ block: 'center' }); return; }
    var rm = e.target.getAttribute('data-remove');
    if (rm != null) { S.lines.splice(Number(rm), 1); save(); render(); }
  });
  nav.addEventListener('click', function (e) {
    var s;
    var b = e.target.closest('[data-step]'); if (!b) return; s = b.getAttribute('data-step');
    if (s === 'report') return showReport(K.result);
    step = s === 'last' ? steps.length - 1 : Number(s); render(); window.scrollTo({ top: 0 });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); errBox.hidden = true;
    var btn = document.getElementById('make'); btn.disabled = true; btn.textContent = 'Checking…';
    post({ action: 'generate', t: t, inputs: S }).then(function (d) { K.result = d.result; showReport(d.result); })
      .catch(function (err) { fail(err.message); }).then(function () { btn.disabled = false; btn.innerHTML = '<span class="m-hide">Review &amp; generate report</span><span class="m-only">Generate report</span> ' + ARROW; });
  });

  // ---------- printed report (PDF): its own layout, shown only when printing ----------
  var PV = { strong: '✓ Strong', arguable: '~ Arguable', valid: 'Valid' };
  // Letter for print: blanks to fill are highlighted, subject and numbered points in bold.
  function fmtLetter(text) {
    return esc(text).split('\n').map(function (l) {
      l = l.replace(/\{[^}\n]*\}|\([^)\n]*\b(?:date|number)\b[^)\n]*\)/gi, function (m) { return '<mark>' + m + '</mark>'; });
      if (/^Subject:/.test(l) || /^\d+\. .+: ₹[\d,]+\.?$/.test(l)) return '<b>' + l + '</b>';
      return l;
    }).join('\n');
  }
  function printHTML(r) {
    var rows = r.rows || [], tot = r.totals, d = r.deadlines, rej = r.claim_type === 'rejected', D = (S && S.details) || {};
    var fact = function (k, v) { return v ? '<div><dt>' + k + '</dt><dd>' + esc(v) + '</dd></div>' : ''; };
    var sd = function (iso, y) { return new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', y ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }); };
    var stay = D.admit ? (D.discharge ? sd(D.admit) + ' – ' + sd(D.discharge, 1) : sd(D.admit, 1)) : '';
    var sum = tot.strong + tot.arguable + tot.valid || 1;
    var bar = function (v, c) { return v > 0 ? '<i class="pr-bar__' + c + '" style="width:' + (v / sum * 100).toFixed(1) + '%"></i>' : ''; };
    var head = r.worth_challenging ? (rej ? 'Rejection can be challenged' : 'May be recoverable') : 'Our finding';
    var big = r.worth_challenging ? range(tot.low, tot.high) : 'Deductions look valid';
    var lead = r.worth_challenging
      ? (rej ? 'From what you entered, the rejection of ' + rupees(r.deducted) + ' can be challenged on the grounds in this report.'
             : 'Of the ' + rupees(r.deducted) + ' deducted, ' + (tot.low > 0 ? 'about ' + rupees(tot.low) + (tot.high > tot.low ? ' to ' + rupees(tot.high) : '') : 'up to ' + rupees(tot.high)) + ' may be recoverable, depending on your documents. The rest follows your policy.')
      : 'From what you entered, the deductions follow your policy and the IRDAI rules. We don’t think a grievance would succeed, so we don’t recommend sending one.';
    var table = rows.map(function (x, i) {
      return '<tr><td class="pr-n">' + (i + 1) + '</td><td>' + esc(x.label) + '</td><td class="num">' + (x.amount ? rupees(x.amount) : '–') + '</td>' +
        '<td><span class="pr-tag pr-tag--' + x.verdict + '">' + PV[x.verdict] + '</span></td><td class="num">' + (x.verdict !== 'valid' && x.recoverable ? rupees(x.recoverable) : '–') + '</td></tr>';
    }).join('');
    var items = rows.map(function (x, i) {
      if (x.verdict === 'valid') return '';
      var meta = '<div><dt>Rule</dt><dd>' + esc(x.rule) + '</dd></div>' +
        (x.evidence && x.verdict !== 'valid' ? '<div><dt>Attach</dt><dd>' + esc(x.evidence) + '</dd></div>' : '') +
        (x.from_hospital ? '<div><dt>Hospital</dt><dd>Ask the hospital to refund or waive ' + rupees(x.from_hospital) + '.</dd></div>' : '');
      return '<article class="pr-item pr-item--' + x.verdict + '"><header><span class="pr-n">' + (i + 1) + '</span><b>' + esc(x.label) + '</b>' +
        '<span class="num">' + (x.amount ? rupees(x.amount) : '') + '</span><span class="pr-tag pr-tag--' + x.verdict + '">' + PV[x.verdict] + '</span></header>' +
        '<p>' + esc(x.why) + (x.verdict !== 'valid' && x.recoverable ? ' <b>May be recoverable: ' + rupees(x.recoverable) + '.</b>' : '') + '</p><dl>' + meta + '</dl></article>';
    }).join('');
    var okRows = rows.map(function (x, i) {
      return x.verdict === 'valid' ? '<tr><td class="pr-n">' + (i + 1) + '</td><td><b>' + esc(x.label) + '</b><span>' + esc(x.why) + (x.from_hospital ? ' Ask the hospital to refund or waive ' + rupees(x.from_hospital) + '.' : '') + '</span></td><td class="num">' + (x.amount ? rupees(x.amount) : '') + '</td></tr>' : '';
    }).join('');
    var legend = '<p class="pr-legend"><b>✓ Strong:</b> a rule or your policy clearly supports you. <b>~ Arguable:</b> depends on evidence or how a clause is read. <b>Valid:</b> the deduction follows your policy; we don’t suggest arguing it.</p>';
    var steps = r.worth_challenging ? [
      [nice(d.letter_date), 'Send the grievance letter', 'Fill anything in {brackets}, sign it and send it to ' + esc(K.insurer) + '’s grievance officer by email or their website' + (D.gro ? ' (' + esc(D.gro) + ')' : '') + '. Keep the complaint number.'],
      [nice(d.gro_reply_by), 'Insurer’s reply due', 'The insurer should reply within 14 days.'],
      ['If no reply', 'Bima Bharosa (IRDAI)', 'Register the complaint at bimabharosa.irdai.gov.in or call 155255.'],
      [nice(d.ombudsman_from), 'Insurance Ombudsman', 'Still unresolved a month after your letter? File free at cioins.co.in, within one year of the insurer’s reply. Attach this report, your letter and their reply.']
    ].map(function (s) { return '<li><span class="pr-when">' + s[0] + '</span><div><b>' + s[1] + '</b><p>' + s[2] + '</p></div></li>'; }).join('') : '';
    var docs = ['Settlement or rejection letter', 'Final hospital bill'].concat(r.evidence || []);
    return '<div class="pr" aria-hidden="true">' +
      '<header class="pr-head"><div class="pr-brand"><svg viewBox="0 0 48 48"><use href="#i-logo"/></svg><span>HonestClaim</span></div>' +
        '<div class="pr-meta"><b>Claim review report</b><span>' + esc(K.ref) + ' · ' + nice(d.letter_date) + '</span></div></header>' +
      '<h1 class="pr-title">' + (rej ? 'Rejected claim review' : 'Short-settlement review') + '</h1>' +
      '<p class="pr-sub">' + esc(K.insurer) + (D.claim_no ? ' · Claim ' + esc(D.claim_no) : '') + '</p>' +
      '<dl class="pr-facts">' + fact('Patient', D.patient) + fact('Policyholder', D.holder) + fact('Insurer', K.insurer) + fact('Policy no.', D.policy_no) +
        fact('Hospital', [D.hospital, D.city].filter(Boolean).join(', ')) + fact('Stay', stay) + fact('Letter dated', D.letter_date ? nice(D.letter_date) : '') + fact('Case', K.ref) + '</dl>' +
      '<section class="pr-sum"><div class="pr-sum__main"><span>' + head + '</span><b>' + big + '</b><p>' + esc(lead) + '</p></div>' +
        (!rej ? '<dl class="pr-sum__fig"><div><dt>Hospital bill</dt><dd>' + rupees(r.bill_total) + '</dd></div><div><dt>Paid by insurer</dt><dd>' + rupees(r.paid) + '</dd></div><div><dt>Deducted</dt><dd>' + rupees(r.deducted) + '</dd></div></dl>' +
          '<div class="pr-bar">' + bar(tot.strong, 's') + bar(tot.arguable, 'a') + bar(tot.valid, 'v') + '</div>' +
          '<ul class="pr-key"><li><i class="pr-bar__s"></i>Strong ' + rupees(tot.strong) + '</li><li><i class="pr-bar__a"></i>Arguable ' + rupees(tot.arguable) + '</li><li><i class="pr-bar__v"></i>Valid ' + rupees(tot.valid) + '</li></ul>'
        : '<dl class="pr-sum__fig"><div><dt>Amount claimed</dt><dd>' + rupees(r.deducted) + '</dd></div></dl>') +
        (tot.from_hospital ? '<p class="pr-sum__extra">Also ask the hospital to refund or waive <b>' + rupees(tot.from_hospital) + '</b> it should not have billed separately.</p>' : '') +
        (r.worth_challenging ? '<p class="pr-next"><b>Your next move</b>Send the grievance letter on the last page to ' + esc(K.insurer) + ' today (' + nice(d.letter_date) + '). Their reply is due by ' + nice(d.gro_reply_by) + '.</p>' : '') +
      '</section>' +
      (r.notes || []).map(function (n) { return '<p class="pr-note">' + esc(n) + '</p>'; }).join('') +
      '<h2>' + (rej ? 'Grounds at a glance' : 'Deductions at a glance') + '</h2>' +
      '<table class="pr-table"><thead><tr><th>#</th><th>' + (rej ? 'Ground' : 'Deduction') + '</th><th class="num">Amount</th><th>Verdict</th><th class="num">May recover</th></tr></thead><tbody>' + table +
        (r.worth_challenging ? '<tr class="pr-total"><td></td><td>Total that may be recoverable</td><td></td><td></td><td class="num">' + range(tot.low, tot.high) + '</td></tr>' : '') + '</tbody></table>' +
      (items ? '<h2 class="pr-break">' + (rej ? 'Grounds to challenge' : 'Deductions to challenge') + '</h2>' + legend + '<div class="pr-items">' + items + '</div>' : '') +
      (okRows ? '<h2' + (items ? '' : ' class="pr-break"') + '>Checked and found correct</h2><table class="pr-table pr-ok"><tbody>' + okRows + '</tbody></table>' : '') +
      (r.worth_challenging ? '<section class="pr-keep"><h2>Your next steps</h2><ol class="pr-steps">' + steps + '</ol></section>' +
        '<section class="pr-keep"><h2>Documents to attach</h2><ul class="pr-docs">' + docs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>' +
        '<section class="pr-keep pr-esc"><h2>If you need to escalate</h2><p class="pr-sub">Adapt this for Bima Bharosa or the Insurance Ombudsman.</p><div class="pr-letter__body">' + fmtLetter(r.escalation) + '</div></section>' : '') +
      '<p class="pr-help">Questions about this report? WhatsApp HonestClaim on +91 ' + WA.slice(2, 7) + ' ' + WA.slice(7) + ' and quote ' + esc(K.ref) + '.</p>' +
      '<p class="pr-fine"><b>Important.</b> This report is based on the details you entered, your policy wording and IRDAI rules as of ' + nice(d.letter_date) + '. It is information to help you file your own complaint, not legal advice. Your insurer, or the Ombudsman if you escalate, decides the outcome. HonestClaim does not represent you or contact your insurer.</p>' +
      (r.worth_challenging ?
        '<section class="pr-letter"><p class="pr-label">Your grievance letter · send it in your own name, by email or signed on paper</p>' +
          '<div class="pr-letter__body" id="pr-letter"></div></section>'
      : '') +
    '</div>';
  }

  // ---------- report: dashboard, letter, next steps ----------
  var VCHIP = { strong: ['amber', 'Challenge'], arguable: ['lav', 'Arguable'], valid: ['green', 'Valid'] };
  function k(n) { return (Math.round(n / 100) / 10).toLocaleString('en-IN', { maximumFractionDigits: 1 }); }
  function waterfall(r) {
    var t = r.totals, bill = r.bill_total || 0, paid = r.paid || 0;
    var valid = Math.min(t.valid, Math.max(0, r.deducted)), strong = t.strong, arg = t.arguable;
    var other = Math.max(0, r.deducted - valid - strong - arg); valid += other;
    var bars = [['Billed', 0, bill, 'w-bill', k(bill)], ['Valid cuts', bill - valid, bill, 'w-valid', '−' + k(valid)]];
    var top = bill - valid;
    if (arg > 0) { bars.push(['Arguable cuts', top - arg, top, 'w-arg', '−' + k(arg)]); top -= arg; }
    if (strong > 0) bars.push(['Challengeable cuts', top - strong, top, 'w-strong', '−' + k(strong)]);
    bars.push(['Paid', 0, paid, 'w-paid', k(paid)]);
    bars.push(['If challenge succeeds', 0, paid + t.high, 'w-win', k(paid + t.high)]);
    var W = 560, H = 230, pad = 26, bw = (W - 20) / bars.length, max = Math.max(bill, paid + t.high) || 1;
    var y = function (v) { return H - pad - (v / max) * (H - pad - 22); };
    var g = bars.map(function (b, i) {
      var x = 10 + i * bw + bw * .18, w = bw * .64, y1 = y(b[2]), y0 = y(b[1]);
      var extra = b[3] === 'w-win' ? '<rect x="' + x + '" y="' + y1 + '" width="' + w + '" height="' + Math.max(2, y(paid) - y1) + '" class="w-strong" rx="3"/>' : '';
      return '<rect x="' + x + '" y="' + (b[3] === 'w-win' ? y(paid) : y1) + '" width="' + w + '" height="' + Math.max(2, (b[3] === 'w-win' ? y(0) - y(paid) : y0 - y1)) + '" class="' + (b[3] === 'w-win' ? 'w-paid' : b[3]) + '" rx="3"/>' + extra +
        '<text x="' + (x + w / 2) + '" y="' + (y1 - 6) + '" class="w-val">' + b[4] + '</text>' +
        '<text x="' + (x + w / 2) + '" y="' + (H - 8) + '" class="w-lab">' + b[0] + '</text>';
    }).join('');
    return '<svg class="wfall" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Where the money went, in thousands of rupees">' + g + '</svg>';
  }
  function donut(r) {
    var t = r.totals, rej = r.claim_type === 'rejected';
    var parts = [[t.strong, 'var(--amber-dot)'], [t.arguable, 'var(--laven-dot)'], [rej ? 0 : t.valid, 'var(--green-dot)']];
    var sum = parts.reduce(function (a, p) { return a + p[0]; }, 0) || 1, acc = 0, R = 42, C = 2 * Math.PI * R;
    var arcs = parts.map(function (p) {
      var len = p[0] / sum * C, out = len > 0 ? '<circle r="' + R + '" cx="60" cy="60" fill="none" stroke="' + p[1] + '" stroke-width="16" stroke-dasharray="' + len + ' ' + (C - len) + '" stroke-dashoffset="' + (-acc) + '" transform="rotate(-90 60 60)"/>' : '';
      acc += len; return out;
    }).join('');
    var pc = r.deducted ? Math.round(t.high / r.deducted * 100) : 0;
    return '<svg class="donut" viewBox="0 0 120 120" aria-hidden="true"><circle r="' + R + '" cx="60" cy="60" fill="none" stroke="var(--line)" stroke-width="16"/>' + arcs +
      '<text x="60" y="60" class="d-pc">' + pc + '%</text><text x="60" y="75" class="d-lab">recoverable</text></svg>';
  }
  function icsFile(dateIso, title, body) {
    var d = dateIso.replace(/-/g, '');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HonestClaim//Kit//EN', 'BEGIN:VEVENT', 'UID:' + K.ref + '-' + d + '@honestclaim.in',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', 'DTSTART;VALUE=DATE:' + d, 'SUMMARY:' + title, 'DESCRIPTION:' + body.replace(/\n/g, '\\n'), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'honestclaim-' + K.ref + '-reminder.ics'; document.body.appendChild(a); a.click(); a.remove();
  }
  var tab = 'report', selectTab = function () {};
  function showReport(r) {
    var rows = r.rows || [], tot = r.totals, rej = r.claim_type === 'rejected', d = r.deadlines, D = S.details || {};
    var worth = r.worth_challenging;
    var challenge = rows.filter(function (x) { return x.verdict !== 'valid'; }).sort(function (a, b) { return (b.recoverable || 0) - (a.recoverable || 0); });
    var valid = rows.filter(function (x) { return x.verdict === 'valid'; }).sort(function (a, b) { return b.amount - a.amount; });
    var title = worth ? (rej ? 'Your rejection of ' + rupees(r.deducted) + ' can be challenged' : (tot.low > 0 ? rupees(tot.low) + (tot.high > tot.low ? '–' + rupees(tot.high) : '') : 'Up to ' + rupees(tot.high)) + ' of your cut looks recoverable')
      : 'Your deductions look valid';
    var gro = D.gro || '';
    var groEmail = (gro.match(/[^\s<>()]+@[^\s<>()]+\.[a-z]{2,}/i) || [''])[0];
    var kpis = rej
      ? '<div class="card kpi2"><small>Amount claimed</small><b>' + rupees(r.deducted) + '</b><span>Rejected in full</span></div>' +
        '<div class="card kpi2"><small>Strong grounds</small><b>' + rows.filter(function (x) { return x.verdict === 'strong'; }).length + '</b><span>A rule clearly supports you</span></div>' +
        '<div class="card kpi2"><small>Arguable grounds</small><b>' + rows.filter(function (x) { return x.verdict === 'arguable'; }).length + '</b><span>Depends on evidence</span></div>'
      : '<div class="card kpi2"><small>Hospital bill</small><b>' + rupees(r.bill_total) + '</b><span>From your final bill</span></div>' +
        '<div class="card kpi2"><small>Insurer paid</small><b>' + rupees(r.paid) + '</b><span>' + (r.bill_total ? Math.round(r.paid / r.bill_total * 100) + '% of the bill' : '') + '</span></div>' +
        '<div class="card kpi2"><small>Total cut</small><b>' + rupees(r.deducted) + '</b><span>' + rows.length + ' line' + (rows.length === 1 ? '' : 's') + ' checked</span></div>';
    kpis += '<div class="card kpi2 kpi2--dark"><small>May be recoverable</small><b>' + (worth ? range(tot.low, tot.high) : '₹0') + '</b><span>' + (worth ? (r.deducted ? Math.round(tot.high / r.deducted * 100) + '% of the ' + (rej ? 'claim' : 'cut') + ' · ' : '') + challenge.length + ' point' + (challenge.length === 1 ? '' : 's') + ' to raise' : 'Nothing worth arguing') + '</span></div>';
    var table = rows.map(function (x) {
      var v = VCHIP[x.verdict];
      return '<tr><td><b>' + esc(x.label) + '</b><small>' + esc(x.why) + '</small>' + (x.from_hospital ? '<small class="kt-hosp">Ask the hospital to refund or waive ' + rupees(x.from_hospital) + '</small>' : '') + '</td><td class="num">' + (x.amount ? rupees(x.amount) : '–') + '</td><td><span class="vchip vchip--' + v[0] + '">' + v[1] + '</span></td><td class="num kt-rec">' + (x.verdict !== 'valid' && x.recoverable ? rupees(x.recoverable) : '—') + '</td></tr>';
    }).join('');
    var todo = challenge.slice(0, 4).map(function (x) {
      return '<li><b>' + (x.recoverable ? 'Ask for ' + rupees(x.recoverable) + ': ' : '') + esc(x.label) + '</b><span>' + esc(x.why) + '</span></li>';
    }).join('') + (valid.length ? '<li class="is-skip"><b>Don’t contest: ' + esc(valid[0].label) + '</b><span>' + (valid[0].amount ? rupees(valid[0].amount) + ' follows your policy. ' : '') + 'Leaving it out makes your letter stronger.</span></li>' : '');
    var legendRow = function (label, val, sub, col) { return '<li><i style="background:' + col + '"></i><span><b>' + label + '</b><small>' + sub + '</small></span><em>' + rupees(val) + '</em></li>'; };
    var steps3 = '<ol class="ksend">' +
      '<li class="card is-now"><span class="ksend__n">1</span><div><p class="ksend__top"><b>Email the grievance officer</b><small>Today</small></p><p>Attach the letter, your ' + (rej ? 'rejection' : 'settlement') + ' letter and the item-wise bill.</p>' +
        (gro ? '<div class="ksend__to">' + ic('i-send') + '<code>' + esc(gro) + '</code><button type="button" class="linkish" data-copy="' + esc(gro) + '">Copy</button></div>' : '<p class="ksend__hint">Find the grievance email on your settlement letter or the insurer’s “Grievance redressal” page.</p>') +
        '<div class="ksend__act"><a class="btn btn--small" id="mailto" href="#">' + ic('i-send') + 'Open in email</a><button class="btn btn--small btn--ghost" type="button" id="remind">' + ic('i-cal') + 'Remind me</button></div></div></li>' +
      '<li class="card"><span class="ksend__n">2</span><div><p class="ksend__top"><b>Wait for the insurer’s reply</b><small>By ' + nice(d.gro_reply_by).replace(/ \d{4}$/, '') + '</small></p><p>Insurers should respond within 14 days. Keep the complaint number they give you.</p></div></li>' +
      '<li class="card"><span class="ksend__n">3</span><div><p class="ksend__top"><b>Escalate if needed</b><small>If no reply</small></p><p>Through IRDAI’s Bima Bharosa portal (bimabharosa.irdai.gov.in, 155255), then the Insurance Ombudsman (cioins.co.in) from ' + nice(d.ombudsman_from) + ', within one year of the insurer’s reply.</p></div></li>' +
    '</ol>' +
    '<a class="card kstuck" href="' + wa('Hi HonestClaim, I am stuck with my kit for ' + K.ref + '.') + '" target="_blank" rel="noopener">' + ic('i-chat') + '<span><b>Stuck at any step?</b> Message us on WhatsApp with ' + esc(K.ref) + '</span><span aria-hidden="true">›</span></a>';
    var docs = ['Settlement or rejection letter', 'Final hospital bill'].concat(r.evidence || []);

    report.innerHTML =
      '<div class="rtabs no-print" role="tablist">' +
        '<button type="button" role="tab" data-tab="report">' + ic('i-list') + 'Report</button>' +
        (worth ? '<button type="button" role="tab" data-tab="letter">' + ic('i-file') + 'Grievance letter</button>' : '') +
        '<button type="button" role="tab" data-tab="next">' + ic('i-cal') + 'Next steps</button>' +
        '<button type="button" class="rtabs__edit" id="edit">' + ic('i-pen') + 'Edit my answers</button>' +
      '</div>' +

      // ----- Report tab
      '<div class="rpane no-print" data-pane="report">' +
        '<div class="rhead"><div><span class="eyebrow">Claim audit report</span><h1>' + esc(title) + '</h1>' +
          '<p class="rhead__meta"><code class="done__ref">' + esc(K.ref) + '</code><span>' + esc(D.holder || K.name || '') + '</span><span>' + esc(K.insurer) + (K.cashless === true ? ' · Cashless' : K.cashless === false ? ' · Reimbursement' : '') + '</span><span>Generated ' + nice(d.letter_date) + '</span></p></div>' +
          '<div class="rhead__act"><a class="btn btn--small btn--ghost" href="' + wa('Hi HonestClaim, I have a question about my kit report for ' + K.ref + '.') + '" target="_blank" rel="noopener">' + ic('i-chat') + 'Ask about this</a><button class="btn btn--small btn--ghost" type="button" id="print">' + ic('i-down') + 'Report PDF</button>' +
            (worth ? '<button class="btn btn--small" type="button" data-tab="letter">' + ic('i-file') + 'Open grievance letter</button>' : '') + '</div></div>' +
        (r.notes || []).map(function (n) { return '<p class="warn">' + esc(n) + '</p>'; }).join('') +
        '<div class="kpis2">' + kpis + '</div>' +
        (!rej && r.bill_total ? '<div class="rgrid"><div class="card rbox"><div class="rbox__top"><h2>Where the money went</h2><span>₹ in thousands</span></div>' + waterfall(r) + '</div>' +
          '<div class="card rbox"><div class="rbox__top"><h2>The ' + rupees(r.deducted) + ' cut, by verdict</h2></div><div class="donutrow">' + donut(r) + '<ul class="dlegend">' +
            legendRow('Challengeable', tot.strong, 'A rule clearly supports you', 'var(--amber-dot)') + legendRow('Arguable', tot.arguable, 'Depends on evidence', 'var(--laven-dot)') + legendRow('Usually valid', tot.valid, 'Follows your policy', 'var(--green-dot)') + '</ul></div>' +
            '<p class="rbox__note">' + ic('i-scale') + '<span><b>Why valid cuts are left out.</b> Your letter only argues what the rules support. That keeps it short, credible and harder to dismiss.</span></p></div></div>' : '') +
        (tot.from_hospital ? '<p class="notice">Also ask the hospital to refund or waive <b>' + rupees(tot.from_hospital) + '</b>: items it should have included in the room or procedure charge.</p>' : '') +
        '<div class="rgrid rgrid--wide"><div class="card rbox rbox--flush"><div class="rbox__top"><h2>Every deduction, line by line</h2><span class="pill-note">' + challenge.length + ' to raise · ' + valid.length + ' valid</span></div>' +
          '<div class="ktable-wrap"><table class="ktable"><thead><tr><th>Line</th><th class="num">Cut</th><th>Verdict</th><th class="num">Recoverable</th></tr></thead><tbody>' + table + '</tbody></table></div></div>' +
          '<div class="card rbox"><div class="rbox__top"><h2>What to do</h2><span>In order</span></div><ol class="todo">' + todo + '</ol>' +
            (worth ? '<div class="todo__foot">' + ic('i-cal') + '<span><b>Aim to send it this week</b><small>Insurer should reply within 14 days</small></span><button class="btn btn--small" type="button" data-tab="next">Next steps ' + ARROW + '</button></div>' : '') + '</div></div>' +
        '<p class="small rfine"><b>Important:</b> this report is based on the details you entered, your policy wording and IRDAI rules as of ' + nice(d.letter_date) + '. It is information to help you file your own complaint, not legal advice. Your insurer, or the Ombudsman if you escalate, decides the outcome. HonestClaim does not represent you or contact your insurer.</p>' +
      '</div>' +

      // ----- Letter tab
      (worth ? '<div class="rpane no-print" data-pane="letter"><div class="lgrid">' +
        '<div class="card lcardx"><div class="lbar"><span>' + ic('i-file') + 'Grievance letter · ' + esc(K.ref) + ' <span class="pill-note pill-note--green">✓ Ready to send</span></span>' +
          '<span class="lbar__act"><button class="btn btn--small btn--ghost" type="button" id="ledit">' + ic('i-pen') + 'Edit</button><button class="btn btn--small btn--ghost" type="button" id="copy">' + ic('i-copy') + 'Copy text</button><button class="btn btn--small btn--ink" type="button" id="lprint">' + ic('i-down') + 'Download PDF</button></span></div>' +
          '<div class="paperwrap"><div class="lpaper" id="lview"></div><textarea class="letter lpaper" id="letter" aria-label="Grievance letter" hidden>' + esc(r.letter) + '</textarea></div>' +
          '<p class="small lnote">Highlighted parts are for you to fill in or check. Edits are saved on this device.</p></div>' +
        '<div class="lside"><span class="eyebrow">Next steps</span><h2>Send it today. Here’s what follows.</h2><p class="lside__lead">You file in your own name. We’ve worked out where to send it and when to follow up.</p>' + steps3 + '</div>' +
      '</div></div>' : '') +

      // ----- Next steps tab
      '<div class="rpane no-print" data-pane="next"><div class="lgrid">' +
        '<div>' + (worth ? '<span class="eyebrow">Next steps</span><h2 class="nx__h">Your plan, with dates</h2>' + steps3 : '<span class="eyebrow">Next steps</span><h2 class="nx__h">Nothing to send for now</h2><p class="lside__lead">From what you entered, the deductions follow your policy. If you have documents that show otherwise, message us on WhatsApp and we’ll look.</p>') + '</div>' +
        '<div>' + (worth ? '<div class="card rbox"><div class="rbox__top"><h2>Documents to attach</h2></div><ul class="kdocs">' + docs.map(function (x) { return '<li><label><input type="checkbox"><span>' + esc(x) + '</span></label></li>'; }).join('') + '</ul></div>' +
          '<div class="card rbox"><div class="rbox__top"><h2>If you need to escalate</h2></div><p class="small">Adapt this for Bima Bharosa or the Insurance Ombudsman.</p><div class="lpaper lpaper--small">' + fmtLetter(r.escalation) + '</div></div>' : '') + '</div>' +
      '</div></div>' +
      printHTML(r);

    layout.hidden = true; report.hidden = false; if (loading) loading.hidden = true;
    setStepper(4);
    window.scrollTo({ top: 0 }); report.focus({ preventScroll: true });
    selectTab = function (name) {
      tab = name;
      Array.prototype.forEach.call(report.querySelectorAll('[data-pane]'), function (p) { p.hidden = p.getAttribute('data-pane') !== name; });
      Array.prototype.forEach.call(report.querySelectorAll('.rtabs [data-tab]'), function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === name ? 'true' : 'false'); });
    };
    if (!report.hasAttribute('data-wired')) report.setAttribute('data-wired', '1'), report.addEventListener('click', function (e) {
      var tb = e.target.closest('[data-tab]'); if (tb) { selectTab(tb.getAttribute('data-tab')); window.scrollTo({ top: 0 }); return; }
      var cp = e.target.closest('[data-copy]'); if (cp) { try { navigator.clipboard.writeText(cp.getAttribute('data-copy')); cp.textContent = 'Copied'; } catch (x) {} }
    });
    selectTab(worth && tab === 'letter' ? 'letter' : tab === 'next' ? 'next' : 'report');

    var lt = document.getElementById('letter'), lv = document.getElementById('lview');
    var pl = document.getElementById('pr-letter');
    var LKEY = 'hc_letter_' + t.slice(0, 24);
    try { var savedL = localStorage.getItem(LKEY); if (savedL && lt && savedL.length > 50) lt.value = savedL; } catch (x) {}
    function sync() { if (lv && lt) lv.innerHTML = fmtLetter(lt.value); if (pl) pl.innerHTML = fmtLetter(lt ? lt.value : ''); }
    sync();
    if (lt) lt.addEventListener('input', function () { sync(); try { localStorage.setItem(LKEY, lt.value); } catch (x) {} });
    var pageCss = document.getElementById('pr-page') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'pr-page' }));
    pageCss.textContent = '@page { @bottom-left { content: "HonestClaim · ' + String(K.ref).replace(/[^A-Z0-9-]/gi, '') + ' · Not legal advice"; } }';
    document.getElementById('print').onclick = function () { sync(); document.body.classList.remove('print-letter'); window.print(); };
    var lprint = document.getElementById('lprint');
    if (lprint) lprint.onclick = function () { sync(); document.body.classList.add('print-letter'); window.print(); };
    document.getElementById('edit').onclick = function () { step = 0; render(); window.scrollTo({ top: 0 }); };
    var ledit = document.getElementById('ledit');
    if (ledit) ledit.onclick = function () {
      var editing = lt.hidden; lt.hidden = !editing; lv.hidden = editing;
      ledit.innerHTML = editing ? ic('i-tick') + 'Done' : ic('i-pen') + 'Edit';
      if (editing) lt.focus();
    };
    var copy = document.getElementById('copy');
    if (copy) copy.onclick = function () {
      (navigator.clipboard ? navigator.clipboard.writeText(lt.value) : Promise.reject()).then(function () { copy.innerHTML = ic('i-tick') + 'Copied'; }, function () { lt.hidden = false; lt.select(); document.execCommand('copy'); copy.innerHTML = ic('i-tick') + 'Copied'; });
      setTimeout(function () { copy.innerHTML = ic('i-copy') + 'Copy text'; }, 2000);
    };
    var subject = ((lt && lt.value.match(/^Subject: (.*)$/m)) || ['', 'Grievance on claim ' + (D.claim_no || '')])[1];
    Array.prototype.forEach.call(report.querySelectorAll('#mailto'), function (m) {
      m.onclick = function (e) {
        e.preventDefault();
        var body = (lt ? lt.value : '').slice(0, 1800);
        location.href = 'mailto:' + encodeURIComponent(groEmail) + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body + (lt && lt.value.length > 1800 ? '\n\n[Paste the rest of the letter from your kit]' : ''));
      };
    });
    Array.prototype.forEach.call(report.querySelectorAll('#remind'), function (b) {
      b.onclick = function () { icsFile(d.gro_reply_by, 'Insurer reply due: ' + K.ref, 'Your grievance reply from ' + K.insurer + ' is due today. No reply? Escalate on Bima Bharosa: bimabharosa.irdai.gov.in or call 155255.'); };
    });
  }

  // The saved PDF is named after the case.
  var pageTitle = document.title;
  window.addEventListener('beforeprint', function () { if (K && !report.hidden) document.title = 'HonestClaim report ' + K.ref; });
  window.addEventListener('afterprint', function () { document.title = pageTitle; document.body.classList.remove('print-letter'); });

  // ---------- start ----------
  if (!t) { fail('This page needs your private kit link. If you have paid, message us on WhatsApp and we will send it.'); return; }
  post({ action: 'load', t: t }).then(function (k) {
    K = k;
    help.href = wa('Hi HonestClaim, I need help with my kit for ' + k.ref + '.');
    var draft = null; try { draft = JSON.parse(localStorage.getItem(DRAFT)); } catch (e) {}
    S = draft || k.inputs || {};
    S.details = S.details || {}; S.policy = S.policy || {}; S.stay = S.stay || {}; S.bill = S.bill || {}; S.reject = S.reject || {};
    if (!draft && !k.inputs && k.check) {
      // Start from the free-check answers.
      if (k.check.bill && k.claim_type === 'short_paid') S.paid = k.check.paid;
      if (k.claim_type === 'rejected') { S.reject.claimed = k.check.bill; S.reject.reason = (k.check.items || [])[0]; S.reject.clause_named = k.check.clause_named; }
      if (k.check.cashless != null) S.policy.cashless = k.check.cashless ? 'yes' : 'no';
      if (k.check.room_limit === 'no') S.policy.room_limit = 'none';
      if (k.check.addon) S.policy.addon = k.check.addon;
      S.details.holder = k.name;
      var map = { room_rent: ['room_excess', 'proportionate'], non_payable: ['non_payable'], reasonable_customary: ['rc'], copay: ['copay'], deductible: ['deductible'], sub_limit: ['sub_limit'] };
      if (k.claim_type === 'short_paid') S.lines = [].concat.apply([], (k.check.items || []).map(function (i) { return (map[i] || ['other']).map(function (ty) { return { type: ty }; }); }));
    }
    var days = Math.max(0, Math.ceil((new Date(k.expires_at) - new Date()) / 86400000));
    if (daysEl) daysEl.innerHTML = ic('i-clock') + days + ' days of access left';
    if (caseEl) caseEl.innerHTML = 'Case <code>' + esc(k.ref) + '</code><span>' + esc(k.insurer) + ' · ' + (k.claim_type === 'rejected' ? 'Rejected' : 'Short-paid') + '</span>';
    if (k.result && !draft) showReport(k.result); else render();
  }).catch(function (err) { fail(err.message); });
})();
