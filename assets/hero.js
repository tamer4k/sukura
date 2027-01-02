// Photo effects and comparison slider
(() => {
  const panel = document.querySelector('.photo-lab');
  const portrait = panel.querySelector('.pix-compare');
  const photos = portrait.querySelectorAll('img');
  const slider = panel.querySelector('#compare');
  const samples = panel.querySelectorAll('.looks button');

  function updateSplit() {
    const before = slider.valueAsNumber;
    portrait.style.setProperty('--pos', before + '%');
    slider.setAttribute('aria-valuetext', before + '% before, ' + (100 - before) + '% after');
  }

  slider.addEventListener('input', updateSplit);
  updateSplit();
  samples.forEach((button, index) => {
    button.addEventListener('click', () => {
      const src = button.querySelector('img').src;
      photos.forEach(photo => { photo.src = src; });
      photos[0].alt = button.dataset.description;
      portrait.dataset.look = index;
      samples.forEach(sample => sample.setAttribute('aria-pressed', sample === button));
      // Leave both halves visible when switching from an edge.
      if (slider.valueAsNumber < 8 || slider.valueAsNumber > 92) {
        slider.value = slider.defaultValue;
        updateSplit();
      }
    });
  });
})();

// Decode the bundled sample only when Sound is first selected.
function initVoicePreview(lab) {
  const get = selector => lab.querySelector(selector);
  const wave = get('canvas');
  const pen = wave.getContext('2d');
  const seek = get('input');
  const needle = get('.needle');
  const elapsed = get('#elapsed');
  const playButton = get('.sound-play');
  const muteButton = get('.mute');
  const status = get('.status');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const names = ['Clean voice', 'Echo', 'Robot voice', 'Phone call', 'Original with background noise'];
  const mode = () => after ? effect : 4;
  const clock = seconds => '0:' + String(Math.floor(seconds)).padStart(2, '0');

  let ac, master, buffers, source, volume, gradient, animation;
  let dur = 0, levels = [], position = 0, origin = 0, request = 0;
  let playing = false, muted = false, visible = true, after = true, effect = 0;

  function now() {
    return playing ? Math.min(dur, Math.max(0, ac.currentTime - origin)) : position;
  }

  function paint() {
    if (!dur || !gradient) return;
    const time = now();
    const progress = time / dur;
    seek.value = time;
    if (elapsed.textContent !== clock(time) || !seek.hasAttribute('aria-valuetext')) {
      elapsed.textContent = clock(time);
      seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(Math.ceil(dur)));
    }
    needle.style.left = progress * 100 + '%';
    const {width, height} = wave;
    const graph = levels[mode()];
    const spacing = width / graph.length;
    const bar = spacing * .61;
    pen.clearRect(0, 0, width, height);
    graph.forEach((value, i) => {
      let envelope = motion.matches ? 1 : .91 + .09 * Math.sin(time * 13 + i * .55);
      if (playing && !motion.matches) {
        envelope += .2 * Math.exp(-Math.pow((i - graph.length * progress) / 5, 2));
      }
      const h = Math.max(bar, Math.min(height * .98, height * envelope * value));
      pen.fillStyle = i / graph.length < progress ? '#e4faff' : gradient;
      pen.beginPath();
      const x = (i + .2) * spacing;
      if (pen.roundRect) pen.roundRect(x, (height - h) / 2, bar, h, bar / 2);
      else pen.rect(x, (height - h) / 2, bar, h);
      pen.fill();
    });
  }

  function frame() {
    cancelAnimationFrame(animation);
    paint();
    if (playing && visible) animation = requestAnimationFrame(frame);
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    wave.width = Math.max(1, wave.clientWidth * dpr);
    wave.height = Math.max(1, wave.clientHeight * dpr);
    gradient = pen.createLinearGradient(0, 0, wave.width, 0);
    ['#50eaff', '#64baff', '#9291ff', '#bb7bff', '#ff95dc'].forEach((color, i) => gradient.addColorStop(i / 4, color));
    paint();
  }

  // The "before" track adds simulated room noise to the same clean synthetic voice.
  // All five tracks have the same sample rate and length so switching preserves the playhead.
  function makeVariants(samples, rate) {
    const n = samples.length;
    const tracks = Array.from({ length: 5 }, () => new Float32Array(n));
    const [clean, echo, robot, phone, before] = tracks;
    const delay = Math.floor(.24 * rate);
    const tau = 2 * Math.PI;
    let peak = .001, hum = 0, low = 0, band = 0, seed = 8;
    for (const sample of samples) peak = Math.max(peak, Math.abs(sample));

    for (let i = 0; i < n; i++) {
      const t = i / rate;
      const x = samples[i] * .85 / peak;
      clean[i] = x;
      echo[i] = .85 * x + (i >= delay ? .40 * echo[i - delay] : 0);
      robot[i] = .88 * Math.tanh(x * 2.35) * (.12 + .88 * Math.cos(tau * 73 * t));
      low += .18 * (x - low);
      band += .58 * (x - low - band);
      phone[i] = .48 * Math.tanh(5.4 * band);

      // Fixed seed keeps the noise and waveform identical on every replay.
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      hum = .963 * hum + .037 * noise;
      const edge = Math.min(1, t * 20, (n - i) / rate * 20);
      before[i] = x * .81 + edge * (hum * .25 + noise * .019 + .018 * Math.sin(tau * 120 * t));
    }

    // Cache the RMS amplitude per bar instead of analysing the clip on every frame.
    const bars = 96;
    const block = Math.floor(n / bars);
    levels = tracks.map(track => {
      const rms = Array.from({ length: bars }, (_, i) => {
        let sum = 0;
        for (let j = i * block; j < (i + 1) * block; j++) sum += track[j] * track[j];
        return Math.sqrt(sum / block);
      });
      const top = Math.max(...rms);
      return rms.map(x => .055 + .89 * Math.pow(x / top, .62));
    });
    dur = n / rate;
    seek.max = dur;
    get('#duration').textContent = clock(Math.ceil(dur));
    return tracks;
  }

  function stopSource() {
    if (!source) return;
    // Crossfade briefly when seeking or changing effects to avoid clicks.
    const time = ac.currentTime;
    source.onended = null;
    volume.gain.cancelScheduledValues(time);
    volume.gain.setTargetAtTime(0, time, .004);
    source.stop(time + .018);
    source = null;
  }

  function sync() {
    lab.classList.toggle('playing', playing);
    playButton.setAttribute('aria-label', playing ? 'Pause sample' : 'Play sample');
    status.textContent = names[mode()];
    lab.querySelectorAll('[data-ab]').forEach(button => {
      button.setAttribute('aria-pressed', (button.dataset.ab === 'after') === after);
    });
    lab.querySelectorAll('[data-fx]').forEach(button => {
      button.setAttribute('aria-pressed', after && Number(button.dataset.fx) === effect);
    });
    frame();
  }

  function startAt(time) {
    stopSource();
    position = time >= dur ? 0 : time;
    origin = ac.currentTime - position;
    source = ac.createBufferSource();
    source.buffer = buffers[mode()];
    volume = ac.createGain();
    volume.gain.value = 0;
    volume.gain.setTargetAtTime(1, ac.currentTime, .004);
    source.connect(volume).connect(master);
    source.onended = () => {
      playing = false;
      position = 0;
      source = null;
      sync();
    };
    source.start(0, position);
    playing = true;
    sync();
  }

  function pause() {
    request++;
    position = now();
    playing = false;
    stopSource();
    sync();
  }

  function initDemo() {
    const {pcm, rate} = sukuraVoiceSample;
    const bytes = Uint8Array.from(atob(pcm), c => c.charCodeAt(0));
    let tracks = makeVariants(new Int16Array(bytes.buffer), rate);
    async function play() {
      const id = ++request;
      try {
        if (!ac) {
          ac = new AudioContext();
          master = ac.createGain();
          master.gain.value = muted ? 0 : .86;
          master.connect(ac.destination);
        }
        await ac.resume();
        if (id !== request) return;
        if (!buffers) {
          buffers = tracks.map(track => {
            const buffer = ac.createBuffer(1, track.length, rate);
            buffer.copyToChannel(track, 0);
            return buffer;
          });
          tracks = null;
        }
        startAt(position);
      } catch {
        status.textContent = 'Could not play audio. Try again.';
      }
    }

    playButton.onclick = () => playing ? pause() : play();
    get('.restart').onclick = () => {
      position = 0;
      if (playing) startAt(0);
      else play();
    };
    muteButton.onclick = () => {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : .86, ac.currentTime, .012);
      lab.classList.toggle('muted', muted);
      muteButton.setAttribute('aria-label', muted ? 'Unmute' : 'Mute');
    };
    seek.oninput = () => {
      position = Number(seek.value);
      if (playing) startAt(position);
      else paint();
    };
    lab.querySelectorAll('[data-ab],[data-fx]').forEach(button => {
      button.onclick = () => {
        after = button.dataset.ab !== 'before';
        if (button.hasAttribute('data-fx')) effect = Number(button.dataset.fx);
        if (playing) startAt(now());
        else sync();
      };
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    window.addEventListener('pagehide', pause);
    lab.addEventListener('leave', pause);
    new ResizeObserver(resize).observe(wave);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      frame();
    }).observe(wave);
    sync();
  }

  try {
    initDemo();
  } catch {
    status.textContent = 'Audio preview unavailable.';
    lab.querySelectorAll('button, input').forEach(control => { control.disabled = true; });
  }
}

// The three previews share one space. Keep the controls mounted to preserve edits.
(() => {
  const tabs = [...document.querySelectorAll('.try-tabs button')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  const links = document.querySelectorAll('.demo-actions .explore');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const video = document.querySelector('.video-lab');
  const sound = document.querySelector('.voice-lab');
  const cut = video.querySelector('.cut');
  const play = video.querySelector('.v-play');
  const strip = video.querySelector('.film-strip');
  const seek = strip.querySelector('input');
  const shots = video.querySelectorAll('.movie-scene .take');
  const clips = strip.querySelectorAll('img');
  const timecode = video.querySelector('.vtime');
  const counter = video.querySelector('.take-num');
  const duration = Number(seek.max);
  const clipDuration = duration / shots.length;
  const clipIndex = () => Math.min(shots.length - 1, Math.floor(time / clipDuration));
  const pad = x => String(x).padStart(2, '0');

  let playing = !media.matches;
  let visible = false;
  let time = 0, activeClip = -1, last = null, frameId;

  function render() {
    const index = clipIndex();
    const progress = (time - index * clipDuration) / clipDuration;
    const blend = playing && !media.matches && index < shots.length - 1
      ? Math.max(0, (progress - .86) / .14) : 0;
    if (activeClip !== index) {
      activeClip = index;
      counter.textContent = pad(index + 1) + ' / ' + pad(shots.length);
      clips.forEach((clip, i) => clip.classList.toggle('current', i === index));
    }
    shots.forEach((shot, i) => {
      const current = i === index;
      const opacity = current ? 1 : i === index + 1 ? blend : 0;
      shot.style.opacity = opacity;
      if (opacity) {
        const zoom = media.matches || !current ? 0 : progress * .095;
        shot.style.transform = 'scale(' + (1 + zoom) + ')';
      }
    });
    const label = '0:' + pad(Math.floor(time));
    if (timecode.textContent !== label || !seek.hasAttribute('aria-valuetext')) {
      timecode.textContent = label;
      seek.setAttribute('aria-valuetext', label + ' of 0:' + pad(duration));
    }
    strip.style.setProperty('--progress', time * 100 / duration + '%');
    seek.value = time;
  }

  function tick(stamp) {
    if (last !== null) time = (time + Math.min((stamp - last) / 1000, .12)) % duration;
    last = stamp;
    render();
    frameId = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frameId);
    last = null;
    cut.dataset.running = playing;
    play.setAttribute('aria-label', playing ? 'Pause montage' : 'Play montage');
    render();
    if (playing && !video.hidden && visible && !document.hidden) {
      frameId = requestAnimationFrame(tick);
    }
  }

  function go(seconds) {
    playing = false;
    time = seconds;
    sync();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(cut);
  document.addEventListener('visibilitychange', sync);
  media.addEventListener('change', () => {
    if (media.matches) playing = false;
    sync();
  });
  play.onclick = () => {
    playing = !playing;
    if (playing && time === duration) time = 0;
    sync();
  };
  seek.oninput = () => go(seek.valueAsNumber);
  seek.onpointerdown = () => go(time);
  video.querySelector('.prev-clip').onclick = () => go((clipIndex() + shots.length - 1) % shots.length * clipDuration);
  video.querySelector('.next-clip').onclick = () => go((clipIndex() + 1) % shots.length * clipDuration);

  const grades = video.querySelectorAll('.grades button');
  grades.forEach(button => {
    button.onclick = () => {
      grades.forEach(b => b.setAttribute('aria-pressed', b === button));
      cut.dataset.color = button.textContent.trim();
    };
  });

  // Give the divider one gentle nudge. Never compete with a visitor's input.
  const photo = document.getElementById('compare');
  let hintId;
  const stopHint = () => cancelAnimationFrame(hintId);
  if (!media.matches) {
    for (const event of ['pointerdown', 'keydown', 'focus']) {
      panels[0].addEventListener(event, stopHint, {capture: true, once: true});
    }
    let start;
    function hint(stamp) {
      start ??= stamp;
      if (media.matches) return;
      const fraction = Math.min(1, (stamp - start) / 1850);
      photo.value = Number(photo.defaultValue) + 14 * Math.sin(fraction * Math.PI) ** 2;
      photo.dispatchEvent(new Event('input'));
      if (fraction < 1) hintId = requestAnimationFrame(hint);
    }
    hintId = requestAnimationFrame(hint);
  }

  let soundRequested = false;
  function loadVoiceDemo() {
    if (soundRequested) return;
    soundRequested = true;
    const controls = sound.querySelectorAll('button, input');
    const status = sound.querySelector('.status');
    controls.forEach(control => { control.disabled = true; });
    status.textContent = 'Loading sample…';
    const sample = document.createElement('script');
    sample.src = sound.dataset.sample;
    sample.onload = () => {
      controls.forEach(control => { control.disabled = false; });
      initVoicePreview(sound);
    };
    sample.onerror = () => {
      soundRequested = false;
      status.textContent = 'Audio preview unavailable.';
    };
    document.body.appendChild(sample);
  }

  function select(index) {
    if (!panels[index].hidden) return;
    stopHint();
    if (!sound.hidden) sound.dispatchEvent(new Event('leave'));
    document.body.dataset.demo = tabs[index].id.slice(4);
    tabs.forEach((tab, i) => {
      tab.tabIndex = i === index ? 0 : -1;
      tab.setAttribute('aria-selected', i === index);
      panels[i].hidden = i !== index;
      links[i].hidden = i !== index;
    });
    if (!sound.hidden) loadVoiceDemo();
    sync();
  }

  tabs.forEach((tab, index) => {
    tab.onclick = () => select(index);
    tab.onkeydown = event => {
      const count = tabs.length;
      const next = {
        ArrowLeft: (index + count - 1) % count,
        ArrowRight: (index + 1) % count,
        Home: 0,
        End: count - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      tabs[next].focus();
    };
  });
  sync();
})();
