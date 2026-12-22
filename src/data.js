/* ---------- fictional data library: single-line diagrams of made-up substations, and what a symbol detector found on them ----------
   Every substation, feeder, person and number is invented. Seeded, so every load gives the same data. */
const TODAY = '2026-12-22';
const rnd = (() => { let a = 6061722; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();
const pick = a => a[Math.floor(rnd() * a.length)];
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const ORG = { n: 'Lintas Daya Grid', short: 'LDG' };
const MODEL = { n: 'sld-detect', v: '2.3', trained: '2026-10-14', classes: 13 };
const REVIEWERS = [{ id: 'r1', n: 'Nadia Kusuma', role: 'Protection engineer', c: '#2b7b77' }, { id: 'r2', n: 'Raka Aditya', role: 'Drafting lead', c: '#8441a5' }, { id: 'r3', n: 'Wulan Sari', role: 'Asset data analyst', c: '#0c5eb0' }];

/* Symbol classes. w/h = drawn size; g = colour group; code = part code in the equipment library. */
const CLS = {
  line: { n: 'Line entry', code: 'A36001', g: 'grey', w: 24, h: 30, d: 'Overhead or cable line coming into the substation.' },
  sa: { n: 'Surge arrester', code: 'A36002', g: 'orange', w: 26, h: 40, d: 'Sends lightning and switching surges to earth.' },
  es: { n: 'Earthing switch', code: 'A36003', g: 'orange', w: 30, h: 38, d: 'Connects a dead circuit to earth so people can work on it.' },
  ds: { n: 'Disconnector', code: 'A36004', g: 'blue', w: 22, h: 34, d: 'Opens a visible gap; only operated with no current flowing.' },
  cb: { n: 'Circuit breaker', code: 'A36005', g: 'red', w: 22, h: 22, d: 'Breaks load and fault current.' },
  gis: { n: 'GIS switchgear bay', code: 'A36006', g: 'red', w: 46, h: 96, d: 'Gas-insulated bay: breaker, disconnectors and CT in one enclosure.' },
  ct: { n: 'Current transformer', code: 'B37101', g: 'green', w: 22, h: 22, d: 'Scales line current down for meters and relays.' },
  vt: { n: 'Voltage transformer', code: 'B37102', g: 'green', w: 22, h: 34, d: 'Scales busbar voltage down for meters and relays.' },
  cvt: { n: 'Capacitor voltage transformer', code: 'B37103', g: 'green', w: 22, h: 46, d: 'Voltage transformer with a capacitor divider, used on high-voltage lines.' },
  tr: { n: 'Power transformer', code: 'B37110', g: 'purple', w: 40, h: 62, d: 'Steps voltage down from the high-voltage to the medium-voltage busbar.' },
  relay: { n: 'Protection relay', code: 'C38001', g: 'indigo', w: 30, h: 20, d: 'Trips the breaker when it sees a fault.' },
  bus: { n: 'Busbar', code: 'C38010', g: 'grey', w: 0, h: 8, d: 'Common bar that bays connect to.' },
  load: { n: 'Outgoing feeder', code: 'C38020', g: 'grey', w: 20, h: 30, d: 'Medium-voltage feeder leaving the substation.' },
};
/* Classes the model mixes up, both ways. */
const CONFUSE = { vt: 'cvt', cvt: 'vt', ds: 'es', es: 'ds', ct: 'relay', cb: 'ct', sa: 'es', load: 'line', line: 'load' };

const SUBS = [
  ['s1', 'GI Rawa Kencana', 150, 20, 2, 2, 6, false, false], ['s2', 'GI Tanjung Seruni', 150, 20, 3, 2, 8, false, true], ['s3', 'GI Bukit Lembayung', 150, 20, 2, 1, 4, true, false],
  ['s4', 'GI Muara Sendang', 70, 20, 2, 2, 5, false, false], ['s5', 'GI Padang Kemuning', 150, 20, 3, 3, 8, true, true], ['s6', 'GI Sungai Arum', 70, 20, 1, 1, 4, false, false],
  ['s7', 'GI Teluk Damar', 150, 20, 2, 2, 7, false, true], ['s8', 'GI Lembah Cempaka', 150, 20, 2, 2, 6, true, false],
];
const FEEDERS = ['Anggrek', 'Bakung', 'Cempedak', 'Duku', 'Enau', 'Flamboyan', 'Gaharu', 'Halia', 'Ilalang', 'Jati', 'Kenari', 'Lontar', 'Mahoni', 'Nangka', 'Pinang', 'Rambai', 'Salak', 'Tembesu', 'Waru', 'Ulin'];

/* Lay out one drawing: line bays on top, high-voltage busbar, transformer bays, medium-voltage busbar, feeders below.
   Returns symbols (the truth) and wires/labels to draw. Coordinates are drawing units. */
const layout = ([id, name, hv, mv, nL, nT, nF, gis, cvt]) => {
  const sy = [], wires = [], labels = [];
  const add = (c, cx, cy, extra) => { const k = CLS[c], s = { id: id + '-' + sy.length, c, cx, cy, w: extra?.w ?? k.w, h: k.h, ...extra }; sy.push(s); return s; };
  const v = (x, a, b) => wires.push([x, a, x, b]), hz = (y, a, b) => wires.push([a, y, b, y]);
  const lx = Array.from({ length: nL }, (_, i) => 90 + i * 150), tx = Array.from({ length: nT }, (_, i) => 90 + nL * 150 + i * 150);
  const hvA = 60, hvB = Math.max(...lx, ...tx) + 90, W = Math.max(760, hvB + 60, nF * 100 + 100);
  lx.forEach((x, i) => {
    labels.push([x, 16, `To ${pick(['Bayu', 'Karang', 'Seroja', 'Tirta', 'Gelam', 'Puri'])} ${hv} kV`, 'middle']);
    add('line', x, 52); v(x, 67, 380);
    if (cvt) { add('cvt', x + 40, 106, { tap: [x, 92] }); hz(92, x, x + 40); } else { add('sa', x + 40, 104, { tap: [x, 88] }); hz(88, x, x + 40); }
    add('es', x - 40, 150, { tap: [x, 134] }); hz(134, x - 40, x);
    if (gis) add('gis', x, 250); else { add('ds', x, 186); add('cb', x, 236); add('ct', x, 280); add('ds', x, 330); }
  });
  add('bus', (hvA + hvB) / 2, 390, { w: hvB - hvA }); labels.push([hvA, 412, `${hv} kV busbar`, 'start', 1]);
  add('vt', hvB - 30, 432, { tap: [hvB - 30, 394] }); v(hvB - 30, 394, 415);
  const mvY = 760;
  tx.forEach((x, i) => {
    v(x, 394, mvY - 4); add('ds', x, 430); add('cb', x, 478); add('ct', x, 520);
    add('tr', x, 590); labels.push([x + 28, 584, `TR${i + 1} ${pick([30, 60])} MVA`, 'start']); labels.push([x + 28, 600, `${hv}/${mv} kV`, 'start']);
    add('cb', x, 670); add('ct', x, 712);
  });
  const fx = Array.from({ length: nF }, (_, i) => 70 + i * ((W - 160) / Math.max(1, nF - 1)));
  add('bus', W / 2, mvY, { w: W - 80 }); labels.push([40, mvY + 22, `${mv} kV busbar`, 'start', 1]);
  add('vt', W - 70, mvY + 40, { tap: [W - 70, mvY + 4] }); v(W - 70, mvY + 4, mvY + 23);
  const names = FEEDERS.slice().sort(() => rnd() - .5);
  fx.forEach((x, i) => {
    v(x, mvY + 4, 980); add('cb', x, 810); add('ct', x, 856); add('relay', x + 42, 856, { tap: [x + 11, 856] });
    add('load', x, 960); labels.push([x, 1000, names[i], 'middle']);
  });
  return { id, name, hv, mv, W, H: 1020, sy, wires, labels, gis, cvt };
};

/* What the detector found: most symbols right, some wrong class, a few missed, plus false hits on text and doubles. */
const detect = d => {
  const det = [];
  d.sy.forEach(s => {
    const small = s.w < 24 && s.h < 24, r = rnd();
    if (r < (small ? .07 : .03)) return; // missed
    const wrong = CONFUSE[s.c] && r > (small ? .9 : .94);
    const conf = wrong ? .38 + rnd() * .4 : Math.min(.995, (small ? .6 : .72) + rnd() * .3);
    const j = () => ri(-3, 3), bw = s.c === 'bus' ? s.w : s.w + 6, bh = s.h + 6;
    det.push({ id: d.id + '-d' + det.length, c: wrong ? CONFUSE[s.c] : s.c, conf: +conf.toFixed(3), box: [s.cx - bw / 2 + j(), s.cy - bh / 2 + j(), s.cx + bw / 2 + j(), s.cy + bh / 2 + j()].map(Math.round), truth: s.id, ok: !wrong, true: s.c });
    if (s.c === 'tr' && rnd() < .35) det.push({ id: d.id + '-d' + det.length, c: 'vt', conf: +(.3 + rnd() * .25).toFixed(3), box: [s.cx - 14, s.cy - 30, s.cx + 14, s.cy + 4].map(Math.round), truth: null, dup: true });
  });
  d.labels.filter(() => rnd() < .25).slice(0, 3).forEach(l => det.push({ id: d.id + '-d' + det.length, c: pick(['relay', 'cb', 'load']), conf: +(.28 + rnd() * .35).toFixed(3), box: [Math.round(l[0] - (l[3] === 'middle' ? 22 : 0)), l[1] - 12, Math.round(l[0] + (l[3] === 'middle' ? 22 : 44)), l[1] + 4], truth: null, text: true }));
  return det.sort((a, b) => a.box[1] - b.box[1] || a.box[0] - b.box[0]);
};

const DRAWINGS = SUBS.map((s, i) => {
  const d = layout(s); d.det = detect(d);
  d.sheet = `LDG-SLD-${String(101 + i * 7)}`; d.rev = pick(['B', 'C', 'C', 'D']); d.drawn = `2026-${String(ri(3, 11)).padStart(2, '0')}-${String(ri(1, 28)).padStart(2, '0')}`;
  d.ran = `2026-12-${String(8 + i).padStart(2, '0')}`;
  return d;
});
/* Seed review decisions from the truth: the first three drawings fully reviewed, the fourth half way. */
DRAWINGS.forEach((d, i) => {
  const share = i < 3 ? 1 : i === 3 ? .5 : 0, by = REVIEWERS[i % 3].id;
  d.det.forEach((x, k) => {
    if (k >= d.det.length * share) { x.st = 'pending'; return; }
    x.by = by; x.at = `2026-12-${String(12 + i).padStart(2, '0')}`;
    if (x.truth && x.ok) x.st = 'accepted'; else if (x.truth) { x.st = 'changed'; x.was = x.c; x.c = x.true; } else x.st = 'rejected';
  });
  if (share === 1) d.sy.filter(s => !d.det.some(x => x.truth === s.id)).forEach(s => d.det.push({ id: d.id + '-m' + s.id.split('-')[1], c: s.c, conf: null, box: [s.cx - s.w / 2 - 3, s.cy - s.h / 2 - 3, s.cx + s.w / 2 + 3, s.cy + s.h / 2 + 3].map(Math.round), st: 'added', by, at: `2026-12-${String(12 + i).padStart(2, '0')}` }));
  d.det.forEach(x => { delete x.truth; delete x.ok; delete x.true; delete x.dup; delete x.text; }); // the app only sees what a reviewer sees
});
