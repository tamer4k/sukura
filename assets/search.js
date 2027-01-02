// Shared site search. Only load result artwork when its row approaches the viewport.
(() => {
  const assets = new URL('.', document.currentScript.src);
  const trigger = document.querySelector('.sk-trigger');
  if (!trigger || !window.HTMLDialogElement) return;

  // App, tool heading, description, illustration, extra English and Arabic search terms.
  const catalogue = [
    ["pix","Crop","Shapes, straighten, perspective, turn and flip.","pix-tools/crop.webp","قص تدوير"],
    ["pix","Filters","47 filters in seven groups, each shown on your photo.","pix-tools/filters.webp","فلاتر فلتر الوان"],
    ["pix","Adjust","Light, color and detail, with curves and HSL.","pix-tools/adjust.webp","ضبط اضاءة"],
    ["pix","Local adjust","Brighten or tint one area only.","pix-tools/local-adjust.webp","تعديل موضعي"],
    ["pix","My styles","Save a look and use it on other photos.","pix-tools/styles.webp","ستايل انماط"],
    ["pix","Face","Skin, reshape, 3D lashes, eyeliner and makeup.","pix-tools/face.webp","وجه بشرة"],
    ["pix","Body","Slim or widen each part of the body.","pix-tools/body.webp","جسم"],
    ["pix","Background","Blur, change or color the background.","pix-tools/background.webp","خلفية خلفيات تغيير ازالة remove bg replace cutout"],
    ["pix","Scene","New light, sky, haze, neon and lens blur.","pix-tools/scene.webp","مشهد"],
    ["pix","Enhance","Make a small or blurry photo sharp.","pix-tools/enhance.webp","تحسين جودة وضوح upscale"],
    ["pix","Remove","Paint over something to take it away.","pix-tools/remove.webp","حذف ازالة عناصر ممحاة erase objects"],
    ["pix","Colorize","Bring color to black-and-white photos.","pix-tools/colorize.webp","تلوين"],
    ["pix","Hide","Blur or pixelate faces and plates.","pix-tools/hide.webp","اخفاء تمويه blur"],
    ["pix","Text","Fonts, colors, designs, curve, behind the person.","pix-tools/text.webp","نص كتابة"],
    ["pix","Stickers","Stickers and emoji on your photo.","pix-tools/stickers.webp","ملصقات"],
    ["pix","Blend","Mix a second photo into the first.","pix-tools/blend.webp","دمج مزج"],
    ["pix","Draw","Brushes, neon and shapes with your finger.","pix-tools/draw.webp","رسم"],
    ["pix","Effects","46 effects: light, film, nature, party.","pix-tools/effects.webp","تاثيرات مؤثرات"],
    ["pix","Frames","Frames around your photo.","pix-tools/frames.webp","اطارات"],
    ["pix","Photo Picker","Pick a photo with no permission asked.","pix-tools/photo-picker.webp","اختيار صور"],
    ["pix","Camera","Take a photo with your phone's camera.","pix-tools/camera.webp","كاميرا تصوير"],
    ["pix","Collage","Several photos in one layout.","pix-tools/collage.webp","كولاج تجميع صور"],
    ["pix","Export","JPEG, PNG, WebP or HEIC; location removed.","pix-tools/export.webp","تصدير حفظ save"],
    ["pix","Project file","Move a photo and its edit to another phone.","pix-tools/project.webp","ملف مشروع"],
    ["pix","Sukura Pix Pro","Every crowned item, no ads.","pix-tools/pro.webp","اشتراك مدفوع"],
    ["video","Timeline","Many tracks; zoom, move, trim, split, copy.","reel/track_layers.webp","شريط مونتاج"],
    ["video","Templates","Pick your photos and get a finished video.","reel/template_use.webp","قوالب"],
    ["video","Crop","Crop, flip and straighten a clip.","reel/tool_crop.webp","قص"],
    ["video","Size","9:16, 1:1, 4:5 or 16:9, fit or fill.","reel/tool_size.webp","مقاس ابعاد"],
    ["video","Auto reframe","Each clip follows the person in it.","reel/auto_zoom.webp","تاطير تلقائي"],
    ["video","Save","MP4 up to 4K, sized for Status, Reels and TikTok.","reel/notification_export.webp","تصدير حفظ export"],
    ["video","Speed","0.25× to 4×, with ready-made speed curves.","reel/speed.webp","سرعة تسريع"],
    ["video","Smooth slow motion","New frames in between, up to 4× slower.","reel/flow_speed.webp","بطيء تبطيء"],
    ["video","Reverse","Play a clip backwards.","reel/reverse.webp","عكس"],
    ["video","Auto edit","The best moments of a long video in 15–60 s.","reel/split_scenes.webp","مونتاج تلقائي"],
    ["video","Edit by words","Cut stutters and repeats from the words said.","reel/transcript.webp","تعديل بالكلمات"],
    ["video","Stabilize","Take out hand shake.","reel/stabilize.webp","تثبيت اهتزاز"],
    ["video","Filters","47 filters with a strength slider.","reel/tool_filters.webp","فلاتر فلتر الوان"],
    ["video","Adjust","Exposure, contrast, curves, HSL and color wheels.","reel/tool_adjust.webp","ضبط اضاءة"],
    ["video","Auto · Match","Fix a clip by itself, or match another.","reel/match.webp","مطابقة الوان"],
    ["video","Color keyframes","Colors that change over time.","reel/keyframe.webp","اطارات الوان"],
    ["video","Smooth skin","Softer skin that keeps its features.","reel/retouch_smooth_skin.webp","تنعيم بشرة"],
    ["video","Reshape","38 options that follow the face in every frame.","reel/retouch_slim_face.webp","تشكيل وجه"],
    ["video","Looks","32 ready-made makeup looks, one slider.","reel/retouch_looks.webp","مكياج"],
    ["video","Lashes","3D lashes in ten styles, from the lid's real edge.","reel/retouch_lashes.webp","رموش"],
    ["video","Eyeliner","Six eyeliner styles, in any color.","reel/retouch_eyeliner.webp","كحل"],
    ["video","Lip color · Lip care","20 shades for every skin.","reel/retouch_lip_color.webp","شفاه"],
    ["video","Face stickers","Glasses, crowns and ears that follow the face.","reel/stickers.webp","ملصقات وجه"],
    ["video","Background","Blur, color or replace what's behind the person.","reel/tool_background.webp","خلفية خلفيات تغيير ازالة bg remove replace"],
    ["video","Relight","Light the person from five sides.","reel/color_sun.webp","اضاءة"],
    ["video","Sky","A new sky with moving clouds.","reel/tool_scene.webp","سماء"],
    ["video","Neon outline","A line of light around the person.","reel/scene_focus.webp","نيون"],
    ["video","Remove","Paint over something in a photo to take it away.","reel/tool_remove.webp","ازالة حذف ممحاة erase objects"],
    ["video","Enhance","Make a small or old photo sharper.","reel/tool_enhance.webp","تحسين جودة وضوح"],
    ["video","Hide","Blur faces or plates that follow along.","reel/tool_hide.webp","اخفاء تمويه blur"],
    ["video","Text","Type on the picture; style it in one tap.","reel/tool_text.webp","نص كتابة"],
    ["video","Captions","Speech to captions in 99 languages, on the phone.","reel/captions.webp","ترجمة شرح نص تلقائي subtitles"],
    ["video","Picture in picture","A video over a video, with green screen.","reel/layer_video.webp","صورة داخل"],
    ["video","Keyframes","Move layers, clips and sound over time.","reel/motion.webp","اطارات مفتاحية"],
    ["video","Tracking","A layer follows a face or any area.","reel/follow.webp","تتبع"],
    ["video","Frames","Instant, film, vintage and your own.","reel/tool_frame.webp","اطارات"],
    ["video","Transitions","40 transitions in six groups.","reel/transition_sparkle.webp","انتقالات"],
    ["video","Effects","95 effects in 12 groups.","reel/tool_effects.webp","تاثيرات مؤثرات"],
    ["video","Overlays","Butterflies, snow, fire, petals and more.","reel/track_effects.webp","طبقات"],
    ["video","Beat","Effects that follow the music's bass.","reel/beats.webp","ايقاع"],
    ["video","Music","Add, trim and move up to four sounds at once.","reel/tool_music.webp","موسيقى اغنية"],
    ["video","Free music","Public-domain songs by mood.","reel/add_sound_free_music.webp","موسيقى مجانية"],
    ["video","Sound effects","Public-domain sound effects in 11 groups.","reel/sound_effects.webp","مؤثرات صوتية"],
    ["video","Record","Record your voice over the video.","reel/record_mic.webp","تسجيل"],
    ["video","Enhance voice","Clean, even and clear speech in one tap.","reel/sound_enhance.webp","تحسين صوت ضجيج تنقية denoise noise"],
    ["video","Voice & music","Split singing from the music.","reel/group_voice.webp","صوت موسيقى"],
    ["video","Voice changer","Robot, chipmunk, monster and more.","reel/sound_voice_changer.webp","تغيير صوت"],
    ["sound","Enhance voice","Noise out, speech even and clear, in one tap.","sonic/sound_enhance.webp","تحسين صوت تنقية وضوح"],
    ["sound","Denoise","Take wind, traffic and hum out of speech.","sonic/denoise.webp","ازالة ضوضاء ضجيج تشويش تنقية تنظيف عزل صوتيه remove noise reduction clean background noise"],
    ["sound","Loudness","Measure and set LUFS for Spotify, YouTube or podcasts.","sonic/sound_loudness.webp","رفع مستوى الصوت volume"],
    ["sound","Master a song","Finish a song for where it will be heard.","sonic/sound_master.webp","ماستر اغنية"],
    ["sound","Breaths & clicks","Softer breaths, no mouth clicks.","sonic/breath.webp","نفس نقرات"],
    ["sound","Trim","Keep, split or cut at the line.","sonic/trim.webp","قص تقطيع cut"],
    ["sound","Edit by words","Cut by deleting words from the transcript.","sonic/words.webp","تحرير بالكلمات"],
    ["sound","Transcribe","Speech to .txt or .srt, on the phone.","sonic/transcribe.webp","تفريغ كتابة تحويل لنص speech to text"],
    ["sound","Cut pauses","Remove the pauses between words.","sonic/pauses.webp","حذف صمت سكتات"],
    ["sound","Join","Several sounds into one, with crossfades.","sonic/join.webp","دمج وصل merge"],
    ["sound","Ringtone maker","Save a part as a ringtone, alarm or notification.","sonic/ringtone.webp","نغمة رنين"],
    ["sound","Voice changer","Robot, chipmunk, monster, radio and more.","sonic/voice.webp","تغيير صوت"],
    ["sound","Voice & music","Split the voice from the music, or karaoke.","sonic/vocals.webp","صوت موسيقى"],
    ["sound","Pitch","Higher or lower, the speed kept.","sonic/pitch.webp","نبرة طبقة"],
    ["sound","Auto-Tune","Pull singing to the song's notes.","sonic/autotune.webp","اوتوتيون"],
    ["sound","Sing over","Record takes over the song, in time.","sonic/overdub.webp","غناء"],
    ["sound","Presets","Bass boost, Hall, Deep voice and more.","sonic/effects.webp","تاثيرات مؤثرات"],
    ["sound","Equalizer","A free curve with up to six points.","sonic/equalizer.webp","معادل ترددات eq"],
    ["sound","Reverb & echo · Compressor","Rooms from a bathroom to space, and a compressor with a live graph.","sonic/reverb.webp","صدى ضغط"],
    ["sound","FX","Gate, drive, chorus, flanger, phaser.","sonic/fx.webp","مؤثرات تاثيرات effects"],
    ["sound","Stereo","Place and widen the sound.","sonic/stereo.webp","ستيريو"],
    ["sound","Tracks & mixer","Up to eight tracks with their own effects.","sonic/mix.webp","مزج مسارات"],
    ["sound","Change over time","Draw any setting over time.","sonic/automation.webp","تغيير تدريجي"],
    ["sound","Paint out a sound","Box a cough on the spectrum to remove it.","sonic/spectral.webp","حذف ازالة"],
    ["sound","Tempo & key","A song's BPM and key.","sonic/tempo.webp","سرعة مفتاح"],
    ["sound","Metronome & grid","Bars and beats, with a click.","sonic/metronome.webp","ايقاع"],
    ["sound","Record","48 kHz WAV, with pause.","sonic/mic.webp","تسجيل"],
    ["sound","Edit Audio · Import","Any sound or video from the phone or a cloud.","sonic/folder.webp","استيراد تحرير"],
    ["sound","Video's sound","Take the sound out of a video.","sonic/video.webp","استخراج صوت الفيديو extract"],
    ["sound","Text to Speech","Your text read by the phone's voices.","sonic/speech.webp","تحويل النص الى صوت"],
    ["sound","Save","MP3, M4A, WAV, FLAC or OGG in Music/Sukura.","sonic/save.webp","حفظ تصدير export"],
    ["sound","Batch","One preset, level or format for many sounds.","sonic/batch.webp","دفعة مجموعة"]
  ];
  const apps = {pix: 'Pix', video: 'Video', sound: 'Sound'};
  const groups = {
    pix: 'pix photo image صور صورة بيكس',
    video: 'video movie فيديو',
    sound: 'sound audio صوت ساوند'
  };
  const popular = {
    all: ['Background', 'Filters', 'Voice changer', 'Captions'],
    pix: ['Filters', 'Background', 'Enhance', 'Collage'],
    video: ['Captions', 'Transitions', 'Speed', 'Filters'],
    sound: ['Denoise', 'Voice changer', 'Trim', 'Equalizer']
  };
  const featured = {
    all: ['pix-background', 'video-captions', 'sound-denoise', 'pix-filters', 'video-transitions', 'sound-voice-changer'],
    pix: ['pix-filters', 'pix-background', 'pix-enhance'],
    video: ['video-captions', 'video-background', 'video-transitions'],
    sound: ['sound-denoise', 'sound-voice-changer', 'sound-reverb-echo-compressor']
  };
  function normalize(text) {
    return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
      .replace(/ة/g, 'ه').replace(/[^\p{L}\d]+/gu, ' ').trim()
      .replace(/(^| )ال(?=[\u0600-\u06ff]{3})/g, '$1');
  }
  const slug = title => normalize(title).replaceAll(' ', '-');
  const tools = catalogue.map(([app, title, description, icon, words]) => ({
    app, title, description, icon, id: app + '-' + slug(title),
    name: normalize(title), info: normalize(description),
    aliases: normalize(words), group: normalize(groups[app]).split(' ')
  }));

  // Use the app's own filter so its results and category buttons stay in sync.
  const section = document.querySelector('section[id$="-tools"]');
  const header = document.querySelector('header.top');
  function clearHighlight() {
    section.querySelector('.sk-found')?.classList.remove('sk-found');
  }
  function revealTool() {
    clearHighlight();
    if (!location.hash.startsWith('#tool-')) return;
    const target = location.hash.slice(6);
    const card = [...section.querySelectorAll('.feature')].find(el =>
      slug(el.querySelector('h3').textContent) === target);
    if (!card) return;
    const input = section.querySelector('input[type="search"]');
    input.value = card.querySelector('h3').textContent.replace('↗', '').trim();
    input.dispatchEvent(new Event('input', {bubbles:true}));
    card.classList.add('sk-found');
    if (!card.hasAttribute('tabindex') && !card.matches('a')) card.tabIndex = -1;
    card.focus({preventScroll:true});
    const offset = section.getBoundingClientRect().top + scrollY - header.offsetHeight - 6;
    window.scrollTo({top:offset, behavior:'instant'});
    if (card.getBoundingClientRect().bottom > innerHeight - 8) {
      card.scrollIntoView({block:'center', behavior:'instant'});
    }
  }
  if (section) {
    section.addEventListener('input', clearHighlight);
    section.addEventListener('click', event => {
      if (event.target.closest('button')) clearHighlight();
    });
    window.addEventListener('hashchange', revealTool);
    revealTool();
  }

  const markup = `<dialog class="sk-dialog" aria-label="Search Sukura">
 <div class="sk-top">
 <div class="sk-heading"><div class="sk-magic"><img alt="" data-file="search.png"></div><div><h2>Search Sukura</h2><p></p></div>
 <button class="sk-close" autofocus aria-label="Close search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
 <div class="sk-input"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/></svg><input type="search" dir="auto" placeholder="Search tools, effects and more" autocomplete="off" spellcheck="false" maxlength="80" aria-label="Search tools" aria-controls="sk-results" enterkeyhint="search"><button hidden class="sk-clear" aria-label="Clear search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M6 18 18 6"/></svg></button></div>
 <div class="sk-filters" role="group" aria-label="Filter by app"><button data-app="all" aria-pressed="true">All apps</button><button data-app="pix" aria-pressed="false"><img alt="" data-file="logo-pix.svg">Pix</button><button data-app="video" aria-pressed="false"><img alt="" data-file="logo-video.svg">Video</button><button data-app="sound" aria-pressed="false"><img alt="" data-file="logo-sound.svg">Sound</button></div>
 </div>
 <div class="sk-scroll" tabindex="-1">
 <div class="sk-extras"><div class="sk-recent" hidden><div class="sk-label">Recent searches<button class="sk-erase">Clear all</button></div><div class="sk-chips"></div></div>
 <div class="sk-popular"><div class="sk-label">Popular searches</div><div class="sk-chips"></div></div></div>
 <div class="sk-status sk-label" role="status"></div>
 <div id="sk-results"></div>
 </div>
 <div class="sk-hints"><span><kbd>↑</kbd><kbd>↓</kbd> Navigate</span><span><kbd>↵</kbd> Open tool</span><span><kbd>Esc</kbd> Close</span></div>
 </dialog>`;
  document.body.insertAdjacentHTML('beforeend', markup);
  const dialog = document.querySelector('.sk-dialog');
  const q = selector => dialog.querySelector(selector);
  dialog.querySelectorAll('img').forEach(image => {
    image.src = new URL(image.dataset.file, assets);
  });
  const field = q('input');
  const results = q('#sk-results');
  const filters = [...dialog.querySelectorAll('[data-app]')];
  const scroll = q('.sk-scroll');
  const storageKey = 'sukura.recentTools.v1';
  let recent = [], app = 'all', index = -1, rows = [];
  q('.sk-heading p').textContent = tools.length + ' tools across ' + Object.keys(apps).length + ' apps';

  function readHistory() {
    try {
      const items = JSON.parse(localStorage.getItem(storageKey) || '[]');
      recent = items.filter(s => typeof s === 'string' && s.length <= 80).slice(0, 3);
    } catch { /* Storage is optional. */ }
  }
  function saveHistory() {
    try {
      if (recent.length) localStorage.setItem(storageKey, JSON.stringify(recent));
      else localStorage.removeItem(storageKey);
    } catch { /* Keep the current session usable without storage. */ }
  }
  function choose(tool) {
    const term = field.value.trim() || tool.title;
    recent = [term, ...recent.filter(s => normalize(s) !== normalize(term))].slice(0, 3);
    saveHistory();
    dialog.close();
    const hash = '#tool-' + slug(tool.title);
    if (section?.id === tool.app + '-tools') {
      if (location.hash === hash) revealTool();
      else location.hash = hash;
    } else {
      location.assign(new URL('../en/' + tool.app + '/index.html' + hash, assets));
    }
  }

  function score(tool, query) {
    if (!query) {
      const rank = featured[app].indexOf(tool.id);
      return rank < 0 ? 1 : 100 - rank;
    }
    if (tool.name === query) return 1000;
    // Match "background noise" for Denoise, but reserve "background" for visual tools.
    if (query === 'background' && tool.app === 'sound') return 0;
    let total = tool.name.includes(query) ? 150 : 0;
    for (const word of query.split(' ')) {
      if (tool.name === word) total += 120;
      else if (tool.name.startsWith(word)) total += 95;
      else if (tool.name.includes(word)) total += 75;
      else if (tool.aliases.split(' ').includes(word)) total += 62;
      else if (tool.aliases.includes(word)) total += 40;
      else if (tool.group.includes(word)) total += 35;
      else if (word.length > 1 && tool.info.includes(word)) total += 12;
      else return 0;
    }
    return total;
  }

  function make(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }
  function icon(tool) {
    const image = make('img', 'sk-icon');
    image.loading = 'lazy';
    image.alt = '';
    image.src = new URL(tool.icon, assets);
    return image;
  }
  function chips(selector, terms, showArt) {
    const container = q(selector + ' .sk-chips');
    container.replaceChildren();
    for (const term of terms) {
      const btn = make('button', 'sk-chip');
      const tool = showArt && tools.find(t => t.title === term && (app === 'all' || t.app === app));
      if (tool) btn.append(icon(tool));
      else btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2"/></svg>';
      btn.append(make('bdi', '', term));
      btn.onclick = () => {
        field.value = term;
        render();
        field.focus({preventScroll:true});
      };
      container.append(btn);
    }
  }
  function highlight(i) {
    rows[index]?.classList.remove('sk-active');
    index = i;
    const row = rows[i];
    row.classList.add('sk-active');
    row.scrollIntoView({block:'nearest', behavior:'instant'});
  }
  function resultRow(tool, i) {
    const row = make('button', 'sk-row');
    row.dataset.brand = tool.app;
    const label = make('span', 'sk-text');
    label.append(make('strong', '', tool.title), make('span', '', tool.description));
    const badge = make('span', 'sk-badge', apps[tool.app]);
    badge.prepend(q('[data-app="' + tool.app + '"] img').cloneNode());
    row.append(icon(tool), label, badge);
    row.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>');
    row.onclick = () => choose(tool);
    row.onfocus = () => highlight(i);
    return row;
  }
  function emptyMessage() {
    const msg = make('div', 'sk-empty');
    const suffix = app === 'all' ? '' : ' in ' + apps[app];
    msg.append(make('strong', '', 'No tools found' + suffix), make('p', '', 'Try another word or check the spelling.'));
    const reset = make('button', '', app === 'all' ? 'Clear search' : 'Search all apps');
    reset.onclick = () => {
      if (app === 'all') field.value = '';
      selectApp('all');
      field.focus();
    };
    msg.append(reset);
    return msg;
  }
  function render() {
    const query = normalize(field.value).replace(/\bthe\b/g, '').replace(/\s+/g, ' ').trim();
    const hasText = !!field.value.trim();
    q('.sk-clear').hidden = !field.value;
    q('.sk-extras').hidden = hasText;
    if (!hasText) {
      q('.sk-recent').hidden = !recent.length;
      chips('.sk-recent', recent, false);
      chips('.sk-popular', popular[app], true);
    }
    const matches = hasText && !query ? [] : tools
      .filter(tool => app === 'all' || tool.app === app)
      .map(tool => ({tool, rank:score(tool, query)}))
      .filter(item => item.rank > 0)
      .sort((a,b) => b.rank - a.rank);
    const title = app === 'all' ? 'Explore tools' : 'Explore ' + apps[app] + ' tools';
    q('.sk-status').textContent = hasText ? matches.length + (matches.length === 1 ? ' result' : ' results') : title;
    index = -1;
    rows = matches.map(({tool}, i) => resultRow(tool, i));
    if (rows.length) results.replaceChildren(...rows);
    else results.replaceChildren(emptyMessage());
    scroll.scrollTop = 0;
  }
  function selectApp(value) {
    app = value;
    filters.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.app === app)));
    render();
  }
  function measure() {
    document.documentElement.style.setProperty('--sk-line', header.offsetHeight + 'px');
  }
  function show() {
    if (document.querySelector('dialog[open]')) return;
    readHistory();
    field.value = '';
    selectApp('all');
    measure();
    dialog.showModal();
    if (innerWidth > 700) field.focus({preventScroll:true});
  }
  window.addEventListener('resize', () => { if (dialog.open) measure(); });
  trigger.onclick = show;
  trigger.hidden = false;
  q('.sk-close').onclick = () => dialog.close();
  q('.sk-clear').onclick = () => { field.value = ''; render(); field.focus(); };
  q('.sk-erase').onclick = () => { recent = []; saveHistory(); render(); field.focus(); };
  field.oninput = render;
  filters.forEach(btn => btn.onclick = () => selectApp(btn.dataset.app));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const {clientX:x, clientY:y} = event;
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) dialog.close();
  });
  document.addEventListener('keydown', event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!dialog.open) {
      if (event.key === '/' && !event.target.closest('input,textarea,[contenteditable],dialog')) {
        event.preventDefault();
        show();
      }
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
      return;
    }
    if (!rows.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = index < 0 ? (step === 1 ? 0 : rows.length - 1) : (index + step + rows.length) % rows.length;
      if (document.activeElement === field) highlight(next);
      else rows[next].focus({preventScroll:true});
    } else if (event.key === 'Enter' && event.target === field) {
      event.preventDefault();
      rows[Math.max(0, index)].click();
    }
  }, true);
})();
