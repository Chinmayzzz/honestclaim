// HonestClaim: the upload form.
// 1. Checks the form in the browser.
// 2. Asks the server (Supabase Edge Function "case") to record the case and return
//    one-time upload links. The server checks everything again.
// 3. Uploads each file straight to private storage in Mumbai, with progress.
// 4. Tells the server the upload is complete and shows the case reference.

(function () {
  'use strict';

  var FN = 'https://ostelutjsqabugyabqtf.supabase.co/functions/v1/case';
  var KEY = 'sb_publishable_mqkfhF6l9pfbvMoz8pwd-g_s6wPA1Xw'; // public key, safe in the browser
  var CONSENT_VERSION = '2026-11-14';
  var WA = '917428078267';
  var MAX = 10 * 1024 * 1024;
  var PER_KIND = 10;
  var TYPES = {
    'application/pdf': 1, 'image/jpeg': 1, 'image/png': 1, 'image/webp': 1, 'image/heic': 1, 'image/heif': 1
  };
  var BY_EXT = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
  var LABELS = { letter: 'settlement or rejection letter', bill: 'hospital bill', policy: 'policy document' };

  var form = document.getElementById('claim');
  if (!form) return;
  var errorBox = document.getElementById('claim-error');
  var sendBtn = document.getElementById('claim-send');
  var progress = document.getElementById('claim-progress');
  var bar = progress.querySelector('i');
  var progressText = progress.querySelector('.progress__text');
  var done = document.getElementById('claim-done');

  var chosen = { letter: [], bill: [], policy: [] };
  var pending = null; // a created case whose uploads can be retried

  function typeOf(file) {
    if (TYPES[file.type]) return file.type;
    var ext = (file.name.split('.').pop() || '').toLowerCase();
    return BY_EXT[ext] || '';
  }

  function size(n) {
    return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + ' KB' : (n / 1024 / 1024).toFixed(1) + ' MB';
  }

  function showError(msg, field) {
    errorBox.textContent = msg;
    errorBox.hidden = false;
    if (field && field.focus) field.focus();
    else errorBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function clearError() { errorBox.hidden = true; errorBox.textContent = ''; }

  // ---- File pickers: add files, list them, allow removing one ----
  Array.prototype.forEach.call(form.querySelectorAll('.drop'), function (drop) {
    var kind = drop.getAttribute('data-kind');
    var input = drop.querySelector('input');
    var list = drop.querySelector('.drop__list');

    function render() {
      list.innerHTML = '';
      chosen[kind].forEach(function (file, i) {
        var li = document.createElement('li');
        var name = document.createElement('span');
        name.textContent = file.name + ' (' + size(file.size) + ')';
        var rm = document.createElement('button');
        rm.type = 'button';
        rm.textContent = 'Remove';
        rm.setAttribute('aria-label', 'Remove ' + file.name);
        rm.addEventListener('click', function () { chosen[kind].splice(i, 1); render(); });
        li.appendChild(name); li.appendChild(rm);
        list.appendChild(li);
      });
      drop.classList.toggle('has-files', chosen[kind].length > 0);
      pending = null;
    }

    function add(files) {
      clearError();
      Array.prototype.forEach.call(files, function (file) {
        if (!typeOf(file)) return showError(file.name + ' is not a PDF or photo. Use PDF, JPG, PNG, WEBP or HEIC.');
        if (file.size > MAX) return showError(file.name + ' is larger than 10 MB. Try a smaller photo or scan.');
        if (chosen[kind].length >= PER_KIND) return showError('Up to 10 files for the ' + LABELS[kind] + ', please.');
        chosen[kind].push(file);
      });
      render();
    }

    input.addEventListener('change', function () { add(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    });
    ['dragleave', 'drop'].forEach(function (t) {
      drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.remove('is-over'); });
    });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer) add(e.dataTransfer.files); });
  });

  // ---- Checks before sending ----
  function check() {
    var f = form.elements;
    if (f.website.value) return 'Please try again.';
    if (f.name.value.trim().length < 2) return [ 'Enter your name.', f.name ];
    var digits = f.whatsapp.value.replace(/\D/g, '');
    if (digits.length === 12 && digits.indexOf('91') === 0) digits = digits.slice(2);
    if (digits.length === 11 && digits.charAt(0) === '0') digits = digits.slice(1);
    if (!/^[6-9]\d{9}$/.test(digits)) return [ 'Enter a 10-digit Indian mobile number for WhatsApp.', f.whatsapp ];
    if (f.insurer.value.trim().length < 2) return [ "Enter your insurer's name.", f.insurer ];
    if (!form.querySelector('input[name="claim_type"]:checked')) return [ 'Choose whether the claim was paid less than the bill or rejected.', form.querySelector('input[name="claim_type"]') ];
    for (var k in chosen) {
      if (!chosen[k].length) return [ 'Add the ' + LABELS[k] + '.', document.getElementById('f-' + k) ];
    }
    if (!f.consent.checked) return [ 'Please tick the consent box to continue.', f.consent ];
    if (!f.owner.checked) return [ 'Please confirm you can share these documents.', f.owner ];
    return null;
  }

  function busy(on, text) {
    sendBtn.disabled = on;
    progress.hidden = !on;
    if (text) progressText.textContent = text;
  }

  function post(body) {
    return fetch(FN, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
        return data;
      });
    });
  }

  // Upload one file to its one-time link, reporting bytes sent.
  function put(url, file, onProgress) {
    return new Promise(function (resolve, reject) {
      var xhr = new XMLHttpRequest();
      xhr.open('PUT', url);
      xhr.setRequestHeader('apikey', KEY);
      xhr.setRequestHeader('x-upsert', 'false');
      xhr.upload.onprogress = function (e) { if (e.lengthComputable) onProgress(e.loaded); };
      xhr.onload = function () { xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('upload ' + xhr.status)); };
      xhr.onerror = function () { reject(new Error('network')); };
      var body = new FormData();
      body.append('cacheControl', '3600');
      body.append('', file);
      xhr.send(body);
    });
  }

  function uploadAll(c) {
    var total = c.files.reduce(function (n, f) { return n + f.size; }, 0) || 1;
    var sent = c.files.map(function (f, i) { return c.done[i] ? f.size : 0; });
    function report() {
      var pct = Math.round(sent.reduce(function (a, b) { return a + b; }, 0) / total * 100);
      bar.style.width = pct + '%';
      progressText.textContent = 'Uploading securely… ' + pct + '%';
    }
    report();
    // Two at a time keeps phones on slow connections responsive.
    var queue = c.files.map(function (f, i) { return i; }).filter(function (i) { return !c.done[i]; });
    function worker() {
      var i = queue.shift();
      if (i === undefined) return Promise.resolve();
      return put(c.uploads[i].url, c.files[i], function (n) { sent[i] = n; report(); })
        .then(function () { c.done[i] = true; sent[i] = c.files[i].size; report(); return worker(); });
    }
    return Promise.all([worker(), worker()]);
  }

  function finish(c) {
    busy(true, 'Checking your files…');
    return post({ action: 'complete', id: c.id, secret: c.secret }).then(function () {
      document.getElementById('done-ref').textContent = c.ref;
      var msg = 'Hi HonestClaim, I have sent my documents. My case reference is ' + c.ref + '.';
      document.getElementById('done-wa').href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
      form.hidden = true;
      done.hidden = false;
      done.focus();
      window.scrollTo(0, 0);
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    clearError();
    var problem = check();
    if (problem) return Array.isArray(problem) ? showError(problem[0], problem[1]) : showError(problem);

    // A case already created whose uploads failed: retry only what is missing.
    if (pending) {
      busy(true, 'Trying again…');
      return uploadAll(pending).then(function () { return finish(pending); }).catch(fail);
    }

    var files = [], meta = [];
    ['letter', 'bill', 'policy'].forEach(function (k) {
      chosen[k].forEach(function (file) { files.push(file); meta.push({ kind: k, type: typeOf(file), size: file.size }); });
    });
    var f = form.elements;
    busy(true, 'Starting…');
    bar.style.width = '0%';

    post({
      action: 'create',
      name: f.name.value,
      whatsapp: f.whatsapp.value,
      insurer: f.insurer.value,
      claim_type: form.querySelector('input[name="claim_type"]:checked').value,
      consent: true,
      consent_version: CONSENT_VERSION,
      website: f.website.value,
      source: (window.hcSource && window.hcSource.s) || null,
      campaign: (window.hcSource && window.hcSource.c) || null,
      files: meta
    }).then(function (res) {
      pending = { id: res.id, ref: res.ref, secret: res.secret, uploads: res.uploads, files: files, done: files.map(function () { return false; }) };
      return uploadAll(pending).then(function () { return finish(pending); });
    }).catch(fail);
  });

  function fail(err) {
    busy(false);
    var msg = err && err.message && err.message.indexOf('upload') !== 0 && err.message !== 'network'
      ? err.message
      : 'Some files did not upload. Check your connection and press Send documents again. Files already sent will not be sent twice.';
    showError(msg);
  }
})();
