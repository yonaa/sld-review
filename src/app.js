{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
const LEFT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>';
const RIGHT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
const SHORT = { line: 'LN', sa: 'SA', es: 'ES', ds: 'DS', cb: 'CB', gis: 'GIS', ct: 'CT', vt: 'VT', cvt: 'CVT', tr: 'TR', relay: 'RLY', bus: 'BUS', load: 'FDR' };
const fmtD = s => s ? new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const pct = (a, b) => b ? Math.round(100 * a / b) : null;

/* ---------- state ---------- */
const KEY = 'ldg-sld-review-v1';
const fresh = () => ({ v: 1, me: 'r1', theme: '', th: .5, det: Object.fromEntries(DRAWINGS.map(d => [d.id, JSON.parse(JSON.stringify(d.det))])), zoom: 'fit', fc: '', fs: 'open', dq: '', ds: 'all' });
let S; try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
if (!(S && S.v === 1 && S.det && DRAWINGS.every(d => Array.isArray(S.det[d.id])) && typeof S.th === 'number' && (S.zoom === 'fit' || typeof S.zoom === 'number'))) S = fresh();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
let pop = null, sel = null, adding = false, undoSnap = null, picker = null;
const IMPORTS = []; // uploaded drawings live only in this tab
const me = () => REVIEWERS.find(r => r.id === S.me);
const DR = id => DRAWINGS.find(d => d.id === id) || IMPORTS.find(d => d.id === id);
const dets = id => S.det[id] || (S.det[id] = []);
const shown = (d, x) => x.st === 'added' || x.conf == null || x.conf >= S.th;

/* ---------- status vocabulary: icon + word + colour ---------- */
const ST = { pending: ['To review', 'grey', '○'], accepted: ['Correct', 'green', '✓'], changed: ['Class fixed', 'blue', '↺'], rejected: ['Not a symbol', 'red', '✕'], added: ['Added by reviewer', 'indigo', '+'] };
const badge = (t, c, ic) => `<span class="badge st-${c}">${ic ? `<b class="bi" aria-hidden="true">${ic}</b>` : '<i></i>'}${esc(t)}</span>`;
const stB = st => badge(ST[st][0], ST[st][1], ST[st][2]);
const drSt = id => { const x = dets(id).filter(t => shown(id, t)), p = x.filter(t => t.st === 'pending').length; return !x.length ? ['empty', 'No detections', 'grey'] : !p ? ['done', 'Reviewed', 'green'] : p === x.length ? ['new', 'Not reviewed', 'orange'] : ['part', `In review · ${p} left`, 'blue']; };

/* ---------- symbols, drawn in the current text colour so they show in both themes ---------- */
const sym = (c, cx, cy, w) => {
  const P = (d, extra = '') => `<path d="${d}" ${extra}/>`, bg = (x, y, ww, hh) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" class="bg"/>`;
  const gnd = y => P(`M${cx - 9},${y}H${cx + 9}M${cx - 6},${y + 4}H${cx + 6}M${cx - 3},${y + 8}H${cx + 3}`);
  switch (c) {
    case 'line': return P(`M${cx},${cy + 15}V${cy - 15}M${cx - 6},${cy - 7}L${cx},${cy - 15}L${cx + 6},${cy - 7}`);
    case 'load': return P(`M${cx},${cy - 15}V${cy + 15}M${cx - 6},${cy + 7}L${cx},${cy + 15}L${cx + 6},${cy + 7}`);
    case 'cb': return `<rect x="${cx - 11}" y="${cy - 11}" width="22" height="22" class="bg"/>`;
    case 'ds': return bg(cx - 9, cy - 17, 18, 34) + P(`M${cx},${cy - 17}V${cy - 10}M${cx - 5},${cy - 10}H${cx + 5}M${cx},${cy + 17}V${cy + 10}L${cx - 9},${cy - 7}`);
    case 'es': return bg(cx - 10, cy - 12, 20, 24) + P(`M${cx},${cy - 19}V${cy - 10}M${cx - 5},${cy - 10}H${cx + 5}M${cx},${cy + 11}V${cy + 6}L${cx - 9},${cy - 8}M${cx},${cy + 11}V${cy + 12}`) + gnd(cy + 12);
    case 'sa': return P(`M${cx},${cy - 20}V${cy - 10}`) + `<rect x="${cx - 5}" y="${cy - 10}" width="10" height="18" class="bg"/>` + P(`M${cx},${cy - 6}V${cy + 4}M${cx - 3},${cy + 1}L${cx},${cy + 4}L${cx + 3},${cy + 1}M${cx},${cy + 8}V${cy + 12}`) + gnd(cy + 12);
    case 'ct': return `<circle cx="${cx}" cy="${cy}" r="9"/>`;
    case 'vt': return P(`M${cx},${cy - 17}V${cy - 13}`) + `<circle cx="${cx}" cy="${cy - 5}" r="8" class="bg"/><circle cx="${cx}" cy="${cy + 6}" r="8" class="bg"/>`;
    case 'cvt': return P(`M${cx},${cy - 23}V${cy - 15}M${cx - 8},${cy - 15}H${cx + 8}M${cx - 8},${cy - 11}H${cx + 8}M${cx},${cy - 11}V${cy - 3}`) + `<circle cx="${cx}" cy="${cy + 4}" r="7" class="bg"/><circle cx="${cx}" cy="${cy + 14}" r="7" class="bg"/>`;
    case 'tr': return bg(cx - 16, cy - 30, 32, 60) + `<circle cx="${cx}" cy="${cy - 11}" r="15"/><circle cx="${cx}" cy="${cy + 11}" r="15"/>` + P(`M${cx},${cy - 31}V${cy - 26}M${cx},${cy + 26}V${cy + 31}`);
    case 'gis': return `<rect x="${cx - 23}" y="${cy - 48}" width="46" height="96" rx="8" class="bg" stroke-dasharray="5 3"/>` + P(`M${cx},${cy - 48}V${cy + 48}`) + sym('ds', cx, cy - 26) + sym('cb', cx, cy + 4) + sym('ct', cx, cy + 30) + `<text x="${cx + 18}" y="${cy - 38}" class="lbl" text-anchor="end" font-size="8">GIS</text>`;
    case 'relay': return `<rect x="${cx - 15}" y="${cy - 10}" width="30" height="20" class="bg"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" class="lbl" font-size="10">51</text>`;
    case 'bus': return P(`M${cx - w / 2},${cy}H${cx + w / 2}`, 'stroke-width="5"');
  }
  return '';
};
const icon = (c, s = 26) => { const k = CLS[c], ww = c === 'bus' ? 40 : Math.max(k.w, 24) + 8, hh = Math.max(k.h, 24) + 8; return `<svg class="ico" width="${s}" height="${s}" viewBox="${-ww / 2} ${-hh / 2} ${ww} ${hh}" aria-hidden="true">${sym(c, 0, 0, 34)}</svg>`; };

/* ---------- the drawing with detection boxes on top ---------- */
const drawingSvg = (d, opts = {}) => {
  const xs = dets(d.id).filter(x => shown(d.id, x) && (!S.fc || x.c === S.fc));
  const base = d.img ? `<image href="${d.img}" width="${d.W}" height="${d.H}"/>` : `<rect width="${d.W}" height="${d.H}" class="paper"/>
    <g class="wire">${d.wires.map(([a, b, c, e]) => `<line x1="${a}" y1="${b}" x2="${c}" y2="${e}"/>`).join('')}${d.sy.filter(s => s.c === 'relay').map(s => `<line x1="${s.tap[0]}" y1="${s.tap[1]}" x2="${s.cx - 15}" y2="${s.cy}" stroke-dasharray="3 3"/>`).join('')}</g>
    <g class="sym">${d.sy.map(s => sym(s.c, s.cx, s.cy, s.w)).join('')}</g>
    <g>${d.labels.map(([x, y, t, a, b]) => `<text x="${x}" y="${y}" text-anchor="${a}" class="lbl ${b ? 'b' : ''}">${esc(t)}</text>`).join('')}</g>
    <text x="${d.W - 16}" y="${d.H - 12}" text-anchor="end" class="lbl sm">${esc(d.sheet)} rev ${esc(d.rev)} · ${esc(d.name)} · demo drawing</text>`;
  const boxes = opts.clean ? xs.filter(x => x.st !== 'rejected') : xs;
  return `<svg viewBox="0 0 ${d.W} ${d.H}" ${(opts.z || S.zoom) === 'fit' ? 'data-fit style="width:100%;height:100%"' : `width="${Math.round(d.W * (opts.z || S.zoom))}"`} class="sld ${adding ? 'adding' : ''}" role="img" aria-label="Single-line diagram ${esc(d.name)} with ${boxes.length} detection boxes" id="sld">${base}
    <g class="boxes">${boxes.map(x => { const [a, b, c, e] = x.box, g = CLS[x.c].g; return `<g class="bx g-${g} ${x.st} ${sel === x.id ? 'sel' : ''}" data-det="${x.id}"><rect x="${a}" y="${b}" width="${c - a}" height="${e - b}" rx="3"/>${opts.clean ? '' : `<text x="${a}" y="${b - 3}" class="tag">${SHORT[x.c]} ${x.conf == null ? '+' : x.conf.toFixed(2)}</text>`}</g>`; }).join('')}</g></svg>`;
};

/* ---------- small UI helpers ---------- */
const chips = (key, cur, items) => `<div class="chips" role="group">${items.map(([k, l, n, ic]) => `<button class="chip" aria-pressed="${cur === k}" data-chip="${key}" data-v="${k}">${ic || ''}${esc(l)}${n != null ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
let tT;
const toast = (msg, undo) => { const el = $('#toast'); el.hidden = false; el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button class="link" id="undo">Undo</button>' : ''}`; if (undo) $('#undo').onclick = () => { if (undoSnap) S = JSON.parse(undoSnap); undoSnap = null; save(); el.hidden = true; safe(); }; clearTimeout(tT); tT = setTimeout(() => el.hidden = true, 6000); };
const snap = () => { undoSnap = JSON.stringify(S); };
const dlg = (html, onOk) => { const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; const f = d.querySelector('form'); f.onsubmit = e => { e.preventDefault(); if (!onOk || onOk(f, e.submitter) !== false) d.close(); }; if (!d.open) d.showModal(); };
const closeX = '<button type="button" class="ghost" data-x aria-label="Close">✕</button>';
const applyTheme = () => { const a = document.documentElement.dataset.theme, th = S.theme || a || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); document.body.classList.toggle('light', th === 'light'); };
const demo = '<p class="demo">Demo data. Lintas Daya Grid, its substations, feeders, people and detections are fictional. Drawings are generated, not real plant.</p>';
const route = () => location.hash.slice(1) || 'd-' + (DR(S.last) ? S.last : 's5');

/* ---------- shell ---------- */
const I = d => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = { imp: I('<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>'), exp: I('<path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"/>'), an: I('<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4M9 9l-2 2 2 2m4-4 2 2-2 2"/>'), sy: I('<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/><path d="M1 12h3m16 0h3"/>'), dir: I('<path d="M3 6h6l2 2h10v11H3z"/>'), doc: I('<path d="M6 3h8l4 4v14H6zM14 3v4h4"/>'), side: I('<path d="M4 4v16M20 12H8m5-5-5 5 5 5"/>'), rep: I('<path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/>'), all: I('<path d="M4 6h16M4 12h16M4 18h16"/>') };
const shell = () => { applyDens();
  const r = route(), u = me(), on = h => r === h ? 'class="on" aria-current="page"' : '';
  $('#top').innerHTML = `<a class="logo" href="#d-${DR(S.last) ? S.last : 's5'}" style="text-decoration:none"><b></b>SLD Review <small class="dsk">${esc(ORG.n)}</small></a>
  <div class="tools"><label tabindex="0">${IC.imp}<span>Import</span><input type="file" accept="image/png,image/jpeg,image/svg+xml" data-act="import" hidden></label><button data-act="export">${IC.exp}<span>Export</span></button></div>
  <nav class="tools" aria-label="Main"><a href="#analyzer" ${on('analyzer')}>${IC.an}<span>Analyzer</span></a><a href="#symbols" ${on('symbols')}>${IC.sy}<span>Symbols</span></a><a href="#drawings" ${on('drawings')}>${IC.all}<span>Drawings</span></a></nav><span class="sp"></span>
  <span class="s muted dsk">Model <b class="num strong">${MODEL.n} ${MODEL.v}</b></span>
  <div class="ddw"><button class="dd" data-pop="me" aria-haspopup="true" aria-expanded="${pop === 'me'}" aria-label="Reviewer and theme"><span class="av" style="--c:${u.c}">${u.n.split(' ').map(x => x[0]).join('')}</span><span class="dsk">${esc(u.n.split(' ')[0])}</span> ${CHEV}</button>${pop === 'me' ? `<div class="pop" role="menu">
    <div class="over" style="padding:8px 12px">Reviewing as</div>${REVIEWERS.map(r => `<button role="menuitemradio" aria-checked="${S.me === r.id}" data-me="${r.id}">${esc(r.n)}<small>${esc(r.role)}</small></button>`).join('')}
    ${densMenu()}<div class="over" style="padding:6px 12px">Theme</div>${[['', 'System'], ['dark', 'Dark'], ['light', 'Light']].map(([k, l]) => `<button role="menuitemradio" aria-checked="${S.theme === k}" data-theme="${k}">${l}</button>`).join('')}
    <div class="over" style="padding:6px 12px">Demo</div><button role="menuitem" data-act="reset">Reset demo data<small>Undo stays available for 6 seconds</small></button></div>` : ''}</div>`;
};

/* ---------- page: drawings ---------- */
const allDr = () => DRAWINGS.concat(IMPORTS);
const drawings = () => {
  const q = S.dq.trim().toLowerCase(), list = allDr().filter(d => (!q || (d.name + ' ' + d.sheet).toLowerCase().includes(q)) && (S.ds === 'all' || drSt(d.id)[0] === S.ds));
  const pend = DRAWINGS.reduce((t, d) => t + dets(d.id).filter(x => shown(d.id, x) && x.st === 'pending').length, 0), rev = DRAWINGS.flatMap(d => dets(d.id).filter(x => x.st !== 'pending' && x.conf != null));
  const n = k => allDr().filter(d => drSt(d.id)[0] === k).length;
  return `<div class="title"><div><h1>Drawings</h1><p class="muted">Single-line diagrams read by the symbol detector. Open one to check what it found.</p></div></div>
  <div class="kpis"><div class="kpi st"><span class="v">${DRAWINGS.length}</span><span class="l">Drawings</span><span class="x">${n('done')} reviewed</span></div><div class="kpi st"><span class="v">${pend}</span><span class="l">Detections to review</span><span class="x">at confidence ${S.th.toFixed(2)} and up</span></div>
    <a class="kpi" href="#analyzer"><span class="v">${pct(rev.filter(x => x.st === 'accepted').length, rev.length) ?? '—'}<small>%</small></span><span class="l">Model right so far</span><span class="x">of ${rev.length} reviewed detections · see the analyzer</span></a></div>
  <div class="row wrap" style="justify-content:space-between">${chips('ds', S.ds, [['all', 'All', allDr().length], ['new', 'Not reviewed', n('new')], ['part', 'In review', n('part')], ['done', 'Reviewed', n('done')]])}<input class="search" type="search" aria-label="Search drawings" placeholder="Substation or sheet" value="${esc(S.dq)}" data-in="dq"></div>
  <section class="card">${list.length ? `<table class="tbl stack"><thead><tr><th>Drawing</th><th>Sheet</th><th>Voltage</th><th>Found</th><th>To review</th><th>Status</th><th>Detector ran</th></tr></thead><tbody>${list.map(d => { const x = dets(d.id), s = drSt(d.id); return `<tr class="hov" data-go="d-${d.id}"><td><a class="lk" href="#d-${d.id}">${esc(d.name)}</a>${d.img ? '<div class="s muted">Uploaded, label by hand</div>' : ''}</td><td class="num">${esc(d.sheet)} <span class="muted">rev ${esc(d.rev)}</span></td><td class="num">${d.hv ? `${d.hv}/${d.mv} kV` : '—'}</td><td class="num">${x.filter(t => shown(d.id, t)).length}</td><td class="num">${x.filter(t => shown(d.id, t) && t.st === 'pending').length}</td><td>${badge(s[1], s[2])}</td><td>${fmtD(d.ran)}</td></tr>`; }).join('')}</tbody></table>` : '<div class="empty"><p class="strong">No drawings match.</p><button class="btn sm q" data-act="cleard">Clear filters</button></div>'}</section>${demo}`;
};

/* ---------- page: review one drawing ---------- */
const order = d => dets(d.id).filter(x => shown(d.id, x) && (!S.fc || x.c === S.fc) && (S.fs === 'all' || (S.fs === 'open' ? x.st === 'pending' : x.st === S.fs)));
const review = id => {
  const d = DR(id); if (!d) return `<div class="empty"><p class="strong">Drawing not found.</p><a class="btn" href="#drawings">Back to drawings</a></div>`;
  const all = dets(id), vis = all.filter(x => shown(id, x)), hid = all.length - vis.length, list = order(d), i = allDr().indexOf(d);
  const cnt = k => vis.filter(x => S.fs === 'all' || (S.fs === 'open' ? x.st === 'pending' : x.st === S.fs)).filter(x => x.c === k).length;
  const sc = st => vis.filter(x => (st === 'open' ? x.st === 'pending' : st === 'all' || x.st === st) && (!S.fc || x.c === S.fc)).length;
  const hi = vis.filter(x => x.st === 'pending' && x.conf >= .9 && (!S.fc || x.c === S.fc)).length;
  const open = S.side ?? matchMedia('(min-width:1001px)').matches, q = (S.tq || '').trim().toLowerCase();
  const DIRS = [['150 kV substations', t => t.hv === 150], ['70 kV substations', t => t.hv === 70], ['Imported', t => !t.hv]].map(([n, f], k) => [n, allDr().filter(t => f(t) && (!q || (t.name + ' ' + t.sheet).toLowerCase().includes(q))), k]).filter(g => g[1].length);
  const tree = `<aside class="tree ${open ? '' : 'shut'}" aria-label="Drawing files"><div class="row th">${open ? `<input class="search" type="search" aria-label="Search files" placeholder="Search" value="${esc(S.tq || '')}" data-in="tq">` : ''}<button class="ghost sm" data-act="side" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} files">${IC.side}<span class="mb">Files</span></button></div>
    ${open ? `<div class="tb">${DIRS.map(([n, l, k]) => { const o = q || !(S.shut || []).includes(k); return `<button class="fd" data-dir="${k}" aria-expanded="${!!o}">${CHEV}${IC.dir}<span>${n}</span></button>${o ? l.map(t => { const st = drSt(t.id); return `<a class="fl ${t.id === id ? 'on' : ''}" ${t.id === id ? 'aria-current="page"' : ''} href="#d-${t.id}" title="${esc(t.name)} · ${esc(st[1])}">${IC.doc}<span class="grow">${esc(t.name)}<small>${esc(st[1])}</small></span></a>`; }).join('') : ''}`; }).join('') || '<p class="s muted" style="padding:10px">No files match.</p>'}</div>` : ''}</aside>`;
  const row = x => { const k = CLS[x.c], on = sel === x.id, [a, b, c, e] = x.box, no = all.indexOf(x) + 1; return `<li class="dr ${on ? 'on' : ''} ${x.st}" data-det="${x.id}"><button class="dsel" data-det="${x.id}" aria-expanded="${on}"><span class="dt"><b>Detection ${no}</b>${x.st !== 'pending' ? stB(x.st) : ''}</span>
      <span class="dk"><span class="grow"><small>Class</small><b class="cn">${esc(k.n)}</b>${x.was ? `<small>was ${esc(CLS[x.was].n.toLowerCase())}</small>` : ''}</span>${icon(x.c, 34)}</span>
      <span class="kv"><span>Confidence</span><b class="${x.conf != null && x.conf < .6 ? 'w-t' : ''}">${x.conf == null ? 'added by hand' : x.conf.toFixed(3)}</b></span><span class="kv"><span>BBox</span><b>(${[a, b, c, e].map(v => Math.round(v)).join(', ')})</b></span><span class="kv"><span>Size</span><b>${Math.round(c - a)} x ${Math.round(e - b)}</b></span></button>
    <div class="act"><div class="ddw grow"><button class="btn sm q" data-pick="${x.id}" aria-haspopup="true" aria-expanded="${picker === x.id}">${IC.rep} Replace</button>${picker === x.id ? `<div class="pop picker" role="menu">${Object.entries(CLS).map(([c, kk]) => `<button role="menuitemradio" aria-checked="${x.c === c}" data-setc="${x.id}:${c}"><span class="row" style="gap:10px">${icon(c, 30)}<span><b>${esc(kk.n)}</b><small class="num"> ${kk.code}</small></span></span></button>`).join('')}</div>` : ''}</div>
      <button class="btn sm" data-acc="${x.id}" ${x.st === 'accepted' ? 'disabled' : ''} aria-label="Correct" title="Correct (A)">✓</button><button class="btn sm dg" data-rej="${x.id}" ${x.st === 'rejected' ? 'disabled' : ''} aria-label="Not a symbol" title="Not a symbol (R)">✕</button></div>
    ${x.st !== 'pending' && x.st !== 'added' ? `<button class="link s" data-undo1="${x.id}">Back to review</button>` : ''}${x.st === 'added' ? `<button class="link s d-t" data-del="${x.id}">Remove</button>` : ''}</li>`; };
  const FS = { open: 'To review', accepted: 'Correct', changed: 'Fixed', rejected: 'Not a symbol', added: 'Added', all: 'All' };
  return `${tree}
    <section class="cv" aria-label="Drawing"><div class="cvh"><button class="ghost sm" data-go="d-${allDr()[(i - 1 + allDr().length) % allDr().length].id}" aria-label="Previous drawing">${LEFT}</button><div class="cvt"><h1>${esc(d.name)}</h1><p class="s muted">${esc(d.sheet)} rev ${esc(d.rev)}${d.hv ? ` · ${d.hv}/${d.mv} kV` : ''}</p></div><button class="ghost sm" data-go="d-${allDr()[(i + 1) % allDr().length].id}" aria-label="Next drawing">${RIGHT}</button></div>
      <div class="canvas" id="canvas">${drawingSvg(d)}</div>
      <div class="cvb"><div class="sg" role="group" aria-label="Zoom"><button data-zoom="-1" aria-label="Zoom out">−</button><button data-zoom="0" aria-pressed="${S.zoom === 'fit'}">${S.zoom === 'fit' ? 'Fit' : `<span class="num">${Math.round(S.zoom * 100)}%</span>`}</button><button data-zoom="1" aria-label="Zoom in">+</button></div><button class="btn sm ${adding ? '' : 'q'}" data-act="add" aria-pressed="${adding}">${adding ? 'Click the missed symbol…' : '+ Add missed symbol'}</button></div>
      <p class="demo">Demo data. The company, substations and detections are fictional.</p></section>
    <section class="pn" aria-label="Detections"><div class="pnh">${S.fc ? `<button class="link" data-fc="">${LEFT} Back</button>` : `<h2>Detections</h2>`}<div class="ddw"><button class="dd" data-pop="fc" aria-haspopup="true" aria-expanded="${pop === 'fc'}"><span class="el">${S.fc ? esc(CLS[S.fc].n) : 'All classes'}</span> ${CHEV}</button>${pop === 'fc' ? `<div class="pop picker" role="menu"><button role="menuitemradio" aria-checked="${!S.fc}" data-fc="">All classes</button>${Object.entries(CLS).map(([c, k]) => `<button role="menuitemradio" aria-checked="${S.fc === c}" data-fc="${c}"><span class="row" style="gap:10px">${icon(c, 26)}<span>${esc(k.n)} <span class="n num">${cnt(c)}</span></span></span></button>`).join('')}</div>` : ''}</div></div>
      <button class="flt" data-act="flt" aria-expanded="${!!S.flt}"><span>${FS[S.fs]} <b>${sc(S.fs)}</b> · confidence ≥ <b>${S.th.toFixed(2)}</b></span>${CHEV}</button>
      ${S.flt ? `<div class="fbox"><label class="field"><span>Confidence threshold <b class="num strong">${S.th.toFixed(2)}</b>${hid ? ` · ${hid} below threshold` : ''}</span><input type="range" min="0.2" max="0.95" step="0.05" value="${S.th}" data-in="th" aria-label="Confidence threshold"></label>
      ${chips('fs', S.fs, Object.entries(FS).map(([k, l]) => [k, l, sc(k)]))}${hi ? `<button class="btn sm q" data-act="bulk">✓ Mark ${hi} from 0.90 up as correct</button>` : ''}<p class="s muted">Keys: <kbd>J</kbd>/<kbd>K</kbd> next and previous, <kbd>A</kbd> correct, <kbd>R</kbd> not a symbol, <kbd>C</kbd> replace.</p></div>` : ''}
      ${list.length ? `<ul class="dl-list" aria-label="Detections">${list.map(row).join('')}</ul>` : `<div class="empty"><p class="strong">${S.fs === 'open' && vis.length ? 'Nothing left to review here.' : 'No detections match.'}</p>${S.fs === 'open' && vis.length ? '<p class="muted">Check the drawing for symbols the detector missed, then export.</p>' : ''}<button class="btn sm q" data-chip="fs" data-v="all">Show all</button></div>`}
    </section>`;
};

/* ---------- page: analyzer ---------- */
const analyzer = () => {
  const rev = DRAWINGS.flatMap(d => dets(d.id)), done = rev.filter(x => x.st !== 'pending');
  const per = Object.entries(CLS).map(([c, k]) => {
    const ok = done.filter(x => x.st === 'accepted' && x.c === c).length, wrong = done.filter(x => x.st === 'changed' && x.was === c).length, fp = done.filter(x => x.st === 'rejected' && x.c === c).length, miss = done.filter(x => (x.st === 'added' && x.c === c) || (x.st === 'changed' && x.c === c)).length;
    return { c, k, ok, wrong, fp, miss, prec: pct(ok, ok + wrong + fp), rec: pct(ok, ok + miss) };
  }).filter(r => r.ok + r.wrong + r.fp + r.miss);
  const mx = Math.max(...per.map(r => r.ok + r.wrong + r.fp + r.miss), 1);
  const scored = done.filter(x => x.conf != null), bins = Array.from({ length: 8 }, (_, i) => .2 + i * .1);
  const hist = bins.map(b => [b, scored.filter(x => x.conf >= b && x.conf < b + .1 && x.st === 'accepted').length, scored.filter(x => x.conf >= b && x.conf < b + .1 && x.st !== 'accepted').length]);
  const hm = Math.max(...hist.map(h => h[1] + h[2]), 1);
  const ths = [.3, .4, .5, .6, .7, .8].map(t => [t, scored.filter(x => x.conf < t && x.st !== 'accepted').length, scored.filter(x => x.conf < t && x.st === 'accepted').length]);
  const best = ths.slice().sort((a, b) => (b[1] - 2 * b[2]) - (a[1] - 2 * a[2]))[0];
  const conf = {}; done.filter(x => x.st === 'changed').forEach(x => { const k = x.was + '>' + x.c; conf[k] = (conf[k] || 0) + 1; });
  const byR = REVIEWERS.map(r => [r, done.filter(x => x.by === r.id).length]);
  return `<div class="title"><div><h1>Analyzer</h1><p class="muted">How well ${esc(MODEL.n)} ${MODEL.v} did, judged by the ${done.length} detections reviewers have checked so far.</p></div></div>
  <div class="kpis"><div class="kpi st"><span class="v">${pct(done.filter(x => x.st === 'accepted').length, done.filter(x => x.st !== 'added').length)}<small>%</small></span><span class="l">Detections right</span><span class="x">correct class, real symbol</span></div>
    <div class="kpi st"><span class="v">${done.filter(x => x.st === 'changed').length}</span><span class="l">Wrong class</span><span class="x">fixed by a reviewer</span></div><div class="kpi st"><span class="v">${done.filter(x => x.st === 'rejected').length}</span><span class="l">Not a symbol</span><span class="x">mostly text and doubles</span></div><div class="kpi st"><span class="v">${done.filter(x => x.st === 'added').length}</span><span class="l">Missed</span><span class="x">added by hand</span></div></div>
  <section class="card"><div class="head"><h2>By symbol class</h2><div class="legend"><span><i class="sw" style="background:var(--accent-g)"></i>correct</span><span><i class="sw" style="background:var(--h-blue)"></i>wrong class</span><span><i class="sw" style="background:var(--h-red)"></i>not a symbol</span><span><i class="sw" style="background:var(--h-orange)"></i>missed</span></div></div>
    <table class="tbl stack an"><thead><tr><th>Class</th><th>Results</th><th>Precision</th><th>Recall</th></tr></thead><tbody>${per.map(r => `<tr><td><span class="row" style="gap:8px">${icon(r.c, 24)}<a class="lk" href="#symbols">${esc(r.k.n)}</a></span></td><td><div class="hb" role="img" aria-label="${r.ok} correct, ${r.wrong} wrong class, ${r.fp} not a symbol, ${r.miss} missed">${[[r.ok, 'var(--accent-g)'], [r.wrong, 'var(--h-blue)'], [r.fp, 'var(--h-red)'], [r.miss, 'var(--h-orange)']].map(([v, c]) => v ? `<i style="width:${v / mx * 100}%;background:${c}" title="${v}"></i>` : '').join('')}</div><span class="s muted num">${r.ok} · ${r.wrong} · ${r.fp} · ${r.miss}</span></td><td class="num ${r.prec < 85 ? 'd-t strong' : ''}">${r.prec ?? '—'}%</td><td class="num ${r.rec < 85 ? 'd-t strong' : ''}">${r.rec ?? '—'}%</td></tr>`).join('')}</tbody></table>
    <p class="s muted">Precision: of the boxes the model drew for a class, how many were right. Recall: of the real symbols of that class, how many it found with the right class.</p></section>
  <div class="g2"><section class="card"><h2>Confidence of right and wrong detections</h2><div class="vb" role="img" aria-label="Detections by confidence band">${hist.map(([b, a, w]) => `<div class="vc"><span class="num s">${a + w}</span><div class="stk"><i style="height:${w / hm * 100}%;background:var(--h-red)"></i><i style="height:${a / hm * 100}%;background:var(--accent-g)"></i></div><span class="s muted num">${b.toFixed(1)}</span></div>`).join('')}</div>
    <div class="legend"><span><i class="sw" style="background:var(--accent-g)"></i>correct</span><span><i class="sw" style="background:var(--h-red)"></i>wrong or not a symbol</span></div>
    <div class="note a"><span>Suggested threshold <b class="num">${best[0].toFixed(1)}</b>: hides ${best[1]} wrong detections and loses ${best[2]} correct ones. <button class="link" data-th="${best[0]}">Use ${best[0].toFixed(1)}</button></span></div></section>
    <section class="card"><h2>Most common mix-ups</h2>${Object.keys(conf).length ? `<ul class="log">${Object.entries(conf).sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [a, b] = k.split('>'); return `<li class="row" style="gap:8px">${icon(a, 24)}<span>${esc(CLS[a].n)}</span><span class="muted">read instead of</span>${icon(b, 24)}<span>${esc(CLS[b].n)}</span><span class="sp"></span><b class="num">${n}×</b></li>`; }).join('')}</ul>` : '<p class="muted">No class fixes yet.</p>'}
    <h3>Checked by</h3><ul class="log">${byR.map(([r, n]) => `<li class="row" style="gap:8px"><span class="av" style="--c:${r.c}">${r.n.split(' ').map(x => x[0]).join('')}</span>${esc(r.n)}<span class="sp"></span><span class="num">${n}</span></li>`).join('')}</ul></section></div>${demo}`;
};

/* ---------- page: symbol library ---------- */
const symbols = () => `<div class="title"><div><h1>Symbol library</h1><p class="muted">The ${Object.keys(CLS).length} classes the detector knows, with the part code each maps to in the equipment register.</p></div></div>
  <div class="sgrid">${Object.entries(CLS).map(([c, k]) => { const n = DRAWINGS.reduce((t, d) => t + dets(d.id).filter(x => x.c === c && x.st !== 'rejected').length, 0), first = DRAWINGS.find(d => dets(d.id).some(x => x.c === c)); return `<article class="card sc">${icon(c, 64)}<div><h2 style="font-size:17px">${esc(k.n)}</h2><p class="num s muted">${k.code}</p></div><p class="s">${esc(k.d)}</p><p class="s muted"><b class="num strong">${n}</b> on the drawings</p>${first ? `<button class="link s" data-showc="${c}:${first.id}">Show on ${esc(first.name)}</button>` : ''}</article>`; }).join('')}</div>${demo}`;

/* ---------- review actions ---------- */
const findDet = id => { for (const [k, a] of Object.entries(S.det)) { const x = a.find(t => t.id === id); if (x) return [k, x]; } return []; };
const stamp = x => { x.by = S.me; x.at = TODAY; };
const nextOpen = (did, from) => { const l = order(DR(did)); const i = l.findIndex(x => x.id === from); return (l[i + 1] || l[0])?.id ?? null; };
const decide = (id, st, c) => {
  const [did, x] = findDet(id); if (!x) return; snap();
  if (st === 'changed') { if (!x.was) x.was = x.c; x.c = c; if (x.c === x.was) { x.st = 'accepted'; delete x.was; } else x.st = x.st === 'added' ? 'added' : 'changed'; }
  else if (st === 'pending') { if (x.was) { x.c = x.was; delete x.was; } x.st = 'pending'; delete x.by; }
  else { if (x.was && st !== 'changed') { x.c = x.was; delete x.was; } x.st = st; }
  if (x.st !== 'pending') stamp(x);
  picker = null; save();
  const keep = S.fs === 'all' || S.fs === x.st; const nx = keep ? id : nextOpen(did, id); sel = nx; safe(); focusSel();
  toast(`${CLS[x.c].n}: ${ST[x.st][0].toLowerCase()}.`, true);
};
const focusSel = () => { if (!sel) return; $(`.dsel[data-det="${sel}"]`)?.focus({ preventScroll: false }); const b = $(`.bx[data-det="${sel}"] rect`), cv = $('#canvas'); if (b && cv) { const r = b.getBoundingClientRect(), c = cv.getBoundingClientRect(); if (r.left < c.left || r.right > c.right || r.top < c.top || r.bottom > c.bottom) { cv.scrollLeft += r.left - c.left - c.width / 2; cv.scrollTop += r.top - c.top - c.height / 2; } } };
const exportDlg = d => {
  const keep = dets(d.id).filter(x => x.st !== 'rejected' && shown(d.id, x)), rows = keep.filter(x => x.st !== 'pending').map(x => ({ id: x.id, class: CLS[x.c].n, code: CLS[x.c].code, status: ST[x.st][0], confidence: x.conf, box: x.box, reviewed_by: x.by ? REVIEWERS.find(r => r.id === x.by)?.n : null }));
  const csv = [['id', 'class', 'code', 'status', 'confidence', 'x1', 'y1', 'x2', 'y2', 'reviewed_by']].concat(rows.map(r => [r.id, r.class, r.code, r.status, r.confidence ?? '', ...r.box, r.reviewed_by ?? ''])).map(r => r.join(',')).join('\n');
  const pend = keep.filter(x => x.st === 'pending').length;
  dlg(`<div class="head"><div><span class="over">Export</span><h2>${esc(d.name)}</h2></div>${closeX}</div>
  ${pend ? `<div class="note w"><span>${pend} detection${pend > 1 ? 's are' : ' is'} still to review and not in the symbol lists yet.</span></div>` : '<div class="note ok"><span>Every detection is reviewed.</span></div>'}
  <p class="muted">${rows.length} reviewed symbol${rows.length === 1 ? '' : 's'}, without the ones marked not a symbol. Boxes are in drawing units.</p>
  <div class="col">${[['csv', 'Symbol list as CSV', 'For the asset register or a spreadsheet'], ['json', 'Symbol list as JSON', 'For re-training or another system'], ['svg', 'Drawing with boxes (SVG)', 'To share or print']].map(([k, l, s]) => `<div class="exp"><div><b>${l}</b><div class="s muted">${s}</div></div><div class="row"><button type="button" class="btn sm q" data-copyx="${k}">Copy</button><button type="button" class="btn sm" data-dlx="${k}">Download</button></div></div>`).join('')}</div>
  <div class="row"><button type="button" class="btn q" data-x>Close</button></div>`);
  const body = k => k === 'csv' ? csv : k === 'json' ? JSON.stringify({ drawing: d.sheet, name: d.name, model: MODEL.n + ' ' + MODEL.v, symbols: rows }, null, 2) : drawingSvg(d, { z: 1, clean: true }).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('</svg>', '<style>.paper{fill:#fff}.wire line,.sym path,.sym circle,.sym rect{stroke:#111;fill:none;stroke-width:2}.bg{fill:#fff!important}.lbl{fill:#111;font:11px sans-serif}.bx rect{fill:none;stroke:#e00;stroke-width:2}</style></svg>');
  $('#dlg').onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.copyx) { try { await navigator.clipboard.writeText(body(b.dataset.copyx)); toast('Copied.'); } catch (er) { toast('Copying is blocked here. Use Download.'); } }
    if (b.dataset.dlx) { const k = b.dataset.dlx, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body(k)], { type: k === 'svg' ? 'image/svg+xml' : k === 'json' ? 'application/json' : 'text/csv' })); a.download = `${d.sheet}.${k}`; document.body.appendChild(a); a.click(); a.remove(); toast('Download started. If nothing happens here, use Copy.'); } };
};

/* ---------- render ---------- */
const labelCells = () => $$('.stack td:not([data-l])').forEach(c => { c.dataset.l = c.closest('table').tHead?.rows[0].cells[c.cellIndex]?.textContent || ''; });
const render = () => {
  applyTheme(); shell(); const r = route(), ws = r.startsWith('d-') && !!DR(r.slice(2)), pos = ['.tb', '.pn', '#canvas'].map(q => [q, $(q)?.scrollTop || 0, $(q)?.scrollLeft || 0]);
  if (ws) S.last = r.slice(2);
  document.body.classList.toggle('wsp', ws); $('#view').classList.toggle('ws', ws);
  $('#view').innerHTML = r === 'analyzer' ? analyzer() : r === 'symbols' ? symbols() : r.startsWith('d-') ? review(r.slice(2)) : drawings();
  labelCells(); save(); pos.forEach(([q, t, l]) => { const e = $(q); if (e) { e.scrollTop = t; e.scrollLeft = l; } });
};
const safe = () => { try { render(); } catch (e) { $('#view').innerHTML = `<div class="note d">Something went wrong: ${esc(e.message)} <button class="link" data-act="reset">Reset demo data</button></div>`; console.error(e); } };

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target, b = t.closest('button,a,[data-go],.bx'), d = b?.dataset || {};
  if (adding && t.closest('#sld') && !t.closest('.bx')) { const svg = $('#sld'), r = svg.getBoundingClientRect(), dr = DR(route().slice(2)), k = Math.min(r.width / dr.W, r.height / dr.H), x = Math.round((e.clientX - r.left - (r.width - dr.W * k) / 2) / k), y = Math.round((e.clientY - r.top - (r.height - dr.H * k) / 2) / k); snap(); const id = dr.id + '-a' + Date.now().toString(36); dets(dr.id).push({ id, c: S.fc || 'cb', conf: null, box: [x - 16, y - 16, x + 16, y + 16], st: 'added', by: S.me, at: TODAY }); adding = false; sel = id; picker = id; S.fs = 'added'; save(); safe(); toast('Box added. Pick its class.', true); return; }
  if ((pop || picker) && !t.closest('.pop') && d.pop !== pop && !d.pick) { pop = null; picker = null; if (!b) return safe(); }
  if (!b) return;
  if (b.hasAttribute('data-x')) { e.preventDefault(); $('#dlg').close(); return; }
  if (d.pop) { pop = pop === d.pop ? null : d.pop; return safe(); }
  if (d.me) { S.me = d.me; pop = null; return safe(); }
  if (d.theme != null) { S.theme = d.theme; pop = null; return safe(); }
  if (d.go && b.tagName !== 'A') { location.hash = d.go; return; }
  if (d.det && (b.classList.contains('dsel') || b.classList.contains('bx'))) { sel = sel === d.det && b.classList.contains('dsel') ? null : d.det; picker = null; safe(); return focusSel(); }
  if (d.acc) return decide(d.acc, 'accepted');
  if (d.rej) return decide(d.rej, 'rejected');
  if (d.pick) { picker = picker === d.pick ? null : d.pick; return safe(); }
  if (d.setc) { const [id, c] = d.setc.split(':'); return decide(id, 'changed', c); }
  if (d.undo1) return decide(d.undo1, 'pending');
  if (d.del) { const [did] = findDet(d.del); snap(); S.det[did] = dets(did).filter(x => x.id !== d.del); sel = null; save(); safe(); return toast('Box removed.', true); }
  if (d.fc != null) { S.fc = d.fc; pop = null; return safe(); }
  if (d.chip) { S[d.chip] = d.v; sel = null; return safe(); }
  if (d.zoom != null) { const z = [.5, .75, 1, 1.25, 1.5, 2], i = z.indexOf(S.zoom); S.zoom = +d.zoom === 0 ? 'fit' : z[Math.max(0, Math.min(z.length - 1, (i < 0 ? 1 : i) + +d.zoom))]; return safe(); }
  if (d.th) { S.th = +d.th; save(); toast(`Threshold set to ${(+d.th).toFixed(1)}.`); return safe(); }
  if (d.showc) { const [c, id] = d.showc.split(':'); S.fc = c; S.fs = 'all'; location.hash = 'd-' + id; return; }
  if (d.dir) { const k = +d.dir, l = S.shut || []; S.shut = l.includes(k) ? l.filter(x => x !== k) : l.concat(k); return safe(); }
  const a = d.act;
  if (a === 'side') { S.side = b.getAttribute('aria-expanded') !== 'true'; return safe(); }
  if (a === 'flt') { S.flt = !S.flt; return safe(); }
  if (a === 'add') { adding = !adding; return safe(); }
  if (a === 'export') return exportDlg(DR(route().slice(2)) || DR(S.last) || DRAWINGS[0]);
  if (a === 'bulk') { const did = route().slice(2); snap(); const xs = dets(did).filter(x => x.st === 'pending' && x.conf >= .9 && shown(did, x) && (!S.fc || x.c === S.fc)); xs.forEach(x => { x.st = 'accepted'; stamp(x); }); save(); safe(); return toast(`${xs.length} detections marked correct.`, true); }
  if (a === 'cleard') { S.dq = ''; S.ds = 'all'; return safe(); }
  if (a === 'reset') { snap(); const th = S.theme; S = fresh(); S.theme = th; pop = null; sel = null; save(); safe(); return toast('Demo data reset.', true); }
});
let qT;
document.addEventListener('input', e => { const k = e.target.dataset.in;
  if (k === 'dq') { clearTimeout(qT); qT = setTimeout(() => { S.dq = e.target.value; safe(); const el = $('[data-in="dq"]'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }, 200); }
  if (k === 'tq') { S.tq = e.target.value; safe(); const el = $('[data-in="tq"]'); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  if (k === 'th') { S.th = +e.target.value; clearTimeout(qT); qT = setTimeout(() => { safe(); $('[data-in="th"]')?.focus(); }, 120); } });
document.addEventListener('change', e => { const el = e.target; if (el.dataset.act === 'import' && el.files[0]) { const f = el.files[0]; if (f.size > 8e6) return toast('That file is over 8 MB. Use a smaller image.'); const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const id = 'u' + (IMPORTS.length + 1); IMPORTS.push({ id, name: f.name.replace(/\.[^.]+$/, ''), sheet: 'Upload ' + (IMPORTS.length + 1), rev: '—', W: im.naturalWidth || 1000, H: im.naturalHeight || 700, img: rd.result, ran: null, sy: [], wires: [], labels: [] }); S.det[id] = []; S.fs = 'all'; location.hash = 'd-' + id; toast('Drawing loaded. The detector does not run in this demo: add symbols by hand.'); }; im.onerror = () => toast('That file could not be read as an image.'); im.src = rd.result; }; rd.readAsDataURL(f); } });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (pop || picker || adding) { pop = null; picker = null; adding = false; safe(); } return; }
  if (!route().startsWith('d-') || e.target.closest?.('input,textarea,select') || e.ctrlKey || e.metaKey || $('#dlg').open) return;
  const l = order(DR(route().slice(2))), i = l.findIndex(x => x.id === sel), k = e.key.toLowerCase();
  if (k === 'j' || k === 'k') { e.preventDefault(); const n = l[k === 'j' ? Math.min(l.length - 1, i + 1) : Math.max(0, i - 1)]; if (n) { sel = n.id; picker = null; safe(); focusSel(); } }
  if (sel && k === 'a') decide(sel, 'accepted'); if (sel && k === 'r') decide(sel, 'rejected'); if (sel && k === 'c') { picker = sel; safe(); $('.picker button')?.focus(); }
});
addEventListener('hashchange', () => { pop = null; picker = null; adding = false; sel = null; if ($('#dlg').open) $('#dlg').close(); const r = route(); if (r.startsWith('d-') && DR(r.slice(2)) && S.fs === 'open' && !dets(r.slice(2)).some(x => x.st === 'pending' && shown(r.slice(2), x))) S.fs = 'all'; safe(); scrollTo?.(0, 0); const pn = $('.pn'); if (pn) pn.scrollTop = 0; });
new MutationObserver(applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme); } catch (e) { }
safe();
}
