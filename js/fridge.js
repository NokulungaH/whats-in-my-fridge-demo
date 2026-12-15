// What's in My Fridge: ingredient-based meal finder using TheMealDB (free test key "1").
(() => {
  const API = 'https://www.themealdb.com/api/json/v1/1/';
  const PAGE = 12;
  const QUICK = ['Chicken', 'Eggs', 'Rice', 'Onion', 'Garlic', 'Tomatoes', 'Potatoes', 'Cheese', 'Beef', 'Pasta', 'Carrots', 'Butter'];

  const $ = (id) => document.getElementById(id);
  const form = $('ing-form');
  const input = $('ing-input');
  const datalist = $('ing-list');
  const yourChips = $('your-chips');
  const quickChips = $('quick-chips');
  const findBtn = $('find-btn');
  const randomBtn = $('random-btn');
  const clearBtn = $('clear-btn');
  const fCategory = $('f-category');
  const fArea = $('f-area');
  const fMatch = $('f-match');
  const grid = $('meal-grid');
  const status = $('results-status');
  const moreBtn = $('more-btn');
  const dialog = $('recipe-dialog');
  const recipeBody = $('recipe-body');

  const cache = new Map();
  let known = [];              // ingredient names from the API
  let mine = [];               // ingredients the user added
  let results = [];            // current filtered + sorted list
  let shown = 0;
  let searchToken = 0;

  // ---------- helpers ----------
  async function get(path) {
    if (cache.has(path)) return cache.get(path);
    const p = fetch(API + path)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => d.meals || []);
    cache.set(path, p);
    p.catch(() => cache.delete(path));
    return p;
  }
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    }
    kids.flat().forEach((c) => c != null && n.append(c));
    return n;
  };
  const norm = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const canonical = (name) => {
    const n = norm(name);
    return known.find((k) => k.toLowerCase() === n)
      || known.find((k) => k.toLowerCase() === n.replace(/s$/, ''))
      || known.find((k) => k.toLowerCase() === n + 's')
      || name.trim().replace(/\b\w/g, (c) => c.toUpperCase());
  };
  const has = (name) => mine.some((m) => m.toLowerCase() === name.toLowerCase());

  // ---------- ingredients ----------
  function renderChips() {
    yourChips.replaceChildren();
    if (!mine.length) {
      yourChips.append(el('li', { class: 'chips-empty', text: 'Nothing added yet.' }));
    }
    mine.forEach((name, i) => {
      yourChips.append(el('li', {},
        el('button', {
          type: 'button', class: 'chip chip-on c' + (i % 4),
          'aria-label': `Remove ${name}`,
          onclick: () => { mine = mine.filter((m) => m !== name); renderChips(); },
        }, name, el('span', { class: 'chip-x', 'aria-hidden': 'true', text: '×' }))));
    });
    quickChips.replaceChildren(...QUICK.filter((q) => !has(canonical(q))).map((q) =>
      el('li', {}, el('button', {
        type: 'button', class: 'chip', 'aria-label': `Add ${q}`,
        onclick: () => addIngredients(q),
      }, el('span', { 'aria-hidden': 'true', text: '+ ' }), q))));
    findBtn.disabled = !mine.length;
  }

  function addIngredients(text) {
    text.split(',').map((s) => s.trim()).filter(Boolean).forEach((raw) => {
      const name = canonical(raw);
      if (!has(name)) mine.push(name);
    });
    renderChips();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value.trim()) addIngredients(input.value);
    input.value = '';
    input.focus();
  });
  clearBtn.addEventListener('click', () => {
    mine = []; renderChips(); grid.replaceChildren(); moreBtn.hidden = true;
    status.innerHTML = 'Add a few ingredients and press <strong>Find meals</strong>.';
  });

  // ---------- search ----------
  async function search() {
    if (!mine.length) { input.focus(); return; }
    const token = ++searchToken;
    grid.replaceChildren(...Array.from({ length: 6 }, () => el('li', { class: 'meal-card skeleton', 'aria-hidden': 'true' })));
    moreBtn.hidden = true;
    status.textContent = `Searching recipes for ${mine.join(', ')}…`;

    try {
      const byIng = await Promise.all(mine.map((i) => get('filter.php?i=' + encodeURIComponent(i.toLowerCase().replace(/ /g, '_')))));
      const [catIds, areaIds] = await Promise.all([
        fCategory.value ? get('filter.php?c=' + encodeURIComponent(fCategory.value)).then((l) => new Set(l.map((m) => m.idMeal))) : null,
        fArea.value ? get('filter.php?a=' + encodeURIComponent(fArea.value)).then((l) => new Set(l.map((m) => m.idMeal))) : null,
      ]);
      if (token !== searchToken) return;

      const map = new Map();
      byIng.forEach((list, idx) => list.forEach((m) => {
        if (!map.has(m.idMeal)) map.set(m.idMeal, { ...m, matched: [] });
        map.get(m.idMeal).matched.push(mine[idx]);
      }));
      const noHits = mine.filter((_, idx) => !byIng[idx].length);

      results = [...map.values()]
        .filter((m) => (!catIds || catIds.has(m.idMeal)) && (!areaIds || areaIds.has(m.idMeal)))
        .filter((m) => fMatch.value !== 'all' || m.matched.length === mine.length)
        .sort((a, b) => b.matched.length - a.matched.length || a.strMeal.localeCompare(b.strMeal));

      shown = 0;
      grid.replaceChildren();
      let msg = results.length
        ? `${results.length} meal${results.length === 1 ? '' : 's'} found, best matches first.`
        : 'No meals match yet. Try fewer ingredients, "Uses any" matching, or clear a filter.';
      if (noHits.length) msg += ` No recipes list ${noHits.join(', ')}; check the spelling or pick a suggestion.`;
      status.textContent = msg;
      showMore();
    } catch {
      if (token !== searchToken) return;
      grid.replaceChildren();
      status.textContent = 'Could not reach the recipe library. Check your connection and try again.';
    }
  }

  function showMore() {
    const slice = results.slice(shown, shown + PAGE);
    slice.forEach((m) => grid.append(mealCard(m)));
    shown += slice.length;
    moreBtn.hidden = shown >= results.length;
  }

  function mealCard(m) {
    const n = m.matched ? m.matched.length : 0;
    const full = n && n === mine.length;
    const where = [m.strArea || m.strCountry, m.strCategory].filter(Boolean).join(' · ');
    return el('li', { class: 'meal-card' },
      el('button', { type: 'button', class: 'meal-btn', onclick: () => openRecipe(m.idMeal) },
        el('div', { class: 'meal-img' },
          el('img', { src: m.strMealThumb + '/medium', alt: '', width: '350', height: '350', loading: 'lazy' }),
          n ? el('span', { class: 'badge' + (full ? ' badge-full' : ''), text: full ? 'Uses all yours' : `Uses ${n} of ${mine.length}` }) : null),
        el('span', { class: 'meal-body' },
          el('span', { class: 'meal-name', text: m.strMeal }),
          where ? el('span', { class: 'meal-meta', text: where }) : null,
          n ? el('span', { class: 'meal-meta', text: 'With your ' + m.matched.join(', ').toLowerCase() }) : null)));
  }

  // ---------- recipe dialog ----------
  async function openRecipe(id) {
    recipeBody.replaceChildren(el('p', { class: 'muted', text: 'Loading recipe…' }));
    if (!dialog.open) dialog.showModal();
    try {
      const [meal] = await get('lookup.php?i=' + encodeURIComponent(id));
      if (!meal) throw new Error('missing');
      renderRecipe(meal);
    } catch {
      recipeBody.replaceChildren(el('p', { text: 'Sorry, this recipe could not be loaded. Please try again.' }));
    }
  }

  function renderRecipe(m) {
    const ings = [];
    for (let i = 1; i <= 20; i++) {
      const name = (m['strIngredient' + i] || '').trim();
      if (name) ings.push({ name, measure: (m['strMeasure' + i] || '').trim() });
    }
    const haveCount = ings.filter((x) => mine.some((y) => y.toLowerCase() === x.name.toLowerCase())).length;
    const steps = (m.strInstructions || '')
      .split(/\r?\n+/)
      .map((s) => s.replace(/^\s*(step\s*\d+[:.)]?|\d+[.)])\s*/i, '').trim())
      .filter((s) => s.length > 2 && !/^step\s*\d+$/i.test(s));
    const tags = [m.strCategory, m.strArea || m.strCountry].filter(Boolean);

    recipeBody.replaceChildren(
      el('div', { class: 'recipe-hero' },
        el('img', { src: m.strMealThumb + '/large', alt: m.strMeal, width: '700', height: '700' }),
        el('div', {},
          el('p', { class: 'eyebrow', text: tags.join(' · ') || 'Recipe' }),
          el('h2', { id: 'recipe-title', text: m.strMeal }),
          mine.length ? el('p', { class: 'muted', text: `You have ${haveCount} of ${ings.length} ingredients.` }) : null,
          el('div', { class: 'recipe-links' },
            m.strYoutube ? el('a', { class: 'btn btn-small', href: m.strYoutube, target: '_blank', rel: 'noopener', text: 'Watch video' }) : null,
            m.strSource ? el('a', { class: 'btn btn-small btn-ghost', href: m.strSource, target: '_blank', rel: 'noopener', text: 'Original recipe' }) : null))),
      el('div', { class: 'recipe-cols' },
        el('section', {},
          el('h3', { text: 'Ingredients' }),
          el('ul', { class: 'ing-list' }, ings.map((x) => {
            const got = mine.some((y) => y.toLowerCase() === x.name.toLowerCase());
            return el('li', { class: got ? 'got' : '' },
              el('span', { class: 'tick', 'aria-hidden': 'true', text: got ? '✓' : '' }),
              el('span', {}, el('strong', { text: x.name }), x.measure ? ` ${x.measure}` : ''),
              got ? el('span', { class: 'visually-hidden', text: ' (you have this)' }) : null);
          }))),
        el('section', {},
          el('h3', { text: 'Method' }),
          el('ol', { class: 'method' }, steps.map((s) => el('li', { text: s }))))));
    recipeBody.closest('.recipe-inner').scrollTop = 0;
  }

  $('dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  randomBtn.addEventListener('click', async () => {
    try {
      const [m] = await fetch(API + 'random.php', { cache: 'no-store' }).then((r) => r.json()).then((d) => d.meals);
      recipeBody.replaceChildren();
      if (!dialog.open) dialog.showModal();
      renderRecipe(m);
    } catch {
      status.textContent = 'Could not reach the recipe library. Check your connection and try again.';
    }
  });

  findBtn.addEventListener('click', () => {
    search();
    $('results').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  moreBtn.addEventListener('click', showMore);
  [fCategory, fArea, fMatch].forEach((s) => s.addEventListener('change', () => { if (mine.length) search(); }));

  // ---------- boot ----------
  renderChips();
  get('list.php?i=list').then((list) => {
    known = list.map((x) => x.strIngredient).filter(Boolean).sort();
    datalist.replaceChildren(...known.map((k) => el('option', { value: k })));
  }).catch(() => {});
  get('list.php?c=list').then((l) => l.forEach((c) => fCategory.append(el('option', { value: c.strCategory, text: c.strCategory })))).catch(() => {});
  get('list.php?a=list').then((l) => l.forEach((a) => fArea.append(el('option', { value: a.strArea, text: a.strArea })))).catch(() => {});
})();
