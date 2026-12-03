(function () {
  var MAX_BYTES = 100 * 1024 * 1024;

  var tabSend = document.getElementById('tab-send');
  var tabReceive = document.getElementById('tab-receive');
  var panelSend = document.getElementById('panel-send');
  var panelReceive = document.getElementById('panel-receive');
  var fileInput = document.getElementById('file');
  var sendIdle = document.getElementById('send-idle');
  var sendProgress = document.getElementById('send-progress');
  var sendDone = document.getElementById('send-done');
  var sendName = document.getElementById('send-name');
  var sendStatus = document.getElementById('send-status');
  var sentName = document.getElementById('sent-name');
  var codeEl = document.getElementById('code');
  var copyBtn = document.getElementById('copy');
  var copyStatus = document.getElementById('copy-status');
  var againBtn = document.getElementById('again');
  var sendError = document.getElementById('send-error');
  var receiveForm = document.getElementById('receive-form');
  var codeInput = document.getElementById('code-input');
  var downloadBtn = document.getElementById('download');
  var receiveStatus = document.getElementById('receive-status');
  var receiveError = document.getElementById('receive-error');
  var frame = document.getElementById('download-frame');

  var activeCode = '';
  var busy = false;
  var copyTimer = 0;

  function showTab(which) {
    var send = which === 'send';
    panelSend.hidden = !send;
    panelReceive.hidden = send;
    tabSend.setAttribute('aria-selected', send ? 'true' : 'false');
    tabReceive.setAttribute('aria-selected', send ? 'false' : 'true');
  }

  tabSend.addEventListener('click', function () { showTab('send'); });
  tabReceive.addEventListener('click', function () { showTab('receive'); });

  function showSendError(message) {
    sendError.hidden = !message;
    sendError.textContent = message || '';
  }

  function showReceiveError(message) {
    receiveError.hidden = !message;
    receiveError.textContent = message || '';
    if (message) receiveStatus.textContent = '';
  }

  function setSendView(view) {
    sendIdle.hidden = view !== 'idle';
    sendProgress.hidden = view !== 'progress';
    sendDone.hidden = view !== 'done';
  }

  fileInput.addEventListener('change', function () {
    var file = fileInput.files && fileInput.files[0];
    if (!file || busy) return;
    if (file.size > MAX_BYTES) {
      showSendError('That file is too large. Limit is 100 MB.');
      fileInput.value = '';
      return;
    }

    busy = true;
    showSendError('');
    sendName.textContent = file.name;
    sendStatus.textContent = 'Sending…';
    setSendView('progress');

    var xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/send');
    xhr.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.upload.onprogress = function (event) {
      if (!event.lengthComputable) return;
      var pct = Math.round((event.loaded / event.total) * 100);
      sendStatus.textContent = 'Sending… ' + pct + '%';
    };
    xhr.onerror = function () {
      busy = false;
      setSendView('idle');
      showSendError('Could not reach the server.');
    };
    xhr.onload = function () {
      busy = false;
      var data = {};
      try { data = JSON.parse(xhr.responseText); } catch (e) { data = {}; }
      if (xhr.status < 200 || xhr.status >= 300 || !/^\d{6}$/.test(data.code || '')) {
        setSendView('idle');
        showSendError(data.error || 'Upload failed. Try again.');
        return;
      }
      activeCode = data.code;
      sentName.textContent = file.name;
      codeEl.textContent = data.code;
      copyBtn.textContent = 'Copy';
      copyStatus.textContent = '';
      setSendView('done');
    };
    xhr.send(file);
  });

  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.fontSize = '16px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, area.value.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    return ok;
  }

  function copyCode() {
    if (!/^\d{6}$/.test(activeCode)) return;
    var text = activeCode;
    var done = function (ok) {
      copyBtn.textContent = ok ? 'Copied' : 'Copy failed';
      copyStatus.textContent = ok ? 'Copied ' + text : 'Could not copy the code.';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.textContent = 'Copy';
      }, 2000);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () {
        done(fallbackCopy(text));
      });
      return;
    }
    done(fallbackCopy(text));
  }

  copyBtn.addEventListener('click', copyCode);

  againBtn.addEventListener('click', function () {
    activeCode = '';
    fileInput.value = '';
    codeEl.textContent = '';
    showSendError('');
    setSendView('idle');
  });

  function digitsOnly() {
    var digits = codeInput.value.replace(/\D/g, '').slice(0, 6);
    if (codeInput.value !== digits) codeInput.value = digits;
    downloadBtn.disabled = digits.length !== 6;
  }

  codeInput.addEventListener('input', digitsOnly);

  function frameError() {
    try {
      var doc = frame.contentDocument;
      if (!doc || !doc.contentType || doc.contentType.indexOf('json') === -1) return '';
      var data = JSON.parse((doc.body && doc.body.textContent) || '');
      return data && data.error ? String(data.error) : 'No file for that code.';
    } catch (e) {
      return '';
    }
  }

  receiveForm.addEventListener('submit', function (event) {
    event.preventDefault();
    digitsOnly();
    var code = codeInput.value;
    if (!/^\d{6}$/.test(code)) {
      showReceiveError('Enter a 6-digit code.');
      return;
    }

    showReceiveError('');
    receiveStatus.textContent = 'Check your downloads.';
    downloadBtn.disabled = true;

    frame.onload = function () {
      var message = frameError();
      if (!message) return;
      showReceiveError(message);
      downloadBtn.disabled = codeInput.value.length !== 6;
    };

    frame.src = '/api/receive/' + code + '?r=' + Date.now();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  }
})();
