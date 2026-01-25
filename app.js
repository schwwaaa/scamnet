// Image assets (file-based). Place these next to this HTML file.
const ASSET_VERSION = Date.now(); // cache-buster so swapping images with the same filename shows immediately

const RUSSIA_IMG_SRC = `./russia.png?v=${ASSET_VERSION}`;
const CHINA_IMG_SRC  = `./china.png?v=${ASSET_VERSION}`;

const RUSSIA_NESTING_STEPS = [
  `./russia-number-1.png?v=${ASSET_VERSION}`,
  `./russia-number-2.png?v=${ASSET_VERSION}`,
  `./russia-number-3.png?v=${ASSET_VERSION}`,
];

// Data containers populated from globe-data.json
let DATA = [];
let ARCS = [];
let COUNTRY_TAGS = [];
let SPECIAL_ARC = null;
let ALL_ARCS = [];

const PROJECT_TITLE = 'Interactive Institution Globe';

function openSpecialCountryPopup(country) {
  const isRussia = country === 'Russia';
  const isChina  = country === 'China';
  if (!isRussia && !isChina) return;

  const img = isRussia ? RUSSIA_IMG_SRC : CHINA_IMG_SRC;
  const title = country;

  // Placeholder narrative for now (you can replace later)
  const paragraph = isRussia
    ? "Placeholder: Add your Russia narrative here. This image represents the Russia node you added to the system. You can describe context, patterns, or any notes you want displayed when Russia is clicked."
    : "Placeholder: Add your China narrative here. This image represents the China node you added to the system. You can describe context, patterns, or any notes you want displayed when China is clicked.";

  // Russia-only nesting viewer (click image or use buttons to step 1→2→3)
  const nestingHtml = isRussia ? `
    <div class="nestWrap">
      <div class="nestHeader">
        <div class="nestTitle">Nesting sequence</div>
        <div class="nestStep" id="nestStepLabel">Step 1 / ${RUSSIA_NESTING_STEPS.length}</div>
      </div>
      <div class="nestViewer">
        <button class="nestBtn" id="nestPrev" title="Previous">◀</button>
        <img class="nestImg" id="nestImg" src="${RUSSIA_NESTING_STEPS[0]}" alt="Russia nesting step (click to advance)"/>
        <button class="nestBtn" id="nestNext" title="Next">▶</button>
      </div>
      <p class="nestDesc">
        Placeholder: This sequence illustrates the “nesting” you saw on the website:
        Step 1 leads to Step 2, and Step 2 leads to Step 3. Click the image (or use the arrows) to move through the chain.
      </p>
    </div>
  ` : ``;

  const html = `
    <div class="topbar">
      <h2>${title}</h2>
      <button class="closeBtn" id="closeCountryPopup">Close</button>
    </div>
    <img class="heroImg" src="${img}" alt="${title}"/>
    <p class="heroText">${paragraph}</p>
    ${nestingHtml}
  `;

  popup.innerHTML = html;
  popupBackdrop.style.display = 'block';

  const closeBtn = document.getElementById('closeCountryPopup');
  closeBtn?.addEventListener('click', closeCountryPopup);

  if (isRussia) {
    let idx = 0;
    const imgEl = document.getElementById('nestImg');
    const lblEl = document.getElementById('nestStepLabel');
    const prevBtn = document.getElementById('nestPrev');
    const nextBtn = document.getElementById('nestNext');

    function render() {
      if (!imgEl || !lblEl) return;
      imgEl.src = RUSSIA_NESTING_STEPS[idx];
      lblEl.textContent = `Step ${idx + 1} / ${RUSSIA_NESTING_STEPS.length}`;
      if (prevBtn) prevBtn.disabled = idx === 0;
      if (nextBtn) nextBtn.disabled = idx === (RUSSIA_NESTING_STEPS.length - 1);
    }
    function next() { if (idx < RUSSIA_NESTING_STEPS.length - 1) { idx++; render(); } }
    function prev() { if (idx > 0) { idx--; render(); } }

    imgEl?.addEventListener('click', () => {
      // click advances; when at end, wraps back to start
      idx = (idx + 1) % RUSSIA_NESTING_STEPS.length;
      render();
    });
    nextBtn?.addEventListener('click', next);
    prevBtn?.addEventListener('click', prev);

    render();
  }
}

const COLORS = {
  "Government": "#4ea3ff",
  "Education": "#64d86b",
  "Nonprofit": "#c08bff",
  "Other": "#a4a9b8"
};

const overlay = document.getElementById('countryOverlay');

let overlayLockedCountry = null;
let hideTimer = null;

function buildOverlay(country) {
  const items = DATA.filter(d => d.country === country)
    .sort((a,b) => (a.ext||"").localeCompare(b.ext||"") || (a.institution_name||"").localeCompare(b.institution_name||""));
  if (!items.length) return null;

  let html = `<h2>${country}</h2>`;
  html += `<div class="sub">${items.length} institution${items.length===1?'':'s'} in this country</div>`;
  items.forEach(d => {
    html += `
      <div class="row">
        <div class="ext">${d.ext || ''}</div>
        <div class="inst">
          <div><b>${d.institution_name}</b></div>
          <div class="url">${d.url}</div>
        </div>
      </div>
    `;
  });
  html += `<div class="lockHint">${overlayLockedCountry ? 'Locked — click empty space to unlock' : 'Hover off to hide, or click tag to lock'}</div>`;
  return html;
}

function showOverlay(country) {
  if (!country || country === 'Russia' || country === 'China') return; // exclude special popups
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
  const html = buildOverlay(country);
  if (!html) return;
  overlay.innerHTML = html;
  overlay.style.display = 'block';
}

function scheduleHideOverlay() {
  if (overlayLockedCountry) return;
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    overlay.style.display = 'none';
    overlay.innerHTML = '';
  }, 220);
}

function lockOverlay(country) {
  if (!country || country === 'Russia' || country === 'China') return;
  overlayLockedCountry = country;
  showOverlay(country);
}

function unlockOverlay() {
  overlayLockedCountry = null;
  overlay.style.display = 'none';
  overlay.innerHTML = '';
}

// Keep overlay visible when hovered
overlay.addEventListener('mouseenter', () => {
  if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
});
overlay.addEventListener('mouseleave', () => scheduleHideOverlay());

const popupBackdrop = document.getElementById('countryPopupBackdrop');
const popup = document.getElementById('countryPopup');

function buildTooltipJson() {
  // [{country_name,institutions:[{institution_name,ext,urls:[...]}]}]
  const byCountry = new Map();
  DATA.forEach(d => {
    const country = d.country || 'Unknown';
    if (!byCountry.has(country)) byCountry.set(country, new Map());
    const byInst = byCountry.get(country);
    const instKey = (d.institution_name || 'Unknown institution') + '||' + (d.ext || '');
    if (!byInst.has(instKey)) byInst.set(instKey, { institution_name: d.institution_name || 'Unknown institution', ext: d.ext || '', urls: [] });
    const entry = byInst.get(instKey);
    if (d.url) entry.urls.push(d.url);
  });

  const out = [];
  Array.from(byCountry.entries()).sort((a,b) => a[0].localeCompare(b[0])).forEach(([countryName, instMap]) => {
    const institutions = Array.from(instMap.values()).map(x => ({
      institution_name: x.institution_name,
      ext: x.ext,
      urls: Array.from(new Set(x.urls)).sort()
    })).sort((a,b) => (a.ext||'').localeCompare(b.ext||'') || a.institution_name.localeCompare(b.institution_name));
    out.push({
      country_name: countryName,
      institutions
    });
  });
  return out;
}

function downloadJson(filename, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 0);
}

function openCountryPopup(country) {
  if (!country || country === 'Russia' || country === 'China') return; // exclude special popups
  const items = DATA.filter(d => d.country === country)
    .sort((a,b) => (a.ext||"").localeCompare(b.ext||"") || (a.institution_name||"").localeCompare(b.institution_name||""));
  if (!items.length) return;

  let html = `
    <div class="topbar">
      <h2>${country}</h2>
      <button class="closeBtn" id="closeCountryPopup">Close</button>
    </div>
  `;

//     let html = `
//     <div class="topbar">
//       <h2>${country}</h2>
//       <button class="closeBtn" id="closeCountryPopup">Close</button>
//     </div>
//     <div class="sub">${items.length} institution${items.length===1?'':'s'} • shows extension + name + URL</div>
//   `;
  items.forEach(d => {
    const url = d.url || '';
    html += `
      <div class="row">
        <div class="ext">${d.ext || ''}</div>
        <div class="inst">
          <div class="instName">${d.institution_name || ''} - ${d.description || ''}</div>
          <div class="url">${url}</div>
        </div>
      </div>
    `;
  });

  popup.innerHTML = html;
  popupBackdrop.style.display = 'block';

  const closeBtn = document.getElementById('closeCountryPopup');
  closeBtn?.addEventListener('click', closeCountryPopup);
}

function closeCountryPopup() {
  popupBackdrop.style.display = 'none';
  popup.innerHTML = '';
}

popupBackdrop.addEventListener('click', (e) => {
  if (e.target === popupBackdrop) closeCountryPopup();
});

document.getElementById('exportTooltipJson').addEventListener('click', () => {
  const payload = buildTooltipJson();
  const ts = new Date().toISOString().replace(/[:.]/g,'-');
  downloadJson(`tooltip-data-${ts}.json`, payload);
});

const globeEl = document.getElementById('globe');

const globe = Globe()(globeEl)
  .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-night.jpg')
  .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
  .backgroundImageUrl('https://unpkg.com/three-globe/example/img/night-sky.png')

  .pointLat(d => d.lat)
  .pointLng(d => d.lng)
  .pointAltitude(d => 0.02)
  .pointRadius(d => 0.28)
  .pointColor(d => COLORS[d.type] || COLORS.Other)
  .pointsMerge(true)
  .pointLabel(d => `
    <div style="max-width:320px;text-align:center">
      <div style="font-weight:800;margin-bottom:6px">${d.country ? d.country : 'Unknown country'}</div>
      <div style="font-size:12px;opacity:.9;margin-bottom:6px">${d.ext || ''}</div>
      <div style="font-size:12px;opacity:.85">
        ${d.institution_name} <span style="opacity:.9">${d.ext || ''}</span>
      </div>
    </div>
  `)

  // start empty; will be filled after JSON loads
  .arcsData([])
  .arcStartLat(d => d.startLat)
  .arcStartLng(d => d.startLng)
  .arcEndLat(d => d.endLat)
  .arcEndLng(d => d.endLng)
  .arcAltitude(d => d.isSpecial ? 0.12 : 0.25)
  .arcStroke(d => d.isSpecial ? 3.8 : 0.9)
  .arcColor(d => d.isSpecial
    ? ["rgba(255,0,0,.98)", "rgba(255,0,0,.18)"]
    : [COLORS[d.type] || COLORS.Other, "rgba(255,255,255,.15)"]
  )
  .arcDashLength(d => d.isSpecial ? 0.28 : 0.4)
  .arcDashGap(d => d.isSpecial ? 0.22 : 1.3)
  .arcDashAnimateTime(d => d.isSpecial ? 6500 : 3000)

  // Use HTML country tags so hover works; start empty, fill after load
  .htmlElementsData([])
  .htmlLat(d => d.lat)
  .htmlLng(d => d.lng)
  .htmlElement(d => {
    const el = document.createElement('div');
    el.className = 'countryTag' + (d.isTarget ? ' target' : '');
    el.textContent = d.country;

    // Prevent globe drag when interacting with tags
    ['pointerdown','mousedown','touchstart'].forEach(evt => {
      el.addEventListener(evt, (e) => {
        e.stopPropagation();
      });
    });

    if (!d.isTarget) {
      el.addEventListener('pointerenter', () => {
        if (!overlayLockedCountry) showOverlay(d.country);
      });
      el.addEventListener('pointerleave', () => {
        scheduleHideOverlay();
      });
      el.addEventListener('pointerup', (e) => {
        e.stopPropagation();
        lockOverlay(d.country);
        openCountryPopup(d.country);
      });
    } else {
      // Special tags (Russia + China): click opens image popup
      el.addEventListener('pointerup', (e) => {
        e.stopPropagation();
        openSpecialCountryPopup(d.country);
      });
    }

    // Fly-to on double-click (even when locking) for quick focus
    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: d.isTarget ? 1.1 : 1.35 }, 900);
    });

    return el;
  });

globe.controls().enableDamping = true;
globe.controls().dampingFactor = 0.08;
globe.pointOfView({ altitude: 2.2 });

// Clicking empty space unlocks overlay
globeEl.addEventListener('click', () => {
  if (overlayLockedCountry) unlockOverlay();
});

// Legend
const legend = document.getElementById('legend');
Object.keys(COLORS).forEach(k => {
  const chip = document.createElement('div');
  chip.className = 'chip';
  chip.innerHTML = `<span class="dot" style="background:${COLORS[k]}"></span>${k}`;
  legend.appendChild(chip);
});

// UI element references
const countryFilter = document.getElementById('countryFilter');
const countryListEl = document.getElementById('countryList');

const typeFilter = document.getElementById('typeFilter');
const qEl = document.getElementById('q');
const listEl = document.getElementById('list');
const countEl = document.getElementById('count');

function renderCountryList(allowedCountries) {
  // allowedCountries: Set of countries currently visible under filters
  const all = Array.from(allowedCountries).filter(c => c && c !== 'Russia').sort();
  countryListEl.innerHTML = '';
  all.forEach(country => {
    const btn = document.createElement('div');
    btn.className = 'card';
    const count = DATA.filter(d => d.country === country).length;
    btn.innerHTML = `<b>${country}</b><div class="meta">${count} institution${count===1?'':'s'}</div><div class="small">Click to open popup</div>`;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCountryPopup(country);
      // also focus camera
      const tag = COUNTRY_TAGS.find(t => t.country === country);
      if (tag) globe.pointOfView({ lat: tag.lat, lng: tag.lng, altitude: 1.35 }, 900);
    });
    countryListEl.appendChild(btn);
  });
}

function matchesQuery(d, q) {
  if (!q) return true;
  q = q.toLowerCase();
  return (d.institution_name||'').toLowerCase().includes(q)
      || (d.description||'').toLowerCase().includes(q)
      || (d.country||'').toLowerCase().includes(q)
      || (d.ext||'').toLowerCase().includes(q);
}

function applyFilters() {
  if (!DATA || !DATA.length) {
    listEl.innerHTML = '';
    countEl.textContent = 'No data loaded.';
    countryListEl.innerHTML = '';
    globe.pointsData([]);
    globe.arcsData(SPECIAL_ARC ? [SPECIAL_ARC] : []);
    globe.htmlElementsData(COUNTRY_TAGS || []);
    return;
  }

  const tf = typeFilter.value;
  const cf = countryFilter.value;
  const q = qEl.value.trim();

  const filtered = DATA.filter(d => {
    const okType = (tf === 'ALL') || (d.type === tf);
    const okCountry = (cf === 'ALL') || (d.country === cf);
    const okQuery = matchesQuery(d, q);
    return okType && okCountry && okQuery;
  });

  const mapped = filtered.filter(d => d.lat != null && d.lng != null);
  globe.pointsData(mapped);

  const mappedKeys = new Set(mapped.map(d => d.url));
  globe.arcsData(ALL_ARCS.filter(a => a.isSpecial || mappedKeys.has(a.url)));

  // Update which tags appear based on filter
  const allowedCountries = new Set(mapped.map(d => d.country).filter(Boolean));
  const tags = COUNTRY_TAGS.filter(t => t.isTarget || allowedCountries.has(t.country));
  renderCountryList(allowedCountries);
  globe.htmlElementsData(tags);

  countEl.textContent = `Showing ${filtered.length} of ${DATA.length} entries (mapped: ${mapped.length})`;
  renderList(filtered.slice(0, 200));

  if (overlayLockedCountry && !allowedCountries.has(overlayLockedCountry)) {
    unlockOverlay();
  }
}

function renderList(items) {
  listEl.innerHTML = '';
  items.forEach(d => {
    const card = document.createElement('div');
    card.className = 'card';
    const url = d.url.startsWith('http') ? d.url : 'https://' + d.url;
    card.innerHTML = `
      <b>${d.institution_name}</b>
      <div class="meta">${d.country || 'Unknown country'} • ${d.type} • ${d.ext || ''}</div>
      <div class="small"><a href="${url}" target="_blank" rel="noreferrer">${d.url}</a></div>
      <div class="small" style="margin-top:6px;opacity:.8">${d.description}</div>
    `;
    card.addEventListener('click', () => {
      if (d.lat != null && d.lng != null) {
        globe.pointOfView({ lat: d.lat, lng: d.lng, altitude: 1.2 }, 900);
      }
    });
    listEl.appendChild(card);
  });
}

typeFilter.addEventListener('change', applyFilters);
countryFilter.addEventListener('change', () => {
  applyFilters();
  const cf = countryFilter.value;
  if (cf && cf !== 'ALL') openCountryPopup(cf);
});
qEl.addEventListener('input', () => {
  window.clearTimeout(window.__t);
  window.__t = window.setTimeout(applyFilters, 120);
});

// Info modal wiring
const infoBackdrop = document.getElementById('infoBackdrop');
const infoModal = document.getElementById('infoModal');
const infoButton = document.getElementById('infoButton');

function buildInfoHtml() {
  return `
    <div class="topbar">
      <h2>${PROJECT_TITLE}</h2>
      <button class="closeBtn" id="closeInfoModal">Close</button>
    </div>
    <div class="sub">
      This view shows a small network of institutions and their domains, connected by arcs to a central reference node.
      Each point is a website; arcs capture how you&apos;ve conceptually grouped them for this project.
    </div>
    <div class="infoBody">
      <p>
        <b>How to read this:</b> every glowing point on the globe is an institution or organization from the data file.
        Arcs trace connections back toward a central node in Russia, with one special highlighted arc between Russia and China.
      </p>
      <p>
        You can:
      </p>
      <ul>
        <li><b>Hover</b> country tags on the globe to see a per-country panel.</li>
        <li><b>Click</b> a tag to lock the overlay and open a detailed popup.</li>
        <li>Use the <b>filters and search</b> in the right panel to explore by type, country, or text match.</li>
        <li>Click any list item to fly the camera directly to that institution.</li>
      </ul>
      <p>
        This description text is static and lives in <code>index.html</code>.
        You can edit it any time to better match the story you want this globe to tell.
      </p>
    </div>
  `;
}

function openInfoModal() {
  infoModal.innerHTML = buildInfoHtml();
  infoBackdrop.style.display = 'block';
  const closeBtn = document.getElementById('closeInfoModal');
  closeBtn?.addEventListener('click', closeInfoModal);
}

function closeInfoModal() {
  infoBackdrop.style.display = 'none';
  infoModal.innerHTML = '';
}

infoButton.addEventListener('click', (e) => {
  e.stopPropagation();
  openInfoModal();
});

infoBackdrop.addEventListener('click', (e) => {
  if (e.target === infoBackdrop) closeInfoModal();
});

// ESC closes both modals
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeCountryPopup();
    closeInfoModal();
  }
});

// Load data from external JSON file and initialize everything
fetch('./globe-data.json')
  .then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  })
  .then(json => {
    DATA = Array.isArray(json.data) ? json.data : [];
    ARCS = Array.isArray(json.arcs) ? json.arcs : [];
    COUNTRY_TAGS = Array.isArray(json.countryTags) ? json.countryTags : [];
    SPECIAL_ARC = json.specialArc || null;
    ALL_ARCS = SPECIAL_ARC ? ARCS.concat([SPECIAL_ARC]) : ARCS.slice();

    const mapped = DATA.filter(d => d.lat != null && d.lng != null);
    globe.pointsData(mapped);
    globe.arcsData(ALL_ARCS);
    globe.htmlElementsData(COUNTRY_TAGS);

    // Populate country dropdown options
    const countries = Array.from(new Set(DATA.map(d => d.country).filter(Boolean))).sort();
    countries.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      countryFilter.appendChild(opt);
    });

    applyFilters();
  })
  .catch(err => {
    console.error('Failed to load globe-data.json', err);
    countEl.textContent = 'Error loading data file (see console).';
  });
