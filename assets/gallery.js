(() => {
  const gallery = document.querySelector('#gallery');
  const dialog = gallery.querySelector('.g-view');
  const slots = [...gallery.querySelectorAll('.g-slot')];
  const tabs = [...gallery.querySelectorAll('.g-nav button')];
  const mobile = matchMedia('(max-width: 760px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const media = [...gallery.querySelectorAll('audio, video')];
  const players = new Map();
  let activeFrame;

  function select(buttons, selected) {
    buttons.forEach((button, index) => {
      button.setAttribute('aria-pressed', index === selected);
    });
  }

  function pauseOthers(except) {
    for (const item of media) {
      if (item !== except && !item.paused) item.pause();
    }
  }

  function selectTab(index) {
    pauseOthers();
    select(tabs, index);
    slots.forEach((slot, i) => slot.classList.toggle('active', index === i));
  }

  tabs.forEach((button, i) => button.addEventListener('click', () => selectTab(i)));
  selectTab(0);

  gallery.querySelectorAll('.g-split').forEach(box => {
    const input = box.querySelector('input');
    const [before, after] = box.querySelectorAll('.g-labels span');
    function split() {
      const value = input.valueAsNumber;
      box.style.setProperty('--split', value + '%');
      before.style.opacity = value < 25 ? 0 : 1;
      after.style.opacity = value > 75 ? 0 : 1;
      input.setAttribute('aria-valuetext', value + '% before and ' + (100 - value) + '% after');
    }
    input.addEventListener('input', split);
    split();
  });

  function play(item) {
    pauseOthers(item);
    document.querySelector('.voice-lab.playing .sound-play')?.click();
    const status = item.closest('.g-card').querySelector('.g-status');
    status.hidden = true;
    if (item.ended) item.currentTime = 0;
    item.play().catch(error => {
      if (error.name !== 'AbortError') status.hidden = false;
    });
  }

  const clock = seconds => '0:' + String(Math.floor(seconds || 0)).padStart(2, '0');
  const pausePath = 'M5 4h5v16H5zM14 4h5v16h-5z';

  // Each film has its own controls. All voice variants share one set of controls.
  function setupPlayer(box) {
    const tracks = [...box.querySelectorAll('video, audio')];
    const button = box.querySelector('.g-player');
    const glyph = button.querySelector('path');
    const playPath = glyph.getAttribute('d');
    const range = box.querySelector('input');
    const bars = [...box.querySelectorAll('.g-wave i')];
    const timeline = box.querySelector('.g-track');
    const time = box.querySelector('.g-track span, .g-transport span');
    const defaultDuration = Number(box.dataset.seconds);
    let current = tracks.length === 1 ? tracks[0] : tracks[1];

    function update() {
      const seconds = current.currentTime;
      const duration = current.duration || defaultDuration;
      const fraction = Math.min(1, seconds / duration);
      const playing = !current.paused && !current.ended;
      const label = (playing ? 'Pause ' : 'Play ') + (current.getAttribute('aria-label') || 'voice sample');
      if (button.getAttribute('aria-label') !== label) {
        button.setAttribute('aria-label', label);
        button.setAttribute('aria-pressed', playing);
        glyph.setAttribute('d', playing ? pausePath : playPath);
      }
      range.value = Math.round(fraction * 1000);
      const text = clock(timeline && !playing && !seconds ? duration : seconds);
      if (time.textContent !== text) time.textContent = text;
      const description = clock(seconds) + ' of ' + clock(duration);
      if (range.getAttribute('aria-valuetext') !== description) {
        range.setAttribute('aria-valuetext', description);
      }
      if (timeline) {
        timeline.style.setProperty('--at', fraction * 100 + '%');
        timeline.style.setProperty('--frac', fraction);
      } else {
        box.classList.toggle('listening', playing);
        bars.forEach((bar, i) => {
          bar.classList.toggle('heard', i < fraction * bars.length);
          bar.style.transform = playing && !reduced.matches
            ? 'scaleY(' + (0.76 + Math.sin(seconds * 8 + i * 0.52) * 0.25) + ')'
            : '';
        });
      }
    }

    function animate() {
      update();
      if (!current.paused && !current.ended && !reduced.matches) {
        activeFrame = requestAnimationFrame(animate);
      }
    }

    for (const item of tracks) {
      item.addEventListener('play', () => {
        if (item !== current || item.paused) return;
        pauseOthers(item);
        cancelAnimationFrame(activeFrame);
        animate();
      });
      for (const event of ['timeupdate', 'pause', 'ended', 'loadedmetadata', 'seeked']) {
        item.addEventListener(event, () => {
          if (item === current) update();
        });
      }
    }
    button.addEventListener('click', () => current.paused ? play(current) : current.pause());
    range.addEventListener('input', () => {
      if (!current.readyState) {
        current.preload = 'metadata';
      }
      current.currentTime = (current.duration || defaultDuration) * range.valueAsNumber / 1000;
      update();
    });
    update();

    // Change the effect without restarting the sentence.
    return index => {
      if (tracks[index] === current) return;
      const position = current.ended ? 0 : current.currentTime;
      const resume = !current.paused;
      current.pause();
      current = tracks[index];
      current.currentTime = position;
      update();
      if (resume) play(current);
    };
  }

  gallery.querySelectorAll('.g-film, .g-audio').forEach(box => players.set(box, setupPlayer(box)));

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && !dialog.open) {
        entry.target.querySelectorAll('audio, video').forEach(item => item.pause());
      }
    }
  });

  slots.forEach((slot, index) => {
    const card = slot.querySelector('.g-card');
    const choices = [...card.querySelectorAll('.g-modes button')];
    const panes = card.querySelectorAll('.g-pane');
    const changeVoice = players.get(card.querySelector('.g-audio'));
    const expand = card.querySelector('.g-grow');
    const title = card.querySelector('h3');
    const note = card.querySelector('.g-note');
    const initialTitle = title.textContent;
    const initialNote = note.textContent;
    observer.observe(card);
    choices.forEach((button, i) => button.addEventListener('click', () => {
      select(choices, i);
      card.querySelector('.g-status').hidden = true;
      if (changeVoice) return changeVoice(i);
      panes.forEach((pane, j) => {
        pane.hidden = i !== j;
        if (pane.hidden) pane.querySelector('video')?.pause();
      });
      if (slot.dataset.item === 'pix' && i === 1) play(card.querySelector('video'));
      if (slot.dataset.item === 'video') {
        title.textContent = i ? 'A new horizon' : initialTitle;
        note.textContent = i ? 'Slide between the studio and the beach.' : initialNote;
        expand.setAttribute('aria-label', 'Expand ' + title.textContent);
      }
    }));

    // Move the card instead of duplicating media elements and player state.
    if (!dialog.showModal) expand.hidden = true;
    expand.addEventListener('click', () => {
      const playing = media.find(item => card.contains(item) && !item.paused);
      pauseOthers();
      slot.style.minHeight = slot.offsetHeight + 'px';
      dialog.append(card);
      dialog.setAttribute('aria-labelledby', title.id);
      dialog.showModal();
      dialog.scrollTop = 0;
      if (playing) play(playing);
    });
    dialog.addEventListener('close', () => {
      if (!dialog.contains(card)) return;
      pauseOthers();
      slot.append(card);
      slot.style.minHeight = '';
      if (mobile.matches) selectTab(index);
      expand.focus({ preventScroll: true });
    });
  });

  dialog.querySelector('.g-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseOthers();
  });
  document.addEventListener('click', event => {
    if (event.target.closest('.voice-lab, .try-tabs')) pauseOthers();
  }, true);
  mobile.addEventListener('change', () => {
    if (!dialog.open) pauseOthers();
  });
  gallery.hidden = false;
})();
