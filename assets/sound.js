(() => {
  const lab = document.querySelector('.lab');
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

  const section = document.querySelector('#sound-tools');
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
