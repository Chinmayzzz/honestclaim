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
  function fail(msg) { errBox.textContent = msg; errBox.hidden = false; window.scrollTo({ top: 0, behavior: 'smooth' }); }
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
    var common = { title: 'Claim details', html: function () {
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
      return [common, { title: 'Rejection', html: function () {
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
      { title: 'Policy', html: function () {
        return part('Your policy schedule',
          radios('policy.room_limit', 'Room-rent limit in your policy', [['amount', 'A limit per day'], ['none', 'No limit'], ['unsure', 'Not sure']], { help: 'If the limit is a % of sum insured (e.g. 1%), work out the rupee amount per day.' }) +
          input('policy.room_limit_amount', 'Room-rent limit per day', 'money', { show: 'policy.room_limit=amount' }) +
          yn('policy.addon', 'Do you have a consumables or “non-payable items” add-on?') +
          yn('policy.network', 'Was the hospital in the insurer’s network?') +
          yn('policy.copay_in_policy', 'Does your policy have a co-payment?') +
          input('policy.copay_pct', 'Co-payment %', 'number', { show: 'policy.copay_in_policy=yes' }) +
          yn('policy.deductible_in_schedule', 'If a deductible was taken: is it in your policy schedule?'));
      } },
      { title: 'Bill', html: function () {
        var heads = HEADS.map(function (h) { return input('bill.' + h[0], h[1], 'money'); }).join('');
        return part('The room', '<div class="grid2">' + input('stay.room_days', 'Days in the room (not ICU)', 'number') + input('stay.rent', 'Room rent per day you were charged', 'money') + '</div>' +
            yn('stay.flat_pricing', 'Does the hospital charge the same doctor, nursing and OT rates for every room type?', { help: 'The hospital’s tariff card shows this. Choose Not sure if you don’t know.' })) +
          part('Final hospital bill, by head', '<div class="heads">' + heads + '</div><p class="sum" id="bill-sum"></p>', 'Copy the totals from the summary page of the final bill. Leave a head empty if it is not on your bill.') +
          part('What the insurer paid', input('paid', 'Amount paid by the insurer', 'money'));
      } },
      { title: 'Deductions', html: function () {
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
    nav.innerHTML = steps.map(function (s, i) { return '<button type="button" data-step="' + i + '"' + (i === step ? ' aria-current="step"' : '') + '>' + (i + 1) + '. ' + esc(s.title) + '</button>'; }).join('') +
      (K.result ? '<button type="button" data-step="report">Report</button>' : '');
    form.innerHTML = steps[step].html() +
      '<div class="kit__bar">' + (step > 0 ? '<button class="btn btn--ghost" type="button" data-go="-1">Back</button>' : '') +
      (step < steps.length - 1 ? '<button class="btn" type="button" data-go="1">Next</button>' : '<button class="btn" type="submit" id="make">Check my claim and write the letter</button>') + '</div>';
    nav.hidden = false; form.hidden = false; report.hidden = true;
    applyWhen();
  }
  form.addEventListener('input', function (e) {
    var p = e.target.getAttribute('data-path'); if (!p) return;
    if (e.target.hasAttribute('data-money')) {
      // Keep plain digits in the saved answers; show Indian commas in the box.
      var d = e.target.value.replace(/\D/g, '').slice(0, 9);
      e.target.value = money(d);
      set(p, d);
    } else set(p, e.target.value);
    save(); applyWhen();
  });
  form.addEventListener('change', function (e) {
    var p = e.target.getAttribute('data-path'); if (!p) return;
    if (!e.target.hasAttribute('data-money')) set(p, e.target.value);
    save();
    if (/^lines\.\d+\.(type|item)$/.test(p)) { var y = window.scrollY; render(); window.scrollTo(0, y); } else applyWhen();
  });
  form.addEventListener('click', function (e) {
    var go = e.target.getAttribute('data-go');
    if (go) { step = Math.max(0, Math.min(steps.length - 1, step + Number(go))); render(); window.scrollTo({ top: 0 }); return; }
    if (e.target.id === 'add-line') { S.lines = S.lines || []; S.lines.push({ type: '' }); save(); render(); var ls = form.querySelectorAll('.line'); if (ls.length) ls[ls.length - 1].scrollIntoView({ block: 'center' }); return; }
    var rm = e.target.getAttribute('data-remove');
    if (rm != null) { S.lines.splice(Number(rm), 1); save(); render(); }
  });
  nav.addEventListener('click', function (e) {
    var s = e.target.getAttribute('data-step'); if (s == null) return;
    if (s === 'report') return showReport(K.result);
    step = Number(s); render();
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); errBox.hidden = true;
    var btn = document.getElementById('make'); btn.disabled = true; btn.textContent = 'Checking every line…';
    post({ action: 'generate', t: t, inputs: S }).then(function (d) { K.result = d.result; showReport(d.result); })
      .catch(function (err) { fail(err.message); }).then(function () { btn.disabled = false; btn.textContent = 'Check my claim and write the letter'; });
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

  // ---------- report ----------
  var VL = { strong: 'Strong', arguable: 'Arguable', valid: 'Valid' };
  function showReport(r) {
    var rows = r.rows || [];
    var challenge = rows.filter(function (x) { return x.verdict !== 'valid'; });
    var valid = rows.filter(function (x) { return x.verdict === 'valid'; });
    var tot = r.totals, rej = r.claim_type === 'rejected';
    var summary = r.worth_challenging
      ? (rej ? 'From what you entered, the rejection of ' + rupees(r.deducted) + ' can be challenged on the grounds below.'
             : 'Of the ' + rupees(r.deducted) + ' deducted, ' + (tot.low > 0 ? 'about ' + rupees(tot.low) + (tot.high > tot.low ? ' to ' + rupees(tot.high) : '') : 'up to ' + rupees(tot.high)) + ' may be recoverable, depending on your documents. The rest follows your policy.')
      : 'From what you entered, the deductions follow your policy and the IRDAI rules. We don’t think a grievance would succeed, so we don’t recommend sending one. If you have documents that show otherwise, message us.';
    var tr = rows.map(function (x) {
      return '<div class="verdict"><div class="verdict__head"><span>' + esc(x.label) + (x.amount ? ' · ' + rupees(x.amount) : '') + '</span><span class="tag tag--' + x.verdict + '">' + VL[x.verdict] + '</span></div><p>' + esc(x.why) + '</p>' +
        (x.verdict !== 'valid' && x.recoverable ? '<small>May be recoverable: ' + rupees(x.recoverable) + '</small>' : '') +
        (x.from_hospital ? '<small>Ask the hospital to refund or waive: ' + rupees(x.from_hospital) + '</small>' : '') +
        '<small>Rule: ' + esc(x.rule) + '</small>' + (x.evidence && x.verdict !== 'valid' ? '<small>Attach: ' + esc(x.evidence) + '</small>' : '') + '</div>';
    }).join('');
    var d = r.deadlines;
    report.innerHTML =
      '<div class="no-print kit__bar"><button class="btn" type="button" id="print">Download PDF / print</button><button class="btn btn--ghost" type="button" id="edit">Edit my answers</button></div>' +
      '<h2>Claim review: ' + esc(K.insurer) + ' · ' + esc(K.ref) + '</h2>' +
      '<p class="small">Prepared ' + nice(d.letter_date) + ' with the HonestClaim audit kit from the details you entered.</p>' +
      '<div class="figure"><span>Summary</span><b>' + (r.worth_challenging ? range(tot.low, tot.high) : 'Deductions look valid') + '</b><span>' + esc(summary) + '</span></div>' +
      (r.notes || []).map(function (n) { return '<p class="warn">' + esc(n) + '</p>'; }).join('') +
      (!rej ? '<h3>Your claim at a glance</h3><table><tbody><tr><td>Hospital bill</td><td class="num">' + rupees(r.bill_total) + '</td></tr><tr><td>Paid by the insurer</td><td class="num">' + rupees(r.paid) + '</td></tr><tr><td>Deducted</td><td class="num">' + rupees(r.deducted) + '</td></tr>' +
        '<tr><td>Strong points</td><td class="num">' + rupees(tot.strong) + '</td></tr><tr><td>Arguable points</td><td class="num">' + rupees(tot.arguable) + '</td></tr><tr><td>Valid deductions</td><td class="num">' + rupees(tot.valid) + '</td></tr></tbody></table>' : '') +
      '<h3>' + (rej ? 'Grounds' : 'Deduction by deduction') + '</h3><div class="verdicts">' + tr + '</div>' +
      '<p class="small"><b>Strong:</b> a rule or your policy clearly supports you. <b>Arguable:</b> depends on evidence or how a clause is read. <b>Valid:</b> the deduction follows your policy; we don’t suggest arguing it.</p>' +
      (valid.length ? '<h3>What we checked and found correct</h3><ul class="plain">' + valid.map(function (x) { return '<li>' + esc(x.label) + (x.amount ? ' (' + rupees(x.amount) + ')' : '') + '</li>'; }).join('') + '</ul>' : '') +
      (r.worth_challenging ?
        '<h3>Your next steps</h3><ol>' +
          '<li>Check the letter below, fill anything in {brackets}, and send it to ' + esc(K.insurer) + '’s grievance officer by email or their website today. Keep the complaint number.</li>' +
          '<li>The insurer should reply within 14 days, by ' + nice(d.gro_reply_by) + '.</li>' +
          '<li>No reply, or not satisfied? Register on IRDAI’s Bima Bharosa: bimabharosa.irdai.gov.in, or call 155255.</li>' +
          '<li>Still unresolved a month after your letter (from ' + nice(d.ombudsman_from) + ')? File free with the Insurance Ombudsman at cioins.co.in, within one year of the insurer’s reply. Attach this report, your letter and their reply.</li>' +
        '</ol>' +
        (r.evidence && r.evidence.length ? '<h3>Documents to attach</h3><ul class="plain"><li>Settlement or rejection letter</li><li>Final hospital bill</li>' + r.evidence.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('') + '</ul>' : '') +
        '<h3>Your grievance letter</h3><p class="small no-print">You can edit it here before copying or printing.</p>' +
        '<textarea class="letter" id="letter" aria-label="Grievance letter">' + esc(r.letter) + '</textarea><div class="letter print-only" id="letter-print"></div>' +
        '<div class="kit__bar no-print"><button class="btn" type="button" id="copy">Copy the letter</button><button class="btn btn--ghost" type="button" id="dl">Download as text</button></div>' +
        '<h3>If you need to escalate</h3><p class="small">Adapt this for Bima Bharosa or the Ombudsman:</p><div class="letter">' + esc(r.escalation) + '</div>'
      : '') +
      '<p class="small"><b>Important:</b> this report is based on the details you entered, your policy wording and IRDAI rules as of ' + nice(d.letter_date) + '. It is information to help you file your own complaint, not legal advice. Your insurer, or the Ombudsman if you escalate, decides the outcome. HonestClaim does not represent you or contact your insurer.</p>' +
      '<p class="no-print"><a class="btn btn--wa" href="' + wa('Hi HonestClaim, I have a question about my kit report for ' + K.ref + '.') + '" target="_blank" rel="noopener"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#i-chat"/></svg>Questions about your report? WhatsApp us</a></p>' +
      printHTML(r);
    form.hidden = true; report.hidden = false;
    nav.querySelectorAll('button').forEach(function (b) { b.removeAttribute('aria-current'); });
    window.scrollTo({ top: 0 }); report.focus();
    var lt = document.getElementById('letter'), lp = document.getElementById('letter-print');
    var pl = document.getElementById('pr-letter');
    function sync() { if (lp && lt) lp.textContent = lt.value; if (pl) pl.innerHTML = fmtLetter(lt ? lt.value : ''); }
    sync(); if (lt) lt.addEventListener('input', sync);
    document.getElementById('print').onclick = function () { sync(); window.print(); };
    var pageCss = document.getElementById('pr-page') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'pr-page' }));
    pageCss.textContent = '@page { @bottom-left { content: "HonestClaim · ' + String(K.ref).replace(/[^A-Z0-9-]/gi, '') + ' · Not legal advice"; } }';
    document.getElementById('edit').onclick = function () { step = 0; render(); window.scrollTo({ top: 0 }); };
    var copy = document.getElementById('copy');
    if (copy) copy.onclick = function () {
      (navigator.clipboard ? navigator.clipboard.writeText(lt.value) : Promise.reject()).then(function () { copy.textContent = 'Copied'; }, function () { lt.select(); document.execCommand('copy'); copy.textContent = 'Copied'; });
      setTimeout(function () { copy.textContent = 'Copy the letter'; }, 2000);
    };
    var dl = document.getElementById('dl');
    if (dl) dl.onclick = function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([lt.value], { type: 'text/plain;charset=utf-8' }));
      a.download = 'grievance-letter-' + K.ref + '.txt'; document.body.appendChild(a); a.click(); a.remove();
    };
  }

  // The saved PDF is named after the case.
  var pageTitle = document.title;
  window.addEventListener('beforeprint', function () { if (K && !report.hidden) document.title = 'HonestClaim report ' + K.ref; });
  window.addEventListener('afterprint', function () { document.title = pageTitle; });

  // ---------- start ----------
  if (!t) { intro.textContent = ''; fail('This page needs your private kit link. If you have paid, message us on WhatsApp and we will send it.'); return; }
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
    intro.innerHTML = 'Case <b class="done__ref">' + esc(k.ref) + '</b> · ' + esc(k.insurer) + ' · ' + (k.claim_type === 'rejected' ? 'rejected claim' : 'claim paid less than the bill') + '. Keep your settlement letter, bill and policy next to you. Your progress is saved on this device; this link works for ' + days + ' more days.';
    if (k.result && !draft) showReport(k.result); else render();
  }).catch(function (err) { intro.textContent = ''; fail(err.message); });
})();
