(() => {
  const lab = document.querySelector('.lab');
  const editor = lab.querySelector('.editor');
  const play = lab.querySelector('.playback');
  const surface = lab.querySelector('.screen-toggle');
  const seek = lab.querySelector('.scrub input');
  const shots = lab.querySelectorAll('.shot');
  const segments = lab.querySelectorAll('.segment');
  const presets = lab.querySelectorAll('.looks button');
  const timer = lab.querySelector('.time span');
  const counter = lab.querySelector('.clipcount');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = Number(seek.max);
  const clipDuration = duration / shots.length;
  const pad = number => String(number).padStart(2, '0');
  const timecode = time => pad(Math.floor(time / 60)) + ':' + pad(Math.floor(time % 60));

  let playing = !reduced.matches;
  let visible = true;
  let frameId, lastTime;
  let time = 0;
  let active = -1;

  function render() {
    const index = Math.min(shots.length - 1, Math.floor(time / clipDuration));
    const progress = (time - index * clipDuration) / clipDuration;
    // Keep a clean single frame when a visitor pauses or scrubs across a transition.
    const blend = playing && !reduced.matches && index < shots.length - 1
      ? Math.max(0, (progress - 0.87) / 0.13) : 0;
    if (active !== index) {
      active = index;
      counter.textContent = pad(index + 1) + ' / ' + pad(shots.length);
      segments.forEach((clip, i) => clip.classList.toggle('selected', i === index));
    }
    shots.forEach((photo, i) => {
      const current = i === index;
      const opacity = current ? 1 : i === index + 1 ? blend : 0;
      photo.style.opacity = opacity;
      if (opacity) {
        const zoom = current && !reduced.matches ? progress * 0.115 : 0;
        photo.style.transform = 'scale(' + (1.01 + zoom) + ')';
      }
    });
    editor.style.setProperty('--position', (100 * time / duration) + '%');
    editor.style.setProperty('--clock', time.toFixed(3));
    seek.value = time;
    const label = timecode(time);
    if (timer.textContent !== label || !seek.hasAttribute('aria-valuetext')) {
      timer.textContent = label;
      seek.setAttribute('aria-valuetext', label + ' of ' + timecode(duration));
    }
  }

  function tick(stamp) {
    if (lastTime != null) time = (time + Math.min(0.12, (stamp - lastTime) / 1000)) % duration;
    lastTime = stamp;
    render();
    frameId = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frameId);
    lastTime = null;
    editor.dataset.playing = String(playing);
    play.setAttribute('aria-label', playing ? 'Pause montage' : 'Play montage');
    surface.setAttribute('aria-label', playing ? 'Pause preview' : 'Play preview');
    render();
    if (playing && visible && !document.hidden) frameId = requestAnimationFrame(tick);
  }

  function toggle() {
    playing = !playing;
    if (playing && time >= duration) time = 0;
    sync();
  }
  function goTo(seconds) {
    time = seconds;
    playing = false;
    sync();
  }
  play.addEventListener('click', toggle);
  surface.addEventListener('click', toggle);
  seek.addEventListener('pointerdown', () => goTo(time));
  seek.addEventListener('input', () => goTo(seek.valueAsNumber));
  lab.querySelector('.previous').addEventListener('click', () =>
    goTo(((active + shots.length - 1) % shots.length) * clipDuration));
  lab.querySelector('.clip-next').addEventListener('click', () =>
    goTo(((active + 1) % shots.length) * clipDuration));
  presets.forEach(button => button.addEventListener('click', () => {
    editor.dataset.fx = button.dataset.preset;
    lab.querySelector('.fx-track span').textContent = button.dataset.preset;
    presets.forEach(preset => preset.setAttribute('aria-pressed', preset === button));
  }));

  document.addEventListener('visibilitychange', sync);
  reduced.addEventListener('change', () => {
    if (reduced.matches) playing = false;
    sync();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(lab);

  // Reuse the same player so the position and effect survive opening and closing.
  const expand = lab.querySelector('.expand');
  const modal = document.createElement('dialog');
  const placeholder = document.createElement('div');
  placeholder.className = 'lab-placeholder';
  placeholder.setAttribute('aria-hidden', 'true');
  modal.className = 'cinema';
  modal.setAttribute('aria-label', 'Montage preview');
  document.body.appendChild(modal);
  expand.addEventListener('click', () => {
    if (modal.open) {
      modal.close();
      return;
    }
    placeholder.style.height = lab.offsetHeight + 'px';
    lab.replaceWith(placeholder);
    modal.appendChild(lab);
    modal.showModal();
    expand.setAttribute('aria-label', 'Close enlarged preview');
    expand.focus();
  });
  modal.addEventListener('click', event => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener('close', () => {
    placeholder.replaceWith(lab);
    expand.setAttribute('aria-label', 'Enlarge preview');
    expand.focus({ preventScroll: true });
  });
  sync();

  const labels = document.querySelectorAll('.views button');
  const screens = document.querySelectorAll('.screens button');
  labels.forEach((button, index) => {
    function select() {
      labels.forEach((label, i) => {
        label.setAttribute('aria-pressed', index === i);
        screens[i].dataset.slot = (screens.length + i - index) % screens.length;
      });
    }
    button.addEventListener('click', select);
    screens[index].addEventListener('click', select);
  });

  const section = document.querySelector('#video-tools');
  const search = section.querySelector('input');
  const categories = section.querySelectorAll('.cats button');
  const tools = section.querySelectorAll('.feature');
  const more = section.querySelector('.more');
  const empty = section.querySelector('.empty');
  let category = 'highlights';

  function updateTools() {
    const query = search.value.trim().toLowerCase();
    const highlights = !query && category === 'highlights';
    const expanded = category === 'all';
    categories.forEach(button => {
      button.setAttribute('aria-pressed', !query && button.dataset.category === category);
    });

    let count = 0;
    for (const tool of tools) {
      // Searching covers all tools, even when a category was selected.
      const matches = query
        ? tool.textContent.toLowerCase().includes(query)
        : expanded || (highlights ? tool.hasAttribute('data-highlight') : category === tool.dataset.category);
      tool.hidden = !matches;
      tool.style.order = highlights && matches ? tool.dataset.highlight : '';
      if (matches) count++;
    }

    empty.hidden = count > 0;
    more.hidden = Boolean(query);
    more.setAttribute('aria-expanded', expanded);
    more.textContent = expanded ? 'Back to highlights ↑' : 'Show all ' + tools.length + ' tools ↓';
  }

  categories.forEach(button => {
    button.addEventListener('click', () => {
      category = button.dataset.category;
      search.value = '';
      updateTools();
    });
  });
  search.addEventListener('input', updateTools);
  more.addEventListener('click', () => {
    category = category === 'all' ? 'highlights' : 'all';
    updateTools();
    section.scrollIntoView({ block: 'start' });
  });
  updateTools();
})();
