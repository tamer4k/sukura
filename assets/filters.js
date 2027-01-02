(() => {
  // Browser approximations: name, category, CSS filter, ambient color, optional gradient.
  const filters = [
    ['Golden Hour','Warm','sepia(.53) saturate(1.82) contrast(1.09) brightness(1.02)','#ff8d38','linear-gradient(140deg,#ffbe6352,#e645110a 65%)'],
    ['Crystal 4K','Natural','saturate(1.16) contrast(1.3) brightness(1.09)','#79d5ff','linear-gradient(#bfe9ff13,#3a61ad0f)'],
    ['Pink Dream','Mood','contrast(.9) hue-rotate(-19deg) saturate(1.46) brightness(1.16)','#ff5ad6','linear-gradient(45deg,#642b9629,#f668ac22)'],
    ['Teal & Orange','Mood','contrast(1.27) saturate(1.5) hue-rotate(11deg)','#4ccfc9','linear-gradient(160deg,#006e8373,transparent 58%,#ff7b132f)'],
    ['Soft Clear','Natural','brightness(1.14) contrast(.9) saturate(.79)','#b7c8ff','linear-gradient(#fff0fb1a,#ffebdd11)'],
    ['Vivid','Natural','saturate(1.86) contrast(1.12)','#e46196'],
    ['Sunset Glow','Warm','sepia(.29) saturate(2) hue-rotate(-16deg) contrast(1.15)','#ff6f45','linear-gradient(#fd583750,transparent 75%)'],
    ['Retro','Mood','contrast(.8) sepia(.75) saturate(.74) brightness(1.05)','#ddad5c','linear-gradient(145deg,#ffe17529,#1c124633)'],
    ['Crisp Air','Mood','grayscale(.45) hue-rotate(-12deg) contrast(1.12) brightness(1.05)','#75a0ff','linear-gradient(140deg,#68daff4f,#384ff52d)'],
    ['Golden Haze','Warm','sepia(.61) contrast(.86) brightness(1.12) saturate(1.32)','#ffa35d','linear-gradient(120deg,#ffce8f35,transparent)'],
    ['True Punch','Warm','contrast(1.47) saturate(1.24) sepia(.17)','#e26544'],
    ['Clear Day','Natural','contrast(1.07) brightness(1.16) saturate(1.05) hue-rotate(8deg)','#9399ff']
  ];
  const find = selector => document.querySelector(selector);
  const view = find('.screening');
  const dialog = find('#zoom-shot');
  const expand = find('#expand');
  const strength = find('#strength');
  const compare = find('#compare');
  const samples = [...document.querySelectorAll('.samples button')];
  const groups = [...document.querySelectorAll('.groups button')];
  const grid = find('#options');
  const original = find('.original');
  const picker = find('#image-file');
  const notice = find('#file-notice');
  let selected = 0;
  let localURL = '';
  let selection = 0;

  const tiles = filters.map(([name, , effect, , veil], index) => {
    const button = document.createElement('button');
    const tile = document.createElement('span');
    tile.className = 'tile';
    tile.style.setProperty('--fx', effect);
    tile.style.setProperty('--veil', veil || 'none');
    const image = new Image();
    image.src = original.src;
    image.alt = '';
    tile.append(image);
    button.append(tile, document.createTextNode(name));
    grid.append(button);
    button.addEventListener('click', event => {
      choose(index);
      // Bring the preview back into view after tapping a lower row on a phone.
      const top = find('.comparison').getBoundingClientRect().top;
      const nav = find('header.top').offsetHeight;
      if (event.detail && top < nav - 10) {
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollBy({ top: top - nav - 9, behavior: reduced ? 'instant' : 'smooth' });
      }
    });
    return button;
  });

  function split() {
    const before = compare.valueAsNumber;
    find('.labels b:first-child').style.opacity = before < 16 ? 0 : 1;
    find('.labels b:last-child').style.opacity = before > 84 ? 0 : 1;
    view.style.setProperty('--split', before + '%');
    compare.setAttribute('aria-valuetext', before + '% before, ' + (100 - before) + '% after');
  }

  function showBothSides() {
    if (compare.valueAsNumber < 5 || compare.valueAsNumber > 95) {
      compare.value = compare.defaultValue;
      split();
    }
  }

  function applyStrength() {
    const amount = strength.value + '%';
    find('#amount').value = amount;
    find('.fader').style.setProperty('--amount', amount);
    strength.setAttribute('aria-valuetext', amount);
    view.style.setProperty('--intensity', strength.valueAsNumber / 100);
  }

  function choose(index) {
    selected = index;
    const [name, , effect, color, veil] = filters[index];
    tiles.forEach((button, i) => button.setAttribute('aria-pressed', i === index));
    view.style.setProperty('--fx', effect);
    view.style.setProperty('--veil', veil || 'none');
    document.body.style.setProperty('--flame', color);
    find('#chosen').textContent = name;
    showBothSides();
    if (strength.valueAsNumber === 0) {
      strength.value = strength.defaultValue;
      applyStrength();
    }
  }

  function showGroup(group) {
    const all = group === groups[0];
    grid.classList.toggle('focused', !all);
    groups.forEach(button => button.setAttribute('aria-pressed', button === group));
    tiles.forEach((tile, i) => {
      tile.hidden = !all && filters[i][1] !== group.textContent;
    });
    if (tiles[selected].hidden) choose(tiles.findIndex(tile => !tile.hidden));
  }

  groups.forEach(group => group.addEventListener('click', () => showGroup(group)));
  compare.addEventListener('input', split);
  strength.addEventListener('input', applyStrength);
  function reset() {
    strength.value = strength.defaultValue;
    compare.value = compare.defaultValue;
    showGroup(groups[0]);
    choose(0);
    split();
    applyStrength();
  }
  find('#reset').addEventListener('click', reset);

  // Move the existing view into the dialog so the photo and sliders stay in sync.
  const expandIcon = expand.querySelector('path');
  const originalPath = expandIcon.getAttribute('d');
  function setExpanded(active) {
    expand.title = active ? 'Close comparison' : 'Enlarge comparison';
    expand.setAttribute('aria-label', expand.title);
    expandIcon.setAttribute('d', active ? 'M5 5l14 14M5 19 19 5' : originalPath);
  }

  expand.addEventListener('click', () => {
    if (dialog.open) return dialog.close();
    dialog.append(view);
    setExpanded(true);
    dialog.showModal();
  });
  dialog.addEventListener('close', () => {
    find('.preview-col').prepend(view);
    setExpanded(false);
    expand.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  function changeImage(src, sample) {
    const previous = localURL;
    localURL = sample ? '' : src;
    view.classList.toggle('custom', !sample);
    samples.forEach(button => button.setAttribute('aria-pressed', button === sample));
    original.alt = sample ? sample.getAttribute('aria-label') : 'Your selected photo';
    [original, find('.grade img'), ...grid.querySelectorAll('img')].forEach(img => {
      img.src = src;
    });
    if (previous) URL.revokeObjectURL(previous);
    showBothSides();
    notice.textContent = '';
  }

  samples.forEach(button => button.addEventListener('click', () => {
    selection++;
    changeImage(button.querySelector('img').src, button);
  }));

  // Keep the photo in memory. All thumbnails share one downscaled local copy.
  find('#pick').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const file = picker.files[0];
    if (!file) return;
    const id = ++selection;
    picker.value = '';
    if (!picker.accept.split(',').includes(file.type) || file.size > 25 * 1024 * 1024) {
      notice.textContent = 'Choose a JPG, PNG, AVIF or WebP up to 25 MB.';
      return;
    }
    const source = URL.createObjectURL(file);
    try {
      const photo = new Image();
      photo.src = source;
      await photo.decode();
      if (id !== selection) return;
      const canvas = document.createElement('canvas');
      const scale = Math.min(1, 1800 / Math.max(photo.naturalWidth, photo.naturalHeight));
      canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#19121f';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.94));
      if (id === selection) changeImage(URL.createObjectURL(blob), null);
    } catch {
      if (id === selection) notice.textContent = 'Could not open that photo. Try a different image.';
    } finally {
      URL.revokeObjectURL(source);
    }
  });

  reset();
  find('.studio').classList.add('ready');
})();
