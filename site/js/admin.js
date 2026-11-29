// HonestClaim: owner's case dashboard.
// Sign-in uses Supabase Auth email links. Every data request goes to the "admin"
// Edge Function, which checks the sign-in and the owner allow-list on the server.

(function () {
  'use strict';

  var SUPA = 'https://ostelutjsqabugyabqtf.supabase.co';
  var KEY = 'sb_publishable_mqkfhF6l9pfbvMoz8pwd-g_s6wPA1Xw'; // public key, safe in the browser
  var FN = SUPA + '/functions/v1/admin';
  var STORE = 'hc-admin-session';
  var WA = 'https://wa.me/91';
  var HOUR = 36e5;
  var WINDOW_DAYS = 21, UPLOAD_GOAL = 100, PAID_GOAL = 20; // kill criteria

  var STATUS = {
    awaiting_upload: 'Upload unfinished', uploaded: 'New upload', estimate_sent: 'Estimate sent',
    checked: 'Free check', paid: 'Kit paid', report_ready: 'Report generated', report_sent: 'Report sent', closed: 'Closed'
  };
  var TABS = [
    ['todo', 'To do'], ['checked', 'Free checks'], ['paid', 'Paid, kit not used'], ['report_ready', 'Reports generated'],
    ['closed', 'Closed'], ['all', 'All']
  ];
  var PAY_PAGE = 'https://rzp.io/rzp/honestclaim-report';
  var VERDICT = { challengeable: 'Often challengeable', depends: 'Depends', valid: 'Usually valid' };
  var events = [], payments = [];
  var CLAIM = { short_paid: 'Short-paid', rejected: 'Rejected' };

  var $ = function (id) { return document.getElementById(id); };
  var cases = [], visits = [], tab = 'todo', current = null, session = null;
  var SOURCE_NAMES = { x: 'X', reddit: 'Reddit', google: 'Google search', google_ads: 'Google ads', direct: 'Direct or unknown', whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram', linkedin: 'LinkedIn', bing: 'Bing' };
  function sourceName(s) { return s ? (SOURCE_NAMES[s] || s) : 'Not recorded'; }

  // ---------- Session ----------
  function load() { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } }
  function save(s) { session = s; try { s ? localStorage.setItem(STORE, JSON.stringify(s)) : localStorage.removeItem(STORE); } catch (e) {} }

  function fromHash() {
    if (location.hash.length < 2) return false;
    var p = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname);
    if (p.get('error_description')) {
      $('signin-msg').textContent = p.get('error_code') === 'otp_expired'
        ? 'That sign-in link has expired or was already used. Ask for a new one.'
        : p.get('error_description');
      return false;
    }
    if (!p.get('access_token')) return false;
    save({
      access_token: p.get('access_token'),
      refresh_token: p.get('refresh_token'),
      expires_at: Date.now() + Number(p.get('expires_in') || 3600) * 1000
    });
    return true;
  }

  function token() {
    if (!session) return Promise.reject(new Error('signed-out'));
    if (session.expires_at - Date.now() > 60000) return Promise.resolve(session.access_token);
    return fetch(SUPA + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (r) { return r.ok ? r.json() : Promise.reject(new Error('signed-out')); })
      .then(function (d) {
        save({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000 });
        return d.access_token;
      });
  }

  function api(body) {
    return token().then(function (t) {
      return fetch(FN, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + t, apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 401) throw new Error('signed-out');
        if (!r.ok) throw new Error(d.error || 'Something went wrong.');
        return d;
      });
    });
  }

  function signedOut(msg) {
    save(null);
    $('dash').hidden = true; $('sign-out').hidden = true; $('signin').hidden = false;
    if (msg) $('signin-msg').textContent = msg;
  }

  $('signin-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = $('signin-email').value.trim();
    var msg = $('signin-msg');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { msg.textContent = 'Enter your email.'; return; }
    msg.textContent = 'Sending…';
    var back = location.origin + location.pathname;
    fetch(SUPA + '/auth/v1/otp?redirect_to=' + encodeURIComponent(back), {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      // Never create accounts from this page: only existing owner accounts get a link.
      body: JSON.stringify({ email: email, create_user: false })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        var code = d.error_code || d.code || '';
        // Same answer whether or not the email has an account, so the page doesn't reveal who does.
        if (r.ok || code === 'otp_disabled' || code === 'signup_disabled' || code === 'user_not_found') { msg.textContent = 'If this email has access, a sign-in link is on its way. It works once, on this device.'; return; }
        msg.textContent = code === 'email_address_not_authorized'
          ? 'Supabase only emails members of your Supabase team. Use the email on your Supabase account.'
          : code === 'over_email_send_rate_limit' ? 'Too many emails this hour. Try again later.'
          : (d.msg || d.message || 'Could not send the link.');
      });
    }).catch(function () { msg.textContent = 'Could not reach the server. Check your connection.'; });
  });

  $('sign-out').addEventListener('click', function () {
    var t = session && session.access_token;
    if (t) fetch(SUPA + '/auth/v1/logout', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + t } });
    signedOut('Signed out.');
  });

  // ---------- Helpers ----------
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function rupees(n) { return n == null ? '' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 }); }
  function ago(t) {
    var h = (Date.now() - new Date(t)) / HOUR;
    if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min ago';
    if (h < 48) return Math.round(h) + ' h ago';
    return Math.round(h / 24) + ' days ago';
  }
  function when(t) { return t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''; }
  function hrs(h) { h = Math.abs(h); return h < 1 ? Math.round(h * 60) + ' min' : h < 48 ? Math.round(h) + ' h' : Math.round(h / 24) + ' days'; }

  // What needs doing next, and by when.
  function next(c) {
    var now = Date.now();
    if (c.status === 'awaiting_upload') return { text: 'Upload not finished', tone: 'quiet' };
    if (c.status === 'checked') return { text: c.check_result && c.check_result.overall === 'worth_challenging' ? 'Looks worth challenging; not paid yet' : 'Not paid yet', tone: 'quiet' };
    if (c.status === 'paid' && !c.report_generated_at) {
      return c.payment_method === 'payment_page'
        ? { text: 'Paid by link: send the kit link', tone: 'todo', todo: true }
        : { text: 'Paid; kit not used yet', tone: 'quiet' };
    }
    if (c.status === 'report_ready') return c.outcome && c.outcome !== 'pending'
      ? { text: 'Close the case', tone: 'quiet' } : { text: 'Ask about the outcome later', tone: 'quiet' };
    if (c.status === 'uploaded') {
      var due = new Date(c.uploaded_at || c.created_at).getTime() + 12 * HOUR - now;
      return due > 0 ? { text: 'Estimate due in ' + hrs(due / HOUR), tone: due < 3 * HOUR ? 'warn' : 'todo', todo: true }
                     : { text: 'Estimate late by ' + hrs(due / HOUR), tone: 'late', todo: true };
    }
    if (c.status === 'estimate_sent') return { text: 'Waiting for payment', tone: 'quiet' };
    if (c.status === 'paid') {
      var d2 = new Date(c.paid_at || c.updated_at).getTime() + 48 * HOUR - now;
      return d2 > 0 ? { text: 'Report due in ' + hrs(d2 / HOUR), tone: d2 < 12 * HOUR ? 'warn' : 'todo', todo: true }
                    : { text: 'Report late by ' + hrs(d2 / HOUR), tone: 'late', todo: true };
    }
    if (c.status === 'report_sent') return c.outcome && c.outcome !== 'pending'
      ? { text: 'Close the case', tone: 'quiet' } : { text: 'Ask about the outcome', tone: 'quiet' };
    return { text: '', tone: 'quiet' };
  }

  function filesLeft(c) {
    if (c.files_deleted_at) return 'Deleted';
    var d = Math.ceil((new Date(c.delete_after) - Date.now()) / (24 * HOUR));
    return d > 0 ? d + (d === 1 ? ' day left' : ' days left') : 'Deleting today';
  }

  // ---------- Dashboard ----------
  function kpis() {
    var since = Date.now() - WINDOW_DAYS * 24 * HOUR;
    var real = cases.filter(function (c) { return c.status !== 'awaiting_upload'; });
    var recent = real.filter(function (c) { return new Date(c.uploaded_at || c.created_at) >= since; });
    var paid = recent.filter(function (c) { return c.paid; });
    var unused = cases.filter(function (c) { return c.status === 'paid' && !c.report_generated_at; });
    var issues = payments.filter(function (p) { return p.flag; });
    function ev(k) { return events.filter(function (e) { return e.kind === k; }).reduce(function (a, e) { return a + Number(e.n || 0); }, 0); }
    var found = real.reduce(function (s, c) { return s + (Number(c.amount_recoverable) || 0); }, 0);
    var got = real.reduce(function (s, c) { return s + (Number(c.amount_recovered) || 0); }, 0);
    var box = $('kpis'); box.innerHTML = '';
    function card(label, value, sub, pct, tone) {
      var k = el('div', 'kpi' + (tone ? ' kpi--' + tone : ''));
      k.appendChild(el('span', 'kpi__label', label));
      k.appendChild(el('strong', 'kpi__value', value));
      if (pct != null) { var b = el('span', 'kpi__bar'); var i = el('i'); i.style.width = Math.min(100, pct) + '%'; b.appendChild(i); k.appendChild(b); }
      if (sub) k.appendChild(el('span', 'kpi__sub', sub));
      box.appendChild(k);
    }
    card('Free checks, last ' + WINDOW_DAYS + ' days', recent.length + ' / ' + UPLOAD_GOAL, 'Kill line: ' + UPLOAD_GOAL, recent.length / UPLOAD_GOAL * 100);
    card('Kit sales, last ' + WINDOW_DAYS + ' days', paid.length + ' / ' + PAID_GOAL,
      recent.length ? Math.round(paid.length / recent.length * 100) + '% of checks paid' : 'Kill line: ' + PAID_GOAL, paid.length / PAID_GOAL * 100);
    var totalVisits = visits.reduce(function (s, v) { return s + Number(v.visits || 0); }, 0);
    var todayKey = new Date(Date.now() + 5.5 * HOUR).toISOString().slice(0, 10);
    var today = visits.filter(function (v) { return String(v.day) === todayKey; }).reduce(function (s, v) { return s + Number(v.visits || 0); }, 0);
    card('Visitors, last ' + WINDOW_DAYS + ' days', String(totalVisits), 'Today ' + today + (totalVisits ? ', ' + Math.round(recent.length / totalVisits * 1000) / 10 + '% did the check' : ''));
    card('Funnel, last ' + WINDOW_DAYS + ' days', ev('check_start') + ' → ' + recent.length + ' → ' + ev('checkout_open') + ' → ' + paid.length, 'Started → finished check → opened payment → paid');
    card('Payment issues', String(issues.length), issues.length ? 'See the list below' : 'All payments matched', null, issues.length ? 'late' : '');
    card('Paid, kit not used', String(unused.length), 'Nudge on WhatsApp after a day', null, unused.some(function (c) { return c.payment_method === 'payment_page'; }) ? 'todo' : '');
    card('Found for users', rupees(found), got ? rupees(got) + ' actually recovered' : 'Recovered: not reported yet');
  }

  function sources() {
    var since = Date.now() - WINDOW_DAYS * 24 * HOUR;
    var by = {};
    function row(k) { return by[k] || (by[k] = { visits: 0, uploads: 0, paid: 0 }); }
    visits.forEach(function (v) { row(v.source).visits += Number(v.visits || 0); });
    cases.forEach(function (c) {
      if (c.status === 'awaiting_upload' || new Date(c.uploaded_at || c.created_at) < since) return;
      var r = row(c.source || '');
      r.uploads++; if (c.paid) r.paid++;
    });
    var keys = Object.keys(by).sort(function (a, b) { return (by[b].visits - by[a].visits) || (by[b].uploads - by[a].uploads); });
    var body = $('src-rows'); body.innerHTML = '';
    keys.forEach(function (k) {
      var r = by[k], tr = el('tr');
      tr.appendChild(el('td', null, sourceName(k)));
      tr.appendChild(el('td', 'num', String(r.visits)));
      tr.appendChild(el('td', 'num', String(r.uploads)));
      tr.appendChild(el('td', 'num', String(r.paid)));
      tr.appendChild(el('td', 'num', r.visits ? Math.round(r.uploads / r.visits * 1000) / 10 + '%' : '—'));
      body.appendChild(tr);
    });
    $('src-empty').hidden = keys.length > 0;
  }

  function payIssues() {
    var bad = payments.filter(function (p) { return p.flag; });
    $('pay-issues').hidden = !bad.length;
    var body = $('pay-rows'); body.innerHTML = '';
    var WHY = { no_match: 'No case with this reference', wrong_amount: 'Paid less than ₹99' };
    bad.forEach(function (p) {
      var tr = el('tr');
      tr.appendChild(el('td', null, when(p.created_at)));
      tr.appendChild(el('td', null, p.razorpay_payment_id));
      tr.appendChild(el('td', null, p.ref_entered || '—'));
      tr.appendChild(el('td', 'num', rupees(p.amount)));
      tr.appendChild(el('td', null, WHY[p.flag] || p.flag));
      body.appendChild(tr);
    });
  }

  function tabs() {
    var box = $('tabs'); box.innerHTML = '';
    TABS.forEach(function (t) {
      var n = cases.filter(function (c) { return match(c, t[0]); }).length;
      var b = el('button', 'tab', t[1] + ' ' );
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(tab === t[0]));
      b.appendChild(el('span', 'tab__n', String(n)));
      b.addEventListener('click', function () { tab = t[0]; tabs(); rows(); });
      box.appendChild(b);
    });
  }

  function match(c, t) {
    if (t === 'all') return true;
    if (t === 'todo') return !!next(c).todo;
    if (t === 'paid') return c.status === 'paid' && !c.report_generated_at;
    return c.status === t;
  }

  function rows() {
    var q = $('search').value.trim().toLowerCase();
    var list = cases.filter(function (c) {
      if (!match(c, tab)) return false;
      if (!q) return true;
      return [c.ref, c.name, c.whatsapp, c.insurer].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (tab === 'todo') list.sort(function (a, b) { return order(a) - order(b); });
    var body = $('rows'); body.innerHTML = '';
    list.forEach(function (c) {
      var tr = el('tr');
      tr.tabIndex = 0;
      var n = next(c);
      var ref = el('td', 'cases__ref'); ref.appendChild(el('b', null, c.ref)); tr.appendChild(ref);
      tr.appendChild(el('td', null, ago(c.uploaded_at || c.created_at)));
      tr.appendChild(el('td', null, c.name));
      tr.appendChild(el('td', null, c.insurer));
      tr.appendChild(el('td', null, CLAIM[c.claim_type] || c.claim_type));
      var st = el('td'); st.appendChild(el('span', 'pill pill--' + c.status, STATUS[c.status] || c.status)); tr.appendChild(st);
      tr.appendChild(el('td', 'due due--' + n.tone, n.text));
      tr.appendChild(el('td', 'num', rupees(c.amount_recoverable)));
      tr.appendChild(el('td', 'quiet', c.file_count ? c.file_count + ' · ' + filesLeft(c) : '—'));
      tr.addEventListener('click', function () { open(c.id); });
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(c.id); });
      body.appendChild(tr);
    });
    $('empty').hidden = list.length > 0;
  }

  function order(c) {
    // Late first, then soonest due.
    var base = new Date(c.status === 'paid' ? (c.paid_at || c.updated_at) : (c.uploaded_at || c.created_at)).getTime();
    return base + (c.status === 'paid' ? 48 : 12) * HOUR;
  }

  function refresh() {
    $('dash-msg').textContent = 'Loading…';
    return api({ action: 'list' }).then(function (d) {
      cases = d.cases || []; visits = d.visits || []; events = d.events || []; payments = d.payments || [];
      $('dash-msg').textContent = '';
      $('signin').hidden = true; $('dash').hidden = false; $('sign-out').hidden = false;
      kpis(); sources(); payIssues(); tabs(); rows();
    }).catch(fail);
  }

  function fail(e) {
    if (e && e.message === 'signed-out') return signedOut('Please sign in.');
    if (e && /access/.test(e.message)) return signedOut(e.message + ' Ask to add this email to the allow-list.');
    $('dash-msg').textContent = (e && e.message) || 'Something went wrong.';
  }

  $('search').addEventListener('input', rows);
  $('refresh').addEventListener('click', refresh);
  $('export').addEventListener('click', function () {
    var cols = ['ref', 'created_at', 'uploaded_at', 'name', 'whatsapp', 'insurer', 'claim_type', 'source', 'campaign', 'status', 'deduction_types',
      'amount_claimed', 'amount_paid_by_insurer', 'amount_recoverable', 'amount_recovered', 'paid', 'paid_at',
      'estimate_sent_at', 'report_sent_at', 'payment_method', 'amount_paid', 'report_generated_at', 'outcome', 'notes'];
    var esc = function (v) { v = Array.isArray(v) ? v.join('; ') : v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var csv = [cols.join(',')].concat(cases.map(function (c) { return cols.map(function (k) { return esc(c[k]); }).join(','); })).join('\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = 'honestclaim-cases-' + new Date().toISOString().slice(0, 10) + '.csv';
    a.click();
  });

  // ---------- Case panel ----------
  var panel = $('panel'), form = $('case-form');
  var MONEY = ['amount_claimed', 'amount_paid_by_insurer', 'amount_recoverable', 'amount_recovered'];

  var STEPS = [
    { key: 'uploaded_at', label: 'Documents received', fixed: true },
    { key: 'estimate_sent_at', label: 'Free estimate sent', status: 'estimate_sent', back: 'uploaded' },
    { key: 'paid_at', label: 'Paid ₹299', status: 'paid', back: 'estimate_sent' },
    { key: 'report_sent_at', label: 'Report and letter sent', status: 'report_sent', back: 'paid' }
  ];

  var STEPS_V2 = [
    { key: 'created_at', label: 'Free check done', fixed: true },
    { key: 'paid_at', label: 'Paid ₹99 for the kit', status: 'paid', back: 'checked' },
    { key: 'report_generated_at', label: 'Report and letter generated', fixed: true }
  ];
  function v2(c) { return !c.uploaded_at && c.status !== 'awaiting_upload'; }

  function open(id) {
    current = cases.filter(function (c) { return c.id === id; })[0];
    if (!current) return;
    fill();
    $('p-msg').textContent = '';
    panel.showModal();
    loadFiles();
  }

  function fill() {
    var c = current;
    $('p-ref').textContent = c.ref + ' · ' + c.name;
    $('p-sub').textContent = c.insurer + ' · ' + (CLAIM[c.claim_type] || '') + ' · ' + (STATUS[c.status] || c.status) + ' · from ' + sourceName(c.source);
    $('p-phone').textContent = '+91 ' + c.whatsapp.slice(0, 5) + ' ' + c.whatsapp.slice(5);
    var first = c.name.split(' ')[0];
    $('p-wa').href = WA + c.whatsapp + '?text=' + encodeURIComponent('Hi ' + first + ', this is HonestClaim about your case ' + c.ref + '.');
    $('p-paylink').href = WA + c.whatsapp + '?text=' + encodeURIComponent('Hi ' + first + ', here is the payment link for the HonestClaim audit kit (₹99): ' + PAY_PAGE + '\nPlease enter your case reference ' + c.ref + ' on the page. Once it is paid, we will send your private kit link here.');
    $('p-paylink').hidden = !!c.paid;
    $('p-kit').hidden = !c.paid;
    $('p-docs-sec').hidden = v2(c) && !c.file_count;
    var chk = $('p-check'); chk.innerHTML = '';
    $('p-check-sec').hidden = !c.check_result && !c.kit_result;
    if (c.check_result) {
      var ul = el('ul', 'files');
      (c.check_result.points || []).forEach(function (pt) { ul.appendChild(el('li', null, pt.title + ': ' + (VERDICT[pt.verdict] || pt.verdict))); });
      chk.appendChild(el('p', 'panel__note', 'Check: ' + (c.cashless === true ? 'cashless' : c.cashless === false ? 'reimbursement' : '') + (c.check_result.disputed ? ' · in dispute ' + rupees(c.check_result.disputed) : '')));
      chk.appendChild(ul);
    }
    if (c.paid) chk.appendChild(el('p', 'panel__note', 'Paid ' + rupees(c.amount_paid) + ' via ' + (c.payment_method === 'payment_page' ? 'payment link' : c.payment_method === 'website' ? 'website' : 'manual') + (c.razorpay_payment_id ? ' · ' + c.razorpay_payment_id : '') + (c.kit_expires_at ? ' · kit link valid to ' + when(c.kit_expires_at) : '')));
    if (c.kit_result && c.kit_result.totals) chk.appendChild(el('p', 'panel__note', 'Kit result: ' + rupees(c.kit_result.totals.low) + '–' + rupees(c.kit_result.totals.high) + ' may be recoverable · ' + (c.kit_result.rows || []).length + ' lines checked'));
    MONEY.forEach(function (k) { form.elements[k].value = c[k] == null ? '' : c[k]; });
    form.elements.outcome.value = c.outcome || '';
    form.elements.notes.value = c.notes || '';
    Array.prototype.forEach.call(form.querySelectorAll('input[name="deduction_types"]'), function (b) {
      b.checked = (c.deduction_types || []).indexOf(b.value) >= 0;
    });
    $('p-del').textContent = !c.file_count ? '' : c.files_deleted_at ? 'Files were deleted on ' + when(c.files_deleted_at) + '.'
      : 'Files are deleted automatically on ' + new Date(c.delete_after).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' }) + '.';
    steps();
  }

  function steps() {
    var c = current, box = $('p-steps'); box.innerHTML = '';
    var firstOpen = true;
    var LIST = v2(c) ? STEPS_V2 : STEPS;
    LIST.forEach(function (s, i) {
      var li = el('li', c[s.key] ? 'is-done' : '');
      li.appendChild(el('span', 'steps-log__label', s.label));
      li.appendChild(el('span', 'steps-log__when', c[s.key] ? when(c[s.key]) : ''));
      if (!s.fixed) {
        var nextKey = LIST[i + 1] && LIST[i + 1].key;
        if (!c[s.key] && firstOpen && c.status !== 'awaiting_upload') {
          firstOpen = false;
          var b = el('button', 'btn btn--small', 'Mark done');
          b.type = 'button';
          b.addEventListener('click', function () {
            var f = { status: s.status }; f[s.key] = new Date().toISOString();
            if (s.key === 'paid_at') f.paid = true;
            update(f);
          });
          li.appendChild(b);
        } else if (c[s.key] && !(nextKey && c[nextKey])) {
          var u = el('button', 'linkbtn', 'Undo');
          u.type = 'button';
          u.addEventListener('click', function () {
            var f = { status: s.back }; f[s.key] = null;
            if (s.key === 'paid_at') f.paid = false;
            update(f);
          });
          li.appendChild(u);
        }
      } else if (!c[s.key]) { firstOpen = false; }
      box.appendChild(li);
    });
    var close = el('li', c.status === 'closed' ? 'is-done' : '');
    close.appendChild(el('span', 'steps-log__label', 'Case closed'));
    var cb = el('button', c.status === 'closed' ? 'linkbtn' : 'btn btn--small btn--line', c.status === 'closed' ? 'Reopen' : 'Close case');
    cb.type = 'button';
    cb.addEventListener('click', function () {
      update({ status: c.status === 'closed' ? (v2(c) ? (c.report_generated_at ? 'report_ready' : c.paid ? 'paid' : 'checked') : c.report_sent_at ? 'report_sent' : c.paid_at ? 'paid' : c.estimate_sent_at ? 'estimate_sent' : 'uploaded') : 'closed' });
    });
    close.appendChild(cb);
    box.appendChild(close);
  }

  function loadFiles() {
    var box = $('p-files'); box.innerHTML = '';
    if (current.files_deleted_at || !current.file_count) { box.appendChild(el('li', 'quiet', current.files_deleted_at ? 'Deleted after 29 days.' : 'No files.')); return; }
    box.appendChild(el('li', 'quiet', 'Loading…'));
    var id = current.id;
    api({ action: 'files', id: id }).then(function (d) {
      if (!current || current.id !== id) return;
      box.innerHTML = '';
      var names = { letter: 'Settlement letter', bill: 'Hospital bill', policy: 'Policy' };
      (d.files || []).forEach(function (f) {
        var li = el('li');
        var kind = f.name.split('-')[0];
        var a = el('a', null, (names[kind] || f.name) + ' ' + f.name.replace(/^[a-z]+-/, '').replace(/\.[a-z]+$/, '') + ' (' + f.name.split('.').pop().toUpperCase() + ')');
        a.href = f.url; a.target = '_blank'; a.rel = 'noopener';
        li.appendChild(a);
        if (f.size) li.appendChild(el('span', 'quiet', Math.max(1, Math.round(f.size / 1024)) + ' KB'));
        box.appendChild(li);
      });
      if (!(d.files || []).length) box.appendChild(el('li', 'quiet', 'No files found.'));
      box.appendChild(el('li', 'files__note', 'Links work for 10 minutes. Reopen the case for fresh links.'));
    }).catch(function (e) { box.innerHTML = ''; box.appendChild(el('li', 'quiet', e.message)); });
  }

  function collect() {
    var f = {};
    for (var i = 0; i < MONEY.length; i++) {
      var v = form.elements[MONEY[i]].value.replace(/[₹,\s]/g, '');
      if (v && !/^\d+(\.\d{1,2})?$/.test(v)) { form.elements[MONEY[i]].focus(); throw new Error('Amounts must be numbers, like 12500.'); }
      f[MONEY[i]] = v === '' ? null : Number(v);
    }
    f.outcome = form.elements.outcome.value;
    f.notes = form.elements.notes.value;
    f.deduction_types = Array.prototype.filter.call(form.querySelectorAll('input[name="deduction_types"]'), function (b) { return b.checked; })
      .map(function (b) { return b.value; });
    return f;
  }

  function update(fields) {
    var msg = $('p-msg');
    msg.textContent = 'Saving…';
    return api({ action: 'update', id: current.id, fields: fields }).then(function (d) {
      var i = cases.findIndex(function (c) { return c.id === d.case.id; });
      cases[i] = d.case; current = d.case;
      fill(); kpis(); tabs(); rows();
      msg.textContent = 'Saved.';
    }).catch(function (e) { if (e.message === 'signed-out') { panel.close(); return fail(e); } msg.textContent = e.message; });
  }

  $('p-kit').addEventListener('click', function () {
    var c = current, msg = $('p-msg');
    var w = window.open('', '_blank');
    msg.textContent = 'Creating a fresh kit link…';
    api({ action: 'kit_link', id: c.id }).then(function (d) {
      var text = 'Hi ' + c.name.split(' ')[0] + ', your HonestClaim audit kit for case ' + c.ref + ' is ready: ' + d.kit_url + '\nKeep your settlement letter, hospital bill and policy next to you. The link is private and works for 30 days.';
      var url = WA + c.whatsapp + '?text=' + encodeURIComponent(text);
      if (w) w.location = url; else location.href = url;
      msg.textContent = 'Kit link created. Any older link for this case no longer works.';
      c.kit_expires_at = d.expires_at; fill();
    }).catch(function (e) { if (w) w.close(); msg.textContent = e.message; });
  });

  $('p-save').addEventListener('click', function () {
    try { update(collect()); } catch (e) { $('p-msg').textContent = e.message; }
  });

  $('p-delete').addEventListener('click', function () {
    var c = current;
    var typed = window.prompt('This permanently deletes ' + c.ref + ' and all its documents. It cannot be undone.\n\nType the case reference to confirm:');
    if (typed == null) return;
    if (typed.trim().toUpperCase() !== c.ref) { $('p-msg').textContent = 'Reference did not match. Nothing was deleted.'; return; }
    $('p-msg').textContent = 'Deleting…';
    api({ action: 'delete', id: c.id }).then(function () {
      cases = cases.filter(function (x) { return x.id !== c.id; });
      panel.close(); kpis(); tabs(); rows();
      $('dash-msg').textContent = c.ref + ' was deleted.';
    }).catch(function (e) { $('p-msg').textContent = e.message; });
  });

  panel.addEventListener('click', function (e) { if (e.target === panel) panel.close(); });

  // ---------- Start ----------
  session = load();
  fromHash();
  if (session) refresh(); else signedOut();
  setInterval(function () { if (!$('dash').hidden && !panel.open) { kpis(); rows(); } }, 60000);
})();

// ---------- Phones: each table row reads as a card, labelled from its column headers ----------
(function () {
  'use strict';
  function label(tbody) {
    var heads = tbody.closest('table').querySelectorAll('thead th');
    Array.prototype.forEach.call(tbody.rows, function (tr) {
      Array.prototype.forEach.call(tr.cells, function (td, i) {
        var h = heads[i] && heads[i].textContent.trim();
        if (h && !td.hasAttribute('data-label')) td.setAttribute('data-label', h);
        var t = td.textContent.trim();
        td.toggleAttribute('data-empty', !td.children.length && (t === '' || t === '—' || t === '–'));
      });
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('table.cases tbody'), function (tb) {
    label(tb);
    new MutationObserver(function () { label(tb); }).observe(tb, { childList: true });
  });
})();
