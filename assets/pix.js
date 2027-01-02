(() => {
  const panel = document.querySelector('.lab');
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

  const section = document.querySelector('#pix-tools');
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
  // The filter guide links directly to the adjacent tools in this list.
  function openGuideTool() {
    const tool = location.hash.slice(1);
    if (tool !== 'crop' && tool !== 'adjust') return;
    search.value = tool;
    updateTools();
    section.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  updateTools();
  window.addEventListener('hashchange', openGuideTool);
  openGuideTool();
})();
