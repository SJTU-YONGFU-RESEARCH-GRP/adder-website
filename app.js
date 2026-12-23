let DATA = null;
let selectedCompare = ['idea3', 'idea11', 'idea93'];
let dbSort = { key: 'freq', asc: false };
let dbWidth = 512;
let dbFamily = 'all';

const CLASSICAL_FAMILY = {
  db_kogge_stone: 'prefix',
  db_brent_kung: 'prefix',
  db_brent_kung_hybrid: 'prefix',
  db_han_carlson: 'prefix',
  db_knowles: 'prefix',
  db_ladner_fischer: 'prefix',
  db_lynch_swartzlander: 'prefix',
  db_sparse_kogge_stone: 'prefix',
  db_carry_lookahead: 'lookahead',
  db_ling: 'lookahead',
  db_radix_cla: 'lookahead',
  db_carry_generate_propagate: 'lookahead',
  db_carry_select: 'lookahead',
  db_conditional_sum: 'lookahead',
  db_vedic: 'lookahead',
  db_ripple_carry: 'linear',
  db_carry_chain: 'linear',
  db_carry_bypass: 'linear',
  db_carry_skip: 'linear',
  db_carry_completion_sensing: 'linear',
  db_manchester: 'linear',
  db_carry_save: 'redundant',
  db_redundant_binary: 'redundant',
  db_bcd: 'redundant',
  db_carry_lookahead_bcd: 'redundant',
  db_serial: 'tree',
  db_error_correcting: 'tree',
  db_dadda_tree: 'tree',
  db_wallace_tree: 'tree'
};
let ideasSort = { key: 'dyn_rank', asc: true };
let ideasFilter = 'all';
let ideasWidth = 256;
let jointWeights = { nov: 50, delay: 25, area: 15, power: 10 };
let selectedWidth = 256;
let selectedDataset = 'ideas';
let selectedAxis = 'area_delay';
let xScaleType = 'linear';
let yScaleType = 'linear';
let xCapPct = 100;
let yCapPct = 100;
let focusCluster = false;
let paretoOnly = false;
let paretoZoom = 1.0;
let selectedBubbleSlug = 'idea3';

async function init() {
  const res = await fetch('data.json');
  DATA = await res.json();
  renderChampions();
  renderDbTable();
  renderIdeasTable();
  renderParetoChart();
  renderScalingChart();
  renderTaxonomy();
  populateCompareSelects();
  updateCompareBadge();
  fetchGitHubStars();
  const hash = window.location.hash.replace('#', '');
  if (['database', 'ideas', 'benchmarking', 'taxonomy'].includes(hash)) {
    switchTab(hash);
  }
}

async function fetchGitHubStars() {
  try {
    const res = await fetch('https://api.github.com/repos/SJTU-YONGFU-RESEARCH-GRP/adder-website');
    if (!res.ok) return;
    const info = await res.json();
    const el = document.getElementById('github-star-count');
    if (el && typeof info.stargazers_count === 'number') {
      el.textContent = String(info.stargazers_count);
    }
  } catch (_) { }
}

function switchTab(tabName) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${tabName}`));
  if (window.location.hash !== `#${tabName}`) {
    history.replaceState(null, '', `#${tabName}`);
  }
}

window.addEventListener('hashchange', () => {
  const hash = window.location.hash.replace('#', '');
  if (['database', 'ideas', 'benchmarking', 'taxonomy'].includes(hash)) {
    switchTab(hash);
  }
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

function allEntities() {
  return [...DATA.ideas, ...DATA.classical];
}

function findEntity(slug) {
  return allEntities().find(e => e.slug === slug);
}

function ideaAcronym(ent) {
  if (!ent) return '';
  if (ent.kind === 'classical') return ent.name;
  const m = String(ent.name || '').match(/\(([^()]+)\)\s*$/);
  return m ? m[1] : String(ent.slug || '').toUpperCase();
}

function renderChampions() {
  const grid = document.getElementById('champions-grid');
  if (!grid) return;
  const roles = {
    idea3: 'Case Study 1 — Ultra-Wide High-Speed Anchor',
    idea11: 'Case Study 2 — Balanced Novelty-PPA Adaptive Policy',
    idea93: 'Case Study 3 — Minimal-Area Edge Fusion & Collapse'
  };
  grid.innerHTML = DATA.champions.map(slug => {
    const c = findEntity(slug);
    return `
      <div class="champ-card">
        <div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
            <span class="pill pill-pareto">Joint #${c.joint_rank} (${c.joint_score.toFixed(4)})</span>
            <span class="pill ${c.decision === 'novel' ? 'pill-novel' : 'pill-inc'}">${c.decision} (${c.nov_score.toFixed(3)})</span>
          </div>
          <h3 style="margin:0 0 4px; font-size:1.1rem;">${c.name}</h3>
          <div style="font-size:0.82rem; font-weight:700; color:var(--teal); margin-bottom:10px;">${roles[slug]}</div>
          <div class="mono" style="font-size:0.8rem; line-height:1.6;">
            256b Delay: <strong>${c.delay_256_ns.toFixed(4)} ns</strong> (${c.fmax_256_mhz.toFixed(2)} MHz)<br>
            256b Area: <strong>${c.area_256.toFixed(2)} &mu;m&sup2;</strong> | Power: <strong>${c.power_256_mw.toFixed(4)} mW</strong><br>
            ABC Collapsed: <strong>${c.collapsed_cla ? 'Yes (1566.21 &mu;m&sup2;)' : 'No (Retains Topology)'}</strong>
          </div>
        </div>
        <div style="display:flex; gap:8px;">
          <button class="btn-mini" onclick="toggleCompare('${c.slug}')">+ Compare</button>
        </div>
      </div>
    `;
  }).join('');
}

function getDbRowMetrics(r) {
  const s = (r.scaling || []).find(x => x.width === dbWidth);
  return {
    area: s ? s.area : (dbWidth === 512 ? r.area_512 : null),
    freq: s ? s.freq : (dbWidth === 512 ? r.freq_512_mhz : null),
    delay: s ? s.delay : (dbWidth === 512 ? r.delay_512_ns : null),
    power: s ? s.power : (dbWidth === 512 ? r.power_512_mw : null),
  };
}

function getFilteredDbRows() {
  const q = (document.getElementById('db-search').value || '').toLowerCase();
  return DATA.classical
    .filter(r => (dbFamily === 'all' || CLASSICAL_FAMILY[r.slug] === dbFamily) && r.name.toLowerCase().includes(q))
    .map(r => ({ ...r, _m: getDbRowMetrics(r) }))
    .sort((a, b) => {
      if (dbSort.key === 'name') {
        return dbSort.asc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      }
      const va = a._m[dbSort.key];
      const vb = b._m[dbSort.key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return dbSort.asc ? va - vb : vb - va;
    });
}

function renderDbTable() {
  const titleEl = document.getElementById('db-width-title');
  if (titleEl) titleEl.textContent = String(dbWidth);
  document.querySelectorAll('.db-w-lbl').forEach(el => { el.textContent = `${dbWidth}b`; });

  const rows = getFilteredDbRows();
  document.querySelector('#db-table tbody').innerHTML = rows.map(r => {
    const isAdded = selectedCompare.includes(r.slug);
    const m = r._m;
    return `
      <tr>
        <td><a href="design.html?slug=${r.slug}" class="design-link">${r.name}</a></td>
        <td class="num">${m.area != null ? m.area.toFixed(2) : '—'}</td>
        <td class="num">${m.freq != null ? m.freq.toFixed(1) : '—'}</td>
        <td class="num">${m.delay != null ? m.delay.toFixed(2) : '—'}</td>
        <td class="num">${m.power != null ? m.power.toFixed(2) : '—'}</td>
        <td><button class="btn-mini ${isAdded ? 'added' : ''}" onclick="toggleCompare('${r.slug}')">${isAdded ? 'Added' : '+ Compare'}</button></td>
      </tr>
    `;
  }).join('');
}

document.querySelectorAll('.db-width-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    dbWidth = Number(btn.dataset.width);
    document.querySelectorAll('.db-width-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderDbTable();
  });
});

document.querySelectorAll('.db-family-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    dbFamily = btn.dataset.family;
    document.querySelectorAll('.db-family-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderDbTable();
  });
});

document.getElementById('db-search').addEventListener('input', renderDbTable);
document.querySelectorAll('#db-table th[data-sort]').forEach(th => {
  th.addEventListener('click', () => {
    const k = th.dataset.sort;
    dbSort = { key: k, asc: dbSort.key === k ? !dbSort.asc : true };
    renderDbTable();
  });
});

function syncWeightInputs() {
  document.getElementById('w-nov').value = jointWeights.nov;
  document.getElementById('w-delay').value = jointWeights.delay;
  document.getElementById('w-area').value = jointWeights.area;
  document.getElementById('w-power').value = jointWeights.power;
  document.getElementById('n-nov').value = jointWeights.nov;
  document.getElementById('n-delay').value = jointWeights.delay;
  document.getElementById('n-area').value = jointWeights.area;
  document.getElementById('n-power').value = jointWeights.power;
}

function setJointPreset(n, d, a, p) {
  jointWeights = { nov: n, delay: d, area: a, power: p };
  syncWeightInputs();
  renderIdeasTable();
}

function computeDynamicIdeas() {
  const sumW = Math.max(1, jointWeights.nov + jointWeights.delay + jointWeights.area + jointWeights.power);
  const wn = jointWeights.nov / sumW;
  const wd = jointWeights.delay / sumW;
  const wa = jointWeights.area / sumW;
  const wp = jointWeights.power / sumW;

  document.getElementById('s-val-nov').textContent = jointWeights.nov;
  document.getElementById('s-val-delay').textContent = jointWeights.delay;
  document.getElementById('s-val-area').textContent = jointWeights.area;
  document.getElementById('s-val-power').textContent = jointWeights.power;
  document.getElementById('w-lbl-nov').textContent = `${Math.round(wn * 100)}%`;
  document.getElementById('w-lbl-delay').textContent = `${Math.round(wd * 100)}%`;
  document.getElementById('w-lbl-area').textContent = `${Math.round(wa * 100)}%`;
  document.getElementById('w-lbl-power').textContent = `${Math.round(wp * 100)}%`;

  const withSta = [];
  const enriched = DATA.ideas.map(r => {
    const pt = (r.sta_scaling || []).find(s => s.width === ideasWidth) || null;
    if (pt) withSta.push({ r, pt });
    return { ...r, _pt: pt };
  });

  const minD = withSta.length ? Math.min(...withSta.map(x => x.pt.delay)) : 1;
  const minA = withSta.length ? Math.min(...withSta.map(x => x.pt.area)) : 1;
  const minP = withSta.length ? Math.min(...withSta.map(x => x.pt.power)) : 1;
  const ppaW = wd + wa + wp;

  for (const r of enriched) {
    const pt = r._pt;
    const novNorm = r.nov_score / 5.0;
    if (pt) {
      const sD = minD / pt.delay;
      const sA = minA / pt.area;
      const sP = minP / pt.power;
      r.dyn_ppa = ppaW > 0 ? (wd * sD + wa * sA + wp * sP) / ppaW : (0.5 * sD + 0.3 * sA + 0.2 * sP);
      r.dyn_joint = wn * novNorm + wd * sD + wa * sA + wp * sP;
      r.dyn_area = pt.area;
      r.dyn_delay = pt.delay;
      r.dyn_fmax = pt.fmax;
      r.dyn_power = pt.power;
      r.dyn_has_sta = true;
      r.dyn_pareto = !withSta.some(o =>
        o.pt.area <= pt.area && o.pt.delay <= pt.delay && o.pt.power <= pt.power &&
        (o.pt.area < pt.area || o.pt.delay < pt.delay || o.pt.power < pt.power)
      );
    } else {
      r.dyn_ppa = 0;
      r.dyn_joint = wn * novNorm;
      r.dyn_area = null;
      r.dyn_delay = null;
      r.dyn_fmax = null;
      r.dyn_power = null;
      r.dyn_has_sta = false;
      r.dyn_pareto = false;
    }
  }

  const ranked = [...enriched].sort((a, b) => (b.dyn_joint - a.dyn_joint) || (b.dyn_ppa - a.dyn_ppa) || (a.idea_id - b.idea_id));
  ranked.forEach((r, i) => { r.dyn_rank = i + 1; });
  return ranked;
}

function renderIdeasTable() {
  renderPresetChart();
  const allDynamic = computeDynamicIdeas();
  const q = (document.getElementById('ideas-search').value || '').toLowerCase();
  const rows = allDynamic.filter(r => {
    const acr = ideaAcronym(r).toLowerCase();
    const matchText = r.slug.includes(q) || acr.includes(q) || r.name.toLowerCase().includes(q);
    if (!matchText) return false;
    if (ideasFilter === 'novel') return r.decision === 'novel';
    if (ideasFilter === 'pareto') return r.dyn_pareto;
    if (ideasFilter === 'noncollapsed') return r.dyn_has_sta && !r.collapsed_cla;
    if (ideasFilter === 'sta') return r.dyn_has_sta;
    return true;
  }).sort((a, b) => {
    const k = ideasSort.key;
    const va = a[k] ?? 999999, vb = b[k] ?? 999999;
    return ideasSort.asc ? va - vb : vb - va;
  });

  document.querySelector('#ideas-table tbody').innerHTML = rows.map(r => {
    const isAdded = selectedCompare.includes(r.slug);
    const badges = [
      `<span class="pill ${r.decision === 'novel' ? 'pill-novel' : 'pill-inc'}">${r.decision}</span>`,
      r.dyn_pareto ? '<span class="pill pill-pareto">Pareto</span>' : '',
      r.collapsed_cla ? '<span class="pill pill-collapsed">Collapsed</span>' : ''
    ].filter(Boolean).join(' ');
    return `
      <tr>
        <td class="mono">#${r.dyn_rank}</td>
        <td><a href="idea.html?slug=${r.slug}" style="font-weight:800; color:var(--ink); text-decoration:underline; text-decoration-color:var(--yellow); text-underline-offset:3px;">${ideaAcronym(r)}</a> <span style="font-size:0.78rem; color:#444;">${r.name}</span> <span class="mono" style="font-size:0.72rem; color:#666;">(${r.slug})</span></td>
        <td class="mono"><strong>${r.dyn_joint.toFixed(4)}</strong></td>
        <td class="mono">${r.nov_score.toFixed(3)}</td>
        <td class="mono">${r.dyn_ppa.toFixed(4)}</td>
        <td class="mono">${r.dyn_has_sta ? r.dyn_area.toFixed(2) : '—'}</td>
        <td class="mono">${r.dyn_has_sta ? r.dyn_delay.toFixed(4) : '—'}</td>
        <td class="mono">${r.dyn_has_sta ? r.dyn_fmax.toFixed(2) : '—'}</td>
        <td class="mono">${r.dyn_has_sta ? r.dyn_power.toFixed(4) : '—'}</td>
        <td>${badges}</td>
        <td><button class="btn-mini ${isAdded ? 'added' : ''}" onclick="toggleCompare('${r.slug}')">${isAdded ? 'Added' : '+ Compare'}</button></td>
      </tr>
    `;
  }).join('');
}

[['w-nov', 'nov'], ['w-delay', 'delay'], ['w-area', 'area'], ['w-power', 'power'],
 ['n-nov', 'nov'], ['n-delay', 'delay'], ['n-area', 'area'], ['n-power', 'power']].forEach(([id, key]) => {
  document.getElementById(id).addEventListener('input', (e) => {
    const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
    jointWeights[key] = val;
    syncWeightInputs();
    renderIdeasTable();
  });
});

document.querySelectorAll('.ideas-width-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.ideas-width-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ideasWidth = Number(btn.dataset.width);
    renderIdeasTable();
  });
});

document.getElementById('ideas-search').addEventListener('input', renderIdeasTable);
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ideasFilter = btn.dataset.filter;
    renderIdeasTable();
  });
});
document.querySelectorAll('#ideas-table th[data-sort]').forEach(th => {
  th.addEventListener('click', () => {
    const k = th.dataset.sort;
    ideasSort = { key: k, asc: ideasSort.key === k ? !ideasSort.asc : true };
    renderIdeasTable();
  });
});

const AXIS_MODES = {
  area_delay: { xKey: 'area', yKey: 'delay', xLabel: 'Cell Area (um^2)', yLabel: 'Delay (ns)', xUnit: 'um^2', yUnit: 'ns' },
  power_delay: { xKey: 'power', yKey: 'delay', xLabel: 'Power (mW)', yLabel: 'Delay (ns)', xUnit: 'mW', yUnit: 'ns' },
  pdp_delay: { xKey: 'pdp', yKey: 'delay', xLabel: 'Energy / PDP (pJ)', yLabel: 'Delay (ns)', xUnit: 'pJ', yUnit: 'ns' },
  area_pdp: { xKey: 'area', yKey: 'pdp', xLabel: 'Cell Area (um^2)', yLabel: 'Energy / PDP (pJ)', xUnit: 'um^2', yUnit: 'pJ' },
};

function setParetoZoom(val) {
  paretoZoom = Math.max(0.75, Math.min(3.0, val));
  const svg = document.querySelector('#pareto-chart svg');
  const lbl = document.getElementById('pareto-zoom-label');
  if (svg) {
    svg.style.width = `${Math.round(780 * paretoZoom)}px`;
    svg.style.maxWidth = 'none';
  }
  if (lbl) lbl.textContent = `${Math.round(paretoZoom * 100)}%`;
}

function getPointsForWidth(width, dataset = selectedDataset) {
  const ax = AXIS_MODES[selectedAxis];
  const pts = [];
  if (dataset === 'ideas' || dataset === 'both') {
    for (const r of DATA.ideas) {
      const pt = (r.sta_scaling || []).find(s => s.width === width);
      if (pt) {
        const pdp = pt.power * pt.delay;
        const item = {
          entity: r,
          kind: 'discovered',
          slug: r.slug,
          name: r.name,
          area: pt.area,
          delay: pt.delay,
          fmax: pt.fmax,
          power: pt.power,
          adp: pt.area * pt.delay,
          pdp,
        };
        item.xVal = item[ax.xKey];
        item.yVal = item[ax.yKey];
        pts.push(item);
      }
    }
  }
  if (dataset === 'classical' || dataset === 'both') {
    for (const c of DATA.classical) {
      if (c.slug === 'db_carry_save') continue; // 3:2 redundant compressor, not a CPA
      const pt = (c.scaling || []).find(s => s.width === width);
      if (pt) {
        const pdp = pt.power * pt.delay;
        const item = {
          entity: c,
          kind: 'classical',
          slug: c.slug,
          name: `${c.name} Adder`,
          area: pt.area,
          delay: pt.delay,
          fmax: pt.freq,
          power: pt.power,
          adp: pt.area * pt.delay,
          pdp,
        };
        item.xVal = item[ax.xKey];
        item.yVal = item[ax.yKey];
        pts.push(item);
      }
    }
  }
  const nonCpaSlugs = new Set(['db_carry_save']);
  for (const p of pts) {
    if (nonCpaSlugs.has(p.slug)) {
      p.nonCpa = true;
      p.pareto = false;
    } else {
      p.nonCpa = false;
      p.pareto = !pts.some(o =>
        !nonCpaSlugs.has(o.slug) &&
        o.xVal <= p.xVal && o.yVal <= p.yVal &&
        (o.xVal < p.xVal || o.yVal < p.yVal)
      );
    }
  }
  return pts;
}

function selectBubble(slug) {
  selectedBubbleSlug = slug;
  renderParetoChart();
}

function renderBubbleDetail(pt) {
  const box = document.getElementById('bubble-detail');
  if (!box) return;
  if (!pt) {
    box.style.display = 'none';
    return;
  }
  const e = pt.entity;
  const isAdded = selectedCompare.includes(pt.slug);
  const pills = pt.kind === 'classical'
    ? `<span class="pill" style="background:var(--purple-soft);">Classic Design</span>
       ${pt.nonCpa ? '<span class="pill pill-collapsed">3:2 Redundant CSA (Excluded from CPA Pareto)</span>' : ''}
       ${pt.pareto ? `<span class="pill pill-pareto">Pareto-Optimal @ ${selectedWidth}b</span>` : ''}`
    : `<span class="pill ${e.decision === 'novel' ? 'pill-novel' : 'pill-inc'}">${e.decision} (${e.nov_score.toFixed(3)}/5)</span>
       <span class="pill">Joint #${e.joint_rank} (${e.joint_score.toFixed(4)})</span>
       <span class="pill">ID: ${pt.slug}</span>
       ${pt.pareto ? `<span class="pill pill-pareto">Pareto-Optimal @ ${selectedWidth}b</span>` : ''}
       ${e.collapsed_cla ? '<span class="pill pill-collapsed">ABC Equivalence-Collapsed</span>' : '<span class="pill" style="background:var(--cyan-soft);">Non-Collapsed</span>'}`;

  const dossierLink = pt.kind === 'classical'
    ? `<a class="btn-mini" style="text-decoration:none; color:inherit; background:var(--yellow);" href="design.html?slug=${pt.slug}">Open Classic Dossier &rarr;</a>`
    : `<a class="btn-mini" style="text-decoration:none; color:inherit; background:var(--yellow);" href="idea.html?slug=${pt.slug}">Open Idea Dossier &rarr;</a>`;

  box.style.display = 'flex';
  box.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
      <div>
        <div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px;">${pills}</div>
        <h3 style="margin:0; font-size:1.1rem;">${pt.name}</h3>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        ${dossierLink}
        <button class="btn-mini ${isAdded ? 'added' : ''}" onclick="toggleCompare('${pt.slug}'); renderBubbleDetail(getPointsForWidth(selectedWidth).find(p => p.slug === '${pt.slug}'));">
          ${isAdded ? 'Added to Compare' : '+ Add to Compare'}
        </button>
      </div>
    </div>
    <div class="mono" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:10px; font-size:0.84rem; background:var(--cream); border:1.5px solid var(--ink); border-radius:8px; padding:12px;">
      <div><strong>Cell Area (${selectedWidth}b):</strong><br>${pt.area.toFixed(2)} &mu;m&sup2;</div>
      <div><strong>Delay (${selectedWidth}b):</strong><br>${pt.delay.toFixed(4)} ns</div>
      <div><strong>Fmax (${selectedWidth}b):</strong><br>${pt.fmax.toFixed(2)} MHz</div>
      <div><strong>Power (${selectedWidth}b):</strong><br>${pt.power.toFixed(4)} mW</div>
      <div><strong>ADP:</strong><br>${pt.adp.toFixed(1)} &mu;m&sup2;&middot;ns</div>
      <div><strong>PDP:</strong><br>${pt.pdp.toFixed(4)} pJ</div>
    </div>
  `;
}

function renderParetoChart() {
  const allPts = getPointsForWidth(selectedWidth);
  if (!allPts.length) return;
  const ax = AXIS_MODES[selectedAxis];

  // Optional main-cluster focus: trim top 15% outliers by X/Y when extreme trees skew the view
  let pts = allPts;
  if (paretoOnly) {
    pts = allPts.filter(p => p.pareto);
  } else if (focusCluster && allPts.length > 10) {
    const xs = [...allPts.map(p => p.xVal)].sort((a, b) => a - b);
    const ys = [...allPts.map(p => p.yVal)].sort((a, b) => a - b);
    const xCap = xs[Math.floor(xs.length * 0.85)] * 1.15;
    const yCap = ys[Math.floor(ys.length * 0.90)] * 1.15;
    const filtered = allPts.filter(p => p.xVal <= xCap && p.yVal <= yCap);
    if (filtered.length >= 5) pts = filtered;
  }

  const w = 780, h = 360, padL = 68, padR = 32, padT = 24, padB = 46;
  const tx = v => xScaleType === 'log' ? Math.log10(Math.max(1e-6, v)) : v;
  const ty = v => yScaleType === 'log' ? Math.log10(Math.max(1e-6, v)) : v;
  const invX = v => xScaleType === 'log' ? Math.pow(10, v) : v;
  const invY = v => yScaleType === 'log' ? Math.pow(10, v) : v;

  const rawXs = pts.map(p => tx(p.xVal)), rawYs = pts.map(p => ty(p.yVal));
  const dataMinX = Math.min(...rawXs), dataMaxX = Math.max(...rawXs);
  const dataMinY = Math.min(...rawYs), dataMaxY = Math.max(...rawYs);

  const minX = dataMinX - Math.abs(dataMaxX - dataMinX) * 0.05;
  const spanX = Math.max(1e-6, dataMaxX - minX);
  const maxX = minX + spanX * (xCapPct / 100) * 1.05;

  const minY = dataMinY - Math.abs(dataMaxY - dataMinY) * 0.06;
  const spanY = Math.max(1e-6, dataMaxY - minY);
  const maxY = minY + spanY * (yCapPct / 100) * 1.06;

  const sx = x => padL + ((tx(x) - minX) / Math.max(1e-9, maxX - minX)) * (w - padL - padR);
  const sy = y => h - padB - ((ty(y) - minY) / Math.max(1e-9, maxY - minY)) * (h - padT - padB);

  const paretoPts = pts.filter(p => p.pareto).sort((a, b) => a.xVal - b.xVal);
  const poly = paretoPts.map(p => `${sx(p.xVal).toFixed(1)},${sy(p.yVal).toFixed(1)}`).join(' ');

  const visiblePts = pts.filter(p => {
    const cx = sx(p.xVal), cy = sy(p.yVal);
    return cx >= padL - 2 && cx <= w - padR + 2 && cy >= padT - 2 && cy <= h - padB + 2;
  });

  const placedBoxes = visiblePts.map(p => {
    const cx = sx(p.xVal), cy = sy(p.yVal);
    return { x0: cx - 7, y0: cy - 7, x1: cx + 7, y1: cy + 7 };
  });
  const candidateOffsets = [
    [10, 4], [10, -12], [10, 18], [-10, -12], [-10, 18], [-10, 4],
    [16, -26], [16, 32], [-16, -26], [-16, 32],
    [26, -40], [26, 46], [-26, -40], [-26, 46],
    [42, 4], [-42, 4], [48, -14], [48, 20], [-48, -14], [-48, 20],
    [60, -30], [60, 36], [80, 0], [80, -20], [80, 22], [10, 58], [10, -56]
  ];

  // Group co-located Pareto / selected points within 5px so overlapping labels merge cleanly
  const labeledGroups = [];
  for (const p of visiblePts) {
    if (!p.pareto && p.slug !== selectedBubbleSlug) continue;
    const cx = sx(p.xVal), cy = sy(p.yVal);
    const shortName = p.kind === 'classical' ? p.entity.name : ideaAcronym(p.entity);
    const grp = labeledGroups.find(g => Math.abs(g.cx - cx) <= 5 && Math.abs(g.cy - cy) <= 5);
    if (grp) {
      if (!grp.names.includes(shortName)) grp.names.push(shortName);
      grp.isSel = grp.isSel || (p.slug === selectedBubbleSlug);
    } else {
      labeledGroups.push({ cx, cy, names: [shortName], isSel: p.slug === selectedBubbleSlug });
    }
  }

  const labelsSvg = [];
  for (const g of labeledGroups) {
    const labelText = g.names.join(', ');
    const tw = labelText.length * 6.8 + 8;
    const th = 15;
    let chosen = null;
    for (const [dx, dy] of candidateOffsets) {
      const isLeft = dx < 0;
      const lx = g.cx + dx;
      const ly = g.cy + dy;
      const x0 = isLeft ? lx - tw : lx;
      const x1 = isLeft ? lx : lx + tw;
      const y0 = ly - th + 2;
      const y1 = ly + 3;
      if (x0 < padL || x1 > w - 4 || y0 < 6 || y1 > h - padB) continue;
      const overlaps = placedBoxes.some(b => !(x1 < b.x0 || x0 > b.x1 || y1 < b.y0 || y0 > b.y1));
      if (!overlaps) {
        chosen = { dx, dy, anchor: isLeft ? 'end' : 'start', box: { x0, y0, x1, y1 } };
        break;
      }
    }
    if (!chosen) {
      // Dense 2D scan guarantee for zero overlap
      outer: for (let r = 18; r <= 180; r += 16) {
        for (const angle of [0, 0.45, -0.45, 0.9, -0.9, 1.4, -1.4, Math.PI, Math.PI - 0.5, Math.PI + 0.5]) {
          const dx = Math.cos(angle) * r;
          const dy = Math.sin(angle) * r;
          const isLeft = dx < 0;
          const lx = g.cx + dx, ly = g.cy + dy;
          const x0 = isLeft ? lx - tw : lx, x1 = isLeft ? lx : lx + tw;
          const y0 = ly - th + 2, y1 = ly + 3;
          if (x0 < padL || x1 > w - 4 || y0 < 6 || y1 > h - padB) continue;
          const overlaps = placedBoxes.some(b => !(x1 < b.x0 || x0 > b.x1 || y1 < b.y0 || y0 > b.y1));
          if (!overlaps) {
            chosen = { dx, dy, anchor: isLeft ? 'end' : 'start', box: { x0, y0, x1, y1 } };
            break outer;
          }
        }
      }
    }
    if (chosen) {
      placedBoxes.push(chosen.box);
      const lx = g.cx + chosen.dx, ly = g.cy + chosen.dy;
      if (Math.hypot(chosen.dx, chosen.dy) > 12) {
        labelsSvg.push(`<line x1="${g.cx.toFixed(1)}" y1="${g.cy.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${(ly - 3).toFixed(1)}" stroke="rgba(21,27,32,0.45)" stroke-width="1"/>`);
      }
      labelsSvg.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${chosen.anchor}" font-size="11" font-weight="800" font-family="JetBrains Mono" stroke="#fffaf0" stroke-width="3.5" paint-order="stroke">${labelText}</text>`);
    }
  }

  const circles = visiblePts.map(p => {
    const cx = sx(p.xVal), cy = sy(p.yVal);
    const isSel = p.slug === selectedBubbleSlug;
    let fill = '#22bfd7';
    if (p.pareto) fill = p.kind === 'classical' ? '#b7df69' : '#ffc83e';
    else if (p.kind === 'classical') fill = '#8275e8';
    else if (p.entity.collapsed_cla) fill = '#f38469';
    const rad = isSel ? 9 : (p.pareto ? 7 : 5);
    const strokeW = isSel ? 3 : 1.5;
    const labelText = p.kind === 'classical' ? p.entity.name : ideaAcronym(p.entity);

    return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad}" fill="${fill}" stroke="#151b20" stroke-width="${strokeW}" style="cursor:pointer;" onclick="selectBubble('${p.slug}')"><title>${labelText}: Cell Area=${p.area.toFixed(2)} um2, Delay=${p.delay.toFixed(4)} ns, Power=${p.power.toFixed(4)} mW, PDP=${p.pdp.toFixed(4)} pJ</title></circle>`;
  }).join('');

  const fmtTick = (val, unit) => {
    if (val >= 10000) return `${(val / 1000).toFixed(0)}k`;
    if (unit === 'um^2') return val.toFixed(0);
    if (val < 1) return val.toFixed(3);
    return val.toFixed(2);
  };

  const xTicks = [0, 0.5, 1.0].map(f => {
    const tVal = minX + (maxX - minX) * f;
    const val = invX(tVal);
    const px = padL + f * (w - padL - padR);
    return `<text x="${px.toFixed(1)}" y="${h - padB + 18}" text-anchor="middle" font-size="11" font-family="JetBrains Mono">${fmtTick(val, ax.xUnit)}</text>`;
  }).join('');
  const yTicks = [0, 0.5, 1.0].map(f => {
    const tVal = minY + (maxY - minY) * f;
    const val = invY(tVal);
    const py = h - padB - f * (h - padT - padB);
    return `<text x="${padL - 8}" y="${(py + 4).toFixed(1)}" text-anchor="end" font-size="11" font-family="JetBrains Mono">${fmtTick(val, ax.yUnit)}</text>`;
  }).join('');

  document.getElementById('pareto-chart').innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:${Math.round(w * paretoZoom)}px; height:auto;">
      <rect width="${w}" height="${h}" rx="10" fill="#fffaf0"/>
      <defs>
        <clipPath id="plot-clip">
          <rect x="${padL}" y="${padT}" width="${w - padL - padR}" height="${h - padT - padB}"/>
        </clipPath>
      </defs>
      <line x1="${padL}" y1="${h - padB}" x2="${w - padR}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      <g clip-path="url(#plot-clip)">
        <polyline points="${poly}" fill="none" stroke="#151b20" stroke-width="2" stroke-dasharray="5,4"/>
        ${circles}
      </g>
      ${xTicks}${yTicks}
      ${labelsSvg.join('')}
      <text x="${(w + padL - padR) / 2}" y="${h - 8}" text-anchor="middle" font-size="12" font-weight="700">${selectedWidth}-bit ${ax.xLabel}${xScaleType === 'log' ? ' (log)' : ''}</text>
      <text x="16" y="${(h - padB + padT) / 2}" text-anchor="middle" font-size="12" font-weight="700" transform="rotate(-90 16 ${(h - padB + padT) / 2})">${selectedWidth}-bit ${ax.yLabel}${yScaleType === 'log' ? ' (log)' : ''}</text>
    </svg>
  `;

  const selPt = allPts.find(p => p.slug === selectedBubbleSlug) || paretoPts[0];
  renderBubbleDetail(selPt);
}

document.querySelectorAll('.axis-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.axis-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedAxis = btn.dataset.axis;
    renderParetoChart();
  });
});

document.querySelectorAll('.x-scale-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.x-scale-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    xScaleType = btn.dataset.scale;
    renderParetoChart();
  });
});

document.querySelectorAll('.y-scale-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.y-scale-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    yScaleType = btn.dataset.scale;
    renderParetoChart();
  });
});

document.getElementById('x-cap-slider').addEventListener('input', (e) => {
  xCapPct = Number(e.target.value);
  document.getElementById('x-cap-lbl').textContent = `${xCapPct}%`;
  renderParetoChart();
});

document.getElementById('y-cap-slider').addEventListener('input', (e) => {
  yCapPct = Number(e.target.value);
  document.getElementById('y-cap-lbl').textContent = `${yCapPct}%`;
  renderParetoChart();
});

document.getElementById('pareto-only-btn').addEventListener('click', (e) => {
  paretoOnly = !paretoOnly;
  e.target.classList.toggle('active', paretoOnly);
  renderParetoChart();
});

document.getElementById('pareto-focus-btn').addEventListener('click', (e) => {
  focusCluster = !focusCluster;
  e.target.classList.toggle('active', focusCluster);
  renderParetoChart();
});

document.querySelectorAll('.dataset-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.dataset-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedDataset = btn.dataset.dataset;
    document.querySelectorAll('.width-btn').forEach(wb => {
      const w = Number(wb.dataset.width);
      if (selectedDataset === 'classical') {
        wb.style.display = '';
      } else {
        wb.style.display = (w === 512) ? 'none' : '';
      }
    });
    if (selectedDataset !== 'classical' && selectedWidth === 512) {
      selectedWidth = 256;
    }
    document.querySelectorAll('.width-btn').forEach(wb => wb.classList.toggle('active', Number(wb.dataset.width) === selectedWidth));
    renderParetoChart();
  });
});

document.querySelectorAll('.width-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.width-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    selectedWidth = Number(btn.dataset.width);
    renderParetoChart();
  });
});

function exportChartSvg(selector, filename) {
  const svg = document.querySelector(selector);
  if (!svg) return;
  const clone = svg.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + clone.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || 'adder_chart.svg';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function renderPresetChart() {
  const el = document.getElementById('preset-chart');
  if (!el || !DATA || !DATA.ideas) return;
  const presets = [
    { label: 'Pure PPA (0/50/30/20)', wn: 0.0, wd: 0.50, wa: 0.30, wp: 0.20 },
    { label: 'Balanced (50/25/15/10)', wn: 0.50, wd: 0.25, wa: 0.15, wp: 0.10 },
    { label: 'Low-Power (25/15/30/30)', wn: 0.25, wd: 0.15, wa: 0.30, wp: 0.30 },
    { label: 'Pure Novelty (100/0/0/0)', wn: 1.00, wd: 0.0, wa: 0.0, wp: 0.0 },
  ];
  const pts = [];
  for (const r of DATA.ideas) {
    const pt = (r.sta_scaling || []).find(s => s.width === ideasWidth);
    if (pt) pts.push({ id: r.idea_id, nov: r.nov_score, D: pt.delay, A: pt.area, P: pt.power });
  }
  if (!pts.length) { el.innerHTML = ''; return; }
  const minD = Math.min(...pts.map(p => p.D));
  const minA = Math.min(...pts.map(p => p.A));
  const minP = Math.min(...pts.map(p => p.P));

  const focus = [
    { id: 3, label: 'HGGCBA (CS1)', color: '#22bfd7', w: 2.8, dash: '' },
    { id: 23, label: 'HTPEA', color: '#0d9488', w: 1.8, dash: '5,3' },
    { id: 11, label: 'MECFA (CS2)', color: '#ffc83e', w: 2.8, dash: '' },
    { id: 68, label: 'PQIA', color: '#8275e8', w: 1.8, dash: '5,3' },
    { id: 93, label: 'PWCFA (CS3)', color: '#b7df69', w: 2.8, dash: '' },
    { id: 22, label: 'MFDTA', color: '#f38469', w: 1.8, dash: '5,3' },
  ];

  const scores = Object.fromEntries(focus.map(f => [f.id, []]));
  const ranks = Object.fromEntries(focus.map(f => [f.id, []]));
  for (const pr of presets) {
    const scored = pts.map(p => ({
      id: p.id,
      j: pr.wn * (p.nov / 5.0) + pr.wd * (minD / p.D) + pr.wa * (minA / p.A) + pr.wp * (minP / p.P),
    })).sort((a, b) => b.j - a.j || a.id - b.id);
    const rankMap = new Map(scored.map((s, idx) => [s.id, idx + 1]));
    const scoreMap = new Map(scored.map(s => [s.id, s.j]));
    for (const f of focus) {
      scores[f.id].push(scoreMap.get(f.id) ?? 0);
      ranks[f.id].push(rankMap.get(f.id) ?? pts.length);
    }
  }

  const w = 900, h = 320, padL = 56, padR = 38, padT = 36, padB = 64;
  const gap = 80, pw = (w - padL - padR - gap) / 2;
  const xAt = (pIdx, i) => (pIdx === 0 ? padL : padL + pw + gap) + (i / (presets.length - 1)) * pw;
  const yScore = v => h - padB - ((Math.max(0.5, Math.min(1.0, v)) - 0.5) / 0.5) * (h - padT - padB);
  const maxRank = pts.length;
  const yRank = r => padT + ((Math.min(maxRank, r) - 1) / Math.max(1, maxRank - 1)) * (h - padT - padB);

  const gridScore = [0.5, 0.625, 0.75, 0.875, 1.0].map(v =>
    `<line x1="${padL}" y1="${yScore(v).toFixed(1)}" x2="${padL + pw}" y2="${yScore(v).toFixed(1)}" stroke="#e2dcc8" stroke-width="1" stroke-dasharray="4,3"/>`
  ).join('');
  const rankGridVals = [1, 25, 50, 75, maxRank];
  const gridRank = rankGridVals.map(v =>
    `<line x1="${padL + pw + gap}" y1="${yRank(v).toFixed(1)}" x2="${padL + pw + gap + pw}" y2="${yRank(v).toFixed(1)}" stroke="#e2dcc8" stroke-width="1" stroke-dasharray="4,3"/>`
  ).join('');

  const linesScore = focus.map(f => {
    const p = scores[f.id].map((v, i) => `${xAt(0, i).toFixed(1)},${yScore(v).toFixed(1)}`).join(' ');
    const dots = scores[f.id].map((v, i) => `<circle cx="${xAt(0, i).toFixed(1)}" cy="${yScore(v).toFixed(1)}" r="4.8" fill="${f.color}" stroke="#151b20" stroke-width="1.5"/>`).join('');
    return `<polyline points="${p}" fill="none" stroke="${f.color}" stroke-width="${f.w}" ${f.dash ? `stroke-dasharray="${f.dash}"` : ''}/>${dots}`;
  }).join('');

  const linesRank = focus.map(f => {
    const p = ranks[f.id].map((v, i) => `${xAt(1, i).toFixed(1)},${yRank(v).toFixed(1)}`).join(' ');
    const dots = ranks[f.id].map((v, i) => `<rect x="${(xAt(1, i) - 4.2).toFixed(1)}" y="${(yRank(v) - 4.2).toFixed(1)}" width="8.4" height="8.4" fill="${f.color}" stroke="#151b20" stroke-width="1.4"/>`).join('');
    return `<polyline points="${p}" fill="none" stroke="${f.color}" stroke-width="${f.w}" ${f.dash ? `stroke-dasharray="${f.dash}"` : ''}/>${dots}`;
  }).join('');

  const shortNames = ['Pure PPA', 'Balanced', 'Low-Power', 'Pure Nov.'];
  const xTicks0 = shortNames.map((n, i) => `<text x="${xAt(0, i).toFixed(1)}" y="${h - padB + 19}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono">${n}</text>`).join('');
  const xTicks1 = shortNames.map((n, i) => `<text x="${xAt(1, i).toFixed(1)}" y="${h - padB + 19}" text-anchor="middle" font-size="10.5" font-family="JetBrains Mono">${n}</text>`).join('');
  const yTicks0 = [0.5, 0.75, 1.0].map(v => `<text x="${padL - 8}" y="${(yScore(v) + 4).toFixed(1)}" text-anchor="end" font-size="10.5" font-family="JetBrains Mono">${v.toFixed(2)}</text>`).join('');
  const yTicks1 = [1, 25, 50, 75, maxRank].map(v => `<text x="${padL + pw + gap - 8}" y="${(yRank(v) + 4).toFixed(1)}" text-anchor="end" font-size="10.5" font-family="JetBrains Mono">#${v}</text>`).join('');

  const legend = focus.map((f, idx) => {
    const lx = 68 + idx * 136;
    return `<line x1="${lx - 14}" y1="${h - 14}" x2="${lx}" y2="${h - 14}" stroke="${f.color}" stroke-width="${f.w}" ${f.dash ? `stroke-dasharray="${f.dash}"` : ''}/><rect x="${lx + 3}" y="${h - 19}" width="10" height="10" rx="2" fill="${f.color}" stroke="#151b20" stroke-width="1.2"/><text x="${lx + 17}" y="${h - 10}" font-size="10.5" font-weight="700">${f.label}</text>`;
  }).join('');

  el.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto;">
      <rect width="${w}" height="${h}" rx="10" fill="#fffaf0"/>
      <text x="${padL + pw / 2}" y="20" text-anchor="middle" font-size="13" font-weight="800">${ideasWidth}-bit Joint Score Across Presets</text>
      <text x="${padL + pw + gap + pw / 2}" y="20" text-anchor="middle" font-size="13" font-weight="800">Leaderboard Rank (${pts.length} Ideas)</text>
      ${gridScore}${gridRank}
      <line x1="${padL}" y1="${h - padB}" x2="${padL + pw}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      <line x1="${padL + pw + gap}" y1="${h - padB}" x2="${padL + pw + gap + pw}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      <line x1="${padL + pw + gap}" y1="${padT}" x2="${padL + pw + gap}" y2="${h - padB}" stroke="#151b20" stroke-width="2"/>
      ${xTicks0}${xTicks1}${yTicks0}${yTicks1}
      ${linesScore}${linesRank}
      <text x="${(xAt(0, 0) + 8).toFixed(1)}" y="${(yScore(scores[3][0]) - 8).toFixed(1)}" font-size="9.5" font-weight="800" fill="#151b20">HGGCBA: ${scores[3][0].toFixed(2)} (#1)</text>
      <text x="${(xAt(0, 1)).toFixed(1)}" y="${(yScore(scores[11][1]) - 11).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#151b20">MECFA knee</text>
      <text x="${(xAt(0, 2)).toFixed(1)}" y="${(yScore(scores[93][2]) - 10).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#151b20">PWCFA: ${scores[93][2].toFixed(2)}</text>
      <text x="${(xAt(1, 2)).toFixed(1)}" y="${(yRank(ranks[3][2]) + 16).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="800" fill="#151b20">HGGCBA (#${ranks[3][2]})</text>
      <text x="${(xAt(1, 0) + 8).toFixed(1)}" y="${(yRank(ranks[93][0]) + 4).toFixed(1)}" font-size="9.5" font-weight="800" fill="#151b20">PWCFA (#${ranks[93][0]}→#${ranks[93][2]})</text>
      ${legend}
    </svg>
  `;
}

function renderScalingChart() {
  const champs = [
    { slug: 'idea3', color: '#ffc83e' },
    { slug: 'idea11', color: '#22bfd7' },
    { slug: 'idea93', color: '#f38469' }
  ];
  const widths = [8, 16, 32, 64, 128, 256];
  const w = 780, h = 300, pad = 56;
  const sx = i => pad + (i / (widths.length - 1)) * (w - 2 * pad);
  const sy = d => h - pad - (d / 9.0) * (h - 2 * pad);

  const lines = champs.map(ch => {
    const ent = findEntity(ch.slug);
    const pts = widths.map((wd, i) => {
      const pt = ent.sta_scaling.find(s => s.width === wd);
      return pt ? { x: sx(i), y: sy(pt.delay), d: pt.delay } : null;
    }).filter(Boolean);
    const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const dots = pts.map(p => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="${ch.color}" stroke="#151b20" stroke-width="1.5"><title>${ideaAcronym(ent)}: ${p.d} ns</title></circle>`).join('');
    return `<polyline points="${poly}" fill="none" stroke="${ch.color}" stroke-width="3"/>${dots}`;
  }).join('');

  const xLabels = widths.map((wd, i) => `<text x="${sx(i)}" y="${h - pad + 18}" text-anchor="middle" font-size="11" font-family="JetBrains Mono">${wd}b</text>`).join('');

  document.getElementById('scaling-chart').innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; max-width:${w}px; height:auto;">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#151b20" stroke-width="2"/>
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#151b20" stroke-width="2"/>
      ${lines}
      ${xLabels}
      <text x="16" y="${h / 2}" text-anchor="middle" font-size="12" font-weight="700" transform="rotate(-90 16 ${h / 2})">Delay (ns)</text>
    </svg>
    <div class="chart-legend">
      <span><span class="legend-dot" style="background:#ffc83e;"></span>HGGCBA (CS1) — ${findEntity('idea3').delay_256_ns.toFixed(2)} ns @ 256b</span>
      <span><span class="legend-dot" style="background:#22bfd7;"></span>MECFA (CS2) — ${findEntity('idea11').delay_256_ns.toFixed(2)} ns @ 256b</span>
      <span><span class="legend-dot" style="background:#f38469;"></span>PWCFA (CS3) — ${findEntity('idea93').delay_256_ns.toFixed(2)} ns @ 256b</span>
    </div>
  `;
}

function renderTaxonomy() {
  const sections = [
    {
      title: '1. Carry-Path & Adder Architecture Primitives',
      accent: 'var(--cyan-soft)',
      blocks: [
        {
          heading: 'Exact Carry-Evaluation Branches (select, ripple, skip, bypass, increment, prefix)',
          goal: 'Provide multiple hardware topologies for evaluating a w_k-bit block so the control policy can trade off propagation depth, multiplexing, and area while preserving bit-exact integer addition.',
          items: [
            '<code>select</code> (Carry-Select): precomputes block sum and carry-out for both <code>Cin=0</code> and <code>Cin=1</code> in parallel, then selects via multiplexer once <code>C_k</code> arrives.',
            '<code>ripple</code> (Ripple-Carry): sequential bit-by-bit recurrence <code>c_{i+1} = g_i | (p_i &amp; c_i)</code>; low-area baseline or fallback path.',
            '<code>skip / bypass</code>: forwards <code>C_{k+1} = C_k</code> directly when full-block propagate <code>P_group = &amp;_i p_i = 1</code> holds, paired with carry-conditioned sum selection.',
            '<code>increment / conditional-sum / prefix</code>: computes a <code>Cin=0</code> sum and conditionally adds <code>+1</code>, recursively merges dual sums, or uses associative prefix trees.',
            '<code>fusion / window / hybrid / rotating</code>: combines multiple carry strategies across fixed/sliding bit windows or cyclically rotates modes by block index <code>k</code>.'
          ]
        }
      ]
    },
    {
      title: '2. Control & Selection Mechanisms',
      accent: 'var(--yellow-soft)',
      blocks: [
        {
          heading: 'Exactness & Policy Contract (exact, policy, deterministic, bounded)',
          goal: 'Guarantee bit-for-bit identical results to A + B + Cin regardless of which branch is selected, while keeping policy decisions repeatable and scores clamped to fixed integer ranges.',
          items: [
            '<strong>Exactness invariant</strong>: every branch computes the exact same Boolean sum and carry-out for <code>(A_k, B_k, C_k)</code>; the <code>policy</code> only selects which topology evaluates block <code>k</code>.',
            '<strong>Deterministic &amp; bounded</strong>: thresholds and counters use integer-only arithmetic so Python models, RTL simulations, and synthesis flows are 100% reproducible.'
          ]
        },
        {
          heading: 'Quorum & Majority Ratio Gating (quorum, majority, voting)',
          goal: 'Trigger a fast carry path when a sufficient fraction of bits in a block agree, using integer cross-multiplication instead of floating-point division.',
          items: [
            '<strong>Quorum</strong>: <code>ones_k * Q_den &gt;= w_k * Q_num</code> on propagate bits routes to carry-skip if true, else carry-select.',
            '<strong>Majority &amp; alternating parity</strong>: checks <code>2 * popcount(p) &gt;= w_k</code> on even blocks (<code>k mod 2 == 0</code>) and edge-generate <code>g_lsb | g_msb</code> on odd blocks.'
          ]
        },
        {
          heading: 'Threshold, Gating & Margin Rules (threshold, gating, gated, margin)',
          goal: 'Gate between fast-path (bypass/skip), speculative (select), and low-area (ripple) modes using width-dependent cutoffs.',
          items: [
            '<strong>Margin-weighted gating</strong>: <code>entropy_score = 2*min(G_cnt, K_cnt) + P_cnt</code>, <code>balance_margin = |G_cnt - K_cnt|</code>, and <code>threshold = w_k + 2 + I(balance_margin &gt;= floor(w_k/2) + 1)</code>.',
            '<strong>Bypass-first stability threshold</strong>: routes to bypass if <code>P_group == 1</code>, else carry-select if <code>score &gt;= w_k + max(1, floor(P_cnt/2))</code>, else ripple.'
          ]
        },
        {
          heading: 'Multi-Branch Competition & Consensus (consensus, adaptive, switching, routing)',
          goal: 'Score each candidate carry path independently and route block k to the winning branch when local indicators align.',
          items: [
            '<strong>Consensus</strong>: <code>consensus = 1</code> when <code>|G_cnt - K_cnt| &lt;= 1</code>.',
            '<strong>Branch competition</strong>: <code>bypass_score = P_cnt + confidence + consensus</code>, <code>select_score = P_cnt + min(G_cnt, K_cnt) + floor(debt/2)</code>, <code>ripple_score = w_k - |G_cnt - K_cnt| + I(debt &gt; 0)</code>.'
          ]
        },
        {
          heading: 'Synthesis Equivalence Collapse (equivalence, collapse)',
          goal: 'Understand how combinational logic synthesis maps multi-branch exact policies to standard cells.',
          items: [
            'Because all candidate branches compute identical Boolean addition functions, Yosys/ABC (<code>abc -liberty Nangate45_typ.lib</code>) detects functional equivalence and collapses redundant scoring/mux networks toward a standard CLA-like netlist unless structural prefix/bypass boundaries are preserved.'
          ]
        }
      ]
    },
    {
      title: '3. Stateful & Temporal Context Signals',
      accent: 'var(--purple-soft)',
      blocks: [
        {
          heading: 'Hysteresis & Sticky Mode Retention (hysteresis, hysteretic)',
          goal: 'Prevent rapid mode chattering across adjacent block boundaries by biasing block k toward retaining the recent mode.',
          items: [
            '<strong>Carry-consistency hysteresis</strong>: sets <code>hysteresis_k = 1</code> when <code>Cin_k == Cin_{k-1}</code>, else <code>0</code>.',
            '<strong>Bounded signed hysteresis</strong>: clamped counter <code>hysteresis in [-3, 4]</code> shifts the block stability score.',
            '<strong>Sticky carry-select</strong>: biases the FSM to remain in carry-select once triggered.'
          ]
        },
        {
          heading: 'Carry Streak & Temporal Stability (streak, temporal)',
          goal: 'Track whether incoming carry C_k is steady or toggling across block boundaries.',
          items: [
            '<strong>Carry streak</strong>: <code>carry_streak in [0, 3]</code> increments when <code>carry == previous_carry</code> and resets to <code>0</code> on a flip.',
            '<strong>Temporal flip vs. stability</strong>: separates <code>temporal_flip_k = (Cin_k != Cin_{k-1})</code> and <code>temporal_stability_k = (Cin_k == Cin_{k-1})</code> weighted alongside <code>floor(score_{k-1}/2)</code>.'
          ]
        },
        {
          heading: 'Momentum, Inertia & Drift (momentum, inertia, drift)',
          goal: 'Propagate smoothed trend/velocity from prior blocks rather than reacting to a single-block snapshot.',
          items: [
            '<strong>Momentum</strong>: <code>score_k = base_score_k + floor(score_{k-1} / 2)</code>.',
            '<strong>Inertia</strong>: 4-tap integer low-pass filter <code>inertia_k = floor((2*inertia_{k-1} + score_{k-1} + score_k) / 4)</code> with clipped confidence in <code>[-4, 4]</code>.',
            '<strong>Drift &amp; derivatives</strong>: first-order <code>delta_k = score_k - score_{k-1}</code> and second-order acceleration <code>accel_k = delta_k - delta_{k-1}</code>.'
          ]
        },
        {
          heading: 'Memory Regulation: Saturation & Leak (memory, saturation, leak)',
          goal: 'Prevent unbounded score growth in 256–512b adders and ensure stale history fades.',
          items: [
            '<strong>Leak</strong>: subtracts <code>leak_k = floor(prev_score_{k-1} / 3)</code> at each block step.',
            '<strong>Saturation</strong>: clamps to fixed width via <code>min(3*w_k + 6, base_score_k + prev_score_{k-1} - leak_k)</code>.'
          ]
        }
      ]
    },
    {
      title: '4. Block-Local Statistical & Information-Theoretic Features',
      accent: 'var(--lime-soft)',
      blocks: [
        {
          heading: 'Bit Counts & Density (popcount, hamming, density)',
          goal: 'Summarize raw P, G, and K activity levels inside a w_k-bit block.',
          items: [
            '<code>P_cnt = sum(p_j)</code>, <code>G_cnt = sum(g_j)</code>, <code>K_cnt = sum(k_j)</code> (Hamming weight / popcount); high <code>P_cnt</code> signals carry-propagation demand while high <code>G_cnt/K_cnt</code> signals local termination.'
          ]
        },
        {
          heading: 'Balance, Polarity & Asymmetry (imbalance, polarity, parity, skew, variance)',
          goal: 'Measure whether a block is dominated by carry generation (G), carry killing (K), or alternating bit patterns.',
          items: [
            '<strong>Imbalance &amp; Polarity</strong>: <code>|G_cnt - K_cnt|</code> magnitude and signed <code>(G_cnt - K_cnt)</code> direction.',
            '<strong>Skew</strong>: weights boundary bits (<code>G_msb</code>, <code>K_lsb</code>) via <code>|(2*G_cnt + G_msb) - (2*K_cnt + K_lsb)| + P_cnt + (k mod 2)</code>.',
            '<strong>Variance</strong>: squared spread <code>(G_cnt - K_cnt)^2 + P_cnt</code> to amplify strong asymmetry.',
            '<strong>Parity</strong>: XOR-reduction or even/odd bit-index balance of propagate bits.'
          ]
        },
        {
          heading: 'Disorder, Transitions & Entropy Proxies (entropy, transition, gradient, divergence)',
          goal: 'Quantify bit-level irregularity and spatial change using integer-only proxies (no logarithms).',
          items: [
            '<strong>Transition count</strong>: adjacent bit flips <code>T_k = sum(p_j ^ p_{j+1})</code>.',
            '<strong>Entropy proxy</strong>: peaks on mixed patterns, e.g., <code>min(P_cnt, w_k - P_cnt)</code> or <code>2*min(G_cnt, K_cnt) + P_cnt</code>.',
            '<strong>Gradient</strong>: half-block spatial shift <code>|G_cnt - K_cnt| + T_cnt + |F_load - B_load|</code>.'
          ]
        },
        {
          heading: 'Contiguous Runs & Boundary Spans (run-length, span, pressure)',
          goal: 'Detect contiguous chains of P=1 bits where carries travel across most or all of a block.',
          items: [
            '<strong>Run-length</strong>: longest contiguous <code>1</code>-run (<code>L1_k</code>) and <code>0</code>-run (<code>L0_k</code>) in <code>p</code>.',
            '<strong>Edge-propagate span</strong>: <code>span_score = prefix_span + suffix_span</code> anchored at LSB/MSB boundaries.'
          ]
        },
        {
          heading: 'Composite Scores & Alignment (stability, confidence, certainty, signature, phase, resonance, corridor)',
          goal: 'Combine local features and bounded state into a single integer score for Stage 2 routing.',
          items: [
            '<strong>Stability</strong>: <code>span_score + |G_cnt - K_cnt| + carry_streak + hysteresis</code>.',
            '<strong>Phase &amp; Resonance</strong>: carry-flip alignment <code>phase_match_k</code> and bounded accumulator <code>phase_acc_k in [-7, 7]</code>.',
            '<strong>Corridor</strong>: <code>entropy_proxy + skew_gap + |corridor_memory|</code> with memory bounded in <code>[-7, 7]</code>.'
          ]
        }
      ]
    }
  ];

  document.getElementById('kw-grid').style.gridTemplateColumns = '1fr';
  document.getElementById('kw-grid').innerHTML = sections.map(sec => `
    <div class="section-card" style="margin-bottom:0; background:var(--paper);">
      <h3 style="margin:0 0 14px; font-size:1.15rem; padding:6px 12px; background:${sec.accent}; border:2px solid var(--ink); border-radius:8px; display:inline-block;">${sec.title}</h3>
      <div style="display:flex; flex-direction:column; gap:12px;">
        ${sec.blocks.map(b => `
          <div class="kw-card" style="background:var(--cream);">
            <h4 style="margin:0 0 6px; font-size:0.95rem;">${b.heading}</h4>
            <p style="margin:0 0 8px; font-size:0.83rem; color:rgba(21,27,32,0.82);"><strong>Goal:</strong> ${b.goal}</p>
            <ul style="margin:0; padding-left:18px; display:flex; flex-direction:column; gap:6px; font-size:0.82rem;">
              ${b.items.map(it => `<li>${it}</li>`).join('')}
            </ul>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');
}

/* Compare Matrix Modal */
function updateCompareBadge() {
  document.getElementById('compare-count-badge').textContent = String(selectedCompare.length);
}

function toggleCompare(slug) {
  if (selectedCompare.includes(slug)) {
    selectedCompare = selectedCompare.filter(s => s !== slug);
  } else {
    if (selectedCompare.length >= 3) selectedCompare.shift();
    selectedCompare.push(slug);
  }
  updateCompareBadge();
  renderDbTable();
  renderIdeasTable();
  renderCompareMatrix();
}

function applyPreset(slugs) {
  selectedCompare = slugs.slice(0, 3);
  updateCompareBadge();
  renderDbTable();
  renderIdeasTable();
  renderCompareMatrix();
}

function populateCompareSelects() {
  const opts = allEntities().map(e => `<option value="${e.slug}">${e.kind === 'classical' ? `[DB] ${e.name}` : `${ideaAcronym(e)} — ${e.name} (${e.slug})`}</option>`).join('');
  [0, 1, 2].forEach(i => {
    const sel = document.getElementById(`cmp-sel-${i}`);
    sel.innerHTML = `<option value="">-- None --</option>` + opts;
    sel.value = selectedCompare[i] || '';
    sel.addEventListener('change', () => {
      selectedCompare = [0, 1, 2].map(j => document.getElementById(`cmp-sel-${j}`).value).filter(Boolean);
      updateCompareBadge();
      renderCompareMatrix();
    });
  });
}

function renderCompareMatrix() {
  [0, 1, 2].forEach(i => {
    const sel = document.getElementById(`cmp-sel-${i}`);
    if (sel) sel.value = selectedCompare[i] || '';
  });
  const ents = selectedCompare.map(findEntity).filter(Boolean);
  const thead = document.querySelector('#compare-table thead');
  const tbody = document.querySelector('#compare-table tbody');
  thead.innerHTML = `<tr><th>Metric</th>${ents.map(e => `<th>${e.name}</th>`).join('')}</tr>`;
  const rows = [
    ['Source / Kind', e => e.kind === 'classical' ? 'Classical Baseline (8–512b)' : `Discovered Candidate (${e.slug}, 8–256b)`],
    ['Joint Rank / Score', e => e.joint_rank ? `#${e.joint_rank} (${e.joint_score.toFixed(4)})` : 'Baseline'],
    ['Novelty Score (/5)', e => e.nov_score ? `${e.nov_score.toFixed(3)} (${e.decision})` : 'Classical Reference'],
    ['Cell Area (um^2)', e => e.area_256 ? `${e.area_256.toFixed(2)} (256b)` : (e.area_512 ? `${e.area_512.toFixed(2)} (512b)` : '—')],
    ['Delay (ns)', e => e.delay_256_ns ? `${e.delay_256_ns.toFixed(4)} (256b)` : (e.delay_512_ns ? `${e.delay_512_ns.toFixed(2)} (512b)` : '—')],
    ['Fmax (MHz)', e => e.fmax_256_mhz ? `${e.fmax_256_mhz.toFixed(2)} (256b)` : (e.freq_512_mhz ? `${e.freq_512_mhz.toFixed(1)} (512b)` : '—')],
    ['Power (mW)', e => e.power_256_mw ? `${e.power_256_mw.toFixed(4)} (256b)` : (e.power_512_mw ? `${e.power_512_mw.toFixed(2)} (512b)` : '—')],
    ['Pareto / Collapse', e => e.kind === 'classical' ? 'Baseline' : `${e.pareto_256 ? 'Pareto-Optimal' : 'Dominated'} / ${e.collapsed_cla ? 'Collapsed' : 'Non-Collapsed'}`],
  ];
  tbody.innerHTML = rows.map(([label, fn]) => `<tr><td><strong>${label}</strong></td>${ents.map(e => `<td class="mono">${fn(e)}</td>`).join('')}</tr>`).join('');
}

const modal = document.getElementById('compare-modal');
document.getElementById('open-compare-btn').addEventListener('click', () => { modal.classList.add('open'); renderCompareMatrix(); });
document.getElementById('close-compare-btn').addEventListener('click', () => modal.classList.remove('open'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });
document.addEventListener('keydown', e => {
  if (e.key === 'c' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    modal.classList.toggle('open');
    if (modal.classList.contains('open')) renderCompareMatrix();
  } else if (e.key === 'Escape') {
    modal.classList.remove('open');
  }
});

function downloadCsv(filename, headers, rows) {
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map(r => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

const dbExportBtn = document.getElementById('db-export-csv');
if (dbExportBtn) {
  dbExportBtn.addEventListener('click', () => {
    const rows = getFilteredDbRows();
    downloadCsv(
      `adder_classical_${dbWidth}b_${dbFamily}.csv`,
      ['Architecture', 'Family', 'Width_bits', 'Cell_Area_um2', 'Speed_MHz', 'Delay_ns', 'Power_mW'],
      rows.map(r => [r.name, CLASSICAL_FAMILY[r.slug] || 'other', dbWidth, r._m.area?.toFixed(2) ?? '', r._m.freq?.toFixed(1) ?? '', r._m.delay?.toFixed(2) ?? '', r._m.power?.toFixed(2) ?? ''])
    );
  });
}

const ideasExportBtn = document.getElementById('ideas-export-csv');
if (ideasExportBtn) {
  ideasExportBtn.addEventListener('click', () => {
    const q = (document.getElementById('ideas-search').value || '').toLowerCase();
    const rows = computeDynamicIdeas().filter(r => {
      const mText = r.name.toLowerCase().includes(q) || r.slug.toLowerCase().includes(q);
      if (!mText) return false;
      if (ideasFilter === 'novel') return r.decision === 'novel';
      if (ideasFilter === 'pareto') return r.dyn_pareto;
      if (ideasFilter === 'noncollapsed') return !r.collapsed_cla;
      if (ideasFilter === 'sta') return r.has_sta_w;
      return true;
    });
    downloadCsv(
      `adder_ideas_${ideasWidth}b.csv`,
      ['Rank', 'ID', 'Name', 'Joint_Score', 'Novelty', 'PPA_Score', 'Area_um2', 'Delay_ns', 'Fmax_MHz', 'Power_mW', 'Decision', 'Collapsed_CLA'],
      rows.map(r => [r.dyn_rank, r.slug, r.name, r.dyn_joint.toFixed(4), r.nov_score.toFixed(3), r.dyn_ppa.toFixed(4), r.dyn_area?.toFixed(2) ?? '', r.dyn_delay?.toFixed(4) ?? '', r.dyn_fmax?.toFixed(2) ?? '', r.dyn_power?.toFixed(4) ?? '', r.decision, r.collapsed_cla])
    );
  });
}

// Progress Bar & Back-to-Top
const progressBar = document.getElementById('ff-progress-bar');
const topBtn = document.getElementById('ff-top-btn');
window.addEventListener('scroll', () => {
  if (!progressBar) return;
  const h = document.documentElement;
  const max = h.scrollHeight - h.clientHeight;
  progressBar.style.width = max > 0 ? `${Math.min(100, (window.scrollY / max) * 100)}%` : '0%';
}, { passive: true });
if (topBtn) {
  topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

// 5-Step Guided Tour
const TOUR_STEPS = [
  { tab: 'database', sel: '#tab-database .kpi-grid', title: '1/5 Benchmark Overview', body: 'Explore 29 classical adder baselines (8–512 bits) and 100 policy-driven architectures synthesized under a matched 45 nm Nangate45 + OpenSTA 3.1.0 flow.' },
  { tab: 'database', sel: '#db-table', title: '2/5 Classic Design Matrix', body: 'Switch between 8-bit and 512-bit widths, filter by arithmetic family, sort any PPA column, or click any architecture to view its block diagram and Verilog RTL.' },
  { tab: 'ideas', sel: '#tab-ideas .section-card', title: '3/5 Joint PPA + Novelty Leaderboard', body: 'Adjust the Novelty, Speed, Area, and Power weights or choose a preset to see how rankings shift across all 100 discovered architectures.' },
  { tab: 'benchmarking', sel: '#pareto-chart', title: '4/5 Interactive Pareto Frontier', body: 'Switch axes (Area, Power, Energy/PDP vs. Delay), toggle Log/Linear scales, zoom in, and click any bubble to inspect its metrics and compare.' },
  { tab: 'taxonomy', sel: '#taxonomy-arch-svg', title: '5/5 Policy-Driven Architecture', body: 'Inspect how local carry features, stateful context, and deterministic control policies compose exact carry-evaluation paths across the 100 ideas.' }
];

function startTour() {
  let idx = 0;
  const spot = document.createElement('div');
  spot.className = 'ff-tour-spotlight';
  const card = document.createElement('div');
  card.className = 'ff-tour-card';
  document.body.append(spot, card);

  function cleanup() {
    spot.remove();
    card.remove();
  }

  function renderStep() {
    const step = TOUR_STEPS[idx];
    switchTab(step.tab);
    requestAnimationFrame(() => {
      const target = document.querySelector(step.sel);
      if (!target) { cleanup(); return; }
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => {
        const r = target.getBoundingClientRect();
        const pad = 6;
        spot.style.top = `${Math.max(4, r.top - pad)}px`;
        spot.style.left = `${Math.max(4, r.left - pad)}px`;
        spot.style.width = `${Math.min(window.innerWidth - 8, r.width + pad * 2)}px`;
        spot.style.height = `${Math.min(window.innerHeight - 8, r.height + pad * 2)}px`;

        const cw = Math.min(360, window.innerWidth - 24);
        card.style.width = `${cw}px`;
        const topPos = r.bottom + 14 + 170 < window.innerHeight ? r.bottom + 14 : Math.max(12, r.top - 180);
        card.style.top = `${topPos}px`;
        card.style.left = `${Math.max(12, Math.min(window.innerWidth - cw - 12, r.left))}px`;

        card.innerHTML = `
          <div class="ff-tour-head">
            <span class="tag tag-yellow">Guided Tour</span>
            <button class="ff-tour-close" aria-label="Close Tour">&times;</button>
          </div>
          <h4 class="ff-tour-title">${step.title}</h4>
          <p class="ff-tour-body">${step.body}</p>
          <div class="ff-tour-actions">
            <button class="btn-mini" id="tour-prev" ${idx === 0 ? 'disabled' : ''}>&larr; Prev</button>
            <span class="mono" style="font-size:0.75rem;">${idx + 1} / ${TOUR_STEPS.length}</span>
            <button class="btn-mini" id="tour-next">${idx === TOUR_STEPS.length - 1 ? 'Finish' : 'Next &rarr;'}</button>
          </div>
        `;
        card.querySelector('.ff-tour-close').onclick = cleanup;
        card.querySelector('#tour-prev').onclick = () => { if (idx > 0) { idx--; renderStep(); } };
        card.querySelector('#tour-next').onclick = () => {
          if (idx < TOUR_STEPS.length - 1) { idx++; renderStep(); } else { cleanup(); }
        };
      }, 260);
    });
  }
  renderStep();
}

const tourBtn = document.getElementById('ff-tour-btn');
if (tourBtn) tourBtn.addEventListener('click', startTour);

init();
