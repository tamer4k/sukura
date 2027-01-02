(() => {
  // All store links work without JavaScript. Enhance them only where dialogs work.
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;

  const assets = new URL('.', document.currentScript.src);
  const mobile = window.matchMedia('(max-width: 760px)');
  const apps = {
    pix: ['Sukura Pix', 'Photo editor'],
    video: ['Sukura Video', 'Video editor'],
    sound: ['Sukura Sound', 'Audio studio']
  };

  const dialog = document.createElement('dialog');
  dialog.className = 'play-sheet';
  dialog.id = 'scan-app';
  dialog.setAttribute('aria-labelledby', 'scan-title');
  dialog.setAttribute('aria-describedby', 'scan-help');
  dialog.innerHTML = `
    <div class="scan-inner">
      <button type="button" aria-label="Close" class="scan-close">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg>
      </button>
      <div class="scan-brand">
        <img alt="">
        <span><span class="scan-name"></span><small></small></span>
      </div>
      <h2 id="scan-title">Scan to <em>download</em></h2>
      <p id="scan-help">Point your phone’s camera at the QR code<br>to open <span></span> on Google Play.</p>
      <div class="qr-display"></div>
      <div class="scan-cta">
        <a class="get-play" target="_blank" rel="noopener noreferrer">
          <img alt="" class="play-mark"><span><b>Google Play</b></span>
        </a>
        <button class="copy-url" type="button">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1"/></svg>
          <span aria-live="polite">Copy link</span>
        </button>
      </div>
      <input aria-label="Google Play link" readonly hidden>
    </div>`;
  document.body.append(dialog);

  const copy = dialog.querySelector('.copy-url');
  const status = copy.querySelector('span');
  const field = dialog.querySelector('input');
  const store = dialog.querySelector('.get-play');
  const code = dialog.querySelector('.qr-display');
  let timer;

  function resetCopy() {
    clearTimeout(timer);
    field.hidden = true;
    status.textContent = 'Copy link';
  }

  function showCode(pair) {
    if (mobile.matches || dialog.open) return;
    const app = pair.dataset.brand;
    const [name, type] = apps[app];
    const link = pair.querySelector('.get-play');
    dialog.dataset.brand = app;
    dialog.querySelector('.scan-name').textContent = name;
    dialog.querySelector('.scan-brand small').textContent = type + ' for Android';
    dialog.querySelector('.scan-brand img').src = new URL('logo-' + app + '.svg', assets);
    dialog.querySelector('#scan-help span').textContent = name;
    store.href = link.href;
    store.setAttribute('aria-label', link.getAttribute('aria-label'));
    store.querySelector('img').src = link.querySelector('.play-mark').src;
    field.value = link.href;

    // Replace the previous image immediately so another app's code never flashes.
    const image = new Image(225, 225);
    image.alt = 'QR code for ' + name + ' on Google Play';
    image.src = new URL('play/' + app + '.svg', assets);
    code.replaceChildren(image);
    resetCopy();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  document.querySelectorAll('.play-pair').forEach(pair => {
    const name = apps[pair.dataset.brand][0];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'show-code';
    button.title = 'Scan to download ' + name;
    button.setAttribute('aria-label', 'Show QR code for ' + name);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', dialog.id);
    button.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h2v2h-2zM21 14v3h-2v4h2M14 20v1h1M6.5 6.5h.02m11 0h.02m-11 11h.02"/>
    </svg>`;
    button.addEventListener('click', () => showCode(pair));
    pair.append(button);
  });

  mobile.addEventListener('change', () => {
    if (mobile.matches && dialog.open) dialog.close();
  });
  dialog.querySelector('.scan-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', resetCopy);
  copy.addEventListener('click', async () => {
    resetCopy();
    const url = field.value;
    try {
      await navigator.clipboard.writeText(url);
      if (!dialog.open || field.value !== url) return;
      status.textContent = 'Copied!';
      timer = setTimeout(resetCopy, 2300);
    } catch {
      if (!dialog.open || field.value !== url) return;
      field.hidden = false;
      field.focus();
      field.select();
      status.textContent = 'Select link';
    }
  });
})();
