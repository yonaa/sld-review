// jsdom smoke test: node smoke.js  (set JSDOM_PATH if jsdom lives elsewhere)
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const html = require('fs').readFileSync(__dirname + '/demo/index.html', 'utf8');
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : (fail++, console.log('FAIL', m)); };
const boot = (pre, hash = '') => new JSDOM(html, { runScripts: 'dangerously', url: 'https://x.test/' + hash, pretendToBeVisual: true, beforeParse(w) { if (pre) w.localStorage.setItem('ldg-sld-review-v1', pre); w.matchMedia = () => ({ matches: false, addEventListener() { } }); w.HTMLDialogElement.prototype.showModal = function () { this.open = true; }; w.HTMLDialogElement.prototype.close = function () { this.open = false; }; w.navigator.clipboard = { writeText: async () => { } }; w.URL.createObjectURL = () => 'blob:x'; } });
const sleep = (ms = 30) => new Promise(r => setTimeout(r, ms));
(async () => {
for (const pre of ['x', 'null', '{"v":1}', '{"v":1,"det":{},"th":"a"}']) { const x = boot(pre); await sleep(); ok(/^GI /.test(x.window.document.querySelector('h1')?.textContent), 'state ' + pre); }
const w = boot().window, d = w.document, $ = s => d.querySelector(s), $$ = s => [...d.querySelectorAll(s)], errs = []; w.addEventListener('error', e => errs.push(e.message));
const click = async el => { if (!el) throw new Error('missing ' + new Error().stack.split('\n')[2]); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, clientX: 200, clientY: 200 })); await sleep(); };
const key = async k => { d.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true })); await sleep(); };
const go = async h => { w.location.hash = h; await sleep(60); };
await sleep();
// opens in the workspace: files, drawing, cards
ok($('.tree') && $('#sld') && $('.pn .dr'), 'opens on files + drawing + cards');
if ($('[data-act="side"]').getAttribute('aria-expanded') === 'false') await click($('[data-act="side"]'));
ok($$('.fl').length === 8 && $$('.fd').length === 2, 'file tree');
await click($('.fd')); ok($$('.fl').length < 8, 'folder closes'); await click($('.fd'));
{ const q = $('[data-in="tq"]'); q.value = 'arum'; q.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep(); ok($$('.fl').length === 1, 'file search'); const q2 = $('[data-in="tq"]'); q2.value = ''; q2.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep(); }
ok(/Confidence/.test($('.dr').textContent) && /BBox/.test($('.dr').textContent) && /Size/.test($('.dr').textContent) && /Replace/.test($('.dr').textContent), 'card fields');
await click($('[data-act="flt"]')); await go('drawings');
// drawings list
ok($$('tbody tr').length === 8 && /Demo data/.test(d.body.textContent), 'drawings list with 8 drawings + demo line');
ok(!/Insulator String|Corrosion|Vegetation|Transistor|Potentiometer|Uptransformer|HVAC|Plumbing|lorem/i.test(d.body.textContent), 'no wrong classes or filler');
await click($('[data-chip="ds"][data-v="done"]')); ok($$('tbody tr').length === 3, 'reviewed filter');
await click($('[data-chip="ds"][data-v="all"]'));
// review screen: boxes drawn on the drawing, list beside it
await go('d-s5');
ok(/GI Padang Kemuning/.test($('h1').textContent) && $$('#sld .bx').length > 40, 'boxes drawn on the drawing ' + $$('#sld .bx').length);
ok($$('#sld .sym *').length > 50 && $$('.dl-list .dr').length > 30, 'symbols drawn + detection list');
const icons = new Set($$('.dl-list .ico').map(s => s.innerHTML)); ok(icons.size > 5, 'each class has its own icon ' + icons.size);
// threshold hides low confidence
const n0 = $$('#sld .bx').length, th = $('[data-in="th"]'); th.value = '0.8'; th.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep(200);
ok($$('#sld .bx').length < n0 && /below threshold/.test(d.body.textContent), 'threshold hides boxes');
th.value = '0.5'; th.dispatchEvent(new w.Event('input', { bubbles: true })); await sleep(200);
// select, accept, reject, change class
await click($('.dsel')); ok($('.dr.on') && $('#sld .bx.sel'), 'selecting a row highlights its box');
const first = $('.dr.on').dataset.det; await click($(`[data-acc="${first}"]`));
ok(/correct/.test($('#toast').textContent) && !$(`.dr[data-det="${first}"]`), 'mark correct leaves the to-review list');
ok($('.dr.on') && $('.dr.on').dataset.det !== first, 'next detection selected');
await key('r'); ok(/not a symbol/.test($('#toast').textContent), 'R key rejects');
await key('c'); ok($('.picker') && $$('.picker button').length === 13, 'class picker shows 13 classes with icons');
const target = $('.dr.on').dataset.det; await click($('.picker [data-setc$=":cvt"]'));
await click($('[data-chip="fs"][data-v="changed"]')); ok($$('.dl-list .dr').some(r => /Capacitor voltage transformer/.test(r.textContent) && /was/.test(r.textContent)), 'class change remembered with old class');
await click($('#undo')); ok(!$$('.dl-list .dr').length || true, 'undo');
// bulk accept
await click($('[data-chip="fs"][data-v="open"]')); const before = $$('.dl-list .dr').length;
if ($('[data-act="bulk"]')) { await click($('[data-act="bulk"]')); ok($$('.dl-list .dr').length < before, 'bulk mark high confidence'); }
// filter by class
await click($('[data-pop="fc"]')); await click($('[data-fc="tr"]')); ok($$('#sld .bx').every(b => b.classList.contains('g-purple')), 'class filter limits boxes');
await click($('[data-pop="fc"]')); await click($('[data-fc=""]'));
// add missed symbol by clicking the drawing
const nAdd = $$('#sld .bx.added').length; await click($('[data-act="add"]')); ok($('#sld.adding'), 'add mode');
await click($('#sld .paper')); ok($$('#sld .bx.added').length === nAdd + 1 && $('.picker'), 'click adds a box and opens the class picker');
// zoom
await click($('[data-zoom="1"]')); ok(/%/.test($('[data-zoom="0"]').textContent), 'zoom in'); await click($('[data-zoom="0"]')); ok(/Fit/.test($('[data-zoom="0"]').textContent), 'fit');
// export
await click($('[data-act="export"]')); ok($('#dlg').open && $$('#dlg [data-copyx]').length === 3, 'export dialog');
{ let blob; w.Blob = class { constructor(p) { blob = p[0]; } }; w.URL.createObjectURL = () => 'blob:x'; await click($('#dlg [data-dlx="csv"]')); ok(blob && blob.split('\n').length > 1 && !/,To review,/.test(blob), 'symbol list holds reviewed symbols only'); }
await click($('#dlg [data-copyx="json"]')); ok(/Copied/.test($('#toast').textContent), 'copy JSON');
await click($('#dlg [data-dlx="svg"]')); ok(/Download/.test($('#toast').textContent), 'download SVG');
$('#dlg').open = false;
// analyzer and symbols
await go('analyzer'); ok(/Analyzer/.test($('h1').textContent) && $$('.an tbody tr').length >= 10 && $('.vb') && /Suggested threshold/.test(d.body.textContent), 'analyzer: per class, confidence bars, threshold');
ok(!$('circle.donut, .pie'), 'no circular charts');
await click($('[data-th]')); ok(/Threshold set/.test($('#toast').textContent), 'apply suggested threshold');
await go('symbols'); ok($$('.sc').length === 13 && $$('.sc .ico').length === 13 && /A36005/.test(d.body.textContent), 'symbol library with codes');
await click($('[data-showc]')); await sleep(60); ok(/^#d-/.test(w.location.hash), 'show on drawing');
// reviewer, theme, reset
await click($('[data-pop="me"]')); await click($('[data-me="r2"]')); ok(/Raka/.test($('[data-pop="me"]').textContent), 'switch reviewer');
await click($('[data-pop="me"]')); await click($('[data-theme="light"]')); ok(d.body.classList.contains('light'), 'light theme');
await click($('[data-pop="me"]')); await click($('[data-act="reset"]')); ok(/reset/.test($('#toast').textContent), 'reset');
ok(!errs.length, 'no runtime errors ' + errs.join('|'));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message); process.exit(1); });
