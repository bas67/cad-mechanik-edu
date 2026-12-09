'use strict';
const tr25 = s => globalThis.CadLocale?.t(s) ?? s;
const $ = id => document.getElementById(id),
  cv = $('cad'),
  ctx = cv.getContext('2d'),
  wrap = $('canvasWrap'),
  TAU = Math.PI * 2,
  key = 'cad-mechanik-edu-v1';
const pt = (x, y) => ({
    x,
    y
  }),
  dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  clone = x => JSON.parse(JSON.stringify(x)),
  addp = (a, b) => pt(a.x + b.x, a.y + b.y),
  sub = (a, b) => pt(a.x - b.x, a.y - b.y),
  mul = (a, k) => pt(a.x * k, a.y * k),
  dot = (a, b) => a.x * b.x + a.y * b.y,
  cross = (a, b) => a.x * b.y - a.y * b.x,
  polar = (c, r, a) => addp(c, pt(r * Math.cos(a), r * Math.sin(a))),
  norm = a => (a % TAU + TAU) % TAU,
  sweep = (a, b) => norm(b - a) || TAU;
const G = globalThis.CadGeometry,
  snapModes = {
    END: true,
    MID: true,
    CEN: true,
    QUAD: true,
    INT: true
  };
let snapLabel = '',
  polygonSides = 6,
  lastPoint = pt(0, 0),
  commandPoint = pt(0, 0),
  pointUsed = false;
const base = () => ({
  version: 1,
  next: 1,
  active: '0',
  layers: [{
    id: '0',
    name: 'Kontur',
    color: '#e4edf7',
    visible: true
  }, {
    id: '1',
    name: 'Osie',
    color: '#65d5e5',
    visible: true
  }, {
    id: '2',
    name: 'Wymiary',
    color: '#ffce73',
    visible: true
  }],
  entities: []
});
let doc = base(),
  history = [],
  future = [],
  selected = new Set(),
  tool = 'select',
  points = [],
  hover = null,
  dragging = null,
  gripDrag28 = null,
  boxSel29 = null,
  overlay29 = null,
  area212 = null,
  clip210 = null,
  width = 1,
  height = 1,
  scale = 2,
  origin = pt(0, 0),
  centered = false,
  settings = {
    grid: true,
    snap: true,
    osnap: true,
    ortho: false
  };
const tools = [
  ['select', '↖ Wybierz', 'V',
    'Kliknij obiekt lub przeciągnij ramkę: w prawo – całe obiekty, w lewo – także przecinane. Shift dodaje.'],
  ['pan', '✥ Dłoń', 'H', 'Przeciągnij, aby przesunąć widok.'],
  ['line', '╱ Linia', 'L', 'Wskaż początek, potem koniec – albo wpisz długość i Enter (kierunek z myszy).'],
  ['poly', '⌁ Polilinia', 'P', 'Wskaż kolejne punkty; Zakończ lub Zamknij.'],
  ['rect', '□ Prostokąt', 'R', 'Wskaż dwa narożniki – albo po pierwszym wpisz szer.,wys. i Enter.'],
  ['circle', '○ Okrąg', 'C', 'Wskaż środek i punkt na obwodzie – albo wpisz promień i Enter.'],
  ['arc', '◔ Łuk', 'A', 'Wskaż środek, początek i kierunek końca łuku.'],
  ['polygon', '⬡ Wielokąt', 'G', 'Wskaż środek i wierzchołek.'],
  ['measure', '↗ Pomiar', 'M', 'Wskaż dwa punkty.'],
  ['dim', '↔ Wymiar', 'D', 'Wskaż dwa punkty i odsunięcie linii wymiarowej.'],
  ['dimaligned', '↔ Wymiar równoległy', 'J', 'Dwa punkty i położenie linii wymiarowej.'],
  ['dimhorizontal', '↔ Wymiar poziomy', '', 'Dwa punkty i położenie linii wymiarowej.'],
  ['dimvertical', '↕ Wymiar pionowy', '', 'Dwa punkty i położenie linii wymiarowej.'],
  ['dimcont', '⇥ Wymiar łańcuchowy', '', 'Wskazuj kolejne punkty – każdy wymiar zaczyna się tam, gdzie skończył się poprzedni. Esc kończy.'],
  ['dimrough', '√ Chropowatość', '', 'Kliknij punkt na powierzchni – wierzchołek znaku chropowatości. Parametry: wartość, kąt, rodzaj (M/N/B).'],
  ['dimgdt', '⌖ Ramka tolerancji', '', 'Kliknij lewy dolny róg ramki tolerancji geometrycznej. Parametry: symbol, wartość, bazy.'],
  ['dimdatum', '▲ Znak bazy', '', 'Kliknij punkt na powierzchni bazowej. Parametry: litera i kąt (90 = ramka nad powierzchnią).'],
  ['dimbase', '⇤ Wymiar od bazy', '', 'Wskazuj kolejne punkty – każdy wymiar mierzony jest od tej samej bazy, linie wymiarowe układają się piętrowo. Esc kończy.'],
  ['text', 'T Tekst', 'T', 'Wskaż punkt wstawienia (lewy dół napisu) i wpisz treść. Dwuklik na tekście – edycja.'],
  ['move', '✥ Przesuń', 'W', 'Zaznacz obiekty, potem wskaż punkt bazowy i punkt docelowy.'],
  ['copy', '⧉ Kopiuj', 'K', 'Zaznacz obiekty, wskaż punkt bazowy i kolejne miejsca kopii; Esc kończy.'],
  ['rotate', '↻ Obróć', 'O', 'Zaznacz obiekty, wskaż środek obrotu, punkt odniesienia i nowy kierunek.'],
  ['mirror', '⇋ Lustro', '', 'Zaznacz obiekty i wskaż dwa punkty osi symetrii (powstaje odbita kopia).'],
  ['area', '⬚ Pole i obwód', '', 'Kliknij wewnątrz zamkniętego konturu – program poda pole (bez otworów), obwód i środek ciężkości.'],
  ['hatchpick', '▨ Kreskuj obszar', '', 'Kliknij wewnątrz zamkniętego konturu. Odstęp i kąt kreskowania ustawisz w USTAWIENIACH.'],
  ['paste', '📋 Wklej', '', 'Wskaż miejsce wstawienia – kopia przyklei się lewym dolnym rogiem do kursora. Esc anuluje.']
];
const editTools28 = ['move', 'copy', 'rotate', 'mirror'];
const lang27 = globalThis.CadLocale?.lang || 'pl';

function plCount(n, forms) {
  n = Math.abs(n);
  if (n === 1) return forms[0];
  let d = n % 10,
    h = n % 100;
  return d >= 2 && d <= 4 && (h < 12 || h > 14) ? forms[1] : forms[2];
}

function objectsText(n) {
  if (lang27 === 'en') return n + (n === 1 ? ' object' : ' objects');
  if (lang27 === 'de') return n + (n === 1 ? ' Objekt' : ' Objekte');
  return n + ' ' + plCount(n, ['obiekt', 'obiekty', 'obiektów']);
}

function createdText(n) {
  if (lang27 === 'en') return 'Created ' + objectsText(n) + '.';
  if (lang27 === 'de') return objectsText(n) + ' erstellt.';
  return 'Utworzono ' + objectsText(n) + '.';
}
let logCount27 = 0;

function log(s) {
  logCount27++;
  let e = document.createElement('div');
  e.textContent = tr25(s);
  $('log').append(e);
  while ($('log').children.length > 80) $('log').firstChild.remove();
  $('log').scrollTop = $('log').scrollHeight;
}

function saveLocal() {
  try {
    localStorage.setItem(key, JSON.stringify(doc));
  } catch (e) {
    log('Zapis lokalny niedostępny: ' + e.message);
  }
}

function checkpoint() {
  history.push(clone(doc));
  if (history.length > 80) history.shift();
  future = [];
}

function changed() {
  area212 = null;
  saveLocal();
  refresh();
}

function undo() {
  if (!history.length) return;
  future.push(clone(doc));
  doc = history.pop();
  selected.clear();
  changed();
  log('Cofnięto.');
}

function redo() {
  if (!future.length) return;
  history.push(clone(doc));
  doc = future.pop();
  selected.clear();
  changed();
  log('Ponowiono.');
}
const layer = e => doc.layers.find(l => l.id === e.layer),
  visible = e => layer(e)?.visible !== false,
  locked212 = e => layer(e)?.locked === true,
  selectable = e => visible(e) && !locked212(e);

function make(type, data) {
  if (!doc.layers.find(l => l.id === doc.active)?.visible) throw Error('Aktywna warstwa jest ukryta.');
  if (doc.layers.find(l => l.id === doc.active)?.locked) throw Error('Aktywna warstwa jest zablokowana.');
  let next = clone(doc),
    e = {
      id: next.next++,
      type,
      layer: doc.active,
      ...data
    };
  next.entities.push(e);
  commit(next, []);
  log(type.toUpperCase() + ' #' + e.id);
}

function remove() {
  if (!selected.size) return;
  let next = clone(doc);
  next.entities = next.entities.filter(e => !selected.has(e.id));
  commit(next, []);
  log('Usunięto zaznaczenie.');
}

const SYMTOOLS213 = {
  dimrough: ['ROUGH', 'Chropowatość: wartość [kąt] [M – z usuwaniem materiału | N – bez usuwania | B – podstawowy]'],
  dimgdt: ['GDT', 'Tolerancja: symbol (PROST, PLASK, OKR, WALC, ROWN, PROSTOP, NACH, POZ, WSPOL, SYM, BIC), wartość, bazy'],
  dimdatum: ['DATUM', 'Znak bazy: litera [kąt]']
};
let symArgs213 = {
  dimrough: 'Ra 3.2 0 M',
  dimgdt: 'PROSTOP 0.05 A',
  dimdatum: 'A 90'
};

function setTool(t) {
  if (t !== 'area') area212 = null;
  if (SYMTOOLS213[t]) {
    let [cmd, q] = SYMTOOLS213[t];
    askValue(q, symArgs213[t], v => {
      symArgs213[t] = v.trim() || symArgs213[t];
      activateTool(t);
      log(tr25('Parametry') + ' ' + cmd + ': ' + symArgs213[t]);
    });
    return;
  }
  if (t === 'polygon') {
    askValue('Liczba boków (3–128)', String(polygonSides), v => {
      let n = Number(v);
      if (!Number.isInteger(n) || n < 3 || n > 128) {
        log('Nieprawidłowa liczba boków.');
        return;
      }
      polygonSides = n;
      activateTool(t);
    });
    return;
  }
  activateTool(t);
}

function activateTool(t) {
  tool = t;
  $('finish').hidden = t !== 'poly';
  $('closePath').hidden = t !== 'poly';
  points = [];
  hover = null;
  gripDrag28 = null;
  boxSel29 = null;
  if (t === 'paste' && !clip210) {
    log('Schowek jest pusty – najpierw skopiuj obiekty (Ctrl+C).');
    t = tool = 'select';
  }
  $('toolTitle').textContent = tr25(tools.find(x => x[0] === t)[1]);
  $('hint').textContent = tr25(tools.find(x => x[0] === t)[3]);
  document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('active', b.dataset.tool === t));
  cv.style.cursor = t === 'pan' ? 'grab' : t === 'select' ? 'default' : 'crosshair';
  draw();
}
for (const [id, title, shortcut] of tools) {
  let b = document.createElement('button');
  b.dataset.tool = id;
  b.textContent = tr25(title) + (shortcut ? ' (' + shortcut + ')' : '');
  b.onclick = () => setTool(id);
  $('tools').append(b);
}

function screen(p) {
  return pt(origin.x + p.x * scale, origin.y - p.y * scale)
}

function world(p) {
  return pt((p.x - origin.x) / scale, (origin.y - p.y) / scale)
}

function resize() {
  let r = wrap.getBoundingClientRect(),
    dpr = devicePixelRatio || 1;
  let old = pt(width / 2, height / 2);
  width = Math.max(1, r.width);
  height = Math.max(1, r.height);
  cv.width = Math.round(width * dpr);
  cv.height = Math.round(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (!centered) {
    origin = pt(width * .38, height * .65);
    centered = true;
  } else origin = addp(origin, sub(pt(width / 2, height / 2), old));
  draw();
}
new ResizeObserver(resize).observe(wrap);

function gridStep() {
  let v = Number($('step').value);
  return Number.isFinite(v) && v >= .1 && v <= 1000 ? v : 5;
}

function corners(e) {
  return [e.a, pt(e.b.x, e.a.y), e.b, pt(e.a.x, e.b.y)]
}

function dimGeom(e) {
  let v = sub(e.b, e.a),
    len = dist(e.a, e.b),
    u = mul(v, 1 / (len || 1)),
    n = pt(-u.y, u.x),
    a = addp(e.a, mul(n, e.offset)),
    b = addp(e.b, mul(n, e.offset)),
    mid = mul(addp(a, b), .5);
  return {
    a,
    b,
    mid,
    u,
    n,
    len
  };
}

function anchors(e) {
  switch (e.type) {
    case 'line':
      return [e.a, e.b, mul(addp(e.a, e.b), .5)];
    case 'rect':
      return corners(e);
    case 'circle':
      return [e.c, ...[0, Math.PI / 2, Math.PI, 3 * Math.PI / 2].map(a => polar(e.c, e.r, a))];
    case 'arc':
      return [e.c, polar(e.c, e.r, e.start), polar(e.c, e.r, e.end)];
    case 'dim':
      return [e.a, e.b];
    case 'tdim':
      return [e.a, e.b, e.c];
    case 'text':
      return [e.a];
  }
}

function snap(p, exclude) {
  let best = settings.osnap ? G.snap(p, doc.entities.filter(e => visible(e) && e.id !== exclude), 10 / scale,
    snapModes) : null;
  let q = best ? best.point : settings.snap ? pt(Math.round(p.x / gridStep()) * gridStep(), Math.round(p.y /
  gridStep()) * gridStep()) : p;
  snapLabel = best ? best.kind : settings.snap ? 'GRID' : '';
  if (settings.ortho && points.length && ['line', 'poly', 'move', 'copy', 'mirror'].includes(tool) && !gripDrag28) {
    let a = points[points.length - 1];
    let next = Math.abs(q.x - a.x) > Math.abs(q.y - a.y) ? pt(q.x, a.y) : pt(a.x, q.y);
    if (dist(next, q) > 1e-8) snapLabel = 'ORTHO';
    q = next;
  }
  return q;
}

function seg(a, b) {
  a = screen(a);
  b = screen(b);
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
}
const defaultDimStyle = () => ({
  precision: 2,
  height: 3,
  arrow: 2.5,
  gap: 1
});

function dimStyle() {
  return clone(doc.dimStyle || defaultDimStyle());
}

function tdimData(mode, a, b, c, extra = {}) {
  return {
    mode,
    a,
    b,
    c,
    axis: mode === 'vertical' ? Math.PI / 2 : mode === 'horizontal' ? 0 : Math.atan2(b.y - a.y, b.x - a.x),
    style: dimStyle(),
    ...extra
  };
}

function dimText(e, value) {
  let f = n => n.toFixed(e.style.precision),
    prefix = {
      radius: 'R',
      diameter: 'Ø',
      hole: 'Ø',
      thread: 'M'
    } [e.mode] || '',
    txt = prefix + f(value) + (e.mode === 'angle' ? '°' : '');
  if (e.mode === 'hole') txt = (e.qty > 1 ? e.qty + ' × ' : '') + txt + ' THRU';
  if (e.mode === 'thread') txt += ' × ' + Number(e.pitch.toFixed(4));
  if (e.fit) txt += ' ' + e.fit;
  if (e.tol) {
    let {
      plus,
      minus
    } = e.tol, fmt = n => (n < 0 ? '-' : '+') + Math.abs(n).toFixed(Math.max(3, e.style.precision));
    txt += Math.abs(plus + minus) < 1e-10 ? ' ±' + Math.abs(plus).toFixed(Math.max(3, e.style.precision)) : ' ' + fmt(
      plus) + '/' + fmt(minus);
  }
  return txt;
}

function technicalGeom(e) {
  let {
    a,
    b,
    c,
    mode,
    style
  } = e, {
    height: h,
    arrow: ar,
    gap
  } = style, lines = [], label, value, add = (x, y) => {
    if (dist(x, y) > 1e-9) lines.push([x, y]);
  }, arrow = (tip, inside) => {
    let v = sub(inside, tip),
      l = dist(tip, inside);
    if (l < 1e-9) return;
    let u = mul(v, 1 / l),
      n = pt(-u.y, u.x),
      q = addp(tip, mul(u, Math.min(ar, l * .45)));
    add(tip, addp(q, mul(n, Math.min(ar, l * .45) * .38)));
    add(tip, addp(q, mul(n, -Math.min(ar, l * .45) * .38)));
  };
  if (['aligned', 'horizontal', 'vertical'].includes(mode)) {
    let u = pt(Math.cos(e.axis), Math.sin(e.axis)),
      n = pt(-u.y, u.x),
      v = dot(sub(b, a), u),
      d = dot(sub(c, a), n),
      x = addp(a, mul(n, d)),
      y = addp(x, mul(u, v));
    value = Math.abs(v);
    for (let [p, q] of [
        [a, x],
        [b, y]
      ]) {
      let w = sub(q, p),
        l = dist(p, q);
      if (l > 1e-9) {
        let k = mul(w, 1 / l);
        add(addp(p, mul(k, Math.min(gap, l * .5))), addp(q, mul(k, gap)));
      }
    }
    add(x, y);
    arrow(x, y);
    arrow(y, x);
    label = addp(mul(addp(x, y), .5), mul(n, (d < 0 ? -1 : 1) * (h * .7 + gap)));
  } else if (mode === 'angle') {
    let s = Math.atan2(b.y - a.y, b.x - a.x),
      z = Math.atan2(c.y - a.y, c.x - a.x),
      delta = norm(z - s);
    if (delta > Math.PI) {
      s = z;
      delta = TAU - delta;
    }
    value = delta * 180 / Math.PI;
    let r = e.offset,
      x = polar(a, r, s),
      y = polar(a, r, s + delta);
    add(a, x);
    add(a, y);
    let steps = Math.max(2, Math.ceil(delta / (Math.PI / 36)));
    for (let i = 0; i < steps; i++) add(polar(a, r, s + delta * i / steps), polar(a, r, s + delta * (i + 1) / steps));
    arrow(x, polar(a, r, s + Math.min(delta / 2, ar / r * 2)));
    arrow(y, polar(a, r, s + delta - Math.min(delta / 2, ar / r * 2)));
    label = polar(a, r + h + gap, s + delta / 2);
  } else {
    let r = dist(a, b),
      u = mul(sub(b, a), 1 / r),
      n = pt(-u.y, u.x);
    value = mode === 'radius' ? r : 2 * r;
    let start = mode === 'diameter' ? sub(a, mul(u, r)) : a;
    add(start, b);
    if (mode === 'diameter') arrow(start, b);
    arrow(b, start);
    add(b, c);
    label = addp(c, mul(n, h * .7 + gap));
  }
  return {
    lines,
    label,
    value,
    text: dimText(e, value),
    height: h
  };
}

function validateTechnical(e, n, p, fail) {
  if (!['aligned', 'horizontal', 'vertical', 'radius', 'diameter', 'angle', 'hole', 'thread'].includes(e.mode) || !p(e
      .a) || !p(e.b) || !p(e.c) || dist(e.a, e.b) < 1e-8 || !n(e.axis)) fail();
  let st = e.style;
  if (!validDimStyle(st)) fail();
  if (e.mode === 'angle' && (!n(e.offset) || e.offset <= 0 || dist(e.a, e.c) < 1e-8)) fail();
  if (e.mode === 'hole' && (!Number.isInteger(e.qty) || e.qty < 1 || e.qty > 1000)) fail();
  if (e.mode === 'thread' && (!n(e.pitch) || e.pitch <= 0 || e.pitch >= 2 * dist(e.a, e.b))) fail();
  if (e.fit !== undefined && (typeof e.fit !== 'string' || !/^([A-Za-z]{1,2}\d{1,2})(\/[A-Za-z]{1,2}\d{1,2})?$/.test(e
      .fit))) fail();
  if (e.tol !== undefined && (!e.tol || !n(e.tol.plus) || !n(e.tol.minus) || e.tol.plus < e.tol.minus)) fail();
  let g = technicalGeom(e);
  if (!Number.isFinite(g.value) || g.value < 1e-8 || g.lines.some(l => l.some(q => !p(q))) || !p(g.label)) fail();
}

function validDimStyle(st) {
  return !!st && Number.isInteger(st.precision) && st.precision >= 0 && st.precision <= 4 && ['height', 'arrow', 'gap']
    .every(k => typeof st[k] === 'number' && Number.isFinite(st[k]) && st[k] >= .1 && st[k] <= 100);
}

function technicalDraw(e) {
  let g = technicalGeom(e);
  ctx.beginPath();
  for (let [a, b] of g.lines) seg(a, b);
  ctx.stroke();
  let q = screen(g.label);
  ctx.font = `${Math.max(1,g.height*scale)}px system-ui`;
  ctx.textAlign = 'center';
  ctx.fillText(g.text, q.x, q.y);
}

function dimDraw(e) {
  let g = dimGeom(e);
  ctx.beginPath();
  seg(e.a, g.a);
  seg(e.b, g.b);
  seg(g.a, g.b);
  let s = 7 / scale;
  for (let [p, sign] of [
      [g.a, 1],
      [g.b, -1]
    ]) {
    let q = addp(p, mul(g.u, s * sign));
    seg(p, addp(q, mul(g.n, s * .4)));
    seg(p, addp(q, mul(g.n, -s * .4)));
  }
  ctx.stroke();
  let m = screen(g.mid);
  ctx.font = '12px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(g.len.toFixed(2) + ' mm', m.x, m.y - 6);
}

function render(e, color, preview = false) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = selected.has(e.id) ? 2.5 : e.layer === 'hatch15' ? .7 : 1.35;
  ctx.setLineDash(preview ? [5, 4] : layer(e)?.id === '1' ? [10, 4, 2, 4] : e.layer === 'hidden15' ? [6, 4] : []);
  ctx.beginPath();
  if (e.type === 'line') seg(e.a, e.b);
  if (e.type === 'rect') {
    let c = corners(e);
    for (let i = 0; i < 4; i++) seg(c[i], c[(i + 1) % 4]);
  }
  if (e.type === 'circle' || e.type === 'arc') {
    let c = screen(e.c);
    if (e.type === 'circle') ctx.arc(c.x, c.y, e.r * scale, 0, TAU);
    else ctx.arc(c.x, c.y, e.r * scale, -e.start, -(e.start + sweep(e.start, e.end)), true);
  }
  if (e.type === 'dim') {
    dimDraw(e);
  } else if (e.type === 'tdim') {
    technicalDraw(e);
  } else if (e.type === 'text') {
    textDraw28(e);
  } else ctx.stroke();
  ctx.setLineDash([]);
  if (selected.has(e.id) && !preview && tool === 'select') {
    ctx.save();
    ctx.lineWidth = 1;
    for (let g of grips28(e)) {
      let s = screen(g.p),
        hot = gripDrag28?.id === e.id && gripDrag28.index === g.index;
      ctx.fillStyle = hot ? '#ff7a59' : '#2f80ff';
      ctx.strokeStyle = '#e8f4ff';
      ctx.fillRect(s.x - 4, s.y - 4, 8, 8);
      ctx.strokeRect(s.x - 4, s.y - 4, 8, 8);
    }
    ctx.restore();
  }
}

function textFont28(px) {
  return `${Math.max(1, px)}px "DejaVu Sans", Arial, system-ui, sans-serif`;
}

function textWidth28(e) {
  let w = NaN;
  ctx.save();
  try {
    ctx.font = textFont28(100);
    w = ctx.measureText(e.text).width / 100 * e.h;
  } catch {} finally {
    ctx.restore();
  }
  return Number.isFinite(w) && w > 0 ? w : e.text.length * e.h * .6;
}

function textBox28(e) {
  let w = textWidth28(e),
    u = pt(Math.cos(e.angle), Math.sin(e.angle)),
    n = pt(-u.y, u.x),
    at = (x, y) => addp(e.a, addp(mul(u, x), mul(n, y)));
  return [at(0, -.25 * e.h), at(w, -.25 * e.h), at(w, e.h), at(0, e.h)];
}

function textDraw28(e) {
  let q = screen(e.a);
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.rotate(-e.angle);
  ctx.font = textFont28(e.h * scale);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (e.h * scale >= 2) ctx.fillText(e.text, 0, 0);
  else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(textWidth28(e) * scale, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// 2.8: grips – editable points of a selected object; apply(entity, point) returns the changed copy.
function grips28(e) {
  let out = [],
    add = (p, apply) => out.push({
      p,
      apply,
      index: out.length
    }),
    move = p0 => (o, q) => mapped(o, x => addp(x, sub(q, p0)))[0];
  if (e.type === 'line') {
    add(e.a, (o, q) => ({ ...o, a: q }));
    add(e.b, (o, q) => ({ ...o, b: q }));
    add(mul(addp(e.a, e.b), .5), move(mul(addp(e.a, e.b), .5)));
  } else if (e.type === 'rect') {
    add(e.a, (o, q) => ({ ...o, a: q }));
    add(pt(e.b.x, e.a.y), (o, q) => ({ ...o, a: pt(o.a.x, q.y), b: pt(q.x, o.b.y) }));
    add(e.b, (o, q) => ({ ...o, b: q }));
    add(pt(e.a.x, e.b.y), (o, q) => ({ ...o, a: pt(q.x, o.a.y), b: pt(o.b.x, q.y) }));
    add(mul(addp(e.a, e.b), .5), move(mul(addp(e.a, e.b), .5)));
  } else if (e.type === 'circle') {
    add(e.c, move(e.c));
    for (let a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) add(polar(e.c, e.r, a), (o, q) => ({ ...o, r: dist(o.c, q) }));
  } else if (e.type === 'arc') {
    add(e.c, move(e.c));
    add(polar(e.c, e.r, e.start), (o, q) => ({ ...o, start: norm(Math.atan2(q.y - o.c.y, q.x - o.c.x)) }));
    add(polar(e.c, e.r, e.end), (o, q) => ({ ...o, end: norm(Math.atan2(q.y - o.c.y, q.x - o.c.x)) }));
    add(polar(e.c, e.r, e.start + sweep(e.start, e.end) / 2), (o, q) => ({ ...o, r: dist(o.c, q) }));
  } else if (e.type === 'dim') {
    add(e.a, (o, q) => ({ ...o, a: q }));
    add(e.b, (o, q) => ({ ...o, b: q }));
    add(dimGeom(e).mid, (o, q) => ({ ...o, offset: cross(sub(o.b, o.a), sub(q, o.a)) / (dist(o.a, o.b) || 1) }));
  } else if (e.type === 'tdim') {
    for (let k of ['a', 'b', 'c']) add(e[k], (o, q) => {
      let r = { ...o, [k]: q };
      if (['aligned'].includes(r.mode) && k !== 'c') r.axis = Math.atan2(r.b.y - r.a.y, r.b.x - r.a.x);
      return r;
    });
  } else if (e.type === 'text') add(e.a, (o, q) => ({ ...o, a: q }));
  return out;
}

function gripAt28(sp) {
  if (tool !== 'select') return null;
  for (let e of doc.entities.filter(x => selected.has(x.id) && visible(x)).reverse())
    for (let g of grips28(e)) {
      let s = screen(g.p);
      if (Math.abs(s.x - sp.x) <= 6 && Math.abs(s.y - sp.y) <= 6) return { id: e.id, index: g.index, from: g.p };
    }
  return null;
}

function gripResult28(drag, q) {
  let e = doc.entities.find(x => x.id === drag.id);
  if (!e) return null;
  let g = grips28(e)[drag.index];
  return g ? g.apply(clone(e), q) : null;
}

function editPreview28() {
  if (!hover || !points.length || !editTools28.includes(tool)) return [];
  let items = doc.entities.filter(e => selected.has(e.id) && visible(e)),
    [a, b] = points;
  try {
    if (tool === 'move' || tool === 'copy') return items.flatMap(e => mapped(e, p => addp(p, sub(hover, a))));
    if (tool === 'mirror') return dist(a, hover) > 1e-9 ? mirrorParts28(items, a, hover) : [];
    if (tool === 'rotate' && b) return items.flatMap(e => rotated(e, a, rotateAngle28(a, b, hover)));
  } catch {}
  return [];
}

function rotateAngle28(c, ref, q) {
  let deg = (Math.atan2(q.y - c.y, q.x - c.x) - Math.atan2(ref.y - c.y, ref.x - c.x)) * 180 / Math.PI;
  if (settings.ortho) deg = Math.round(deg / 15) * 15;
  deg = ((deg % 360) + 540) % 360 - 180;
  return Math.abs(deg) < 1e-9 ? 0 : deg;
}

function validText28(t) {
  return typeof t === 'string' && t.length >= 1 && t.length <= 500 && t.trim() === t && !/[\u0000-\u001f\u007f]/.test(t);
}

function cleanText28(t) {
  t = String(t ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  if (!t) throw Error('Treść tekstu nie może być pusta.');
  if (t.length > 500) throw Error('Tekst może mieć najwyżej 500 znaków.');
  return t;
}

function textHeight28() {
  let v = Number($('textHeight')?.value);
  return Number.isFinite(v) && v >= .1 && v <= 1000 ? v : 3.5;
}

function askText28(at) {
  askValue('Treść tekstu', '', v => {
    try {
      make('text', {
        a: at,
        h: textHeight28(),
        angle: 0,
        text: cleanText28(v)
      });
    } catch (e) {
      log(e.message);
    }
  });
}

function editText28(id) {
  let e = doc.entities.find(x => x.id === id && x.type === 'text');
  if (!e) throw Error('Podaj ID tekstu.');
  askValue('Nowa treść tekstu', e.text, v => command('TEXTEDIT ' + id + ' ' + v));
}

function editPoint28() {
  let [a, b, c] = points;
  if (!selected.size) {
    points = [];
    log('Najpierw zaznacz obiekt.');
    draw();
    return false;
  }
  if (tool === 'move' && b) {
    transform('MOVE', sub(b, a));
    points = [];
    log(tr25('Przesunięto:') + ' ' + objectsText(selected.size));
  } else if (tool === 'copy' && b) {
    let keep = new Set(selected);
    transform('COPY', sub(b, a));
    log(tr25('Skopiowano:') + ' ' + objectsText(keep.size));
    selected = keep;
    points = [a];
    refresh();
  } else if (tool === 'mirror' && b) {
    if (dist(a, b) < 1e-9) throw Error('Oś symetrii wymaga dwóch różnych punktów.');
    batch(mirrorParts28(selection(), a, b));
    points = [];
  } else if (tool === 'rotate' && c) {
    if (dist(a, b) < 1e-9 || dist(a, c) < 1e-9) throw Error('Punkty muszą być różne od środka obrotu.');
    let deg = rotateAngle28(a, b, c);
    transform('ROTATE', deg, a);
    log(tr25('Obrócono:') + ' ' + objectsText(selected.size) + ' · ' + deg.toFixed(1) + '°');
    points = [];
  }
  draw();
  return true;
}

function textCommand28(cmd, a) {
  if (cmd === 'TEXT') {
    if (a.length < 3) throw Error(syntax.TEXT);
    let at = parsePoint(a[0]),
      h = number(a[1]),
      angle = 0,
      rest = a.slice(2);
    if (h <= 0 || h > 1000) throw Error('Wysokość tekstu: 0–1000 mm.');
    if (/^<-?\d/.test(rest[0] || '')) {
      angle = number(rest[0].slice(1)) * Math.PI / 180;
      rest = rest.slice(1);
    }
    make('text', {
      a: at,
      h,
      angle: norm(angle),
      text: cleanText28(rest.join(' '))
    });
    return true;
  }
  if (cmd === 'TEXTEDIT') {
    if (a.length < 2) throw Error(syntax.TEXTEDIT);
    let id = number(a[0]),
      txt = cleanText28(a.slice(1).join(' ')),
      next = clone(doc),
      e = next.entities.find(x => x.id === id && x.type === 'text');
    if (!e) throw Error('Podaj ID tekstu.');
    e.text = txt;
    commit(next, [id]);
    log(tr25('Zmieniono tekst') + ' #' + id);
    return true;
  }
  if (cmd === 'TEXTH') {
    count(a, 1);
    let h = number(a[0]);
    if (h < .1 || h > 1000) throw Error('Wysokość tekstu: 0,1–1000 mm.');
    let items = doc.entities.filter(e => selected.has(e.id) && e.type === 'text' && visible(e));
    if (items.length) {
      let next = clone(doc),
        ids = new Set(items.map(e => e.id));
      for (let e of next.entities)
        if (ids.has(e.id)) e.h = h;
      commit(next, [...ids]);
      log(tr25('Zmieniono wysokość tekstu:') + ' ' + objectsText(items.length));
    } else {
      $('textHeight').value = String(h);
      log(tr25('Domyślna wysokość tekstu:') + ' ' + h + ' mm');
    }
    return true;
  }
  return false;
}

function mirrorParts28(items, x, y) {
  let axis = Math.atan2(y.y - x.y, y.x - x.x);
  return items.flatMap(e => G.mirror(e, x, y).map(o => {
    if (o.type === 'tdim') o.axis = norm(2 * axis - o.axis);
    return o;
  }));
}

function preview() {
  if (hover && (tool === 'dimcont' || tool === 'dimbase')) try {
    return {
      type: 'tdim',
      ...chainData212(tool.slice(3), hover)
    };
  } catch {
    return null;
  }
  if (!hover || !points.length) return null;
  let a = points[0],
    b = hover;
  switch (tool) {
    case 'measure':
    case 'line':
      return {
        type: 'line', a, b
      };
    case 'rect':
      return {
        type: 'rect', a, b
      };
    case 'circle':
      return {
        type: 'circle', c: a, r: dist(a, b)
      };
    case 'arc':
      if (points.length === 1) return {
        type: 'circle',
        c: a,
        r: dist(a, b)
      };
      return {
        type: 'arc', c: a, r: dist(a, points[1]), start: Math.atan2(points[1].y - a.y, points[1].x - a.x), end: Math
          .atan2(b.y - a.y, b.x - a.x)
      };
    case 'dimaligned':
    case 'dimhorizontal':
    case 'dimvertical':
      if (points.length === 1) return {
        type: 'line',
        a,
        b
      };
      {
        let e = {
          type: 'tdim',
          ...tdimData(tool.slice(3), a, points[1], b)
        };
        try {
          if (technicalGeom(e).value > 1e-8) return e;
        } catch {}
        return null;
      }
    case 'dim':
      if (points.length === 1) return {
        type: 'line',
        a,
        b
      };
      let v = sub(points[1], a);
      return {
        type: 'dim', a, b: points[1], offset: cross(v, sub(b, a)) / (dist(a, points[1]) || 1)
      };
  }
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  if (settings.grid) {
    let s = gridStep() * scale;
    while (s < 12) s *= 5;
    while (s > 250) s /= 5;
    ctx.strokeStyle = '#1a2a3c';
    ctx.beginPath();
    for (let x = ((origin.x % s) + s) % s; x < width; x += s) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let y = ((origin.y % s) + s) % s; y < height; y += s) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.strokeStyle = '#6b4049';
  ctx.moveTo(0, origin.y);
  ctx.lineTo(width, origin.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.strokeStyle = '#355b61';
  ctx.moveTo(origin.x, 0);
  ctx.lineTo(origin.x, height);
  ctx.stroke();
  ctx.fillStyle = '#849ab0';
  ctx.font = '11px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('0', origin.x + 5, origin.y + 14);
  ctx.fillText('X', width - 18, origin.y - 6);
  ctx.fillText('Y', origin.x + 6, 17);
  for (let e of doc.entities.filter(visible)) render(e, selected.has(e.id) ? '#69e5ff' : layer(e)?.color || '#fff');
  let p = preview();
  if (p) render(p, '#ffce73', true);
  for (let ghost of editPreview28()) render(ghost, '#ffce73', true);
  if (tool === 'paste' && clip210 && hover)
    for (let e of clip210.entities)
      for (let g of mapped(e, q => addp(q, sub(hover, clip210.base)))) render(g, '#ffce73', true);
  if (overlay29 && !overlay29.hidden) drawOverlay29();
  if (area212) drawArea212();
  if (editTools28.includes(tool) && points.length && hover) {
    ctx.save();
    ctx.strokeStyle = '#ffce73';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    if (tool === 'rotate') {
      seg(points[0], points[1] || hover);
      if (points[1]) seg(points[0], hover);
    } else seg(points[0], hover);
    ctx.stroke();
    ctx.restore();
    if (tool === 'rotate' && points[1]) {
      let q = screen(hover);
      ctx.fillStyle = '#ffce73';
      ctx.font = '12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(rotateAngle28(points[0], points[1], hover).toFixed(1) + '°', q.x + 14, q.y + 18);
    }
  }
  if (gripDrag28?.preview) render(gripDrag28.preview, '#ffce73', true);
  if (boxSel29 && Math.hypot(boxSel29.b.x - boxSel29.a.x, boxSel29.b.y - boxSel29.a.y) >= 4) {
    let {
      a,
      b
    } = boxSel29, crossing = b.x < a.x;
    ctx.save();
    ctx.fillStyle = crossing ? 'rgba(80,200,120,.12)' : 'rgba(70,140,255,.14)';
    ctx.strokeStyle = crossing ? '#5fd38a' : '#5aa2ff';
    ctx.setLineDash(crossing ? [6, 4] : []);
    ctx.lineWidth = 1;
    ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    ctx.strokeRect(Math.min(a.x, b.x) + .5, Math.min(a.y, b.y) + .5, Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    ctx.restore();
  }
  if (tool === 'poly' && points.length) {
    let chain = hover ? [...points, hover] : points;
    for (let i = 1; i < chain.length; i++) render({
      type: 'line',
      a: chain[i - 1],
      b: chain[i]
    }, '#ffce73', true);
  }
  if (tool === 'polygon' && points.length && hover && dist(points[0], hover) > 1e-6) {
    for (let e of G.path(G.polygon(points[0], dist(points[0], hover), polygonSides, Math.atan2(hover.y - points[0].y,
        hover.x - points[0].x)), true)) render(e, '#ffce73', true);
  }
  if (hover && tool !== 'select' && tool !== 'pan') {
    let q = screen(hover);
    ctx.strokeStyle = '#65d5e5';
    ctx.beginPath();
    ctx.moveTo(q.x - 12, q.y);
    ctx.lineTo(q.x + 12, q.y);
    ctx.moveTo(q.x, q.y - 12);
    ctx.lineTo(q.x, q.y + 12);
    ctx.stroke();
    if (snapLabel) {
      ctx.fillStyle = '#ffce73';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(snapLabel, q.x + 13, q.y - 10);
    }
    let live = liveValue29();
    if (live && $('dynInput').hidden) {
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      let w = ctx.measureText?.(live)?.width || live.length * 7;
      ctx.fillStyle = 'rgba(12,22,34,.85)';
      ctx.fillRect(q.x + 12, q.y + 8, w + 8, 17);
      ctx.fillStyle = '#9fe8ff';
      ctx.fillText(live, q.x + 16, q.y + 20);
    }
  }
  $('zoomStatus').textContent = scale.toFixed(2) + ' px/mm';
}

function lineDistance(p, a, b) {
  let v = sub(b, a),
    t = Math.max(0, Math.min(1, dot(sub(p, a), v) / (dot(v, v) || 1)));
  return dist(p, addp(a, mul(v, t)));
}

function hit(p, e) {
  if (e.type === 'line') return lineDistance(p, e.a, e.b);
  if (e.type === 'rect') {
    let c = corners(e);
    return Math.min(...c.map((a, i) => lineDistance(p, a, c[(i + 1) % 4])));
  }
  if (e.type === 'circle') return Math.abs(dist(p, e.c) - e.r);
  if (e.type === 'arc') {
    let a = Math.atan2(p.y - e.c.y, p.x - e.c.x);
    return norm(a - e.start) <= sweep(e.start, e.end) + 1e-8 ? Math.abs(dist(p, e.c) - e.r) : Math.min(dist(p, polar(e
      .c, e.r, e.start)), dist(p, polar(e.c, e.r, e.end)));
  }
  if (e.type === 'tdim') {
    let g = technicalGeom(e);
    return Math.min(dist(p, g.label), ...g.lines.map(([a, b]) => lineDistance(p, a, b)));
  }
  if (e.type === 'dim') {
    let g = dimGeom(e);
    return Math.min(lineDistance(p, g.a, g.b), lineDistance(p, e.a, g.a), lineDistance(p, e.b, g.b));
  }
  if (e.type === 'text') {
    let v = sub(p, e.a),
      c = Math.cos(e.angle),
      sn = Math.sin(e.angle),
      x = v.x * c + v.y * sn,
      y = -v.x * sn + v.y * c,
      w = textWidth28(e);
    if (x >= 0 && x <= w && y >= -.25 * e.h && y <= e.h) return 0;
    let b = textBox28(e);
    return Math.min(...b.map((a, i) => lineDistance(p, a, b[(i + 1) % 4])));
  }
  return Infinity;
}

function pick(p, shift) {
  let nearest = null,
    d = 9 / scale;
  for (let e of doc.entities.filter(selectable).reverse()) {
    let v = hit(p, e);
    if (v < d) {
      nearest = e;
      d = v;
    }
  }
  if (!shift) selected.clear();
  if (nearest) {
    if (shift && selected.has(nearest.id)) selected.delete(nearest.id);
    else selected.add(nearest.id);
  }
  refresh();
}

// 2.9: dynamic input – direction from the mouse, value from the keyboard.
const dynTools29 = ['line', 'poly', 'rect', 'circle', 'arc', 'polygon', 'move', 'copy', 'rotate', 'mirror'];
let screen29 = null;

function dynDir29(base) {
  let d = hover ? sub(hover, base) : pt(1, 0),
    l = Math.hypot(d.x, d.y);
  return l > 1e-9 ? mul(d, 1 / l) : pt(1, 0);
}

function dynKind29() {
  if (tool === 'rect') return 'size';
  if (['circle', 'polygon'].includes(tool) || tool === 'arc' && points.length === 1) return 'radius';
  if (tool === 'rotate' || tool === 'arc') return 'angle';
  return 'length';
}

function liveValue29() {
  if (!dynTools29.includes(tool) || !points.length || !hover) return '';
  let a = points.at(-1),
    d = sub(hover, a),
    ang = (Math.atan2(d.y, d.x) * 180 / Math.PI + 360) % 360,
    k = dynKind29();
  if (k === 'size') return `${Math.abs(d.x).toFixed(2)} × ${Math.abs(d.y).toFixed(2)}`;
  if (k === 'radius') return 'R ' + dist(points[0], hover).toFixed(2);
  if (k === 'angle') {
    if (tool === 'rotate') return points.length === 2 ? '' : '∠ ' + ang.toFixed(1) + '°';
    let c = points[0];
    return '∠ ' + (sweep(Math.atan2(points[1].y - c.y, points[1].x - c.x), Math.atan2(hover.y - c.y, hover.x - c.x)) *
      180 / Math.PI).toFixed(1) + '°';
  }
  return `L ${Math.hypot(d.x, d.y).toFixed(2)}  ∠ ${ang.toFixed(1)}°`;
}

function openDyn29(first = '') {
  let inp = $('dynInput'),
    k = dynKind29();
  inp.placeholder = tr25({
    size: 'szer.,wys.',
    radius: 'promień',
    angle: 'kąt °',
    length: 'długość lub dX,dY'
  } [k]);
  inp.hidden = false;
  inp.value = first;
  let sp = screen29 || (hover ? screen(hover) : pt(width / 2, height / 2));
  inp.style.left = Math.min(Math.max(4, sp.x + 14), Math.max(4, width - 170)) + 'px';
  inp.style.top = Math.min(Math.max(4, sp.y + 10), Math.max(4, height - 34)) + 'px';
  inp.focus();
  draw();
}

function closeDyn29() {
  $('dynInput').hidden = true;
  $('dynInput').value = '';
  cv.focus();
  draw();
}

function applyDyn29(v) {
  v = String(v).trim().replace(/\s+/g, '');
  if (!v || !points.length) return false;
  let base = points.at(-1),
    u = dynDir29(base),
    k = dynKind29(),
    q;
  if (k === 'size') {
    let [w, h] = v.replace(/^@/, '').split(/[,;x×]/).map(number);
    if (h === undefined) h = w;
    let d = hover ? sub(hover, base) : pt(1, 1);
    q = addp(base, pt(w * (d.x < 0 ? -1 : 1), h * (d.y < 0 ? -1 : 1)));
  } else if (k === 'radius') {
    let r = number(v);
    if (r <= 0) throw Error('Promień musi być dodatni.');
    q = addp(points[0], mul(dynDir29(points[0]), r));
  } else if (k === 'angle') {
    let deg = number(v.replace(/[°<]/g, ''));
    if (tool === 'rotate') {
      if (!selected.size) throw Error('Najpierw zaznacz obiekt.');
      transform('ROTATE', deg, points[0]);
      log(tr25('Obrócono:') + ' ' + objectsText(selected.size) + ' · ' + deg + '°');
      points = [];
      draw();
      return true;
    }
    let c = points[0],
      st = Math.atan2(points[1].y - c.y, points[1].x - c.x);
    q = polar(c, dist(c, points[1]), st + deg * Math.PI / 180);
  } else if (/[,<]/.test(v)) {
    let t = v.replace(/^@/, ''),
      rel;
    if (t.includes('<')) {
      let [l, a] = t.split('<').map(number);
      rel = polar(pt(0, 0), l, a * Math.PI / 180);
    } else rel = vector(t);
    q = addp(base, rel);
  } else {
    let l = number(v);
    if (l <= 0) throw Error('Długość musi być dodatnia.');
    q = addp(base, mul(u, l));
  }
  if (addPoint(q) !== false) {
    lastPoint = q;
    hover = q;
    $('lastPoint').textContent = `Punkt bazowy: ${q.x.toFixed(3)}, ${q.y.toFixed(3)}`;
  }
  return true;
}
$('dynInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    let v = $('dynInput').value;
    try {
      applyDyn29(v);
    } catch (err) {
      log(tr25('Błąd:') + ' ' + tr25(err.message));
    }
    closeDyn29();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    closeDyn29();
  }
});
$('dynInput').addEventListener('blur', () => {
  if (!$('dynInput').hidden) {
    $('dynInput').hidden = true;
    draw();
  }
});

// 2.10: clipboard (Ctrl+C / Ctrl+X / Ctrl+V), also between drawings, tabs and the desktop app.
const clipFormat210 = 'cad-mechanik-edu-clipboard';

function clipFromSelection210() {
  let items = doc.entities.filter(e => selected.has(e.id) && visible(e)).map(clone);
  if (!items.length) return null;
  let pts = items.flatMap(bounds);
  return {
    format: clipFormat210,
    version: 1,
    base: pt(Math.min(...pts.map(q => q.x)), Math.min(...pts.map(q => q.y))),
    layers: doc.layers.filter(l => items.some(e => e.layer === l.id)).map(clone),
    entities: items
  };
}

function parseClip210(text) {
  let c;
  try {
    c = JSON.parse(text);
  } catch {
    return null;
  }
  const n = v => typeof v === 'number' && Number.isFinite(v);
  if (!c || c.format !== clipFormat210 || c.version !== 1 || !n(c.base?.x) || !n(c.base?.y) || !Array.isArray(c.entities) ||
    !c.entities.length || c.entities.length > 10000 || !Array.isArray(c.layers) || c.layers.length > 100) return null;
  return c;
}

function pasteClip210(c, offset) {
  let next = clone(doc),
    ids = [],
    have = new Set(next.layers.map(l => l.id));
  for (let l of c.layers)
    if (l && typeof l.id === 'string' && !have.has(l.id) && next.layers.length < 100) {
      next.layers.push(clone(l));
      have.add(l.id);
    }
  for (let e of c.entities) {
    let o = mapped(e, q => addp(q, offset))[0];
    o.id = next.next++;
    if (!have.has(o.layer)) o.layer = next.active;
    next.entities.push(o);
    ids.push(o.id);
  }
  commit(next, ids);
  log(tr25('Wklejono:') + ' ' + objectsText(ids.length));
  return ids;
}

function copySel210(cut = false) {
  let c = clipFromSelection210();
  if (!c) {
    log('Najpierw zaznacz obiekt.');
    return null;
  }
  clip210 = c;
  if (cut) remove();
  log(tr25(cut ? 'Wycięto do schowka:' : 'Skopiowano do schowka:') + ' ' + objectsText(c.entities.length));
  return c;
}

function pasteStart210(inPlace = false) {
  if (!clip210) return log('Schowek jest pusty – najpierw skopiuj obiekty (Ctrl+C).');
  if (inPlace) return pasteClip210(clip210, pt(0, 0));
  setTool('paste');
}

function editorFocus210() {
  return !document.querySelector('dialog[open]') && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
}
let pasteInPlace210 = false;
document.addEventListener('copy', e => {
  if (!editorFocus210() || !selected.size) return;
  let c = copySel210(false);
  if (c && e.clipboardData) {
    e.clipboardData.setData('text/plain', JSON.stringify(c));
    e.preventDefault();
  }
});
document.addEventListener('cut', e => {
  if (!editorFocus210() || !selected.size) return;
  let c = clipFromSelection210();
  if (c && e.clipboardData) {
    e.clipboardData.setData('text/plain', JSON.stringify(c));
    e.preventDefault();
  }
  copySel210(true);
});
document.addEventListener('paste', e => {
  if (!editorFocus210()) return;
  let c = parseClip210(e.clipboardData?.getData('text/plain') || '');
  if (c) clip210 = c;
  if (!clip210) return;
  e.preventDefault();
  try {
    pasteStart210(pasteInPlace210);
  } catch (err) {
    log(tr25('Nie można wkleić:') + ' ' + tr25(err.message));
  }
  pasteInPlace210 = false;
});

// 2.10: context menu (right mouse button) on the drawing.
function ctxClose210() {
  $('ctxMenu').hidden = true;
}

function ctxItems210() {
  let one = selected.size === 1 ? doc.entities.find(e => selected.has(e.id)) : null,
    has = selected.size > 0,
    items = [];
  if (tool === 'poly' && points.length > 1) items.push(['Zakończ (Enter)', () => finishPath(false)], ['Zamknij kontur', () =>
    finishPath(true)], null);
  if (tool !== 'select') items.push(['Anuluj (Esc)', () => setTool('select')], null);
  items.push(['Kopiuj (Ctrl+C)', () => {
    let c = copySel210(false);
    if (c) navigator.clipboard?.writeText?.(JSON.stringify(c)).catch(() => {});
  }, !has], ['Wytnij (Ctrl+X)', () => {
    let c = clipFromSelection210();
    if (c) navigator.clipboard?.writeText?.(JSON.stringify(c)).catch(() => {});
    copySel210(true);
  }, !has], ['Wklej (Ctrl+V)', () => pasteStart210(false), !clip210], ['Wklej w tym samym miejscu (Ctrl+Shift+V)', () =>
    pasteStart210(true), !clip210], null);
  items.push(['Przesuń (W)', () => setTool('move'), !has], ['Kopiuj przez punkty (K)', () => setTool('copy'), !has], [
    'Obróć (O)', () => setTool('rotate'), !has
  ], ['Lustro', () => setTool('mirror'), !has], ['Usuń (Del)', () => remove(), !has]);
  if (one?.type === 'text') items.push(['Edytuj tekst', () => editText28(one.id)]);
  items.push(null, ['Zaznacz wszystko (Ctrl+A)', () => selectAll210()], ['Odznacz', () => {
    selected.clear();
    refresh();
  }, !has], ['Dopasuj widok (F)', () => fit()]);
  return items;
}

function selectAll210() {
  selected = new Set(doc.entities.filter(selectable).map(e => e.id));
  refresh();
  log(tr25('Zaznaczono:') + ' ' + objectsText(selected.size));
}

function ctxOpen210(sp) {
  let m = $('ctxMenu');
  m.replaceChildren();
  for (let it of ctxItems210()) {
    if (!it) {
      if (m.lastChild && m.lastChild.tagName !== 'HR') m.append(document.createElement('hr'));
      continue;
    }
    let b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'menuitem');
    b.textContent = tr25(it[0]);
    b.disabled = !!it[2];
    b.onclick = () => {
      ctxClose210();
      try {
        it[1]();
      } catch (err) {
        log(tr25(err.message || String(err)));
      }
      draw();
    };
    m.append(b);
  }
  if (m.lastChild?.tagName === 'HR') m.lastChild.remove();
  m.hidden = false;
  let w = m.offsetWidth || 240,
    h = m.offsetHeight || 320;
  m.style.left = Math.max(4, Math.min(sp.x, width - w - 4)) + 'px';
  m.style.top = Math.max(4, Math.min(sp.y, height - h - 4)) + 'px';
  m.querySelector?.('button:not([disabled])')?.focus?.();
}
cv.addEventListener('contextmenu', e => {
  e.preventDefault();
  let sp = eventPoint(e),
    q = world(sp);
  if (tool === 'select') {
    let hitE = doc.entities.filter(visible).reverse().find(x => hit(q, x) < 9 / scale);
    if (hitE && !selected.has(hitE.id)) {
      selected = new Set([hitE.id]);
      refresh();
    }
  }
  ctxOpen210(sp);
});
document.addEventListener('pointerdown', e => {
  if (!$('ctxMenu').hidden && !$('ctxMenu').contains(e.target)) ctxClose210();
}, true);
$('ctxMenu').addEventListener('keydown', e => {
  let bs = [...$('ctxMenu').querySelectorAll('button:not([disabled])')],
    i = bs.indexOf(document.activeElement);
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    ctxClose210();
    cv.focus();
  } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]?.focus();
  }
});

// 2.11: hatch by clicking inside a closed outline (rectangles, circles, closed chains of lines and arcs), with islands.
function hatchSettings211() {
  let sp = Number($('hatchSpacing')?.value),
    an = Number($('hatchAngle')?.value);
  return {
    spacing: Number.isFinite(sp) && sp >= .1 ? sp : 3,
    angle: Number.isFinite(an) ? an : 45
  };
}

function arcPts211(c, r, from, sw, n) {
  return Array.from({
    length: n + 1
  }, (_, i) => polar(c, r, from + sw * i / n));
}

function loops211(entities) {
  let out = [],
    edges = [];
  for (let e of entities) {
    if (e.type === 'rect') {
      let r = CadDrawing.ring(e);
      out.push(Object.assign(r, {
        segs: r.map((a, i) => ({
          a,
          b: r[(i + 1) % r.length]
        }))
      }));
    } else if (e.type === 'circle') out.push(Object.assign(arcPts211(e.c, e.r, 0, TAU, 96).slice(0, -1), {
      segs: [{
        c: e.c,
        r: e.r,
        t0: 0,
        sw: TAU
      }]
    }));
    else if (e.type === 'line' && dist(e.a, e.b) > 1e-9) edges.push({
      a: e.a,
      b: e.b,
      pts: [e.a, e.b],
      seg: {
        a: e.a,
        b: e.b
      }
    });
    else if (e.type === 'arc') {
      let sw = sweep(e.start, e.end),
        pts = arcPts211(e.c, e.r, e.start, sw, Math.max(4, Math.ceil(24 * sw / TAU)));
      edges.push({
        a: pts[0],
        b: pts.at(-1),
        pts,
        seg: {
          c: e.c,
          r: e.r,
          t0: e.start,
          sw
        }
      });
    }
  }
  const key = q => Math.round(q.x * 1e4) + ',' + Math.round(q.y * 1e4),
    nodes = new Map();
  edges.forEach((ed, i) => {
    for (let k of [key(ed.a), key(ed.b)]) {
      if (!nodes.has(k)) nodes.set(k, []);
      nodes.get(k).push(i);
    }
  });
  // Connected components in which every vertex has exactly two edges are simple closed loops.
  let seen = new Set();
  for (let i = 0; i < edges.length; i++) {
    if (seen.has(i)) continue;
    let comp = [],
      stack = [i];
    seen.add(i);
    while (stack.length) {
      let j = stack.pop();
      comp.push(j);
      for (let k of [key(edges[j].a), key(edges[j].b)])
        for (let n of nodes.get(k))
          if (!seen.has(n)) {
            seen.add(n);
            stack.push(n);
          }
    }
    let ks = new Set(comp.flatMap(j => [key(edges[j].a), key(edges[j].b)]));
    if (comp.length < 2 || [...ks].some(k => nodes.get(k).filter(j => comp.includes(j)).length !== 2)) continue;
    let ring = [],
      used = new Set([comp[0]]),
      cur = comp[0],
      at = edges[cur].b;
    ring.segs = [edges[cur].seg];
    ring.push(...edges[cur].pts.slice(0, -1));
    while (used.size < comp.length) {
      let k = key(at),
        nx = nodes.get(k).find(j => !used.has(j) && comp.includes(j));
      if (nx === undefined) break;
      used.add(nx);
      let ed = edges[nx],
        fwd = key(ed.a) === k,
        pts = fwd ? ed.pts : [...ed.pts].reverse();
      ring.push(...pts.slice(0, -1));
      ring.segs.push(fwd ? ed.seg : ed.seg.c ? {
        ...ed.seg,
        t0: ed.seg.t0 + ed.seg.sw,
        sw: -ed.seg.sw
      } : {
        a: ed.seg.b,
        b: ed.seg.a
      });
      at = fwd ? ed.b : ed.a;
    }
    if (used.size === comp.length && ring.length >= 3) out.push(ring);
  }
  return out;
}

function inRing211(q, r) {
  let inside = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++)
    if ((r[i].y > q.y) !== (r[j].y > q.y) && q.x < (r[j].x - r[i].x) * (q.y - r[i].y) / (r[j].y - r[i].y) + r[i].x) inside = !inside;
  return inside;
}

function ringArea211(r) {
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j].x + r[i].x) * (r[j].y - r[i].y);
  return Math.abs(s / 2);
}

function simplify211(r, max = 256) {
  if (r.length <= max) return r;
  let step = Math.ceil(r.length / max);
  return r.filter((_, i) => i % step === 0);
}

function hatchAt211(q, {
  spacing,
  angle
}) {
  let rings = loops211(doc.entities.filter(visible).filter(e => !['hatch15'].includes(e.layer))),
    around = rings.filter(r => inRing211(q, r)).sort((a, b) => ringArea211(a) - ringArea211(b));
  if (!around.length) throw Error('Nie znaleziono zamkniętego konturu wokół tego punktu. Narysuj kontur z połączonych linii lub łuków albo użyj prostokąta lub okręgu.');
  let outer = around[0],
    islands = rings.filter(r => r !== outer && !inRing211(q, r) && r.every(v => inRing211(v, outer)));
  let all = [outer, ...islands].slice(0, 32).map(r => simplify211(r));
  drawingBatch(CadDrawing.hatch(all, spacing, angle));
  log(tr25('Zakreskowano obszar') + (islands.length ? ' · ' + tr25('wyspy:') + ' ' + islands.length : ''));
}

// 2.12: dokładne pole, obwód i momenty statyczne konturu (twierdzenie Greena, łuki całkowane analitycznie).
function ringMeasure212(segs) {
  let A = 0,
    Sx = 0,
    Sy = 0,
    L = 0;
  for (let g of segs) {
    if (g.c) {
      let {
        x: cx,
        y: cy
      } = g.c, r = g.r,
        F = t => {
          let c = Math.cos(t),
            sn = Math.sin(t);
          return {
            A: (r * r * t + cx * r * sn - cy * r * c) / 2,
            Sx: r * (cx * cx * sn + 2 * cx * r * (t / 2 + Math.sin(2 * t) / 4) + r * r * (sn - sn ** 3 / 3)) / 2,
            Sy: r * (-cy * cy * c + 2 * cy * r * (t / 2 - Math.sin(2 * t) / 4) + r * r * (-c + c ** 3 / 3)) / 2
          };
        },
        f0 = F(g.t0),
        f1 = F(g.t0 + g.sw);
      A += f1.A - f0.A;
      Sx += f1.Sx - f0.Sx;
      Sy += f1.Sy - f0.Sy;
      L += r * Math.abs(g.sw);
    } else {
      let {
        a: p,
        b: q
      } = g, dx = q.x - p.x, dy = q.y - p.y;
      A += (p.x * q.y - q.x * p.y) / 2;
      // ∫x² dy oraz ∫y² dx po odcinku (x, y liniowe w t)
      Sx += dy * (p.x * p.x + p.x * q.x + q.x * q.x) / 6;
      Sy -= dx * (p.y * p.y + p.y * q.y + q.y * q.y) / 6;
      L += Math.hypot(dx, dy);
    }
  }
  return {
    A,
    Sx,
    Sy,
    L
  };
}

function regionAt212(q) {
  let rings = loops211(doc.entities.filter(visible).filter(e => !['hatch15'].includes(e.layer))),
    around = rings.filter(r => inRing211(q, r)).sort((a, b) => ringArea211(a) - ringArea211(b));
  if (!around.length) throw Error('Nie znaleziono zamkniętego konturu wokół tego punktu. Narysuj kontur z połączonych linii lub łuków albo użyj prostokąta lub okręgu.');
  let outer = around[0],
    inner = rings.filter(r => r !== outer && !inRing211(q, r) && r.every(v => inRing211(v, outer))),
    islands = inner.filter(r => !inner.some(o => o !== r && ringArea211(o) > ringArea211(r) && r.every(v => inRing211(v, o))));
  return {
    outer,
    islands
  };
}

function areaAt212(q) {
  let {
    outer,
    islands
  } = regionAt212(q),
    m = r => {
      let k = ringMeasure212(r.segs),
        s = Math.sign(k.A) || 1;
      return {
        A: k.A * s,
        Sx: k.Sx * s,
        Sy: k.Sy * s,
        L: k.L
      };
    },
    o = m(outer),
    hs = islands.map(m),
    A = o.A - hs.reduce((t, h) => t + h.A, 0),
    Sx = o.Sx - hs.reduce((t, h) => t + h.Sx, 0),
    Sy = o.Sy - hs.reduce((t, h) => t + h.Sy, 0),
    Lh = hs.reduce((t, h) => t + h.L, 0),
    res = {
      area: A,
      perimeter: o.L,
      holes: hs.length,
      holesPerimeter: Lh,
      centroid: A > 1e-12 ? pt(Sx / A, Sy / A) : null
    },
    f = v => v.toFixed(2);
  area212 = {
    ring: outer,
    islands,
    centroid: res.centroid
  };
  log(tr25('Pole') + ': ' + f(res.area) + ' mm² · ' + tr25('obwód') + ': ' + f(res.perimeter) + ' mm' +
    (hs.length ? ' · ' + tr25('otwory') + ': ' + hs.length + ' (' + tr25('obwód otworów') + ': ' + f(Lh) + ' mm)' : '') +
    (res.centroid ? ' · ' + tr25('środek ciężkości') + ': (' + f(res.centroid.x) + ', ' + f(res.centroid.y) + ')' : ''));
  draw();
  return res;
}

function nearestAt29(p) {
  let d = 9 / scale;
  return doc.entities.filter(visible).some(e => hit(p, e) < d);
}

// 2.9: geometry as straight segments (curves sampled) for window / crossing selection.
function shapeSegs29(e) {
  if (e.type === 'line') return [
    [e.a, e.b]
  ];
  if (e.type === 'rect') {
    let c = corners(e);
    return c.map((a, i) => [a, c[(i + 1) % 4]]);
  }
  if (e.type === 'circle' || e.type === 'arc') {
    let sw = e.type === 'circle' ? TAU : sweep(e.start, e.end),
      st = e.type === 'circle' ? 0 : e.start,
      n = Math.max(8, Math.ceil(64 * sw / TAU)),
      pts = Array.from({
        length: n + 1
      }, (_, i) => polar(e.c, e.r, st + sw * i / n));
    return pts.slice(1).map((q, i) => [pts[i], q]);
  }
  if (e.type === 'dim') {
    let g = dimGeom(e);
    return [
      [e.a, g.a],
      [e.b, g.b],
      [g.a, g.b]
    ];
  }
  if (e.type === 'tdim') return technicalGeom(e).lines;
  if (e.type === 'text') {
    let b = textBox28(e);
    return b.map((a, i) => [a, b[(i + 1) % 4]]);
  }
  return [];
}

function segBox29(a, b, r) {
  let t0 = 0,
    t1 = 1,
    dx = b.x - a.x,
    dy = b.y - a.y;
  for (let [pp, q] of [
      [-dx, a.x - r.xmin],
      [dx, r.xmax - a.x],
      [-dy, a.y - r.ymin],
      [dy, r.ymax - a.y]
    ]) {
    if (Math.abs(pp) < 1e-15) {
      if (q < 0) return false;
    } else {
      let t = q / pp;
      if (pp < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}

function boxSelect29(r, crossing) {
  const inside = q => q.x >= r.xmin && q.x <= r.xmax && q.y >= r.ymin && q.y <= r.ymax;
  return doc.entities.filter(selectable).filter(e => {
    let segs = shapeSegs29(e);
    if (!segs.length) return false;
    return crossing ? segs.some(([a, b]) => segBox29(a, b, r)) : segs.every(([a, b]) => inside(a) && inside(b));
  }).map(e => e.id);
}

function finishBox29(b) {
  if (Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y) < 4) {
    if (!b.shift) selected.clear();
    refresh();
    return;
  }
  let p = world(b.a),
    q = world(b.b),
    r = {
      xmin: Math.min(p.x, q.x),
      xmax: Math.max(p.x, q.x),
      ymin: Math.min(p.y, q.y),
      ymax: Math.max(p.y, q.y)
    },
    ids = boxSelect29(r, b.b.x < b.a.x);
  if (!b.shift) selected.clear();
  for (let id of ids) selected.add(id);
  refresh();
}

function addPoint(p) {
  if (tool === 'poly' && points.length >= 1001) {
    log('Limit 1001 punktów. Zakończ polilinię.');
    return false;
  }
  if (tool === 'poly' && points.length && dist(p, points[points.length - 1]) < 1e-8) return false;
  points.push(p);
  let [a, b, c] = points;
  try {
    if (tool === 'poly') {
      draw();
      return true;
    }
    if (tool === 'polygon' && b) {
      batch(G.path(G.polygon(a, dist(a, b), polygonSides, Math.atan2(b.y - a.y, b.x - a.x)), true));
      points = [];
      draw();
      return;
    }
    if (tool === 'measure' && b) {
      measure(a, b);
      points = [];
      draw();
      return;
    }
    if (tool === 'text') {
      points = [];
      askText28(a);
      return;
    }
    if (editTools28.includes(tool)) return editPoint28();
    if (SYMTOOLS213[tool]) {
      points = [];
      command(SYMTOOLS213[tool][0] + ' ' + +a.x.toFixed(6) + ',' + +a.y.toFixed(6) + ' ' + symArgs213[tool]);
      return;
    }
    if (tool === 'dimcont' || tool === 'dimbase') {
      points = [];
      chainDim212(tool.slice(3), a);
      return;
    }
    if (tool === 'area') {
      points = [];
      areaAt212(a);
      return;
    }
    if (tool === 'hatchpick') {
      points = [];
      hatchAt211(a, hatchSettings211());
      draw();
      return;
    }
    if (tool === 'paste') {
      points = [];
      pasteClip210(clip210, sub(a, clip210.base));
      setTool('select');
      return;
    }
    if (tool === 'line' && b) {
      if (dist(a, b) < 1e-8) throw Error('Punkty muszą być różne.');
      make('line', {
        a,
        b
      });
    } else if (tool === 'rect' && b) {
      if (a.x === b.x || a.y === b.y) throw Error('Prostokąt musi mieć dodatnie wymiary.');
      make('rect', {
        a,
        b
      });
    } else if (tool === 'circle' && b) {
      let r = dist(a, b);
      if (!r) throw Error('Promień musi być dodatni.');
      make('circle', {
        c: a,
        r
      });
    } else if (tool === 'arc' && c) {
      let r = dist(a, b);
      if (!r || dist(a, c) < 1e-8) throw Error('Nieprawidłowe punkty łuku.');
      make('arc', {
        c: a,
        r,
        start: Math.atan2(b.y - a.y, b.x - a.x),
        end: Math.atan2(c.y - a.y, c.x - a.x)
      });
    } else if (['dimaligned', 'dimhorizontal', 'dimvertical'].includes(tool) && c) {
      make('tdim', tdimData(tool.slice(3), a, b, c));
    } else if (tool === 'dim' && c) {
      if (!dist(a, b)) throw Error('Punkty muszą być różne.');
      make('dim', {
        a,
        b,
        offset: cross(sub(b, a), sub(c, a)) / dist(a, b)
      });
    } else {
      draw();
      return;
    }
    points = [];
  } catch (e) {
    log(e.message);
    points = [];
    draw();
    return false;
  }
  draw();
  return true;
}

function eventPoint(e) {
  let r = cv.getBoundingClientRect();
  return pt(e.clientX - r.left, e.clientY - r.top)
}
cv.addEventListener('pointerdown', e => {
  if (e.button !== 0 && e.button !== 1) return;
  e.preventDefault();
  cv.focus();
  let p = eventPoint(e);
  if (tool === 'pan' || e.button === 1) {
    dragging = {
      p,
      origin: {
        ...origin
      },
      id: e.pointerId
    };
    cv.setPointerCapture(e.pointerId);
    cv.style.cursor = 'grabbing';
    return;
  }
  let grip = !e.shiftKey && gripAt28(p);
  if (grip) {
    gripDrag28 = {
      ...grip,
      pointer: e.pointerId,
      preview: null
    };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {}
    draw();
    return;
  }
  if (tool === 'select') {
    if (nearestAt29(world(p))) pick(world(p), e.shiftKey);
    else {
      boxSel29 = {
        a: p,
        b: p,
        shift: e.shiftKey
      };
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
    }
  } else if (editTools28.includes(tool) && !points.length && !selected.size) {
    pick(world(p), false);
    if (selected.size) log('Zaznaczono obiekt. Wskaż punkt bazowy.');
  } else {
    let q = snap(world(p));
    if (addPoint(q) !== false) {
      lastPoint = q;
      $('lastPoint').textContent = `Punkt bazowy: ${q.x.toFixed(3)}, ${q.y.toFixed(3)}`;
    }
  }
});
cv.addEventListener('pointermove', e => {
  let p = eventPoint(e);
  if (dragging) {
    origin = addp(dragging.origin, sub(p, dragging.p));
    draw();
    return;
  }
  if (boxSel29) {
    boxSel29.b = p;
    draw();
    return;
  }
  screen29 = p;
  hover = snap(world(p), gripDrag28?.id);
  $('coords').textContent = `X: ${hover.x.toFixed(2)} Y: ${hover.y.toFixed(2)} ${snapLabel}`;
  if (gripDrag28) {
    gripDrag28.preview = gripResult28(gripDrag28, hover);
    gripDrag28.to = hover;
  } else if (tool === 'select') cv.style.cursor = gripAt28(p) ? 'move' : 'default';
  draw();
});

function endDrag(e) {
  if (boxSel29) {
    let b = boxSel29;
    boxSel29 = null;
    if (e?.type === 'pointerup') finishBox29(b);
    else draw();
  }
  if (dragging) {
    dragging = null;
    cv.style.cursor = tool === 'pan' ? 'grab' : tool === 'select' ? 'default' : 'crosshair';
  }
  if (gripDrag28) {
    let g = gripDrag28;
    gripDrag28 = null;
    if (e?.type === 'pointerup' && g.to && dist(g.to, g.from) > 1e-9) {
      try {
        let changedEntity = gripResult28(g, g.to);
        if (!changedEntity) throw Error('Obiekt nie istnieje.');
        let next = clone(doc);
        next.entities = next.entities.map(x => x.id === g.id ? changedEntity : x);
        commit(next, [g.id]);
        log(tr25('Zmieniono uchwytem:') + ' #' + g.id);
      } catch (err) {
        log(tr25('Nie można tak zmienić obiektu:') + ' ' + tr25(err.message || String(err)));
        draw();
      }
    } else draw();
  }
}
cv.addEventListener('pointerup', endDrag);
cv.addEventListener('pointercancel', endDrag);
cv.addEventListener('dblclick', e => {
  if (tool !== 'select') return;
  let q = world(eventPoint(e)),
    t = doc.entities.filter(x => x.type === 'text' && visible(x)).reverse().find(x => hit(q, x) < 9 / scale);
  if (t) editText28(t.id);
});
cv.addEventListener('pointerleave', () => {
  hover = null;
  draw();
});

function zoom(f, p = pt(width / 2, height / 2)) {
  let a = world(p);
  scale = Math.min(100, Math.max(.015, scale * f));
  origin = pt(p.x - a.x * scale, p.y + a.y * scale);
  draw();
}
cv.addEventListener('wheel', e => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * .0015), eventPoint(e));
}, {
  passive: false
});
$('zin').onclick = () => zoom(1.3);
$('zout').onclick = () => zoom(1 / 1.3);

function bounds(e) {
  if (e.type === 'circle' || e.type === 'arc') return [pt(e.c.x - e.r, e.c.y - e.r), pt(e.c.x + e.r, e.c.y + e.r)];
  if (e.type === 'tdim') {
    let g = technicalGeom(e),
      w = g.text.length * g.height * .36;
    return [...g.lines.flat(), addp(g.label, pt(-w, -g.height)), addp(g.label, pt(w, g.height))];
  }
  if (e.type === 'dim') {
    let g = dimGeom(e);
    return [e.a, e.b, g.a, g.b];
  }
  if (e.type === 'text') return textBox28(e);
  return anchors(e);
}

function extent() {
  let p = doc.entities.filter(visible).flatMap(bounds);
  if (!p.length) return {
    xmin: 0,
    xmax: 100,
    ymin: 0,
    ymax: 100
  };
  return p.reduce((b, a) => ({
    xmin: Math.min(b.xmin, a.x),
    xmax: Math.max(b.xmax, a.x),
    ymin: Math.min(b.ymin, a.y),
    ymax: Math.max(b.ymax, a.y)
  }), {
    xmin: Infinity,
    xmax: -Infinity,
    ymin: Infinity,
    ymax: -Infinity
  });
}

function fit() {
  let b = extent();
  scale = Math.max(.015, Math.min(100, (width - 65) / Math.max(1, b.xmax - b.xmin), (height - 65) / Math.max(1, b.ymax -
    b.ymin)));
  origin = pt(width / 2 - (b.xmin + b.xmax) / 2 * scale, height / 2 + (b.ymin + b.ymax) / 2 * scale);
  draw();
}

function setLayerLock212(id, on) {
  let l = doc.layers.find(x => x.id === id);
  if (!l) throw Error('Nie ma takiej warstwy.');
  checkpoint();
  if (on) l.locked = true;
  else delete l.locked;
  if (on) selected = new Set([...selected].filter(i => !locked212(doc.entities.find(e => e.id === i))));
  log(tr25(on ? 'Zablokowano warstwę' : 'Odblokowano warstwę') + ' ' + l.name);
  changed();
}

function refresh() {
  let list = $('layers');
  list.replaceChildren();
  for (let l of doc.layers) {
    let row = document.createElement('div');
    row.className = 'layer' + (l.id === doc.active ? ' active' : '');
    let check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = l.visible;
    check.title = 'Widoczność';
    check.setAttribute('aria-label', 'Widoczność ' + l.name);
    check.onchange = () => {
      checkpoint();
      l.visible = check.checked;
      selected = new Set([...selected].filter(id => visible(doc.entities.find(e => e.id === id))));
      changed();
    };
    let color = document.createElement('input');
    color.type = 'color';
    color.value = l.color;
    color.title = 'Kolor';
    color.setAttribute('aria-label', 'Kolor ' + l.name);
    color.onchange = () => {
      checkpoint();
      l.color = color.value;
      changed();
    };
    let b = document.createElement('button');
    b.className = 'pick';
    b.textContent = l.name;
    b.onclick = () => {
      doc.active = l.id;
      changed();
    };
    let lock = document.createElement('button');
    lock.className = 'lock' + (l.locked ? ' on' : '');
    lock.textContent = l.locked ? '🔒' : '🔓';
    lock.title = tr25(l.locked ? 'Odblokuj warstwę' : 'Zablokuj warstwę');
    lock.setAttribute('aria-label', lock.title + ' ' + l.name);
    lock.setAttribute('aria-pressed', String(!!l.locked));
    lock.onclick = () => setLayerLock212(l.id, !l.locked);
    row.append(check, color, b, lock);
    list.append(row);
  }
  let items = doc.entities.filter(e => selected.has(e.id));
  let prop = $('props');
  prop.replaceChildren();
  if (!items.length) prop.textContent = tr25('Brak zaznaczenia.');
  if (items.length > 6) {
    let sum = document.createElement('div'),
      types = {};
    for (let e of items) types[e.type.toUpperCase()] = (types[e.type.toUpperCase()] || 0) + 1;
    sum.className = 'propSummary';
    sum.textContent = tr25('Zaznaczenie:') + ' ' + objectsText(items.length) + ' · ' + Object.entries(types).map(([k,
      v]) => k + ' ×' + v).join(', ');
    prop.append(sum);
  }
  for (let e of items.slice(0, 6)) {
    let div = document.createElement('div');
    let f = p => `(${p.x.toFixed(2)}, ${p.y.toFixed(2)})`;
    let txt = e.type === 'text' ? `„${e.text.length > 40 ? e.text.slice(0, 39) + '…' : e.text}” · ${f(e.a)} · h ${e.h.toFixed(2)} mm` +
      (Math.abs(e.angle) > 1e-9 ? ' · ' + (e.angle * 180 / Math.PI).toFixed(1) + '°' : '') : e.type === 'tdim' ?
      technicalGeom(e).text : e.c ? `Środek ${f(e.c)} · R ${e.r.toFixed(2)} mm` :
      `${f(e.a)} → ${f(e.b)}`;
    if (e.type === 'line' || e.type === 'dim') txt += ' · ' + dist(e.a, e.b).toFixed(2) + ' mm';
    if (e.type === 'rect') txt += ` · ${Math.abs(e.b.x-e.a.x).toFixed(2)} × ${Math.abs(e.b.y-e.a.y).toFixed(2)} mm`;
    if (e.assoc) txt += ' · ' + tr25('🔗 skojarzony z') + ' #' + [...new Set(Object.values(e.assoc).map(r => r.id))].join(', #');
    div.textContent = '#' + e.id + ' ' + e.type.toUpperCase() + ' · ' + layer(e)?.name + ' · ' + txt;
    prop.append(div);
  }
  if (items.length) {
    let s = document.createElement('select');
    s.setAttribute('aria-label', 'Przenieś do warstwy');
    let o = new Option('Przenieś do warstwy…', '');
    s.add(o);
    for (let l of doc.layers) s.add(new Option(l.name + (l.locked ? ' 🔒' : ''), l.id));
    s.onchange = () => {
      if (s.value === '') return;
      if (doc.layers.find(l => l.id === s.value)?.locked) {
        s.value = '';
        log('Warstwa docelowa jest zablokowana.');
        return;
      }
      checkpoint();
      for (let e of items) e.layer = s.value;
      selected.clear();
      changed();
    };
    prop.append(s);
  }
  $('status').textContent = objectsText(doc.entities.length) + ' · ' + selected.size + (lang27 === 'en' ? ' selected' :
    lang27 === 'de' ? ' ausgewählt' : ' zazn.');
  $('undo').disabled = !history.length;
  $('redo').disabled = !future.length;
  $('delete').disabled = !selected.size;
  draw();
}
$('layerForm').onsubmit = e => {
  e.preventDefault();
  let name = $('layerName').value.trim();
  if (!name || doc.layers.some(l => l.name.toLowerCase() === name.toLowerCase())) {
    log('Podaj unikalną nazwę warstwy.');
    return;
  }
  checkpoint();
  let id = 'l' + Date.now();
  doc.layers.push({
    id,
    name,
    color: $('layerColor').value,
    visible: true
  });
  doc.active = id;
  $('layerName').value = '';
  changed();
};

function number(s) {
  if (s === undefined || String(s).trim() === '' || !Number.isFinite(Number(s)) || Math.abs(Number(s)) > 1e7)
  throw Error('Nieprawidłowa liczba: ' + s);
  return Number(s);
}

function vector(s) {
  let a = s?.split(',');
  if (a?.length !== 2) throw Error('Wektor w formacie X,Y (kropka dziesiętna).');
  return pt(number(a[0]), number(a[1]));
}

function parsePoint(s) {
  if (!s) throw Error('Podaj punkt X,Y, @dX,dY lub @długość<kąt.');
  let rel = s.startsWith('@'),
    t = rel ? s.slice(1) : s,
    q;
  if (t.includes('<')) {
    let a = t.split('<');
    if (a.length !== 2) throw Error('Format biegunowy: długość<kąt.');
    let r = number(a[0]);
    if (r < 0) throw Error('Długość nie może być ujemna.');
    q = polar(pt(0, 0), r, number(a[1]) * Math.PI / 180);
  } else q = vector(t);
  if (rel) q = addp(commandPoint, q);
  if (Math.abs(q.x) > 1e8 || Math.abs(q.y) > 1e8) throw Error('Punkt poza zakresem.');
  commandPoint = q;
  pointUsed = true;
  return q;
}

function count(a, n) {
  if (a.length !== n) throw Error('Nieprawidłowa liczba argumentów. Wpisz HELP.');
}

function mapped(e, fn, factor = 1, rad = 0) {
  let parts = e.type === 'rect' && Math.abs(rad / (Math.PI / 2) - Math.round(rad / (Math.PI / 2))) > 1e-8 ? G.segments(
    e).map(([a, b]) => ({
    ...e,
    type: 'line',
    a,
    b
  })) : [e];
  return parts.map(src => {
    let o = clone(src);
    for (let k of ['a', 'b', 'c'])
      if (o[k]) o[k] = fn(o[k]);
    if (o.r !== undefined) o.r *= factor;
    if (o.type === 'dim') o.offset *= factor;
    if (o.type === 'tdim') {
      o.axis = norm(o.axis + rad);
      if (o.mode === 'angle') o.offset *= factor;
    }
    if (o.type === 'arc') {
      o.start = norm(o.start + rad);
      o.end = norm(o.end + rad);
    }
    if (o.type === 'text') {
      o.h *= factor;
      o.angle = norm(o.angle + rad);
    }
    return o;
  });
}

function rotated(e, c, deg) {
  let rad = (deg % 360) * Math.PI / 180,
    cos = Math.cos(rad),
    sin = Math.sin(rad);
  if (Math.abs(cos) < 1e-14) cos = 0;
  if (Math.abs(sin) < 1e-14) sin = 0;
  return mapped(e, p => {
    let v = sub(p, c);
    return addp(c, pt(v.x * cos - v.y * sin, v.x * sin + v.y * cos));
  }, 1, rad);
}

function replaceSelection(items, fn, copy = false) {
  let next = clone(doc),
    ids = [];
  if (!copy) next.entities = next.entities.filter(e => !items.some(x => x.id === e.id));
  for (let src of items) {
    let parts = fn(src);
    parts.forEach((e, i) => {
      let id = copy || i > 0 ? next.next++ : src.id;
      next.entities.push({
        ...e,
        id
      });
      ids.push(id);
    });
  }
  commit(next, ids);
}

function transform(kind, arg, center = pt(0, 0)) {
  let items = selection();
  if (kind === 'ROTATE') replaceSelection(items, e => rotated(e, center, arg));
  else replaceSelection(items, e => mapped(e, p => addp(p, arg)), kind === 'COPY');
}

function arrayCopies(items, transforms) {
  if (doc.entities.length + items.length * transforms.length > 10000) throw Error(
    'Szyk przekracza limit 10000 obiektów.');
  let next = clone(doc),
    ids = items.map(e => e.id);
  for (let fn of transforms)
    for (let src of items)
      for (let e of fn(src)) {
        let id = next.next++;
        next.entities.push({
          ...e,
          id
        });
        ids.push(id);
        if (next.entities.length > 10000) throw Error('Szyk przekracza limit 10000 obiektów.');
      }
  commit(next, ids);
  log('Szyk: ' + (ids.length - items.length) + ' nowych obiektów.');
}

function editLine(cmd, a) {
  if (a.length !== 2 && a.length !== 3) throw Error(cmd + ' ID_linii ID_granicy [START|END]');
  let e = doc.entities.find(e => e.id === number(a[0]) && visible(e)),
    f = doc.entities.find(e => e.id === number(a[1]) && visible(e)),
    side = (a[2] || 'END').toUpperCase();
  if (e === f || e?.type !== 'line' || f?.type !== 'line' || !['START', 'END'].includes(side)) throw Error(
    'Wybierz dwie różne widoczne linie i START lub END.');
  let v = sub(e.b, e.a),
    w = sub(f.b, f.a),
    den = cross(v, w);
  if (Math.abs(den) <= 1e-10 * dist(e.a, e.b) * dist(f.a, f.b)) throw Error('Linie równoległe.');
  let t = cross(sub(f.a, e.a), w) / den,
    u = cross(sub(f.a, e.a), v) / den;
  if (u < -1e-8 || u > 1 + 1e-8) throw Error('Granica nie przecina kierunku linii na swoim odcinku.');
  if (cmd === 'TRIM' ? (t <= 1e-8 || t >= 1 - 1e-8) : (side === 'START' ? t >= -1e-8 : t <= 1 + 1e-8)) throw Error(
    'Brak właściwego przecięcia dla wybranego końca.');
  let next = clone(doc),
    target = next.entities.find(x => x.id === e.id);
  target[side === 'START' ? 'a' : 'b'] = addp(e.a, mul(v, t));
  commit(next, [e.id]);
}

function commit(next, ids) {
  if (next.entities.some(e => e.type === 'text')) next.version = 4;
  else if (next.sheet || next.layers.some(l => ['hidden15', 'hatch15'].includes(l.id))) next.version = Math.max(next
    .version, 3);
  else if (next.dimStyle || next.entities.some(e => e.type === 'tdim')) next.version = Math.max(next.version, 2);
  lockGuard212(doc, next);
  assoc211(doc, next);
  validate(next);
  checkpoint();
  doc = next;
  selected = new Set(ids);
  changed();
}

// 2.12: obiekty na zablokowanych warstwach są widoczne i przyciągają kursor, ale nie można ich zmienić ani usunąć.
function lockGuard212(prev, next) {
  let lockedIds = new Set(next.layers.filter(l => l.locked).map(l => l.id));
  if (!lockedIds.size || !prev) return;
  let now = new Map(next.entities.map(e => [e.id, e])),
    before = new Map(prev.entities.map(e => [e.id, e]));
  for (let e of prev.entities) {
    if (!lockedIds.has(e.layer)) continue;
    let n = now.get(e.id);
    if (!n || n !== e && JSON.stringify(n) !== JSON.stringify(e)) throw Error('Obiekt leży na zablokowanej warstwie. Odblokuj warstwę (kłódka w panelu WARSTWY).');
  }
  for (let e of next.entities)
    if (lockedIds.has(e.layer) && !before.has(e.id)) throw Error('Warstwa docelowa jest zablokowana.');
}

// 2.11: wymiary skojarzone – wymiar zapamiętuje punkty charakterystyczne obiektów i podąża za ich zmianą.
const NOASSOC211 = ['dim', 'tdim', 'text'],
  CENMODES211 = ['radius', 'diameter', 'hole', 'thread'];

function assocKeys211(d) {
  if (d.type === 'dim') return ['a', 'b'];
  if (CENMODES211.includes(d.mode)) return ['a'];
  return d.mode === 'angle' ? ['a', 'b', 'c'] : ['a', 'b'];
}

function assocLink211(d, ents) {
  let refs = {};
  for (let k of assocKeys211(d)) {
    let q = d[k],
      best = null,
      wantCen = d.type === 'tdim' && CENMODES211.includes(d.mode);
    for (let e of ents) {
      let an = G.anchors(e);
      for (let i = 0; i < an.length; i++) {
        if (dist(an[i].point, q) > 1e-6 || wantCen && an[i].kind !== 'CEN') continue;
        let score = ['END', 'CEN'].includes(an[i].kind) ? 0 : 1;
        if (!best || score < best.score) best = {
          id: e.id,
          i,
          kind: an[i].kind,
          score
        };
      }
      if (best && !best.score) break;
    }
    if (best) refs[k] = {
      id: best.id,
      i: best.i,
      kind: best.kind
    };
  }
  if (Object.keys(refs).length) d.assoc = refs;
  else delete d.assoc;
}

function assoc211(prev, next) {
  if (!next.entities.some(e => e.type === 'dim' || e.type === 'tdim')) return;
  let old = new Map((prev?.entities || []).map(e => [e.id, e])),
    byId = new Map(next.entities.map(e => [e.id, e])),
    json = new Map(),
    same = e => {
      let o = old.get(e.id);
      if (o === e) return true;
      let k = json.get(e.id);
      if (k === undefined) json.set(e.id, k = !!o && JSON.stringify(o) === JSON.stringify(e));
      return k;
    },
    candidates = null;
  for (let j = 0; j < next.entities.length; j++) {
    let d = next.entities[j];
    if (d.type !== 'dim' && d.type !== 'tdim') continue;
    if (next.layers.find(l => l.id === d.layer)?.locked) continue;
    if (!same(d)) {
      // nowy lub edytowany wymiar – skojarz od nowa z geometrią leżącą w jego punktach
      d = next.entities[j] = JSON.parse(JSON.stringify(d));
      assocLink211(d, candidates ||= next.entities.filter(e => !NOASSOC211.includes(e.type)));
      continue;
    }
    if (!d.assoc) continue;
    let moved = {},
      refs = {},
      touched = false;
    for (let [k, r] of Object.entries(d.assoc)) {
      let e = byId.get(r.id);
      if (!e || NOASSOC211.includes(e.type)) {
        touched = true;
        continue;
      }
      if (same(e)) {
        refs[k] = r;
        continue;
      }
      touched = true;
      let an = G.anchors(e)[r.i];
      if (!an || an.kind !== r.kind) continue;
      refs[k] = r;
      if (dist(an.point, d[k]) > 1e-9) moved[k] = an.point;
    }
    if (!touched) continue;
    let n = JSON.parse(JSON.stringify(d)),
      keys = Object.keys(moved);
    for (let k of keys) n[k] = pt(moved[k].x, moved[k].y);
    if (n.type === 'tdim' && (keys.length || CENMODES211.includes(n.mode) && refs.a)) {
      if (CENMODES211.includes(n.mode)) {
        let e = byId.get(refs.a?.id),
          u = sub(d.b, d.a),
          l = Math.hypot(u.x, u.y) || 1;
        if (e?.r) n.b = addp(n.a, mul(u, e.r / l));
        else n.b = addp(d.b, sub(n.a, d.a));
        n.c = addp(d.c, sub(n.a, d.a));
      } else if (n.mode !== 'angle') {
        let sh = keys.map(k => sub(n[k], d[k])),
          avg = sh.reduce((s, v) => addp(s, mul(v, 1 / sh.length)), pt(0, 0));
        n.c = addp(d.c, avg);
        if (n.mode === 'aligned' && dist(n.a, n.b) > 1e-9) n.axis = Math.atan2(n.b.y - n.a.y, n.b.x - n.a.x);
      }
    }
    if (Object.keys(refs).length) n.assoc = refs;
    else delete n.assoc;
    // zdegenerowany wynik (np. oba punkty w jednym miejscu) – zostaw poprzedni kształt, bez skojarzeń
    try {
      validate({ ...next, entities: [n], next: Math.max(next.next, n.id + 1) });
    } catch {
      n = JSON.parse(JSON.stringify(d));
      delete n.assoc;
    }
    next.entities[j] = n;
  }
}

function batch(items, {
  removeIds = [],
  layerId = doc.active
} = {}) {
  if (!items.length) throw Error('Brak geometrii do utworzenia.');
  if (!doc.layers.find(l => l.id === layerId)?.visible) throw Error('Aktywna warstwa jest ukryta.');
  let next = clone(doc);
  next.entities = next.entities.filter(e => !removeIds.includes(e.id));
  let ids = [];
  for (let e of items) {
    let id = next.next++;
    next.entities.push({
      ...e,
      id,
      layer: e.layer || layerId
    });
    ids.push(id);
  }
  commit(next, ids);
  log(createdText(ids.length));
}

function selection() {
  let items = doc.entities.filter(e => selected.has(e.id) && visible(e));
  if (!items.length) throw Error('Najpierw zaznacz obiekt.');
  return items;
}

function measure(a, b) {
  let v = sub(b, a),
    deg = norm(Math.atan2(v.y, v.x)) * 180 / Math.PI;
  log(`DIST: ${dist(a,b).toFixed(3)} mm · ΔX ${v.x.toFixed(3)} · ΔY ${v.y.toFixed(3)} · kąt ${deg.toFixed(2)}°`);
}

function finishPath(closed) {
  try {
    if (tool !== 'poly') return;
    if (closed && points.length < 3) throw Error('Zamknięty kontur wymaga co najmniej 3 punktów.');
    batch(G.path(points, closed));
    points = [];
    hover = null;
    draw();
  } catch (e) {
    log('Błąd: ' + e.message);
  }
}
$('finish').onclick = () => finishPath(false);
$('closePath').onclick = () => finishPath(true);
for (let k of Object.keys(snapModes)) $(k).onchange = () => {
  snapModes[k] = $(k).checked;
  draw();
};

function advanced(cmd, a) {
  switch (cmd) {
    case 'PLINE': {
      let closed = a[a.length - 1]?.toUpperCase() === 'CLOSE';
      let pts = (closed ? a.slice(0, -1) : a).map(parsePoint);
      if (closed && pts.length < 3) throw Error('Zamknięty kontur wymaga co najmniej 3 punktów.');
      batch(G.path(pts, closed));
      return true;
    }
    case 'POLYGON': {
      if (a.length !== 3 && a.length !== 4) throw Error('POLYGON środek promień liczba_boków [kąt]');
      batch(G.path(G.polygon(parsePoint(a[0]), number(a[1]), number(a[2]), a[3] === undefined ? 0 : number(a[3]) * Math
        .PI / 180), true));
      return true;
    }
    case 'OFFSET':
      count(a, 1);
      batch(selection().map(e => G.offset(e, number(a[0]))));
      return true;
    case 'MIRROR':
      count(a, 2);
      {
        let x = parsePoint(a[0]),
          y = parsePoint(a[1]),
          axis = Math.atan2(y.y - x.y, y.x - x.x);
        if (!(dist(x, y) > 1e-9) || !Number.isFinite(axis)) throw Error('Oś symetrii wymaga dwóch różnych punktów.');
        batch(mirrorParts28(selection(), x, y));
      }
      return true;
    case 'EXPLODE': {
      count(a, 0);
      let r = selection();
      if (r.some(e => e.type !== 'rect')) throw Error('EXPLODE: zaznacz wyłącznie prostokąty.');
      batch(r.flatMap(e => G.segments(e).map(([a, b]) => ({
        type: 'line',
        a,
        b,
        layer: e.layer
      }))), {
        removeIds: r.map(e => e.id)
      });
      return true;
    }
    case 'FILLET':
    case 'CHAMFER': {
      count(a, 3);
      let e = doc.entities.find(e => e.id === number(a[0]) && visible(e)),
        f = doc.entities.find(e => e.id === number(a[1]) && visible(e));
      if (!e || !f || e === f) throw Error('Podaj ID dwóch różnych widocznych linii.');
      let r = G.corner(e, f, number(a[2]), cmd),
        next = clone(doc);
      next.entities = next.entities.map(x => x.id === e.id ? r.first : x.id === f.id ? r.second : x);
      let id = next.next++;
      next.entities.push({
        ...r.join,
        id,
        layer: e.layer
      });
      commit(next, [e.id, f.id, id]);
      log(cmd + ' — gotowe.');
      return true;
    }
    case 'DIST':
      count(a, 2);
      measure(parsePoint(a[0]), parsePoint(a[1]));
      return true;
    default:
      return false;
  }
}
let valueCallback = null;

function askValue(question, initial, callback) {
  valueCallback = callback;
  $('valueQuestion').textContent = tr25(question);
  $('valueInput').value = initial;
  $('valueDialog').showModal();
  $('valueInput').focus();
  $('valueInput').select();
}
$('valueForm').onsubmit = e => {
  e.preventDefault();
  let cb = valueCallback,
    v = $('valueInput').value;
  valueCallback = null;
  $('valueDialog').close();
  if (cb) cb(v);
};
$('valueCancel').onclick = () => {
  $('valueDialog').close();
  valueCallback = null;
};
$('valueDialog').addEventListener('cancel', () => {
  valueCallback = null;
});

function promptCmd(cmd, question, initial) {
  askValue(question, initial, v => command(cmd + ' ' + v));
}
$('offsetUI').onclick = () => promptCmd('OFFSET', 'Odsunięcie zaznaczenia w mm (+ po lewej lub na zewnątrz)', '5');
$('mirrorUI').onclick = () => promptCmd('MIRROR', 'Dwa punkty osi X,Y X,Y', '0,0 0,100');
for (let cmd of ['FILLET', 'CHAMFER']) $(cmd.toLowerCase() + 'UI').onclick = () => {
  let ids = [...selected];
  promptCmd(cmd, 'ID dwóch linii i ' + (cmd === 'FILLET' ? 'promień' : 'długość fazy') + ' w mm', ids.length === 2 ?
    ids.join(' ') + ' 5' : '1 2 5');
};
$('explodeUI').onclick = () => command('EXPLODE');
for (let [id, cmd, question, initial] of [
    ['dimRUI', 'DIMR', 'ID okręgu/łuku, kąt, długość linii', '1 45 12'],
    ['dimDUI', 'DIMD', 'ID okręgu/łuku, kąt, długość linii', '1 30 12'],
    ['dimAngleUI', 'DIMANGLE', 'Wierzchołek, punkt ramienia 1, punkt ramienia 2, promień', '0,0 40,0 40,40 20'],
    ['dimHoleUI', 'DIMHOLE', 'ID okręgu, kąt, liczba otworów, długość linii', '1 45 4 15'],
    ['dimThreadUI', 'DIMTHREAD', 'ID okręgu nominalnego, kąt, skok gwintu, długość linii', '1 45 1.5 15'],
    ['dimStyleUI', 'DIMSTYLE', 'Precyzja, wysokość tekstu, strzałka, odstęp (mm)', '2 3 2.5 1'],
    ['dimTolUI', 'DIMTOL', 'Odchyłka górna i dolna w mm lub OFF', '0.02 -0.01'],
    ['dimFitUI', 'DIMFIT', 'Symbol pasowania np. H7/h6 lub OFF', 'H7/h6']
  ]) $(id).onclick = () => promptCmd(cmd, question, initial);
$('dimApplyUI').onclick = () => command('DIMAPPLY');
const aliases = {
  DA: 'DIMALIGNED',
  DH: 'DIMH',
  DV: 'DIMV',
  DR: 'DIMR',
  DD: 'DIMD',
  DAN: 'DIMANGLE',
  DCO: 'DIMCONT',
  DBA: 'DIMBASE',
  L: 'LINE',
  REC: 'RECT',
  R: 'RECT',
  C: 'CIRCLE',
  A: 'ARC',
  D: 'DIM',
  PL: 'PLINE',
  POL: 'POLYGON',
  O: 'OFFSET',
  MI: 'MIRROR',
  F: 'FILLET',
  CHA: 'CHAMFER',
  X: 'EXPLODE',
  DI: 'DIST',
  M: 'MOVE',
  CO: 'COPY',
  RO: 'ROTATE',
  SC: 'SCALE',
  TR: 'TRIM',
  EX: 'EXTEND',
  AR: 'ARRAY',
  E: 'DELETE',
  U: 'UNDO',
  Z: 'FIT',
  SEL: 'SELECT',
  T: 'TEXT',
  DT: 'TEXT',
  ED: 'TEXTEDIT'
};
const syntax = {
  DIMALIGNED: 'DIMALIGNED X,Y X,Y X,Y',
  DIMH: 'DIMH X,Y X,Y X,Y',
  DIMCONT: 'DIMCONT X,Y [X,Y …]',
  DIMBASE: 'DIMBASE X,Y [X,Y …]',
  DIMV: 'DIMV X,Y X,Y X,Y',
  DIMR: 'DIMR ID kąt [długość_linii]',
  DIMD: 'DIMD ID kąt [długość_linii]',
  DIMANGLE: 'DIMANGLE wierzchołek punkt1 punkt2 promień',
  DIMHOLE: 'DIMHOLE ID kąt liczba [długość_linii]',
  DIMTHREAD: 'DIMTHREAD ID kąt skok [długość_linii]',
  DIMSTYLE: 'DIMSTYLE precyzja wysokość strzałka odstęp',
  DIMAPPLY: 'DIMAPPLY',
  DIMTOL: 'DIMTOL odchyłka_górna odchyłka_dolna | OFF',
  DIMFIT: 'DIMFIT H7/h6 | OFF',
  LINE: 'LINE X,Y X,Y',
  RECT: 'RECT X,Y X,Y',
  CIRCLE: 'CIRCLE X,Y promień',
  ARC: 'ARC X,Y promień start koniec',
  DIM: 'DIM X,Y X,Y odsunięcie',
  PLINE: 'PLINE X,Y X,Y ... [CLOSE]',
  POLYGON: 'POLYGON X,Y promień boki [kąt]',
  OFFSET: 'OFFSET odległość',
  MIRROR: 'MIRROR X,Y X,Y',
  FILLET: 'FILLET ID ID promień',
  CHAMFER: 'CHAMFER ID ID faza',
  EXPLODE: 'EXPLODE',
  DIST: 'DIST X,Y X,Y',
  MOVE: 'MOVE dX,dY',
  COPY: 'COPY dX,dY',
  ROTATE: 'ROTATE kąt [X,Y]',
  SCALE: 'SCALE współczynnik [X,Y]',
  TRIM: 'TRIM ID ID [START|END]',
  EXTEND: 'EXTEND ID ID [START|END]',
  ARRAY: 'ARRAY RECT kolumny wiersze dX dY | ARRAY POLAR X,Y liczba kąt',
  DELETE: 'DELETE',
  UNDO: 'UNDO',
  REDO: 'REDO',
  FIT: 'FIT',
  HELP: 'HELP',
  SELECT: 'SELECT ID [ID ...] | SELECT ALL | SELECT NONE',
  LAYLOCK: 'LAYLOCK nazwa_warstwy',
  LAYUNLOCK: 'LAYUNLOCK nazwa_warstwy',
  POINT: 'POINT X,Y (aktywne narzędzie rysowania)',
  TEXT: 'TEXT X,Y wysokość [<kąt] treść',
  TEXTEDIT: 'TEXTEDIT ID nowa treść',
  TEXTH: 'TEXTH wysokość (zaznaczone teksty lub domyślna)'
};
let cmdHistory = [],
  historyIndex = 0,
  historyDraft = '';
try {
  let h = JSON.parse(localStorage.getItem('cad-edu-command-history') || '[]');
  if (Array.isArray(h)) cmdHistory = h.filter(x => typeof x === 'string' && x.length <= 20000).slice(-100);
} catch {}
historyIndex = cmdHistory.length;

function rememberCommand(str) {
  if (cmdHistory.at(-1) !== str) cmdHistory.push(str);
  cmdHistory = cmdHistory.slice(-100);
  historyIndex = cmdHistory.length;
  historyDraft = '';
  try {
    localStorage.setItem('cad-edu-command-history', JSON.stringify(cmdHistory));
  } catch {}
}

function suggestions(str) {
  let q = str.trim().toUpperCase();
  if (!q) return [];
  let first = q.split(/\s+/)[0];
  if (q.includes(' ')) return syntax[aliases[first] || first] ? [aliases[first] || first] : [];
  return [...new Set([...(aliases[first] ? [aliases[first]] : []), ...Object.keys(syntax).filter(x => x.startsWith(
    first))])].slice(0, 7);
}

function updateCommandHint() {
  let v = $('cmd').value,
    m = suggestions(v),
    first = v.trim().split(/\s+/)[0].toUpperCase(),
    exact = aliases[first] || first;
  $('cmdHint').textContent = syntax[exact] || m.map(x => syntax[x]).join(' · ') ||
    '↑ / ↓ historia · Tab uzupełnij · Enter wykonaj';
  $('cmdSuggestions').replaceChildren();
  if (!/\s/.test(v) && v.trim())
    for (let x of m) {
      let b = document.createElement('button');
      b.type = 'button';
      b.textContent = x;
      b.onclick = () => {
        $('cmd').value = x + ' ';
        updateCommandHint();
        $('cmd').focus();
      };
      $('cmdSuggestions').append(b);
    }
}

function command(str) {
  str = str.trim();
  if (!str) return false;
  if (str.length > 20000) {
    log('Błąd: polecenie za długie.');
    return false;
  }
  rememberCommand(str);
  let [cmd, ...a] = str.split(/\s+/);
  cmd = aliases[cmd.toUpperCase()] || cmd.toUpperCase();
  log('> ' + str);
  commandPoint = lastPoint;
  pointUsed = false;
  let logBefore27 = logCount27;
  try {
    executeCommand(cmd, a);
    if (pointUsed) lastPoint = commandPoint;
    if (logCount27 === logBefore27) commandFeedback27(cmd);
    $('lastPoint').textContent = `Punkt bazowy: ${lastPoint.x.toFixed(3)}, ${lastPoint.y.toFixed(3)}`;
    return true;
  } catch (e) {
    log('Błąd: ' + e.message);
    return false;
  }
}
const feedback27 = {
  SELECT: 'Zaznaczenie:',
  MOVE: 'Przesunięto:',
  COPY: 'Skopiowano:',
  ROTATE: 'Obrócono:',
  SCALE: 'Przeskalowano:',
  TRIM: 'Przycięto linię.',
  EXTEND: 'Przedłużono linię.',
  DIMTOL: 'Tolerancja zapisana w wymiarze.',
  DIMFIT: 'Pasowanie zapisane w wymiarze.',
  DIMAPPLY: 'Styl zastosowany do zaznaczonych wymiarów.',
  DELETE: 'Usunięto zaznaczenie.',
  UNDO: 'Cofnięto.',
  REDO: 'Ponowiono.'
};

function commandFeedback27(cmd) {
  let m = feedback27[cmd];
  if (!m) return;
  log(m.endsWith(':') ? tr25(m) + ' ' + objectsText(selected.size) : m);
}

// 2.12: wymiarowanie łańcuchowe (DIMCONT) i od bazy (DIMBASE) – kolejne wymiary dokładane do ostatniego wymiaru liniowego.
const LINMODES212 = ['aligned', 'horizontal', 'vertical'];

function chainBase212() {
  let sel = [...selected].map(id => doc.entities.find(e => e.id === id));
  if (sel.length === 1 && sel[0]?.type === 'tdim' && LINMODES212.includes(sel[0].mode)) return sel[0];
  for (let i = doc.entities.length - 1; i >= 0; i--) {
    let e = doc.entities[i];
    if (e.type === 'tdim' && LINMODES212.includes(e.mode) && visible(e)) return e;
  }
  throw Error('Najpierw postaw wymiar liniowy (poziomy, pionowy lub równoległy) albo zaznacz jeden taki wymiar.');
}

function chainData212(kind, q) {
  let b = chainBase212(),
    u = pt(Math.cos(b.axis), Math.sin(b.axis)),
    n = pt(-u.y, u.x),
    along = p => dot(p, u),
    line = dot(b.c, n),
    side = Math.sign(line - dot(b.a, n)) || 1,
    // jak w programach CAD: łańcuch zaczyna się w drugim punkcie poprzedniego wymiaru, baza to jego pierwszy punkt
    start = kind === 'cont' ? b.b : b.a;
  if (Math.abs(along(q) - along(start)) < 1e-9) throw Error('Punkty muszą być różne.');
  if (kind === 'base') line += side * Math.max(7, 2 * b.style.height + 2 * b.style.gap);
  let r9 = v => Math.round(v * 1e9) / 1e9,
    c0 = addp(start, mul(n, line - dot(start, n))),
    c = pt(r9(c0.x), r9(c0.y));
  return tdimData(b.mode, pt(start.x, start.y), pt(q.x, q.y), c, {
    axis: b.axis,
    style: clone(b.style)
  });
}

function chainDim212(kind, q) {
  make('tdim', chainData212(kind, q));
  let e = doc.entities.at(-1);
  selected = new Set([e.id]);
  refresh();
  return e;
}

function dimensionCommand(cmd, a) {
  let modes = {
      DIMALIGNED: 'aligned',
      DIMH: 'horizontal',
      DIMV: 'vertical'
    },
    radial = {
      DIMR: 'radius',
      DIMD: 'diameter',
      DIMHOLE: 'hole',
      DIMTHREAD: 'thread'
    };
  if (cmd === 'DIMCONT' || cmd === 'DIMBASE') {
    if (!a.length || a.length > 50) throw Error(syntax[cmd]);
    for (let q of a.map(parsePoint)) chainDim212(cmd === 'DIMCONT' ? 'cont' : 'base', q);
    return true;
  }
  if (modes[cmd]) {
    count(a, 3);
    make('tdim', tdimData(modes[cmd], ...a.map(parsePoint)));
    return true;
  }
  if (cmd === 'DIMANGLE') {
    count(a, 4);
    let [v, b, c] = a.slice(0, 3).map(parsePoint);
    make('tdim', tdimData('angle', v, b, c, {
      offset: number(a[3])
    }));
    return true;
  }
  if (radial[cmd]) {
    let mode = radial[cmd],
      extra = mode === 'hole' || mode === 'thread',
      min = extra ? 3 : 2;
    if (a.length < min || a.length > min + 1) throw Error(syntax[cmd]);
    let src = doc.entities.find(e => e.id === number(a[0]) && visible(e));
    if (!src || !['circle', 'arc'].includes(src.type) || extra && src.type !== 'circle') throw Error(
      'Podaj ID widocznego okręgu lub łuku (otwór/gwint: okrąg).');
    let angle = number(a[1]) * Math.PI / 180;
    if (src.type === 'arc' && norm(angle - src.start) > sweep(src.start, src.end) + 1e-8) throw Error(
      'Kąt poza łukiem.');
    let l = a[min] === undefined ? Math.max(10, dimStyle().height * 3) : number(a[min]);
    if (l < 0) throw Error('Długość linii nie może być ujemna.');
    let props = mode === 'hole' ? {
      qty: number(a[2])
    } : mode === 'thread' ? {
      pitch: number(a[2])
    } : {};
    make('tdim', tdimData(mode, src.c, polar(src.c, src.r, angle), polar(src.c, src.r + l, angle), props));
    return true;
  }
  if (cmd === 'DIMSTYLE') {
    count(a, 4);
    let [precision, height, arrow, gap] = a.map(number), st = {
      precision,
      height,
      arrow,
      gap
    };
    if (!validDimStyle(st)) throw Error('Precyzja 0–4; pozostałe wartości 0.1–100 mm.');
    let next = clone(doc);
    next.dimStyle = st;
    commit(next, [...selected]);
    log('Styl ustawiony dla nowych wymiarów.');
    return true;
  }
  if (['DIMAPPLY', 'DIMTOL', 'DIMFIT'].includes(cmd)) {
    let items = selection();
    if (items.some(e => e.type !== 'tdim')) throw Error('Zaznacz wyłącznie wymiary techniczne 1.4.');
    let off = a.length === 1 && a[0].toUpperCase() === 'OFF';
    if (cmd === 'DIMAPPLY') count(a, 0);
    else if (!off) count(a, cmd === 'DIMTOL' ? 2 : 1);
    let next = clone(doc);
    for (let e of next.entities.filter(e => selected.has(e.id))) {
      if (cmd === 'DIMAPPLY') e.style = dimStyle();
      else if (cmd === 'DIMTOL') {
        if (off) delete e.tol;
        else {
          if (e.mode === 'angle') throw Error('Tolerancje liniowe nie dotyczą kątów.');
          e.tol = {
            plus: number(a[0]),
            minus: number(a[1])
          };
        }
      } else {
        if (off) delete e.fit;
        else {
          if (!['diameter', 'aligned', 'horizontal', 'vertical'].includes(e.mode)) throw Error(
            'Pasowanie dotyczy wymiarów liniowych lub średnic.');
          e.fit = a[0];
        }
      }
    }
    commit(next, [...selected]);
    return true;
  }
  return false;
}

// 1.5: drawing geometry is stored as ordinary editable lines/rectangles/circles.
const drawingLayers = {
  "0": {
    name: 'Kontur',
    color: '#e4edf7'
  },
  "1": {
    name: 'Osie',
    color: '#65d5e5'
  },
  hidden15: {
    name: 'Linie niewidoczne',
    color: '#8fa5bc'
  },
  hatch15: {
    name: 'Kreskowanie',
    color: '#a9bacb'
  }
};

// 2.13: symbole rysunku warsztatowego – chropowatość (PN-EN ISO 1302), tolerancje geometryczne (PN-EN ISO 1101)
// i znak bazy. Symbole powstają ze zwykłych linii, okręgów i tekstów (jedno cofnięcie, zaznaczone razem),
// więc wyglądają tak samo na ekranie, w PDF, SVG i DXF.
const GDT213 = {
  PROSTOLINIOWOSC: ['STRAIGHTNESS', 'PROST', '—'],
  PLASKOSC: ['FLATNESS', 'PLASK', '▱'],
  OKRAGLOSC: ['CIRCULARITY', 'OKR', '○'],
  WALCOWOSC: ['CYLINDRICITY', 'WALC', '⌭'],
  ROWNOLEGLOSC: ['PARALLELISM', 'ROWN', '∥'],
  PROSTOPADLOSC: ['PERPENDICULARITY', 'PROSTOP', '⊥'],
  NACHYLENIE: ['ANGULARITY', 'NACH', '∠'],
  POZYCJA: ['POSITION', 'POZ', '⌖'],
  WSPOLOSIOWOSC: ['CONCENTRICITY', 'WSPOL', '◎'],
  SYMETRIA: ['SYMMETRY', 'SYM', '⌯'],
  BICIE: ['RUNOUT', 'BIC', '↗']
};

function gdtKey213(w) {
  let u = String(w).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Ł/g, 'L');
  for (let [k, [en, short, sym]] of Object.entries(GDT213))
    if (u === k || u === en || u === short || w === sym) return k;
  throw Error('Nieznany symbol tolerancji. Użyj np. PROST, PLASK, OKR, WALC, ROWN, PROSTOP, NACH, POZ, WSPOL, SYM, BIC.');
}

// Symbol tolerancji wpisany w kwadrat o boku s, lewy dolny róg (x0, y0).
function gdtGlyph213(k, x0, y0, s) {
  let L = [],
    C = [],
    m = s * .2,
    cx = x0 + s / 2,
    cy = y0 + s / 2,
    r = s * .3,
    l = (ax, ay, bx, by) => L.push([pt(ax, ay), pt(bx, by)]);
  if (k === 'PROSTOLINIOWOSC') l(x0 + m, cy, x0 + s - m, cy);
  else if (k === 'PLASKOSC') {
    let h = s * .28, d = s * .16;
    l(x0 + m + d, cy + h / 2, x0 + s - m, cy + h / 2), l(x0 + s - m, cy + h / 2, x0 + s - m - d, cy - h / 2);
    l(x0 + s - m - d, cy - h / 2, x0 + m, cy - h / 2), l(x0 + m, cy - h / 2, x0 + m + d, cy + h / 2);
  } else if (k === 'OKRAGLOSC') C.push([pt(cx, cy), r]);
  else if (k === 'WALCOWOSC') {
    let rr = r * .62, u = pt(Math.cos(Math.PI / 3), Math.sin(Math.PI / 3)), nn = pt(-u.y, u.x), len = s * .4;
    C.push([pt(cx, cy), rr]);
    for (let sg of [-1, 1]) {
      let o = addp(pt(cx, cy), mul(nn, sg * rr));
      l(o.x - u.x * len, o.y - u.y * len, o.x + u.x * len, o.y + u.y * len);
    }
  } else if (k === 'ROWNOLEGLOSC') l(x0 + s * .3, y0 + m, x0 + s * .5, y0 + s - m), l(x0 + s * .5, y0 + m, x0 + s * .7, y0 + s - m);
  else if (k === 'PROSTOPADLOSC') l(x0 + m, y0 + m, x0 + s - m, y0 + m), l(cx, y0 + m, cx, y0 + s - m);
  else if (k === 'NACHYLENIE') l(x0 + m, y0 + m, x0 + s - m, y0 + m), l(x0 + m, y0 + m, x0 + s - m, y0 + m + (s - 2 * m) * Math.tan(Math.PI / 6));
  else if (k === 'POZYCJA') C.push([pt(cx, cy), r * .75]), l(x0 + m * .5, cy, x0 + s - m * .5, cy), l(cx, y0 + m * .5, cx, y0 + s - m * .5);
  else if (k === 'WSPOLOSIOWOSC') C.push([pt(cx, cy), r], [pt(cx, cy), r * .5]);
  else if (k === 'SYMETRIA') l(x0 + m, cy, x0 + s - m, cy), l(x0 + m * 1.6, cy + s * .18, x0 + s - m * 1.6, cy + s * .18), l(x0 + m * 1.6, cy - s * .18, x0 + s - m * 1.6, cy - s * .18);
  else if (k === 'BICIE') {
    let a = pt(x0 + m, y0 + m), b = pt(x0 + s - m, y0 + s - m), u = mul(sub(b, a), 1 / dist(a, b)), n = pt(-u.y, u.x), w = s * .15;
    l(a.x, a.y, b.x, b.y);
    let q1 = addp(addp(b, mul(u, -w * 1.6)), mul(n, w * .6)), q2 = addp(addp(b, mul(u, -w * 1.6)), mul(n, -w * .6));
    l(b.x, b.y, q1.x, q1.y), l(b.x, b.y, q2.x, q2.y), l(q1.x, q1.y, q2.x, q2.y);
  }
  return { L, C };
}

function symHeight213() {
  let h = Number(doc.dimStyle?.height ?? $('textHeight')?.value);
  return h > 0 && h <= 100 ? h : 3.5;
}

// Tekst czytelny od dołu lub z prawej strony rysunku (PN-EN ISO 1302): przy kątach, w których
// byłby „do góry nogami”, obróć go o 180° wokół jego środka.
function readable213(t, ang) {
  let a = Math.atan2(Math.sin(ang), Math.cos(ang));
  if (a > -Math.PI / 2 + 1e-9 && a <= Math.PI / 2 + 1e-9) return t;
  let w = textWidth28({ text: t.text, h: t.h, angle: 0 });
  return { ...t, a: addp(t.a, pt(w, t.h * .75)), angle: Math.PI };
}

function symPlace213(P, ang, parts) {
  let c = Math.cos(ang),
    sn = Math.sin(ang),
    W = q => pt(P.x + q.x * c - q.y * sn, P.y + q.x * sn + q.y * c),
    items = [];
  for (let [a, b] of parts.L || []) items.push({ type: 'line', a: W(a), b: W(b) });
  for (let [q, r] of parts.C || []) items.push({ type: 'circle', c: W(q), r });
  for (let t of parts.T || []) items.push({ type: 'text', a: W(t.a), h: t.h, angle: ang + (t.angle || 0), text: t.text });
  return items.map(e => ({ ...e, layer: doc.active }));
}

// Znak chropowatości: wierzchołek w punkcie P na powierzchni, symbol nad powierzchnią przy kącie 0.
function roughItems213(P, value, angDeg = 0, kind = 'M', h = symHeight213()) {
  if (!validText28(value) || value.length > 40) throw Error('Podaj wartość chropowatości, np. Ra 3.2.');
  if (!['M', 'N', 'B'].includes(kind)) throw Error('Rodzaj znaku: M (z usuwaniem materiału), N (bez usuwania) albo B (podstawowy).');
  let t60 = Math.tan(Math.PI / 3),
    H1 = 1.4 * h,
    H2 = 3 * h,
    T = pt(H2 / t60, H2),
    text = /^[0-9.,]+$/.test(value) ? 'Ra ' + value : value,
    tw = textWidth28({ text, h, angle: 0 }),
    L = [[pt(0, 0), pt(-H1 / t60, H1)], [pt(0, 0), T], [T, pt(T.x + tw + h * 1.6, H2)]],
    C = [];
  if (kind === 'M') L.push([pt(-H1 / t60, H1), pt(H1 / t60, H1)]);
  if (kind === 'N') C.push([pt(0, H1 * 2 / 3), H1 / 3]);
  return symPlace213(P, angDeg * Math.PI / 180, {
    L,
    C,
    T: [readable213({ a: pt(T.x + h, H2 - h * 1.3), h, text }, angDeg * Math.PI / 180)]
  });
}

// Ramka tolerancji geometrycznej: lewy dolny róg w P; komórki: symbol | wartość | bazy.
function gdtItems213(P, sym, value, datums = [], h = symHeight213()) {
  let k = gdtKey213(sym);
  if (!validText28(value) || value.length > 20) throw Error('Podaj wartość tolerancji, np. 0.05 albo Ø0.1.');
  if (datums.length > 3 || datums.some(d => !/^[A-Z](-[A-Z])?$/.test(d))) throw Error('Bazy to wielkie litery, np. A B albo A-B (najwyżej trzy).');
  let s = 2 * h,
    tw = t => textWidth28({ text: t, h, angle: 0 }),
    cells = [s, Math.max(s, tw(value) + h), ...datums.map(d => Math.max(s, tw(d) + h))],
    W = cells.reduce((a, b) => a + b, 0),
    L = [[pt(0, 0), pt(W, 0)], [pt(W, 0), pt(W, s)], [pt(W, s), pt(0, s)], [pt(0, s), pt(0, 0)]],
    T = [],
    x = 0,
    g = gdtGlyph213(k, 0, 0, s);
  L.push(...g.L);
  for (let i = 0; i < cells.length; i++) {
    if (i) L.push([pt(x, 0), pt(x, s)]);
    let txt = i === 1 ? value : i > 1 ? datums[i - 2] : null;
    if (txt) T.push({ a: pt(x + h * .5, h * .5), h, text: txt });
    x += cells[i];
  }
  return symPlace213(P, 0, { L, C: g.C, T });
}

// Znak bazy: trójkąt na powierzchni w P, kreska i ramka z literą (ramka zawsze poziomo).
function datumItems213(P, letter, angDeg = 90, h = symHeight213()) {
  if (!/^[A-Z]$/.test(letter)) throw Error('Litera bazy: jedna wielka litera, np. A.');
  let a = angDeg * Math.PI / 180,
    u = pt(Math.cos(a), Math.sin(a)),
    n = pt(-u.y, u.x),
    tri = h * .7,
    at = (al, ac) => addp(P, addp(mul(u, al), mul(n, ac))),
    apex = at(tri * 1.2, 0),
    stem = at(3 * h, 0),
    s = 2 * h,
    // środek ramki: odsunięty od końca kreski w kierunku u tak, by kreska dotykała boku ramki
    k = Math.max(Math.abs(u.x), Math.abs(u.y)) || 1,
    c = addp(stem, mul(u, s / 2 / k)),
    box = [pt(c.x - s / 2, c.y - s / 2), pt(c.x + s / 2, c.y - s / 2), pt(c.x + s / 2, c.y + s / 2), pt(c.x - s / 2, c.y + s / 2)],
    L = [[at(0, -tri), at(0, tri)], [at(0, tri), apex], [apex, at(0, -tri)], [apex, stem]];
  // wypełnienie trójkąta kilkoma kreskami
  for (let i = 1; i < 4; i++) L.push([at(tri * 1.2 * i / 4, -tri * (1 - i / 4)), at(tri * 1.2 * i / 4, tri * (1 - i / 4))]);
  for (let i = 0; i < 4; i++) L.push([box[i], box[(i + 1) % 4]]);
  let items = symPlace213(pt(0, 0), 0, { L });
  items.push({ type: 'text', a: pt(c.x - h * .36, c.y - h * .5), h, angle: 0, text: letter, layer: doc.active });
  return items;
}

function symbolsCommand213(cmd, a) {
  let P = () => parsePoint(a[0]),
    num = (v, d) => v === undefined ? d : (Number.isFinite(Number(v)) ? Number(v) : (() => { throw Error(syntax[cmd]); })());
  if (cmd === 'ROUGH') {
    if (a.length < 2) throw Error(syntax.ROUGH);
    let rest = a.slice(1),
      kind = 'M',
      ang = 0;
    if (/^[MNB]$/i.test(rest.at(-1)) && rest.length > 1) kind = rest.pop().toUpperCase();
    if (rest.length > 1 && Number.isFinite(Number(rest.at(-1)))) ang = Number(rest.pop());
    drawingBatch(roughItems213(P(), rest.join(' '), ang, kind));
    return true;
  }
  if (cmd === 'GDT') {
    if (a.length < 3 || a.length > 6) throw Error(syntax.GDT);
    drawingBatch(gdtItems213(P(), a[1], a[2], a.slice(3).map(d => d.toUpperCase())));
    return true;
  }
  if (cmd === 'DATUM') {
    if (a.length < 2 || a.length > 3) throw Error(syntax.DATUM);
    drawingBatch(datumItems213(P(), a[1].toUpperCase(), num(a[2], 90)));
    return true;
  }
  return false;
}
Object.assign(syntax, {
  ROUGH: 'ROUGH X,Y wartość [kąt] [M|N|B]',
  GDT: 'GDT X,Y symbol wartość [baza baza baza]',
  DATUM: 'DATUM X,Y litera [kąt]'
});

function drawingBatch(items) {
  let next = clone(doc),
    ids = [];
  for (let e of items) {
    let id = e.layer || '0';
    if (!next.layers.some(l => l.id === id)) next.layers.push({
      id,
      ...drawingLayers[id],
      visible: true
    });
    if (!next.layers.find(l => l.id === id).visible) throw Error('Włącz widoczność warstwy ' + id + '.');
    let n = next.next++;
    next.entities.push({
      ...e,
      id: n,
      layer: id
    });
    ids.push(n);
  }
  if (!items.length) throw Error('Brak geometrii.');
  commit(next, ids);
  log(createdText(ids.length));
}
Object.assign(syntax, {
  HATCH: 'HATCH odstęp kąt X,Y X,Y X,Y ...',
  HATCHSEL: 'HATCHSEL odstęp kąt',
  HATCHPICK: 'HATCHPICK X,Y [odstęp kąt]',
  AREA: 'AREA X,Y',
  CENTERLINE: 'CENTERLINE X,Y X,Y',
  HIDDENLINE: 'HIDDENLINE X,Y X,Y',
  VIEWS: 'VIEWS BOX|TUBE FIRST|THIRD X,Y szer. wys. głęb./Øwew. odstęp',
  SECTION: 'SECTION FULL|HALF X,Y długość Øzew. Øwew. odstęp',
  SHEET: 'SHEET',
  SHEETSVG: 'SHEETSVG'
});

function drawingCommand(cmd, a) {
  let D = CadDrawing;
  if (cmd === 'HATCH') {
    if (a.length < 5) throw Error(syntax.HATCH);
    drawingBatch(D.hatch([a.slice(2).map(parsePoint)], number(a[0]), number(a[1])));
    return true;
  }
  if (cmd === 'AREA') {
    count(a, 1);
    areaAt212(parsePoint(a[0]));
    return true;
  }
  if (cmd === 'HATCHPICK') {
    if (a.length !== 1 && a.length !== 3) throw Error(syntax.HATCHPICK);
    hatchAt211(parsePoint(a[0]), a.length === 3 ? {
      spacing: number(a[1]),
      angle: number(a[2])
    } : hatchSettings211());
    return true;
  }
  if (cmd === 'HATCHSEL') {
    count(a, 2);
    drawingBatch(D.hatch(selection().map(D.ring), number(a[0]), number(a[1])));
    return true;
  }
  if (['CENTERLINE', 'HIDDENLINE'].includes(cmd)) {
    count(a, 2);
    drawingBatch([{
      type: 'line',
      a: parsePoint(a[0]),
      b: parsePoint(a[1]),
      layer: cmd === 'CENTERLINE' ? '1' : 'hidden15'
    }]);
    return true;
  }
  if (cmd === 'VIEWS') {
    count(a, 7);
    let method = a[1].toUpperCase();
    let items = D.views(a[0].toUpperCase(), method, parsePoint(a[2]), ...a.slice(3).map(number));
    drawingBatch(items);
    return true;
  }
  if (cmd === 'SECTION') {
    count(a, 6);
    let mode = a[0].toUpperCase();
    if (!['FULL', 'HALF'].includes(mode)) throw Error(syntax.SECTION);
    drawingBatch(D.section(parsePoint(a[1]), ...a.slice(2).map(number), mode === 'HALF'));
    return true;
  }
  if (cmd === 'SHEET') {
    count(a, 0);
    openSheet();
    return true;
  }
  if (cmd === 'SHEETSVG') {
    count(a, 0);
    exportSheet(doc.sheet || D.defaults());
    return true;
  }
  return false;
}
const sheetFields = ['format', 'orientation', 'scale', 'method', 'title', 'author', 'number'];

function getSheet() {
  return Object.fromEntries(sheetFields.map(k => [k, $('sheet_' + k).value]));
}

function sheetBounds() {
  return doc.entities.some(visible) ? extent() : {
    xmin: 0,
    ymin: 0,
    xmax: 0,
    ymax: 0
  };
}

function makeSheet(s) {
  return CadDrawing.sheet(s, sheetBounds(), svgExport().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''));
}

function sheetPreview() {
  try {
    let s = getSheet(),
      l = CadDrawing.layout(s, sheetBounds()),
      svg = makeSheet(s);
    $('sheetImage').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    $('sheetStatus').textContent = l.fit ? `Arkusz ${l.w} × ${l.h} mm · skala ${s.scale}. Rysunek mieści się w polu.` :
      'UWAGA: rysunek nie mieści się w polu. Zmień format lub skalę.';
    $('sheetPrint').disabled = $('sheetExport').disabled = !l.fit;
    return l;
  } catch (e) {
    $('sheetStatus').textContent = e.message;
    $('sheetPrint').disabled = $('sheetExport').disabled = true;
    return null;
  }
}

function openSheet() {
  let s = doc.sheet || CadDrawing.defaults();
  for (let k of sheetFields) $('sheet_' + k).value = s[k];
  sheetPreview();
  if (!$('sheetDialog').open) $('sheetDialog').showModal();
}

function persistSheet(s) {
  if (!CadDrawing.validSheet(s)) throw Error('Nieprawidłowe ustawienia arkusza.');
  let next = clone(doc);
  next.sheet = s;
  commit(next, [...selected]);
}

function exportSheet(s) {
  if (!CadDrawing.layout(s, sheetBounds()).fit) throw Error('Rysunek nie mieści się w arkuszu.');
  return saveFile('sheet', 'arkusz.svg', makeSheet(s), 'image/svg+xml');
}
$('sheetUI').onclick = openSheet;
$('sheetClose').onclick = () => $('sheetDialog').close();
for (let k of sheetFields) $('sheet_' + k).onchange = sheetPreview;
$('sheetSave').onclick = () => {
  try {
    persistSheet(getSheet());
    sheetPreview();
    log('Zapisano ustawienia arkusza w projekcie.');
  } catch (e) {
    $('sheetStatus').textContent = e.message;
  }
};
$('sheetExport').onclick = () => {
  try {
    exportSheet(getSheet());
  } catch (e) {
    $('sheetStatus').textContent = e.message;
  }
};
$('sheetPrint').onclick = () => {
  let l = sheetPreview();
  if (!l?.fit) return;
  let s = getSheet();
  $('printPage').style.width = l.w + 'mm';
  $('printPage').style.height = l.h + 'mm';
  $('printStyle').textContent = `@page {size:${l.w}mm ${l.h}mm;margin:0;}`;
  let img = $('printImage');
  img.onload = () => {
    img.onload = null;
    $('sheetDialog').close();
    window.print();
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(makeSheet(s));
};
for (let [id, cmd, q, v] of [
    ['hatchUI', 'HATCHSEL', 'Zaznacz zamknięte prostokąty lub okręgi; odstęp i kąt', '3 45'],
    ['hatchPolyUI', 'HATCH', 'Odstęp, kąt i kolejne wierzchołki prostego wielokąta', '3 45 0,0 40,0 40,30 0,30'],
    ['centerUI', 'CENTERLINE', 'Dwa punkty osi X,Y', '0,0 100,0'],
    ['hiddenUI', 'HIDDENLINE', 'Dwa punkty linii niewidocznej', '0,0 100,0'],
    ['viewsUI', 'VIEWS',
      'BOX lub TUBE; FIRST (Europa) lub THIRD (USA); punkt, szerokość/Øzew., wysokość, głębokość/Øwew., odstęp',
      'BOX FIRST 0,0 60 40 30 20'
    ],
    ['sectionUI', 'SECTION', 'FULL lub HALF; punkt osi z lewej, długość, Øzew., Øwew., odstęp kreskowania',
      'FULL 0,0 80 50 30 3'
    ]
  ]) $(id).onclick = () => promptCmd(cmd, q, v);

// 1.6: parametric parts are inserted as a single undoable batch of editable entities.
Object.assign(syntax, {
  PART: 'PART typ X,Y parametry... | PART (biblioteka)',
  PARTS: 'PARTS (lista części i parametrów)'
});

function partsCommand(cmd, a) {
  if (cmd === 'PARTS') {
    count(a, 0);
    for (let [k, s] of Object.entries(CadParts.catalog)) log(k + ' — ' + s.name + ' | ' + s.fields.map(f => f.key).join(
      ' '));
    return true;
  }
  if (cmd !== 'PART') return false;
  if (!a.length) {
    openParts();
    return true;
  }
  let kind = a[0].toUpperCase(),
    spec = CadParts.catalog[kind];
  if (!Object.hasOwn(CadParts.catalog, kind) || a.length !== 2 + spec.fields.length) throw Error('PART typ X,Y ' + (
    Object.hasOwn(CadParts.catalog, kind) ? spec.fields.map(f => f.key).join(' ') : 'parametry; wpisz PARTS'));
  drawingBatch(CadParts.generate(kind, parsePoint(a[1]), a.slice(2).map(number)));
  log('Wstawiono: ' + spec.name);
  return true;
}
let partInputs = [],
  partPresets = {};

function partValues() {
  return partInputs.map(e => {
    if (!e.value.trim()) throw Error('Uzupełnij wszystkie wymiary.');
    return number(e.value);
  });
}

function partRefresh() {
  try {
    let kind = $('partKind').value,
      values = partValues(),
      items = CadParts.generate(kind, pt(0, 0), values);
    let xy = $('partOrigin').value.trim();
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+),[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(xy) || xy.split(',').some(v => !Number
        .isFinite(Number(v)) || Math.abs(Number(v)) > 1e7)) throw Error('Podaj punkt X,Y (np. 0,0).');
    $('partPreview').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(CadParts.preview(items));
    $('partPreview').hidden = false;
    $('partStatus').textContent = items.length + ' edytowalnych obiektów · mm';
    $('partInsert').disabled = false;
    $('partCommand').textContent = 'PART ' + kind + ' ' + xy + ' ' + values.join(' ');
    partPresets[kind] = values;
  } catch (e) {
    $('partPreview').hidden = true;
    $('partStatus').textContent = e.message;
    $('partInsert').disabled = true;
    $('partCommand').textContent = '';
  }
}

function partFields() {
  let kind = $('partKind').value,
    spec = CadParts.catalog[kind];
  partInputs = [];
  $('partFields').replaceChildren();
  spec.fields.forEach((f, i) => {
    let label = document.createElement('label'),
      input = document.createElement('input');
    label.textContent = tr25(f.label) + (f.integer ? ' (szt.)' : ' (mm)');
    input.type = 'number';
    input.min = f.integer ? '1' : '0.1';
    input.max = f.integer ? '128' : '10000';
    input.step = f.integer ? '1' : 'any';
    input.value = String(partPresets[kind]?.[i] ?? f.value);
    input.oninput = partRefresh;
    label.append(input);
    $('partFields').append(label);
    partInputs.push(input);
  });
  partRefresh();
}

function openParts() {
  if (!$('partDialog').open) {
    if (!Object.hasOwn(CadParts.catalog, $('partKind').value)) $('partKind').value = 'BOLT';
    partFields();
    $('partDialog').showModal();
  }
}
for (let [k, s] of Object.entries(CadParts.catalog)) $('partKind').add(new Option(tr25(s.name), k));
$('partOrigin').value = '0,0';
$('partKind').value = 'BOLT';
$('partKind').onchange = partFields;
$('partOrigin').oninput = partRefresh;
$('partsUI').onclick = openParts;
$('partClose').onclick = () => $('partDialog').close();
$('partReset').onclick = () => {
  delete partPresets[$('partKind').value];
  partFields();
};
$('partInsert').onclick = () => {
  partRefresh();
  if (!$('partInsert').disabled && command($('partCommand').textContent)) {
    $('partDialog').close();
    fit();
  } else if (!$('partInsert').disabled) {
    $('partStatus').textContent = 'Nie wstawiono części. Sprawdź warstwy i limit obiektów w konsoli.';
  }
};

function executeCommand(cmd, a) {
  if (command19(cmd, a)) return;
  if (cmd === 'DXFIMPORT') {
    count(a, 0);
    openDXF18();
    return;
  }
  if (electricalCommand(cmd, a)) return;
  if (partsCommand(cmd, a)) return;
  if (symbolsCommand213(cmd, a)) return;
  if (drawingCommand(cmd, a)) return;
  if (dimensionCommand(cmd, a)) return;
  if (advanced(cmd, a)) return;
  if (textCommand28(cmd, a)) return;
  let p, q, r;
  switch (cmd) {
    case 'LINE':
    case 'RECT':
      count(a, 2);
      p = parsePoint(a[0]);
      q = parsePoint(a[1]);
      if (!dist(p, q) || (cmd === 'RECT' && (p.x === q.x || p.y === q.y))) throw Error('Niewłaściwe wymiary.');
      make(cmd.toLowerCase(), {
        a: p,
        b: q
      });
      break;
    case 'CIRCLE':
      count(a, 2);
      p = parsePoint(a[0]);
      r = number(a[1]);
      if (r <= 0) throw Error('Promień > 0.');
      make('circle', {
        c: p,
        r
      });
      break;
    case 'ARC':
      count(a, 4);
      p = parsePoint(a[0]);
      r = number(a[1]);
      if (r <= 0) throw Error('Promień > 0.');
      make('arc', {
        c: p,
        r,
        start: number(a[2]) * Math.PI / 180,
        end: number(a[3]) * Math.PI / 180
      });
      break;
    case 'DIM':
      count(a, 3);
      p = parsePoint(a[0]);
      q = parsePoint(a[1]);
      if (!dist(p, q)) throw Error('Punkty muszą być różne.');
      make('dim', {
        a: p,
        b: q,
        offset: number(a[2])
      });
      break;
    case 'MOVE':
    case 'COPY':
      count(a, 1);
      transform(cmd, vector(a[0]));
      break;
    case 'ROTATE':
    case 'SCALE': {
      if (a.length < 1 || a.length > 2) throw Error(syntax[cmd]);
      let k = number(a[0]),
        center = a[1] ? parsePoint(a[1]) : pt(0, 0);
      if (cmd === 'ROTATE') transform(cmd, k, center);
      else {
        if (k <= 0) throw Error('Skala musi być dodatnia.');
        replaceSelection(selection(), e => mapped(e, p => addp(center, mul(sub(p, center), k)), k));
      }
      break;
    }
    case 'TRIM':
    case 'EXTEND':
      editLine(cmd, a);
      break;
    case 'ARRAY': {
      let items = selection(),
        mode = a[0]?.toUpperCase(),
        fns = [];
      if (mode === 'RECT') {
        count(a, 5);
        let cols = number(a[1]),
          rows = number(a[2]),
          dx = number(a[3]),
          dy = number(a[4]);
        if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < 1 || rows < 1 || cols * rows < 2 || cols *
          rows > 500 || cols > 1 && !dx || rows > 1 && !dy) throw Error(
          'Szyk: 2–500 pozycji, całkowite wiersze/kolumny, niezerowy skok w powielanym kierunku.');
        for (let y = 0; y < rows; y++)
          for (let x = 0; x < cols; x++)
            if (x || y) fns.push(e => mapped(e, p => addp(p, pt(x * dx, y * dy))));
      } else if (mode === 'POLAR') {
        count(a, 4);
        let c = parsePoint(a[1]),
          n = number(a[2]),
          angle = number(a[3]);
        if (!Number.isInteger(n) || n < 2 || n > 500 || !angle || Math.abs(angle) > 360) throw Error(
          'Szyk: 2–500 pozycji, kąt od -360 do 360 bez zera.');
        let step = angle / (Math.abs(angle) === 360 ? n : n - 1);
        for (let i = 1; i < n; i++) fns.push(e => rotated(e, c, step * i));
      } else throw Error(syntax.ARRAY);
      arrayCopies(items, fns);
      break;
    }
    case 'DELETE':
      count(a, 0);
      remove();
      break;
    case 'UNDO':
      count(a, 0);
      undo();
      break;
    case 'REDO':
      count(a, 0);
      redo();
      break;
    case 'FIT':
      count(a, 0);
      fit();
      break;
    case 'HELP':
      count(a, 0);
      if (!$('helpDialog').open) openHelp27();
      break;
    case 'LAYLOCK':
    case 'LAYUNLOCK': {
      if (!a.length) throw Error(syntax[cmd]);
      let q = a.join(' ').toLowerCase(),
        l = doc.layers.find(x => x.id.toLowerCase() === q || x.name.toLowerCase() === q);
      if (!l) throw Error('Nie ma takiej warstwy.');
      setLayerLock212(l.id, cmd === 'LAYLOCK');
      break;
    }
    case 'SELECT': {
      if (!a.length) throw Error(syntax.SELECT);
      if (a.length === 1 && a[0].toUpperCase() === 'ALL') selected = new Set(doc.entities.filter(selectable).map(e => e
        .id));
      else if (a.length === 1 && a[0].toUpperCase() === 'NONE') selected.clear();
      else {
        let ids = a.map(number);
        if (ids.some(id => !doc.entities.some(e => e.id === id && visible(e)))) throw Error(
          'Nie ma widocznego obiektu o podanym ID.');
        if (ids.some(id => doc.entities.some(e => e.id === id && locked212(e)))) throw Error(
          'Obiekt leży na zablokowanej warstwie. Odblokuj warstwę (kłódka w panelu WARSTWY).');
        selected = new Set(ids);
      }
      refresh();
      break;
    }
    case 'POINT':
      count(a, 1);
      if (!['line', 'rect', 'circle', 'arc', 'dim', 'dimaligned', 'dimhorizontal', 'dimvertical', 'dimcont', 'dimbase', 'dimrough', 'dimgdt', 'dimdatum', 'area', 'poly', 'polygon',
          'measure'
        ].includes(tool)) throw Error('Wybierz narzędzie rysowania.');
      p = parsePoint(a[0]);
      if (addPoint(p) === false) throw Error('Punkt odrzucony.');
      break;
    default:
      throw Error('Nieznane polecenie. Wpisz HELP.');
  }
}
$('cmdForm').onsubmit = e => {
  e.preventDefault();
  let s = $('cmd').value.trim();
  if (s) command(s);
  $('cmd').value = '';
  updateCommandHint();
};
$('cmd').addEventListener('input', updateCommandHint);
$('cmd').addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    if (historyIndex === cmdHistory.length) historyDraft = $('cmd').value;
    historyIndex = Math.max(0, Math.min(cmdHistory.length, historyIndex + (e.key === 'ArrowUp' ? -1 : 1)));
    $('cmd').value = cmdHistory[historyIndex] ?? historyDraft;
    updateCommandHint();
  } else if (e.key === 'Tab' && !e.shiftKey) {
    let m = suggestions($('cmd').value);
    if (m.length && !/\s/.test($('cmd').value)) {
      e.preventDefault();
      $('cmd').value = m[0] + ' ';
      updateCommandHint();
    }
  } else if (e.key === 'Escape') {
    $('cmd').value = '';
    updateCommandHint();
  }
});
$('scaleUI').onclick = () => promptCmd('SCALE', 'Współczynnik i opcjonalny środek X,Y', '2 0,0');
$('rotateUI').onclick = () => promptCmd('ROTATE', 'Kąt w stopniach i opcjonalny środek X,Y', '90 0,0');
$('arrayRectUI').onclick = () => promptCmd('ARRAY RECT', 'Kolumny, wiersze, skok X i skok Y', '3 2 20 20');
$('arrayPolarUI').onclick = () => promptCmd('ARRAY POLAR', 'Środek X,Y, liczba pozycji, kąt całkowity', '0,0 6 360');
for (let c of ['TRIM', 'EXTEND']) $(c.toLowerCase() + 'UI').onclick = () => promptCmd(c,
  'ID linii, ID granicy, START lub END', [...selected].slice(0, 2).join(' ') + ' END');
$('pointUI').onclick = () => promptCmd('POINT',
  'Dokładny punkt dla aktywnego narzędzia (X,Y lub @dX,dY lub @długość<kąt)', '0,0');

function validate(d) {
  const fail = () => {
    throw Error('Nieprawidłowy plik projektu CAD Mechanik EDU.');
  };
  const n = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 1e8,
    p = x => x && n(x.x) && n(x.y);
  if (!d || ![1, 2, 3, 4].includes(d.version) || !Array.isArray(d.layers) || !d.layers.length || d.layers.length > 100 || !
    Array.isArray(d.entities) || d.entities.length > 10000 || !Number.isSafeInteger(d.next) || d.next < 1) fail();
  if (d.dimStyle !== undefined && (d.version < 2 || !validDimStyle(d.dimStyle))) fail();
  if (d.sheet !== undefined && (d.version < 3 || !CadDrawing.validSheet(d.sheet))) fail();
  if (d.layers.some(l => l && ['hidden15', 'hatch15'].includes(l.id)) && d.version < 3) fail();
  let ids = new Set(),
    ls = new Set();
  for (let l of d.layers) {
    if (!l || typeof l.id !== 'string' || ls.has(l.id) || typeof l.name !== 'string' || l.name.length > 80 || !
      /^#[0-9a-f]{6}$/i.test(l.color) || typeof l.visible !== 'boolean' || l.locked !== undefined && typeof l.locked !==
      'boolean') fail();
    ls.add(l.id);
  }
  if (!ls.has(d.active)) fail();
  for (let e of d.entities) {
    if (!e || !Number.isSafeInteger(e.id) || e.id < 1 || ids.has(e.id) || e.id >= d.next || !ls.has(e.layer)) fail();
    ids.add(e.id);
    if (['line', 'rect', 'dim'].includes(e.type)) {
      if (!p(e.a) || !p(e.b) || !dist(e.a, e.b) || e.type === 'rect' && (e.a.x === e.b.x || e.a.y === e.b.y) || e
        .type === 'dim' && !n(e.offset)) fail();
    } else if (e.type === 'tdim') {
      if (d.version < 2) fail();
      validateTechnical(e, n, p, fail);
    } else if (['circle', 'arc'].includes(e.type)) {
      if (!p(e.c) || !n(e.r) || e.r <= 0 || e.type === 'arc' && (!n(e.start) || !n(e.end))) fail();
    } else if (e.type === 'text') {
      if (d.version < 4 || !p(e.a) || !n(e.h) || e.h <= 0 || e.h > 1e4 || !n(e.angle) || !validText28(e.text)) fail();
    } else fail();
    if (e.assoc !== undefined && (!['dim', 'tdim'].includes(e.type) || !validAssoc211(e.assoc))) fail();
  }
  return d;
}

function validAssoc211(a) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return false;
  let ks = Object.keys(a);
  return ks.length > 0 && ks.every(k => ['a', 'b', 'c'].includes(k) && a[k] && Number.isSafeInteger(a[k].id) && a[k]
    .id > 0 && Number.isInteger(a[k].i) && a[k].i >= 0 && a[k].i < 1000 && ['END', 'MID', 'CEN', 'QUAD'].includes(a[k]
      .kind));
}

function download(name, data, type) {
  let url = URL.createObjectURL(new Blob([data], {
      type
    })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const desktop = window.cadDesktop;

function importProject(text, name = 'projekt') {
  let d = validate(JSON.parse(text));
  checkpoint();
  doc = d;
  resetPoint();
  selected.clear();
  changed();
  fit();
  log('Wczytano: ' + name);
}
async function saveFile(kind, name, data, mime) {
  try {
    if (desktop) {
      const result = await desktop.saveFile(kind, data);
      if (result) log('Zapisano: ' + result.name);
    } else {
      download(name, data, mime);
    }
  } catch (e) {
    log('Błąd zapisu: ' + e.message);
  }
}
$('save').onclick = () => saveFile('project', 'projekt.cad-edu.json', JSON.stringify(doc, null, 2), 'application/json');
$('load').onclick = async () => {
  if (!desktop) {
    $('file').click();
    return;
  }
  try {
    const result = await desktop.openProject();
    if (result) importProject(result.data, result.name);
  } catch (e) {
    log('Błąd importu: ' + e.message);
  }
};
$('file').onchange = async e => {
  try {
    let f = e.target.files[0];
    if (!f) return;
    if (f.size > 8e6) throw Error('Plik jest za duży.');
    importProject(await f.text(), f.name);
  } catch (e) {
    log('Błąd importu: ' + e.message);
  } finally {
    $('file').value = '';
  }
};
if (desktop) {
  $('platform').textContent = 'DESKTOP';
  $('storageInfo').textContent = 'Zapis automatyczny na tym komputerze. Projekty przenoś w plikach JSON.';
  desktop.onMenu(action => {
    if (action === 'updateUI') return;
    if (action === 'pasteInPlace' || action === 'selectAllObjects') {
      if (document.querySelector('dialog[open]')) return;
      try {
        action === 'pasteInPlace' ? pasteStart210(true) : selectAll210();
      } catch (err) {
        log(tr25(err.message));
      }
      draw();
      return;
    }
    if (action === 'help') {
      if (!$('helpDialog').open) openHelp27();
      return;
    }
    if ($('modelDialog').open) {
      const m = {
        new: 'm19Clear',
        load: 'm19Open',
        save: 'm19Save',
        undo: 'm19Undo',
        redo: 'm19Redo'
      };
      if (m[action]) $(m[action]).click();
      else if (action === 'help' && !$('helpDialog').open) openHelp27('modelDialog');
      return;
    }
    if (action === 'svg' || action === 'dxf') {
      const sel = $('export');
      sel.value = action.toUpperCase();
      sel.dispatchEvent(new Event('change'));
    } else if (action === 'help') {
      if (!$('helpDialog').open) $('help').click();
    } else $(action)?.click();
  });
}

function resetPoint() {
  lastPoint = pt(0, 0);
  $('lastPoint').textContent = 'Punkt bazowy: 0.000, 0.000';
}

function newProject() {
  checkpoint();
  doc = base();
  resetPoint();
  selected.clear();
  setTool('select');
  changed();
  fit();
  log('Nowy rysunek.');
}
$('new').onclick = () => {
  if (!doc.entities.length) {
    newProject();
    return;
  }
  $('newText').textContent = tr25(
      'Bieżący rysunek zostanie wyczyszczony. Jeśli chcesz go zachować, najpierw zapisz projekt do pliku JSON.') +
    ' (' + objectsText(doc.entities.length) + ')';
  $('newDialog').showModal();
  $('newConfirm').focus();
};
$('newConfirm').onclick = () => {
  $('newDialog').close();
  newProject();
};
$('newCancel').onclick = () => $('newDialog').close();
$('newSaveFirst').onclick = () => {
  $('save').click();
  $('newSaveFirst').textContent = tr25('Zapisano – możesz utworzyć nowy');
};

function svgExport() {
  let b = extent(),
    pad = 12,
    f = x => Number(x.toFixed(5)),
    xy = p => `${f(p.x)} ${f(-p.y)}`,
    line = (a, b) => `<path d="M ${xy(a)} L ${xy(b)}"/>`;
  let parts = [];
  for (let e of doc.entities.filter(visible)) {
    let s = '',
      color = layer(e).color;
    if (color.toLowerCase() === '#e4edf7') color = '#202b36';
    if (e.type === 'line') s = line(e.a, e.b);
    if (e.type === 'rect') {
      let c = corners(e);
      s = `<path d="M ${c.map(xy).join(' L ')} Z"/>`;
    }
    if (e.type === 'circle') s = `<circle cx="${f(e.c.x)}" cy="${f(-e.c.y)}" r="${f(e.r)}"/>`;
    if (e.type === 'arc') {
      let a = polar(e.c, e.r, e.start),
        z = polar(e.c, e.r, e.end),
        sw = sweep(e.start, e.end);
      s = sw > TAU - 1e-8 ? `<circle cx="${f(e.c.x)}" cy="${f(-e.c.y)}" r="${f(e.r)}"/>` :
        `<path d="M ${xy(a)} A ${f(e.r)} ${f(e.r)} 0 ${sw>Math.PI?1:0} 0 ${xy(z)}"/>`;
    }
    if (e.type === 'tdim') {
      let g = technicalGeom(e);
      s = g.lines.map(([a, b]) => line(a, b)).join('') +
        `<text x="${f(g.label.x)}" y="${f(-g.label.y)}" font-size="${g.height}" text-anchor="middle" stroke="none" fill="${color}">${g.text.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`;
    }
    if (e.type === 'text') {
      let deg = f(-e.angle * 180 / Math.PI);
      s = `<text x="${f(e.a.x)}" y="${f(-e.a.y)}" font-size="${f(e.h)}" font-family="DejaVu Sans, Arial, sans-serif" stroke="none" fill="${color}"${deg ? ` transform="rotate(${deg} ${f(e.a.x)} ${f(-e.a.y)})"` : ''}>${e.text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</text>`;
    }
    if (e.type === 'dim') {
      let g = dimGeom(e);
      s = line(e.a, g.a) + line(e.b, g.b) + line(g.a, g.b) +
        `<text x="${f(g.mid.x)}" y="${f(-g.mid.y-2)}" font-size="3" text-anchor="middle" stroke="none" fill="${color}">${g.len.toFixed(2)} mm</text>`;
    }
    parts.push(
      `<g fill="none" stroke="${color}" stroke-width="${e.layer==='hatch15'?0.18:0.35}"${e.layer==='1'?' stroke-dasharray="5 2 1 2"':e.layer==='hidden15'?' stroke-dasharray="4 2"':''}>${s}</g>`
      );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(b.xmax-b.xmin+2*pad)}mm" height="${f(b.ymax-b.ymin+2*pad)}mm" viewBox="${f(b.xmin-pad)} ${f(-b.ymax-pad)} ${f(b.xmax-b.xmin+2*pad)} ${f(b.ymax-b.ymin+2*pad)}">${parts.join('\n')}</svg>`;
}

function dxfText28(t) {
  return [...t.replace(/Ø/g, '%%c').replace(/°/g, '%%d').replace(/±/g, '%%p')].map(ch => {
    let c = ch.codePointAt(0);
    if (c < 128) return ch;
    if (c > 0xffff) return '?';
    return '\\U+' + c.toString(16).toUpperCase().padStart(4, '0');
  }).join('');
}

function dxfExport() {
  let a = [],
    p = (code, v) => a.push(String(code), String(v)),
    point = (x, code = 10) => {
      p(code, x.x);
      p(code + 10, x.y);
      p(code + 20, 0);
    };
  let used = new Set(['0']),
    names = new Map();
  for (let [i, l] of doc.layers.entries()) {
    let name = l.name.normalize('NFKD').replace(/[^a-zA-Z0-9_ -]/g, '_').trim().slice(0, 70) || 'LAYER_' + i,
      baseName = name,
      j = 1;
    while (used.has(name.toUpperCase())) name = baseName + '_' + j++;
    used.add(name.toUpperCase());
    names.set(l.id, name);
  }

  function ent(t, e) {
    p(0, t);
    p(8, names.get(e.layer));
  }

  function line(e, x, y) {
    ent('LINE', e);
    point(x);
    point(y, 11);
  }
  p(0, 'SECTION');
  p(2, 'HEADER');
  p(9, '$ACADVER');
  p(1, 'AC1018');
  p(9, '$INSUNITS');
  p(70, 4);
  p(0, 'ENDSEC');
  p(0, 'SECTION');
  p(2, 'TABLES');
  p(0, 'TABLE');
  p(2, 'LTYPE');
  p(70, 3);
  p(0, 'LTYPE');
  p(2, 'CONTINUOUS');
  p(70, 0);
  p(3, 'Solid line');
  p(72, 65);
  p(73, 0);
  p(40, 0);
  for (let [name, pattern] of [
      ['EDU_CENTER', [5, -2, 1, -2]],
      ['EDU_HIDDEN', [4, -2]]
    ]) {
    p(0, 'LTYPE');
    p(2, name);
    p(70, 0);
    p(3, name);
    p(72, 65);
    p(73, pattern.length);
    p(40, pattern.reduce((n, v) => n + Math.abs(v), 0));
    for (let v of pattern) {
      p(49, v);
      p(74, 0);
    }
  }
  p(0, 'ENDTAB');
  p(0, 'TABLE');
  p(2, 'LAYER');
  p(70, doc.layers.length + 1);
  p(0, 'LAYER');
  p(2, '0');
  p(70, 0);
  p(62, 7);
  p(6, 'CONTINUOUS');
  for (let l of doc.layers) {
    p(0, 'LAYER');
    p(2, names.get(l.id));
    p(70, 0);
    p(62, l.id === '1' ? 4 : l.id === '2' ? 2 : 7);
    p(420, parseInt(l.color.slice(1), 16));
    p(6, l.id === '1' ? 'EDU_CENTER' : l.id === 'hidden15' ? 'EDU_HIDDEN' : 'CONTINUOUS');
    p(370, l.id === 'hatch15' ? 18 : 35);
  }
  p(0, 'ENDTAB');
  p(0, 'ENDSEC');
  p(0, 'SECTION');
  p(2, 'ENTITIES');
  for (let e of doc.entities.filter(visible)) {
    if (e.type === 'line') line(e, e.a, e.b);
    if (e.type === 'rect') {
      let c = corners(e);
      for (let i = 0; i < 4; i++) line(e, c[i], c[(i + 1) % 4]);
    }
    if (e.type === 'circle' || e.type === 'arc') {
      let full = e.type === 'circle' || sweep(e.start, e.end) > TAU - 1e-8;
      ent(full ? 'CIRCLE' : 'ARC', e);
      point(e.c);
      p(40, e.r);
      if (!full) {
        p(50, norm(e.start) * 180 / Math.PI);
        p(51, norm(e.end) * 180 / Math.PI);
      }
    }
    if (e.type === 'tdim') {
      let g = technicalGeom(e);
      for (let [x, y] of g.lines) line(e, x, y);
      ent('TEXT', e);
      point(g.label);
      p(40, g.height);
      p(72, 1);
      point(g.label, 11);
      p(1, g.text.replace(/Ø/g, '%%c').replace(/°/g, '%%d').replace(/±/g, '%%p').replace(/×/g, 'x'));
    }
    if (e.type === 'dim') {
      let g = dimGeom(e);
      line(e, e.a, g.a);
      line(e, e.b, g.b);
      line(e, g.a, g.b);
      ent('TEXT', e);
      point(addp(g.mid, pt(0, 2)));
      p(40, 3);
      p(1, g.len.toFixed(2) + ' mm');
    }
    if (e.type === 'text') {
      ent('TEXT', e);
      point(e.a);
      p(40, e.h);
      p(1, dxfText28(e.text));
      if (Math.abs(e.angle) > 1e-12) p(50, norm(e.angle) * 180 / Math.PI);
    }
  }
  p(0, 'ENDSEC');
  p(0, 'EOF');
  return a.join('\r\n') + '\r\n';
}
$('export').onchange = e => {
  if (e.target.value === 'SVG') saveFile('svg', 'rysunek.svg', svgExport(), 'image/svg+xml');
  if (e.target.value === 'DXF') saveFile('dxf', 'rysunek.dxf', dxfExport(), 'application/dxf');
  e.target.value = '';
};
const eq = (a, b) => Math.abs(a - b) < .05,
  near = (a, b) => dist(a, b) < .05,
  all = () => doc.entities.filter(visible),
  circ = (x, y, r) => all().some(e => e.type === 'circle' && near(e.c, pt(x, y)) && eq(e.r, r)),
  rect = (x, y, w, h) => all().some(e => e.type === 'rect' && eq(Math.min(e.a.x, e.b.x), x) && eq(Math.min(e.a.y, e.b
    .y), y) && eq(Math.abs(e.a.x - e.b.x), w) && eq(Math.abs(e.a.y - e.b.y), h)),
  ln = (x, y, X, Y) => all().some(e => e.type === 'line' && (near(e.a, pt(x, y)) && near(e.b, pt(X, Y)) || near(e.b, pt(
    x, y)) && near(e.a, pt(X, Y)))),
  dim = (x, y, X, Y) => all().some(e => e.type === 'dim' && (near(e.a, pt(x, y)) && near(e.b, pt(X, Y)) || near(e.b, pt(
    x, y)) && near(e.a, pt(X, Y))) && Math.abs(e.offset) >= 5);
const missions = [{
  name: '01 · Linia i współrzędne',
  text: 'Narysuj linię od (0,0) do (100,0).\nCel: odcinek o długości 100 mm.',
  checks: [
    ['Linia od (0,0) do (100,0)', () => ln(0, 0, 100, 0)]
  ]
}, {
  name: '02 · Płytka montażowa',
  text: 'Prostokąt 100 × 60 mm od (0,0). Dwa otwory Ø10: środki (15,30) i (85,30).',
  checks: [
    ['Kontur 100 × 60', () => rect(0, 0, 100, 60)],
    ['Lewy otwór Ø10', () => circ(15, 30, 5)],
    ['Prawy otwór Ø10', () => circ(85, 30, 5)]
  ]
}, {
  name: '03 · Tarcza hamulcowa',
  text: 'Widok uproszczony: środek (0,0), średnica zewnętrzna 240 mm, otwór centralny Ø60. Cztery otwory Ø12 w punktach (50,0), (-50,0), (0,50), (0,-50). Wymiary wyłącznie ćwiczeniowe.',
  checks: [
    ['Kontur Ø240', () => circ(0, 0, 120)],
    ['Otwór centralny Ø60', () => circ(0, 0, 30)], ...[
      [50, 0],
      [-50, 0],
      [0, 50],
      [0, -50]
    ].map(([x, y]) => [`Otwór Ø12 (${x},${y})`, () => circ(x, y, 6)])
  ]
}, {
  name: '04 · Tuleja cylindrowa',
  text: 'Widok od czoła: dwa współśrodkowe okręgi o średnicach 80 i 50 mm. Środek (0,0).',
  checks: [
    ['Średnica zewnętrzna Ø80', () => circ(0, 0, 40)],
    ['Średnica wewnętrzna Ø50', () => circ(0, 0, 25)]
  ]
}, {
  name: '05 · Wymiarowanie płytki',
  text: 'Narysuj prostokąt 120 × 50 od (0,0). Zwymiaruj dolny oraz prawy bok. Odsuń każdą linię wymiarową przynajmniej 5 mm.',
  checks: [
    ['Prostokąt 120 × 50', () => rect(0, 0, 120, 50)],
    ['Wymiar poziomy', () => dim(0, 0, 120, 0)],
    ['Wymiar pionowy', () => dim(120, 0, 120, 50)]
  ]
}, {
  name: '06 · Wałek stopniowany',
  text: 'Uproszczony widok boczny. Narysuj połączone odcinki konturu przez punkty (0,-10), (40,-10), (40,-20), (100,-20), (100,20), (40,20), (40,10), (0,10), (0,-10).',
  checks: (() => {
    let p = [
      [0, -10],
      [40, -10],
      [40, -20],
      [100, -20],
      [100, 20],
      [40, 20],
      [40, 10],
      [0, 10],
      [0, -10]
    ];
    return p.slice(0, -1).map((a, i) => [`Odcinek ${i+1}`, () => ln(...a, ...p[i + 1])]);
  })()
}];
missions.push({
  name: '07 · Nakrętka sześciokątna',
  text: 'Utwórz sześciokąt o środku (0,0), promieniu 20 mm, pierwszy wierzchołek (20,0). Dodaj centralny otwór Ø16. Wymiary ćwiczeniowe.',
  checks: [...G.path(G.polygon(pt(0, 0), 20, 6), true).map((e, i) => ['Bok ' + (i + 1), () => ln(e.a.x, e.a.y, e.b
    .x, e.b.y)]), ['Otwór Ø16', () => circ(0, 0, 8)]]
}, {
  name: '08 · Zaokrąglenie narożnika',
  text: 'Dwie linie: (0,0)–(40,0) i (40,0)–(40,40). Zaokrąglij wspólny narożnik promieniem 10 mm (FILLET). Sprawdź ID linii.',
  checks: [
    ['Linia pozioma skrócona', () => ln(0, 0, 30, 0)],
    ['Linia pionowa skrócona', () => ln(40, 10, 40, 40)],
    ['Łuk R10', () => all().some(e => e.type === 'arc' && near(e.c, pt(30, 10)) && eq(e.r, 10) && eq(sweep(e
      .start, e.end), Math.PI / 2) && near(polar(e.c, e.r, e.start), pt(30, 0)) && near(polar(e.c, e.r, e
      .end), pt(40, 10)))]
  ]
}, {
  name: '09 · Odsunięcie pierścienia',
  text: 'Narysuj okrąg R25 o środku (0,0). Odsuń go o +5 mm i -5 mm względem pierwotnego okręgu. Oczekiwane trzy okręgi współśrodkowe.',
  checks: [...[20, 25, 30].map(r => ['Okrąg R' + r, () => circ(0, 0, r)])]
});
missions.push({
  name: '10 · Współrzędne względne',
  text: 'Na pustym rysunku wykonaj kontur 60 × 30 mm z punktu (10,10) za pomocą PLINE i współrzędnych @. Zamknij kontur.',
  checks: [
    ['Dolny bok', () => ln(10, 10, 70, 10)],
    ['Prawy bok', () => ln(70, 10, 70, 40)],
    ['Górny bok', () => ln(70, 40, 10, 40)],
    ['Lewy bok', () => ln(10, 40, 10, 10)]
  ]
}, {
  name: '11 · Szyk otworów prostokątny',
  text: 'Utwórz otwór R4 w (10,10). Powiel w 3 kolumnach i 2 wierszach ze skokami 25 i 20 mm. Oczekiwane 6 otworów.',
  checks: Array.from({
    length: 6
  }, (_, i) => {
    let x = 10 + i % 3 * 25,
      y = 10 + Math.floor(i / 3) * 20;
    return [`Otwór (${x},${y})`, () => circ(x, y, 4)];
  })
}, {
  name: '12 · Szyk biegunowy kołnierza',
  text: 'Narysuj okrąg R50 w (0,0) oraz otwór R4 w (35,0). Z otworu utwórz szyk 6 pozycji, pełny obrót wokół (0,0).',
  checks: [
    ['Kontur R50', () => circ(0, 0, 50)], ...Array.from({
      length: 6
    }, (_, i) => {
      let p = polar(pt(0, 0), 35, i * TAU / 6);
      return ['Otwór ' + (i + 1), () => circ(p.x, p.y, 4)];
    })
  ]
}, {
  name: '13 · Skalowanie i przedłużanie',
  text: 'Narysuj okrąg R10 w (0,0), powiększ 2 razy. Narysuj linię (0,30)–(20,30) oraz granicę (40,20)–(40,40). Przedłuż koniec linii do granicy.',
  checks: [
    ['Okrąg R20', () => circ(0, 0, 20)],
    ['Linia przedłużona', () => ln(0, 30, 40, 30)],
    ['Granica', () => ln(40, 20, 40, 40)]
  ]
});
const td = (mode, fn) => all().some(e => e.type === 'tdim' && e.mode === mode && fn(e, technicalGeom(e)));
missions.push({
  name: '14 · Wymiary płytki 2D',
  text: 'Prostokąt 100 × 60 od (0,0). Dodaj DIMH (0,0)–(100,0) i DIMV (100,0)–(100,60) z odsunięciem co najmniej 5 mm.',
  checks: [
    ['Kontur', () => rect(0, 0, 100, 60)],
    ['Wymiar poziomy', () => td('horizontal', (e, g) => eq(g.value, 100) && near(e.a, pt(0, 0)) && near(e.b, pt(
      100, 0)) && Math.abs(e.c.y) >= 5)],
    ['Wymiar pionowy', () => td('vertical', (e, g) => eq(g.value, 60) && near(e.a, pt(100, 0)) && near(e.b, pt(
      100, 60)) && Math.abs(e.c.x - 100) >= 5)]
  ]
}, {
  name: '15 · Tuleja z pasowaniem',
  text: 'Okręgi R40 i R25 o środku (0,0). Zwymiaruj średnicę wewnętrzną Ø50 z symbolem H7 i odchyłkami ćwiczeniowymi +0.025/0 mm; zwymiaruj promień zewnętrzny R40. Wartości zadane dydaktycznie, nie tabela ISO.',
  checks: [
    ['Kontur', () => circ(0, 0, 40)],
    ['Otwór', () => circ(0, 0, 25)],
    ['Ø50 H7 +0.025/0', () => td('diameter', (e, g) => near(e.a, pt(0, 0)) && eq(g.value, 50) && e.fit === 'H7' &&
      Math.abs((e.tol?.plus ?? 99) - .025) < 1e-6 && Math.abs(e.tol?.minus ?? 99) < 1e-6)],
    ['R40', () => td('radius', (e, g) => near(e.a, pt(0, 0)) && eq(g.value, 40))]
  ]
}, {
  name: '16 · Wspornik kątowy',
  text: 'Linie od (0,0) do (40,0) oraz (30,30). Dodaj wymiar kąta 45° o promieniu łuku 20 mm.',
  checks: [
    ['Pierwsze ramię', () => ln(0, 0, 40, 0)],
    ['Drugie ramię', () => ln(0, 0, 30, 30)],
    ['Kąt 45°', () => td('angle', (e, g) => near(e.a, pt(0, 0)) && eq(g.value, 45) && eq(e.offset, 20))]
  ]
}, {
  name: '17 · Otwory i gwint',
  text: 'Okrąg R5 w (0,0) jako otwór przelotowy, oznacz 4 × Ø10 THRU. Okrąg R6 w (30,0) jako nominalny gwint M12 × 1.5; dodaj oznaczenie gwintu. To wyłącznie oznaczenie, nie geometria zwoju.',
  checks: [
    ['Otwór', () => circ(0, 0, 5)],
    ['Oznaczenie 4 × Ø10', () => td('hole', (e, g) => near(e.a, pt(0, 0)) && eq(g.value, 10) && e.qty === 4)],
    ['Okrąg nominalny', () => circ(30, 0, 6)],
    ['M12 × 1.5', () => td('thread', (e, g) => near(e.a, pt(30, 0)) && eq(g.value, 12) && eq(e.pitch, 1.5))]
  ]
});

const hatchCount = () => all().filter(e => e.layer === 'hatch15').length;
missions.push({
  name: '18 · Rzuty europejskie prostopadłościanu',
  text: 'Na pustym rysunku wykonaj VIEWS BOX FIRST 0,0 60 40 30 20. Widok główny 60×40; widok z góry pod nim; widok z prawej po lewej.',
  checks: [
    ['Przód', () => rect(0, 0, 60, 40)],
    ['Góra', () => rect(0, -50, 60, 30)],
    ['Prawy', () => rect(-50, 0, 30, 40)]
  ]
}, {
  name: '19 · Rzuty amerykańskie',
  text: 'Wykonaj VIEWS BOX THIRD 0,0 60 40 30 20. Widok z góry nad głównym, widok z prawej po prawej.',
  checks: [
    ['Przód', () => rect(0, 0, 60, 40)],
    ['Góra', () => rect(0, 60, 60, 30)],
    ['Prawy', () => rect(80, 0, 30, 40)]
  ]
}, {
  name: '20 · Kreskowanie płytki z otworem',
  text: 'Prostokąt 60×40 od (0,0), okrąg R10 w (30,20). Zaznacz oba kontury, HATCHSEL 3 45. Kreski nie mogą przechodzić przez otwór.',
  checks: [
    ['Prostokąt', () => rect(0, 0, 60, 40)],
    ['Otwór', () => circ(30, 20, 10)],
    ['Kreskowanie z pominięciem otworu', () => hatchCount() > 5 && all().filter(e => e.layer === 'hatch15').every(
      e => lineDistance(pt(30, 20), e.a, e.b) >= 9.99 && [e.a, e.b].every(p => p.x >= -.01 && p.x <= 60.01 && p
        .y >= -.01 && p.y <= 40.01))]
  ]
}, {
  name: '21 · Przekrój pełny tulei',
  text: 'SECTION FULL 0,0 80 50 30 3. Oś pozioma, długość 80, Ø50/Ø30. Kreskowanie tylko w materiale.',
  checks: [
    ['Górna ścianka', () => rect(0, 15, 80, 10)],
    ['Dolna ścianka', () => rect(0, -25, 80, 10)],
    ['Oś', () => all().some(e => e.layer === '1' && e.type === 'line' && near(e.a, pt(-5, 0)) && near(e.b, pt(85,
      0)))],
    ['Dwie strefy materiału', () => hatchCount() > 5 && all().filter(e => e.layer === 'hatch15').every(e => [e.a,
        e.b
      ].every(p => Math.abs(p.y) >= 14.99 && Math.abs(p.y) <= 25.01 && p.x >= -.01 && p.x <= 80.01) && e.a.y * e
      .b.y > 0) && all().some(e => e.layer === 'hatch15' && e.a.y > 0) && all().some(e => e.layer ===
      'hatch15' && e.a.y < 0)]
  ]
}, {
  name: '22 · Arkusz dokumentacji',
  text: 'Narysuj prostokąt 100×60 od (0,0). W Arkuszu wybierz A4 poziomy, 1:1, metodę europejską, wpisz nazwę i zapisz ustawienia w projekcie.',
  checks: [
    ['Kontur', () => rect(0, 0, 100, 60)],
    ['Arkusz A4 poziomy 1:1', () => doc.sheet?.format === 'A4' && doc.sheet.orientation === 'landscape' && doc
      .sheet.scale === '1:1' && doc.sheet.method === 'FIRST'
    ],
    ['Nazwa i dopasowanie', () => !!doc.sheet?.title.trim() && CadDrawing.layout(doc.sheet, extent()).fit]
  ]
});

// Independent geometry checks for the six new missions, not generator-use checks.
missions.push({
  name: '23 · Śruba i podkładka',
  text: 'Śruba: początek trzpienia (0,0), Ø12, długość 60, główka 19 × 8, gwint 30. Podkładka: środek (90,0), Ø24/13. Użyj biblioteki lub narysuj ręcznie.',
  checks: [
    ['Dolna krawędź trzpienia', () => ln(0, -6, 60, -6)],
    ['Górna krawędź trzpienia', () => ln(60, 6, 0, 6)],
    ['Główka', () => ln(-8, -9.5, -8, 9.5)],
    ['Podkładka Ø24', () => circ(90, 0, 12)],
    ['Otwór Ø13', () => circ(90, 0, 6.5)]
  ]
}, {
  name: '24 · Łożysko kulkowe',
  text: 'Środek (0,0), Ø62/30, 8 kulek Ø8 na okręgu podziałowym Ø46. Wymiary edukacyjne.',
  checks: [
    ['Pierścień zewnętrzny', () => circ(0, 0, 31)],
    ['Otwór', () => circ(0, 0, 15)], ...Array.from({
      length: 8
    }, (_, i) => ['Kulka ' + (i + 1), () => circ(23 * Math.cos(i * TAU / 8), 23 * Math.sin(i * TAU / 8), 4)])
  ]
}, {
  name: '25 · Tłok silnika',
  text: 'Punkt bazowy (0,0), Ø80, wysokość 65, sworzeń Ø20 na wysokości 20,8 mm. Trzy umowne rowki na wysokościach 42,9; 48,3167; 53,7333 mm.',
  checks: [
    ['Kontur', () => rect(-40, 0, 80, 65)],
    ['Sworzeń', () => circ(0, 20.8, 10)], ...Array.from({
      length: 3
    }, (_, i) => ['Rowek ' + (i + 1), () => ln(-40, 65 * (.66 + .25 * i / 3), 40, 65 * (.66 + .25 * i / 3))])
  ]
}, {
  name: '26 · Korbowód',
  text: 'Oś główki (0,0), oś stopy (0,140). Główka Ø46/26, stopa Ø70/48, trzon 18 mm.',
  checks: [
    ['Główka zewn.', () => circ(0, 0, 23)],
    ['Otwór główki', () => circ(0, 0, 13)],
    ['Stopa zewn.', () => circ(0, 140, 35)],
    ['Otwór stopy', () => circ(0, 140, 24)], ...[-9, 9].map(x => ['Trzon ' + x, () => ln(x, Math.sqrt(23 ** 2 -
      9 ** 2), x, 140 - Math.sqrt(35 ** 2 - 9 ** 2))])
  ]
}, {
  name: '27 · Felga 5-otworowa',
  text: 'Środek (0,0), Ø400, otwór Ø60, PCD 112, pięć otworów Ø14 i pięć ramion (schemat).',
  checks: [
    ['Obrys', () => circ(0, 0, 200)],
    ['Otwór centralny', () => circ(0, 0, 30)], ...Array.from({
      length: 5
    }, (_, i) => ['Otwór ' + (i + 1), () => circ(56 * Math.cos(i * TAU / 5), 56 * Math.sin(i * TAU / 5), 7)]), [
      'Ramiona', () => Array.from({
        length: 5
      }, (_, i) => i * TAU / 5).every(a => [-1, 1].every(s => {
        let r = 63 + (400 - 112 - 14) * .1;
        return ln(r * Math.cos(a + s * .12), r * Math.sin(a + s * .12), 176 * Math.cos(a + s * .06), 176 *
          Math.sin(a + s * .06));
      }))
    ]
  ]
}, {
  name: '28 · Koło zębate',
  text: 'Środek (0,0), moduł umowny 2, 20 zębów, otwór Ø16. Kontur schematyczny, nie ewolwentowy.',
  checks: [
    ['Otwór', () => circ(0, 0, 8)],
    ['Okrąg podziałowy', () => circ(0, 0, 20)], ...Array.from({
      length: 20
    }, (_, i) => ['Wierzchołek zęba ' + (i + 1), () => ln(22 * Math.cos(TAU * (i - .22) / 20), 22 * Math.sin(
      TAU * (i - .22) / 20), 22 * Math.cos(TAU * (i + .22) / 20), 22 * Math.sin(TAU * (i + .22) / 20))])
  ]
});
missions.push({
  name: '35 · Import płytki DXF',
  text: 'Na pustym rysunku otwórz DXFIMPORT, przykład plytka-mm. Zaimportuj w jednostkach Auto i skali 1. Sprawdź kontur i dwa otwory.',
  checks: [
    ['Dolna krawędź', () => ln(0, 0, 100, 0)],
    ['Prawa krawędź', () => ln(100, 0, 100, 60)],
    ['Górna krawędź', () => ln(100, 60, 0, 60)],
    ['Lewa krawędź', () => ln(0, 60, 0, 0)],
    ['Otwór lewy', () => circ(15, 30, 5)],
    ['Otwór prawy', () => circ(85, 30, 5)]
  ]
}, {
  name: '36 · Przeliczanie cali na mm',
  text: 'Importuj przykład cale-auto w trybie Auto, skala 1. Odcinek 2 cale ma 50,8 mm, okrąg R0,5 cala ma R12,7 mm.',
  checks: [
    ['Odcinek 50,8 mm', () => ln(0, 0, 50.8, 0)],
    ['Okrąg R12,7', () => circ(25.4, 25.4, 12.7)]
  ]
}, {
  name: '37 · Polilinia z łukiem',
  text: 'Zaimportuj przykład luk-poly. Zbadaj geometrię i promień półokręgu.',
  checks: [
    ['Odcinek', () => ln(20, 0, 20, 20)],
    ['Półokrąg R10', () => all().some(e => e.type === 'arc' && near(e.c, pt(10, 0)) && eq(e.r, 10) && eq(sweep(e
      .start, e.end), Math.PI))]
  ]
}, {
  name: '38 · Warstwy i kolory DXF',
  text: 'Zaimportuj przykład warstwy. Sprawdź warstwę KONTUR (zielona) i OTWORY (czerwona) oraz przypisaną geometrię.',
  checks: [
    ['Kontur zielony', () => all().some(e => e.type === 'line' && layer(e).name === 'KONTUR' && layer(e).color ===
      '#00ff00')],
    ['Otwór czerwony', () => all().some(e => e.type === 'circle' && layer(e).name === 'OTWORY' && layer(e)
      .color === '#ff0000')]
  ]
});
missions.forEach((m, i) => $('mission').add(new Option(tr25(m.name), i)));
// 2.8: teacher missions – criteria generated from a model drawing, stored locally or shared as .cad-mission.json.
const CM28 = globalThis.CadMissions,
  missionKey28 = 'cad-mechanik-edu-missions-v1',
  missionMax28 = 20;
let custom28 = [],
  draft28 = null;
try {
  let saved = JSON.parse(localStorage.getItem(missionKey28) || '[]');
  if (Array.isArray(saved)) custom28 = saved.flatMap(m => {
    try {
      return [CM28.validate(m)];
    } catch {
      return [];
    }
  }).slice(0, missionMax28);
} catch {}

function storeMissions28() {
  try {
    localStorage.setItem(missionKey28, JSON.stringify(custom28));
  } catch (e) {
    log('Zapis lokalny niedostępny: ' + e.message);
  }
}

function dimValue28(e) {
  if (e.type === 'dim') return dist(e.a, e.b);
  if (e.type === 'tdim') {
    return technicalGeom(e).value;
  }
  return NaN;
}

function fillMissionSelect28(selectValue) {
  let sel = $('mission'),
    keep = selectValue ?? sel.value;
  sel.replaceChildren();
  missions.forEach((m, i) => sel.add(new Option(tr25(m.name), String(i))));
  custom28.forEach((m, i) => sel.add(new Option('★ ' + m.title, 'c' + i)));
  sel.value = keep;
  if (sel.value !== keep) sel.value = '0';
}

function currentMission28() {
  let v = String($('mission').value);
  if (v.startsWith('c')) return {
    custom: custom28[Number(v.slice(1))]
  };
  return {
    builtin: missions[+v] || missions[0]
  };
}

function missionText() {
  let m = currentMission28();
  $('missionText').textContent = m.custom ? (m.custom.text ? m.custom.text + '\n' : '') + tr25('Misja nauczyciela') +
    ' · ' + tr25('kryteria:') + ' ' + m.custom.criteria.length : tr25(m.builtin.text);
  $('missionResult').textContent = '';
  overlay29 = null;
  $('overlayToggle').hidden = true;
  draw();
}
fillMissionSelect28('0');
$('mission').onchange = missionText;
missionText();

// 2.9: overlay of missing / wrong criteria and extra objects after checking a teacher mission.
function setOverlay29(m, r) {
  overlay29 = r.passed === r.total ? null : {
    missing: r.results.filter(x => !x.ok && Number.isInteger(x.index)).map(x => m.criteria[x.index]),
    extra: new Set(r.extraIds || [])
  };
  $('overlayToggle').hidden = !overlay29;
  $('overlayToggle').textContent = tr25('Ukryj podpowiedzi na rysunku');
  draw();
}

function drawArea212() {
  ctx.save();
  ctx.beginPath();
  for (let r of [area212.ring, ...area212.islands]) r.forEach((v, i) => {
    let q = screen(v);
    i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y);
    if (i === r.length - 1) ctx.closePath();
  });
  ctx.fillStyle = 'rgba(77, 208, 225, .18)';
  ctx.fill('evenodd');
  ctx.strokeStyle = '#4dd0e1';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (area212.centroid) {
    let q = screen(area212.centroid);
    ctx.beginPath();
    ctx.moveTo(q.x - 8, q.y);
    ctx.lineTo(q.x + 8, q.y);
    ctx.moveTo(q.x, q.y - 8);
    ctx.lineTo(q.x, q.y + 8);
    ctx.moveTo(q.x + 4, q.y);
    ctx.arc(q.x, q.y, 4, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function drawOverlay29() {
  if (!overlay29) return;
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ff5d5d';
  ctx.fillStyle = '#ff5d5d';
  ctx.setLineDash([7, 5]);
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (let c of overlay29.missing) {
    ctx.beginPath();
    if (c.kind === 'line') seg(c.a, c.b);
    else if (c.kind === 'rect') {
      let q = [pt(c.x, c.y), pt(c.x + c.w, c.y), pt(c.x + c.w, c.y + c.h), pt(c.x, c.y + c.h)];
      for (let i = 0; i < 4; i++) seg(q[i], q[(i + 1) % 4]);
    } else if (c.kind === 'circle' || c.kind === 'arc') {
      let q = screen(c.c);
      if (c.kind === 'circle') ctx.arc(q.x, q.y, c.r * scale, 0, TAU);
      else ctx.arc(q.x, q.y, c.r * scale, -c.start, -(c.start + sweep(c.start, c.end)), true);
    } else if (c.kind === 'text') {
      let q = screen(c.a);
      ctx.moveTo(q.x + 6, q.y);
      ctx.arc(q.x, q.y, 6, 0, TAU);
    }
    ctx.stroke();
    let at = c.kind === 'line' ? c.a : c.kind === 'rect' ? pt(c.x, c.y + c.h) : c.kind === 'text' ? c.a : c.c ? polar(c
      .c, c.r, Math.PI / 4) : null;
    if (at) {
      let q = screen(at);
      ctx.fillText('✗ ' + CM28.label(c, lang27), q.x + 8, q.y - 8);
    }
  }
  ctx.setLineDash([]);
  if (overlay29.extra.size) {
    for (let e of doc.entities.filter(x => overlay29.extra.has(x.id) && visible(x))) render(e, '#ffa64d', true);
  }
  ctx.restore();
}
$('overlayToggle').onclick = () => {
  if (!overlay29) return;
  overlay29.hidden = !overlay29.hidden;
  $('overlayToggle').textContent = tr25(overlay29.hidden ? 'Pokaż podpowiedzi na rysunku' : 'Ukryj podpowiedzi na rysunku');
  draw();
};

function checkCustom28(m) {
  let r = CM28.check(m, doc.entities.filter(visible), dimValue28, lang27);
  setOverlay29(m, r);
  $('missionResult').textContent = `${tr25('Wynik:')} ${r.passed}/${r.total} (${r.score}%)\n` + r.results.map(x => (x
      .ok ? '✓ ' : '✗ ') + x.label + (x.ok || !x.detail ? '' : ' — ' + x.detail)).join('\n') + '\n' + tr25(r
    .passed === r.total ? 'Zadanie zaliczone!' : 'Popraw brakujące elementy.');
  $('missionResult').style.color = r.passed === r.total ? '#77e1b5' : '#e8c788';
  return r;
}
$('check').onclick = () => {
  let cur = currentMission28();
  if (cur.custom) {
    try {
      checkCustom28(cur.custom);
    } catch (e) {
      $('missionResult').textContent = tr25('Błąd:') + ' ' + tr25(e.message);
    }
    return;
  }
  let m = cur.builtin,
    r = m.checks.map(([s, f]) => [tr25(s), f()]),
    n = r.filter(x => x[1]).length;
  $('missionResult').textContent = `${tr25('Wynik:')} ${n}/${r.length}\n` + r.map(([s, ok]) => (ok ? '✓ ' : '✗ ') + s)
    .join('\n') + ('\n' + tr25(n === r.length ? 'Zadanie zaliczone!' : 'Popraw brakujące elementy.'));
  recordEdu(Number(m.name.slice(0, 2)), 100 * n / r.length);
  $('missionResult').style.color = n === r.length ? '#77e1b5' : '#e8c788';
};

function missionStatus28(s, ok = true) {
  $('mStatus').textContent = tr25(s);
  $('mStatus').style.color = ok ? '#77e1b5' : '#ff9d8a';
}

function renderDraft28() {
  let box = $('mCriteria');
  box.replaceChildren();
  if (!draft28?.length) {
    box.textContent = tr25('Brak kryteriów. Narysuj wzór i kliknij „Pobierz kryteria z rysunku”.');
    return;
  }
  draft28.forEach((c, i) => {
    let row = document.createElement('label'),
      cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = c.on !== false;
    cb.onchange = () => {
      draft28[i].on = cb.checked;
    };
    row.append(cb, ' ' + CM28.label(c, lang27));
    box.append(row);
  });
}

function buildMission28() {
  let criteria = (draft28 || []).filter(c => c.on !== false).map(({
    on,
    ...c
  }) => c);
  if (!criteria.length) throw Error('Zaznacz przynajmniej jedno kryterium.');
  let title = $('mTitle').value.trim();
  if (!title) throw Error('Podaj tytuł misji.');
  let tol = Number($('mTol').value);
  if (!(tol > 0 && tol <= 50)) throw Error('Tolerancja: 0–50 mm.');
  return CM28.create({
    title,
    text: $('mText').value,
    tolerance: tol,
    strict: $('mStrict').checked,
    criteria
  });
}

function renderMissionList28() {
  let box = $('mList');
  box.replaceChildren();
  if (!custom28.length) {
    box.textContent = tr25('Brak zapisanych misji.');
    return;
  }
  custom28.forEach((m, i) => {
    let row = document.createElement('div'),
      name = document.createElement('span'),
      use = document.createElement('button'),
      save = document.createElement('button'),
      del = document.createElement('button');
    row.className = 'mItem';
    name.textContent = '★ ' + m.title + ' · ' + m.criteria.length;
    use.type = save.type = del.type = 'button';
    use.textContent = tr25('Wybierz');
    save.textContent = tr25('Zapisz plik');
    del.textContent = tr25('Usuń');
    del.className = 'danger';
    use.onclick = () => {
      fillMissionSelect28('c' + i);
      missionText();
      $('missionDialog').close();
    };
    save.onclick = () => saveFile('mission', 'misja.cad-mission.json', JSON.stringify(m, null, 2), 'application/json');
    del.onclick = () => {
      custom28.splice(i, 1);
      storeMissions28();
      fillMissionSelect28('0');
      missionText();
      renderMissionList28();
    };
    row.append(name, use, save, del);
    box.append(row);
  });
}

function addMission28(m) {
  if (custom28.length >= missionMax28) throw Error('Limit 20 misji – usuń niepotrzebne.');
  custom28.push(m);
  storeMissions28();
  fillMissionSelect28('c' + (custom28.length - 1));
  missionText();
  renderMissionList28();
}

function guard28(fn) {
  return () => {
    try {
      fn();
    } catch (e) {
      missionStatus28(e.message, false);
    }
  };
}
$('missionEditorOpen').onclick = () => {
  renderDraft28();
  renderMissionList28();
  $('mStatus').textContent = '';
  $('missionDialog').showModal();
};
$('mClose').onclick = () => $('missionDialog').close();
$('mFromDrawing').onclick = guard28(() => {
  let items = doc.entities.filter(visible);
  if (!items.length) throw Error('Rysunek jest pusty – najpierw narysuj wzorcowe rozwiązanie.');
  draft28 = CM28.fromDrawing(items, {
    includeText: $('mTexts').checked,
    includeDims: $('mDims').checked,
    dimValue: dimValue28
  });
  if (!$('mTitle').value.trim()) $('mTitle').value = doc.sheet?.title?.trim() || tr25('Moja misja');
  renderDraft28();
  missionStatus28(draft28.length ? 'Kryteria gotowe. Odznacz te, których nie chcesz sprawdzać.' :
    'Nie znaleziono obiektów do sprawdzenia.', !!draft28.length);
});
$('mTest').onclick = guard28(() => {
  let r = CM28.check(buildMission28(), doc.entities.filter(visible), dimValue28, lang27);
  missionStatus28(tr25('Test na bieżącym rysunku:') + ' ' + r.passed + '/' + r.total + ' (' + r.score + '%)', r
    .passed === r.total);
});
$('mAdd').onclick = guard28(() => {
  addMission28(buildMission28());
  missionStatus28('Dodano do listy ćwiczeń w AKADEMII CAD.');
});
$('mSave').onclick = guard28(() => {
  let m = buildMission28();
  saveFile('mission', (m.title.replace(/ł/g, 'l').replace(/Ł/g, 'L').normalize('NFKD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').slice(0, 50) ||
    'misja') + '.cad-mission.json', JSON.stringify(m, null, 2), 'application/json');
});
$('mLoad').onclick = () => $('mFile').click();
$('mFile').onchange = async e => {
  let f = e.target.files?.[0];
  e.target.value = '';
  if (!f) return;
  try {
    if (f.size > 1000000) throw Error('Plik misji jest za duży.');
    addMission28(CM28.parse(await f.text()));
    missionStatus28(tr25('Wczytano misję:') + ' ' + custom28.at(-1).title);
  } catch (err) {
    missionStatus28(err.message, false);
  }
};
$('undo').onclick = undo;
$('redo').onclick = redo;
$('delete').onclick = remove;
$('fit').onclick = fit;
$('cancel').onclick = () => {
  points = [];
  hover = null;
  setTool('select');
};
$('help').onclick = () => openHelp27();
$('closeHelp').onclick = () => $('helpDialog').close();
for (let k of Object.keys(settings)) $(k).onchange = () => {
  settings[k] = $(k).checked;
  draw();
};
$('step').onchange = draw;
document.addEventListener('keydown', e => {
  if ($('modelDialog').open) {
    if (e.key === 'F1') {
      e.preventDefault();
      if (!$('helpDialog').open) openHelp27();
    }
    return;
  }
  if ($('dxfDialog').open || $('valueDialog').open || $('newDialog').open || $('sheetDialog').open || $(
      'elecDialog').open || $('partDialog').open || $('missionDialog').open) return;
  if (e.key === 'F1') {
    e.preventDefault();
    if (!$('helpDialog').open) openHelp27();
    return;
  }
  if ($('helpDialog').open || ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.key === 'Escape') {
    ctxClose210();
    setTool('select');
    return;
  }
  if (e.key === 'Enter' && tool === 'poly' && document.activeElement === cv) {
    e.preventDefault();
    finishPath(false);
    return;
  }
  if (e.key === 'Delete') {
    e.preventDefault();
    remove();
    return;
  }
  if (e.ctrlKey || e.metaKey) {
    let k210 = e.key.toLowerCase();
    if (k210 === 'a') {
      e.preventDefault();
      selectAll210();
    }
    if (k210 === 'v') pasteInPlace210 = e.shiftKey;
    if (k210 === 'z') {
      e.preventDefault();
      e.shiftKey ? redo() : undo();
    }
    if (e.key.toLowerCase() === 'y') {
      e.preventDefault();
      redo();
    }
    return;
  }
  if (dynTools29.includes(tool) && points.length && /^[0-9.,@<-]$/.test(e.key) && !e.altKey) {
    e.preventDefault();
    openDyn29(e.key);
    return;
  }
  let t = tools.find(x => x[2] && x[2].toLowerCase() === e.key.toLowerCase());
  if (t) setTool(t[0]);
});
// Independent electrical project, same in Web and Electron. CAD symbols are ordinary geometry.
const E17 = globalThis.CadElectrical,
  ek17 = 'cad-mechanik-edu-electrical-v1';
let ed17 = E17.presets.LIGHT(),
  edit17 = null,
  lesson17 = -1,
  result17 = null;
try {
  let saved = localStorage.getItem(ek17);
  if (saved) {
    let obj = JSON.parse(saved);
    ed17 = E17.validate(obj.project);
    lesson17 = Number.isInteger(obj.lesson) && obj.lesson >= 0 && obj.lesson < E17.lessons.length ? obj.lesson : -1;
  }
} catch {}

function elecStore() {
  try {
    localStorage.setItem(ek17, JSON.stringify({
      project: ed17,
      lesson: lesson17
    }));
  } catch {}
}

function elecMsg(s) {
  $('elecStatus').textContent = tr25(s);
}

function elecRefresh() {
  result17 = null;
  $('elecTitle').value = ed17.title;
  $('elecTask').textContent = lesson17 >= 0 ? tr25(E17.lessons[lesson17].task) :
    'Tryb swobodny. Wprowadź elementy i ich węzły, następnie analizuj wyniki.';
  $('elecRows').replaceChildren();
  $('elecMeasurement').textContent = '';
  let err = '';
  try {
    result17 = E17.solve(ed17);
  } catch (e) {
    err = e.message;
  }
  ed17.components.forEach((c, i) => {
    let r = result17?.rows[i],
      div = document.createElement('div'),
      t = document.createElement('span'),
      edit = document.createElement('button'),
      del = document.createElement('button');
    div.className = 'elecRow';
    t.textContent =
      `${c.id} · ${tr25(E17.types[c.type][0])} (${c.a} → ${c.b})\n${r?`${r.current===null?'—':r.current.toFixed(3)+' A'} · ${r.voltage===null?'—':r.voltage.toFixed(3)+' V'} · ${r.power===null?'—':r.power.toFixed(2)+' W strat/obciążenia'} · ${r.status}`:''} · ${c.fault}`;
    edit.textContent = 'Edytuj';
    edit.type = 'button';
    edit.onclick = () => elecFill(c);
    del.textContent = 'Usuń';
    del.type = 'button';
    del.onclick = () => {
      ed17.components = ed17.components.filter(x => x.id !== c.id);
      elecStore();
      elecFill();
      elecRefresh();
    };
    div.append(t, edit, del);
    $('elecRows').append(div);
  });
  $('elecImage').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(E17.svg(ed17, result17));
  $('elecNodes').textContent = result17 ? 'Potencjały względem masy: ' + Object.entries(result17.voltages).map(([k,
    v]) => `${k} = ${v.toFixed(3)} V`).join(' · ') : '';
  let missing = ed17.components.filter(c => c.type === 'RELAY' && !ed17.components.some(x => x.id === c.ref && x
    .type === 'COIL')).map(c => c.id);
  elecMsg(err ? 'Błąd symulacji: ' + err : missing.length ? 'Brak cewki sterującej: ' + missing.join(', ') : result17
    ?.rows.some(r => r.overload) ? 'Przeciążenie bezpiecznika! Użyj przycisku zadziałania zabezpieczeń.' :
    'Wyniki obliczone. Węzły bez odniesienia do masy: —.');
}

function elecTypeUpdate(reset = false) {
  let t = $('elecType').value,
    s = E17.types[t];
  if (!s) return;
  $('elecValue').disabled = !s[1];
  $('elecValue').title = s[1] || 'Brak parametru';
  $('elecValueLabel').textContent = s[1] ? 'Wartość (' + s[1] + ')' : 'Brak parametru liczbowego';
  $('elecRef').disabled = t !== 'RELAY';
  $('elecClosed').disabled = !['SWITCH', 'FUSE'].includes(t);
  if (reset) $('elecValue').value = String(s[2]);
  if (t === 'GROUND') $('elecB').value = '0';
}

function elecFill(c) {
  edit17 = c?.id ?? null;
  let i = 1;
  while (ed17.components.some(x => x.id === 'E' + i)) i++;
  let t = c || E17.component('E' + i, 'LAMP', 'B', '0', 6);
  $('elecId').value = t.id;
  $('elecType').value = t.type;
  $('elecA').value = t.a;
  $('elecB').value = t.b;
  $('elecValue').value = String(t.value);
  $('elecClosed').value = t.closed ? 'yes' : 'no';
  $('elecFault').value = t.fault;
  $('elecRef').value = t.ref;
  elecTypeUpdate();
}

function elecLoad(pick) {
  if (pick.startsWith('M')) {
    lesson17 = Number(pick.slice(1));
    if (!E17.lessons[lesson17]) throw Error('Nieznana misja.');
    ed17 = E17.lessons[lesson17].preset();
  } else {
    if (!Object.hasOwn(E17.presets, pick)) throw Error('Nieznany przykład.');
    lesson17 = -1;
    ed17 = E17.presets[pick]();
  }
  elecStore();
  elecFill();
  elecRefresh();
}

function openElectrical() {
  if (!$('elecDialog').open) {
    elecFill();
    elecRefresh();
    $('elecDialog').showModal();
  }
}

function electricalCommand(cmd, a) {
  if (cmd === 'ELEC') {
    count(a, 0);
    openElectrical();
    return true;
  }
  if (cmd === 'ESYMS') {
    count(a, 0);
    log(Object.keys(E17.types).join(' · '));
    return true;
  }
  if (cmd !== 'ESYM') return false;
  if (a.length < 2 || a.length > 3) throw Error('ESYM typ X,Y [skala]');
  let g = E17.symbol(a[0].toUpperCase()),
    o = parsePoint(a[1]),
    s = a[2] === undefined ? 1 : number(a[2]);
  if (s <= 0 || s > 100) throw Error('Skala 0–100.');
  let at = ([x, y]) => pt(o.x + x * s, o.y - y * s);
  batch([...g.paths.flatMap(path => path.slice(1).map((b, i) => ({
    type: 'line',
    a: at(path[i]),
    b: at(b)
  }))), ...g.circles.map(([x, y, r]) => ({
    type: 'circle',
    c: at([x, y]),
    r: r * s
  }))]);
  return true;
}
Object.assign(syntax, {
  ELEC: 'ELEC (laboratorium elektryczne)',
  ESYM: 'ESYM typ X,Y [skala]',
  ESYMS: 'ESYMS (lista symboli)'
});
for (let [k, v] of Object.entries(E17.types)) $('elecType').add(new Option(tr25(v[0]), k));
for (let [k, n] of [
    ['LIGHT', 'Oświetlenie'],
    ['START', 'Rozruch'],
    ['CHARGE', 'Ładowanie'],
    ['EMPTY', 'Pusty schemat']
  ]) $('elecPreset').add(new Option(tr25(n), k));
E17.lessons.forEach((l, i) => $('elecPreset').add(new Option(tr25(l.name), 'M' + i)));
$('elecPreset').value = lesson17 >= 0 ? 'M' + lesson17 : 'LIGHT';
$('electricalUI').onclick = openElectrical;
$('elecClose').onclick = () => $('elecDialog').close();
$('elecLoadPreset').onclick = () => {
  try {
    elecLoad($('elecPreset').value);
  } catch (e) {
    elecMsg(e.message);
  }
};
$('elecAdd').onclick = () => elecFill();
$('elecType').onchange = () => elecTypeUpdate(true);
$('elecTitle').onchange = () => {
  ed17.title = $('elecTitle').value.slice(0, 80);
  elecStore();
  elecRefresh();
};
$('elecForm').onsubmit = e => {
  e.preventDefault();
  try {
    let t = $('elecType').value,
      id = $('elecId').value.trim().toUpperCase(),
      a = $('elecA').value.trim().toUpperCase(),
      b = $('elecB').value.trim().toUpperCase(),
      v = E17.types[t][1] ? Number($('elecValue').value) : 0,
      ref = t === 'RELAY' ? $('elecRef').value.trim().toUpperCase() : '';
    if (edit17 !== id && ed17.components.some(c => c.id === id)) throw Error('Identyfikator już istnieje.');
    let c = E17.component(id, t, a, b, v, $('elecClosed').value === 'yes', $('elecFault').value, ref),
      next = clone(ed17);
    if (edit17) {
      next.components = next.components.map(x => x.id === edit17 ? c : x);
      if (edit17 !== id && c.type === 'COIL') next.components.forEach(x => {
        if (x.ref === edit17) x.ref = id;
      });
    } else next.components.push(c);
    ed17 = E17.validate(next);
    elecStore();
    elecFill();
    elecRefresh();
  } catch (e) {
    elecMsg(e.message);
  }
};
$('elecMeasure').onclick = () => {
  let a = $('elecProbeA').value.trim().toUpperCase(),
    b = $('elecProbeB').value.trim().toUpperCase(),
    v = result17?.voltages;
  $('elecMeasurement').textContent = v && Object.hasOwn(v, a) && Object.hasOwn(v, b) ?
    `U(${a}, ${b}) = ${(v[a]-v[b]).toFixed(3)} V` : 'Brak odniesienia do masy lub nieznany węzeł.';
};
$('elecTrip').onclick = () => {
  try {
    let t = E17.trip(ed17);
    ed17 = t.project;
    elecStore();
    elecFill();
    elecRefresh();
    elecMsg(t.tripped.length ? 'Zadziałały: ' + t.tripped.join(', ') : 'Żaden bezpiecznik nie jest przeciążony.');
  } catch (e) {
    elecMsg(e.message);
  }
};
$('elecCheck').onclick = () => {
  let ok = lesson17 >= 0 && result17 && E17.lessons[lesson17].check(result17);
  if (lesson17 >= 0) recordEdu(29 + lesson17, ok ? 100 : 0);
  elecMsg(lesson17 < 0 ? 'Wybierz i wczytaj misję 29–34.' : ok ? 'Zadanie zaliczone!' :
    'Zadanie jeszcze niezaliczone. Sprawdź obwód i wartości.');
};
$('elecSave').onclick = () => saveFile('electrical', 'schemat.electrical.json', JSON.stringify(ed17, null, 2),
  'application/json');
$('elecSvg').onclick = () => saveFile('svg', 'schemat-elektryczny.svg', E17.svg(ed17, result17), 'image/svg+xml');

function elecImport(text) {
  let next = E17.validate(JSON.parse(text));
  ed17 = next;
  lesson17 = -1;
  elecStore();
  elecFill();
  elecRefresh();
  elecMsg('Wczytano schemat elektryczny.');
}
$('elecOpen').onclick = async () => {
  if (!desktop) {
    $('elecFile').click();
    return;
  }
  try {
    let f = await desktop.openProject();
    if (f) elecImport(f.data);
  } catch (e) {
    elecMsg(e.message);
  }
};
$('elecFile').onchange = async e => {
  try {
    let f = e.target.files[0];
    if (f) {
      if (f.size > 1000000) throw Error('Plik jest za duży.');
      elecImport(await f.text());
    }
  } catch (e) {
    elecMsg(e.message);
  } finally {
    $('elecFile').value = '';
  }
};

// DXF Exchange – preview and atomic import into existing CAD project.
const X18 = globalThis.CadDXF;
let dxfText18 = '',
  dxfName18 = '',
  dxfResult18 = null,
  dxfRead18 = 0;

function mergeDXF18(result, replace = false) {
  if (!result?.entities.length) throw Error('Brak obsługiwanej geometrii.');
  let next = replace ? base() : clone(doc),
    ids = [],
    mapping = new Map();
  if (replace) {
    next.layers = [];
    next.active = '';
  }
  for (let l of result.layers) {
    let i = 1,
      id;
    do {
      id = 'dxf' + i++;
    } while (next.layers.some(x => x.id === id));
    next.layers.push({
      id,
      name: l.name,
      color: l.color,
      visible: l.visible
    });
    mapping.set(l.id, id);
  }
  if (replace) next.active = next.layers.find(l => l.visible)?.id || next.layers[0].id;
  let visibleLayers = new Set(next.layers.filter(l => l.visible).map(l => l.id));
  for (let e of result.entities) {
    let id = next.next++,
      layerId = mapping.get(e.layer);
    next.entities.push({
      ...e,
      id,
      layer: layerId
    });
    if (visibleLayers.has(layerId)) ids.push(id);
  }
  if (next.layers.length > 100 || next.entities.length > 10000) throw Error(
    'Po imporcie przekroczono limit 100 warstw lub 10 000 obiektów.');
  commit(next, ids);
  resetPoint();
  fit();
  log('DXF: ' + result.entities.length + ' obiektów, ' + result.layers.length + ' warstw.');
}

function refreshDXF18() {
  dxfResult18 = null;
  $('dxfApply').disabled = true;
  $('dxfImage').removeAttribute?.('src');
  $('dxfReport').textContent = 'Wybierz tekstowy plik DXF lub przykład szkoleniowy.';
  if (!dxfText18) return;
  try {
    let r = X18.parse(dxfText18, {
      unit: $('dxfUnits').value,
      scale: $('dxfScale').value
    });
    dxfResult18 = r;
    $('dxfImage').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(X18.preview(r));
    let skip = Object.entries(r.skipped).map(([k, v]) => k + ': ' + v).join(', ') || 'brak',
      types = Object.entries(r.counts).map(([k, v]) => k + ': ' + v).join(', ') || 'brak';
    $('dxfReport').textContent =
      `Plik: ${dxfName18}\nDXF: ${r.version} · jednostka źródłowa: ${r.unit}\nPrzelicznik do mm: ${r.factor}\nObiekty wynikowe: ${r.entities.length} · warstwy: ${r.layers.length}\nOdczytane: ${types}\nPominięte: ${skip}\n` +
      (r.bounds ?
        `Zakres (mm, dla łuków konserwatywny): ${(r.bounds.xmax-r.bounds.xmin).toFixed(3)} × ${(r.bounds.ymax-r.bounds.ymin).toFixed(3)}\n` :
        '') + r.warnings.map(x => `• ${x.message} (${x.count})`).join('\n') + (r.entities.length > 5000 ?
        '\nPodgląd ograniczony do 5000 obiektów.' : '') + '\nWarstwy: ' + r.layers.map(l => l.name + (l.visible ? '' :
        ' (ukryta)')).join(', ');
    $('dxfApply').disabled = !r.entities.length;
  } catch (e) {
    $('dxfReport').textContent = 'Błąd DXF: ' + e.message;
  }
}

function openDXF18() {
  if (!$('dxfDialog').open) {
    $('dxfUnits').value = 'auto';
    $('dxfScale').value = '1';
    $('dxfMode').value = 'append';
    $('dxfConfirm').checked = false;
    dxfText18 = '';
    dxfName18 = '';
    refreshDXF18();
    $('dxfDialog').showModal();
  }
}

function loadDXF18(text, name) {
  dxfText18 = text;
  dxfName18 = name;
  refreshDXF18();
}
$('dxfImportUI').onclick = openDXF18;
$('dxfClose').onclick = () => {
  dxfRead18++;
  $('dxfDialog').close();
};
$('dxfDialog').addEventListener('close', () => {
  dxfRead18++;
});
$('dxfBrowse').onclick = () => $('dxfFile').click();
$('dxfFile').onchange = async e => {
  let token = ++dxfRead18;
  try {
    let f = e.target.files[0];
    if (!f) return;
    if (f.size > 8e6) throw Error('Plik przekracza 8 MB.');
    let text = await f.text();
    if (token === dxfRead18 && $('dxfDialog').open) loadDXF18(text, f.name);
  } catch (err) {
    if (token === dxfRead18) {
      dxfText18 = '';
      refreshDXF18();
      $('dxfReport').textContent = err.message;
    }
  } finally {
    $('dxfFile').value = '';
  }
};
$('dxfUnits').onchange = refreshDXF18;
$('dxfScale').oninput = refreshDXF18;
$('dxfApply').onclick = () => {
  try {
    if (!dxfResult18) return;
    if ($('dxfMode').value === 'replace' && doc.entities.length && !$('dxfConfirm').checked) throw Error(
      'Potwierdź zastąpienie bieżącego rysunku.');
    mergeDXF18(dxfResult18, $('dxfMode').value === 'replace');
    $('dxfConfirm').checked = false;
    $('dxfDialog').close();
  } catch (e) {
    $('dxfReport').textContent += '\nImport nie wykonany: ' + e.message;
  }
};
$('dxfExampleLoad').onclick = () => {
  try {
    let name = $('dxfExample').value,
      ex = X18.examples[name];
    if (!ex) throw Error('Wybierz przykład.');
    dxfRead18++;
    loadDXF18(ex, name + '.dxf');
  } catch (e) {
    $('dxfReport').textContent = e.message;
  }
};
$('dxfExampleSave').onclick = () => {
  let name = $('dxfExample').value;
  if (Object.hasOwn(X18.examples, name)) saveFile('dxf', name + '.dxf', X18.examples[name], 'application/dxf');
};
$('dxfReportSave').onclick = () => saveFile('report', 'raport-dxf.txt', $('dxfReport').textContent,
  'text/plain;charset=utf-8');
syntax.DXFIMPORT = 'DXFIMPORT (otwórz centrum importu)';

// Independent 3D workshop – shared web / Electron implementation.
const M19 = globalThis.Cad3D,
  modelKey19 = 'cad-mechanik-edu-3d-v1';
let scene19 = M19.empty(),
  past19 = [],
  future19 = [],
  edit19 = -1,
  az19 = 45,
  el19 = 35.264,
  zoom19 = 1,
  drag19 = null,
  ready19 = false;
try {
  let raw = localStorage.getItem(modelKey19);
  if (raw) scene19 = M19.scene(JSON.parse(raw));
} catch (e) {
  log('Nie odczytano sceny 3D: ' + e.message);
}

function store19() {
  try {
    localStorage.setItem(modelKey19, JSON.stringify(scene19));
  } catch (e) {
    $('m19Status').textContent = 'Zapis lokalny niedostępny: ' + e.message;
  }
}

function commit19(d) {
  let next = M19.scene(d);
  past19.push(scene19);
  if (past19.length > 30) past19.shift();
  future19 = [];
  scene19 = next;
  edit19 = -1;
  store19();
  refresh19();
}

function status19(s) {
  $('m19Status').textContent = tr25(s);
}

function draw19() {
  let wire = $('m19Mode').value === 'wire';
  $('m19Image').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(M19.preview(scene19, az19, el19, zoom19,
    wire));
}

function refresh19() {
  draw19();
  let ms = scene19.objects.map(o => M19.metrics(M19.mesh(o))),
    m = M19.metrics(M19.all(scene19));
  $('m19Stats').textContent =
    `Bryły: ${scene19.objects.length} · trójkąty: ${M19.all(scene19).length}\nSuma objętości: ${ms.reduce((s,v)=>s+v.volume,0).toFixed(2)} mm³ · suma powierzchni: ${ms.reduce((s,v)=>s+v.area,0).toFixed(2)} mm²\nGabaryty XYZ: ${m.size.map(x=>x.toFixed(2)).join(' × ')} mm`;
  let rows = $('m19Rows');
  rows.replaceChildren();
  scene19.objects.forEach((o, i) => {
    let b = document.createElement('button');
    b.type = 'button';
    b.textContent = `${i+1}. ${tr25(M19.defs[o.type][0])} · ${ms[i].volume.toFixed(1)} mm³`;
    b.onclick = () => fill19(i);
    rows.append(b);
  });
  $('m19Undo').disabled = !past19.length;
  $('m19Redo').disabled = !future19.length;
  $('m19Delete').disabled = edit19 < 0;
}

function defaults19() {
  let t = $('m19Type').value,
    d = M19.defs[t];
  $('m19ParamLabel').textContent = tr25(d[1]);
  $('m19Params').value = d[2];
  $('m19Profile').value = t === 'REVOLVE' ? '0,0 20,0 20,30 0,30' : t === 'EXTRUDE' ?
    '0,0 40,0 40,10 10,10 10,30 0,30' : '';
  $('m19Profile').disabled = !['REVOLVE', 'EXTRUDE'].includes(t);
}

function fill19(i = -1) {
  edit19 = i;
  let o = scene19.objects[i];
  $('m19Type').value = o?.type || 'BOX';
  defaults19();
  $('m19Origin').value = o ? o.origin.join(',') : '0,0,0';
  $('m19Segments').value = String(o?.segments || 32);
  if (o) {
    $('m19Params').value = o.params.join(' ');
    $('m19Profile').value = o.profile.map(p => p.join(',')).join(' ');
  }
  $('m19Submit').textContent = o ? 'Zapisz zmiany' : 'Dodaj bryłę';
  $('m19Delete').disabled = !o;
  status19(o ? 'Edycja bryły ' + (i + 1) : 'Nowa bryła.');
}

function numbers19(s, sep = /\s+/) {
  let a = s.trim();
  if (!a) return [];
  return a.split(sep).map(x => {
    if (!x.trim() || !Number.isFinite(Number(x))) throw Error('Nieprawidłowa liczba. Użyj kropki dziesiętnej.');
    return Number(x);
  });
}

function form19() {
  let t = $('m19Type').value,
    p = numbers19($('m19Params').value),
    origin = numbers19($('m19Origin').value, /,/),
    n = Number($('m19Segments').value),
    profile = ['EXTRUDE', 'REVOLVE'].includes(t) ? $('m19Profile').value.trim().split(/\s+/).map(s => numbers19(s,
    /,/)) : [];
  return M19.object(t, p, profile, origin, n);
}

function add19(o) {
  let d = clone(scene19);
  d.objects.push(o);
  commit19(d);
}

function openModel19() {
  if (!ready19) {
    ready19 = true;
    for (let [k, d] of Object.entries(M19.defs)) $('m19Type').add(new Option(tr25(d[0]), k));
    M19.lessons.forEach((l, i) => $('m19Mission').add(new Option(tr25(l[0]), String(i))));
    $('m19Mission').value = '0';
    fill19();
  }
  $('m19Task').textContent = tr25(M19.lessons[Number($('m19Mission').value)]?.[1] || '');
  if (!$('modelDialog').open) $('modelDialog').showModal();
  refresh19();
}

function command19(cmd, a) {
  if (cmd === 'MODEL3D') {
    count(a, 0);
    openModel19();
    return true;
  }
  if (cmd === 'EXTRUDE') {
    count(a, 1);
    let p = M19.profileFrom2D(doc.entities.filter(e => selected.has(e.id)));
    openModel19();
    add19(M19.object('EXTRUDE', [number(a[0])], p));
    status19('Wyciągnięto zaznaczony kontur 2D.');
    return true;
  }
  if (cmd === 'REVOLVE') {
    if (a.length < 3) throw Error('REVOLVE R,Z R,Z R,Z ...');
    let p = a.map(x => numbers19(x, /,/));
    openModel19();
    add19(M19.object('REVOLVE', [], p));
    status19('Utworzono bryłę obrotową.');
    return true;
  }
  if (cmd === 'SOLID') {
    let t = a.shift()?.toUpperCase();
    if (!t || !Object.hasOwn(M19.defs, t) || ['EXTRUDE', 'REVOLVE'].includes(t)) throw Error(
      'SOLID BOX/CYLINDER/CONE/SPHERE/TUBE/SHAFT/PISTON parametry');
    let o = M19.object(t, a.map(number));
    openModel19();
    add19(o);
    status19('Utworzono bryłę.');
    return true;
  }
  return false;
}
Object.assign(syntax, {
  MODEL3D: 'MODEL3D (pracownia 3D)',
  SOLID: 'SOLID typ parametry',
  EXTRUDE: 'EXTRUDE wysokość (zaznacz kontur 2D)',
  REVOLVE: 'REVOLVE R,Z R,Z R,Z ...'
});
$('modelUI').onclick = openModel19;
$('m19Close').onclick = () => $('modelDialog').close();
$('m19Type').onchange = defaults19;
$('m19New').onclick = () => fill19();
$('m19Form').onsubmit = e => {
  e.preventDefault();
  try {
    let o = form19(),
      d = clone(scene19);
    if (edit19 < 0) d.objects.push(o);
    else d.objects[edit19] = o;
    commit19(d);
    fill19();
    status19('Bryła zapisana.');
  } catch (e) {
    status19(e.message);
  }
};
$('m19Delete').onclick = () => {
  if (edit19 < 0) return;
  let d = clone(scene19);
  d.objects.splice(edit19, 1);
  commit19(d);
  fill19();
};
$('m19Clear').onclick = () => {
  if (scene19.objects.length && !$('m19Confirm').checked) {
    status19('Potwierdź wyczyszczenie sceny.');
    return;
  }
  commit19(M19.empty());
  $('m19Confirm').checked = false;
  fill19();
};
$('m19Undo').onclick = () => {
  if (!past19.length) return;
  future19.push(scene19);
  scene19 = past19.pop();
  store19();
  fill19();
  refresh19();
};
$('m19Redo').onclick = () => {
  if (!future19.length) return;
  past19.push(scene19);
  scene19 = future19.pop();
  store19();
  fill19();
  refresh19();
};
$('m19Use2D').onclick = () => {
  try {
    let p = M19.profileFrom2D(doc.entities.filter(e => selected.has(e.id)));
    fill19();
    $('m19Type').value = 'EXTRUDE';
    defaults19();
    $('m19Profile').value = p.map(v => v.join(',')).join(' ');
    status19('Profil 2D wczytany. Ustaw wysokość i dodaj bryłę.');
  } catch (e) {
    status19(e.message);
  }
};
$('m19Mode').onchange = draw19;
$('m19View').onchange = () => {
  [az19, el19] = ({
    iso: [45, 35.264],
    front: [0, 0],
    right: [90, 0],
    top: [0, 90]
  })[$('m19View').value] || [45, 30];
  zoom19 = 1;
  draw19();
};
$('m19Left').onclick = () => {
  az19 -= 15;
  draw19();
};
$('m19Right').onclick = () => {
  az19 += 15;
  draw19();
};
$('m19Up').onclick = () => {
  el19 = Math.min(90, el19 + 15);
  draw19();
};
$('m19Down').onclick = () => {
  el19 = Math.max(-90, el19 - 15);
  draw19();
};
$('m19ZoomIn').onclick = () => {
  zoom19 = Math.min(4, zoom19 * 1.2);
  draw19();
};
$('m19ZoomOut').onclick = () => {
  zoom19 = Math.max(.2, zoom19 / 1.2);
  draw19();
};
$('m19Image').addEventListener('pointerdown', e => {
  drag19 = [e.clientX, e.clientY];
  $('m19Image').setPointerCapture(e.pointerId);
});
$('m19Image').addEventListener('pointermove', e => {
  if (!drag19) return;
  az19 += (e.clientX - drag19[0]) * .5;
  el19 = Math.max(-90, Math.min(90, el19 + (e.clientY - drag19[1]) * .5));
  drag19 = [e.clientX, e.clientY];
  draw19();
});
for (let name of ['pointerup', 'pointercancel', 'lostpointercapture']) $('m19Image').addEventListener(name, () =>
  drag19 = null);
$('m19Image').addEventListener('wheel', e => {
  e.preventDefault();
  zoom19 = Math.max(.2, Math.min(4, zoom19 * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
  draw19();
}, {
  passive: false
});
$('m19Mission').onchange = () => {
  $('m19Task').textContent = tr25(M19.lessons[Number($('m19Mission').value)]?.[1] || '');
};
$('m19Check').onclick = () => {
  let i = Number($('m19Mission').value),
    ok = M19.check(scene19, i);
  recordEdu(39 + i, ok ? 100 : 0);
  status19(ok ? 'Zadanie zaliczone!' : 'Zadanie niezaliczone. Sprawdź typ bryły, profil i wymiary.');
};
async function export19(kind) {
  try {
    let data = kind === 'model3d' ? JSON.stringify(scene19, null, 2) : M19[kind](scene19),
      name = kind === 'model3d' ? 'model.cad3d.json' : 'model.' + kind;
    if (desktop) {
      let r = await desktop.saveFile(kind, data);
      if (r) status19('Zapisano ' + r.name);
    } else {
      download(name, data, kind === 'model3d' ? 'application/json' : 'text/plain');
      status19('Przygotowano plik ' + name);
    }
  } catch (e) {
    status19(e.message);
  }
}
$('m19Save').onclick = () => export19('model3d');
$('m19STL').onclick = () => export19('stl');
$('m19OBJ').onclick = () => export19('obj');

function import19(data) {
  let d = M19.scene(JSON.parse(data));
  commit19(d);
  fill19();
  status19('Wczytano scenę 3D.');
}
$('m19Open').onclick = async () => {
  if (scene19.objects.length && !$('m19Confirm').checked) {
    status19('Potwierdź zastąpienie sceny.');
    return;
  }
  if (!desktop) {
    $('m19File').click();
    return;
  }
  try {
    let f = await desktop.openProject();
    if (f) {
      import19(f.data);
      $('m19Confirm').checked = false;
    }
  } catch (e) {
    status19(e.message);
  }
};
$('m19File').onchange = async e => {
  try {
    let f = e.target.files[0];
    if (f) {
      if (f.size > 1000000) throw Error('Projekt 3D przekracza 1 MB.');
      import19(await f.text());
      $('m19Confirm').checked = false;
    }
  } catch (e) {
    status19(e.message);
  } finally {
    $('m19File').value = '';
  }
};

try {
  let s = localStorage.getItem(key);
  if (s) doc = validate(JSON.parse(s));
} catch (e) {
  log('Nie odczytano poprzedniego projektu: ' + e.message);
}
setTool('select');
refresh();
updateCommandHint();
log('CAD Mechanik EDU 2.13.0 — wpisz HELP lub naciśnij F1.');
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('./sw.js')
  .catch(e => log('Tryb offline PWA niedostępny: ' + e.message));

function recordEdu(id, score) {
  if (!globalThis.CadEduProgress) return;
  try {
    CadEduProgress.record(localStorage, id, score);
  } catch (e) {
    log('Nie zapisano wyniku: ' + e.message);
  }
}

function showEdu() {
  let p = CadEduProgress.read(localStorage),
    list = $('eduResults');
  list.replaceChildren();
  let done = 0;
  for (let i = 1; i <= 44; i++) {
    let v = p[i];
    if (v?.best === 100) done++;
    let row = document.createElement('p');
    row.textContent = `Misja ${String(i).padStart(2,'0')} · ${v?`${v.best}% (próby: ${v.attempts})`:'nie rozpoczęto'}`;
    list.append(row);
  }
  $('eduSummary').textContent = `Zaliczone: ${done}/44 · rozpoczęte: ${Object.keys(p).length}/44`;
  if (!$('eduDialog').open) $('eduDialog').showModal();
}
$('eduUI').onclick = showEdu;
$('eduClose').onclick = () => $('eduDialog').close();
$('eduExport').onclick = () => saveFile('progress', 'postepy.cad-edu.json', JSON.stringify(CadEduProgress.exportData(
  localStorage), null, 2), 'application/json');
$('eduClear').onclick = () => {
  if (window.confirm('Usunąć lokalne wyniki wszystkich misji?')) {
    try {
      localStorage.removeItem(CadEduProgress.KEY);
      showEdu();
    } catch (e) {
      $('eduStatus').textContent = e.message;
    }
  }
};
$('eduPortal').onclick = async () => {
  try {
    if (desktop) {
      await desktop.openEducation();
    } else if (/^https?:$/.test(location.protocol)) {
      window.open('edu.php', '_blank', 'noopener,noreferrer');
    } else {
      $('eduStatus').textContent = 'Portal wymaga serwera PHP. Uruchom aplikację przez HTTPS.';
    }
  } catch (e) {
    $('eduStatus').textContent = e.message;
  }
};

if ($('cloudPortal')) $('cloudPortal').onclick = async () => {
  try {
    if (desktop) {
      await desktop.openCloud();
    } else if (/^https?:$/.test(location.protocol)) {
      window.open('cloud.php', '_blank', 'noopener,noreferrer');
    } else {
      $('eduStatus').textContent = 'CAD Cloud wymaga połączenia z serwerem HTTPS.';
    }
  } catch (e) {
    $('eduStatus').textContent = e.message;
  }
};
// Sync adapter: use the existing validated import/export paths, without coupling file workspaces to cloud IDs.
window.cadSyncWorkspace = Object.freeze({
  snapshot: k => clone(k === '2d' ? doc : k === '3d' ? scene19 : k === 'electrical' ? ed17 : (() => {
    throw Error('Nieznany typ projektu.');
  })()),
  progress: () => CadEduProgress.read(localStorage),
  open: (k, d) => {
    let raw = JSON.stringify(d);
    if (k === '2d') importProject(raw, 'CAD Cloud');
    else if (k === '3d') {
      openModel19();
      import19(raw);
    } else if (k === 'electrical') {
      elecImport(raw);
      openElectrical();
    } else throw Error('Nieznany typ projektu.');
  },
  backup: (k, d) => saveFile(k === '2d' ? 'project' : k === '3d' ? 'model3d' : 'electrical', 'kopia-cad-sync.json',
    JSON.stringify(d, null, 2), 'application/json')
});

if ($('teamPortal')) $('teamPortal').onclick = async () => {
  try {
    if (desktop) {
      await desktop.openTeams();
    } else if (/^https?:$/.test(location.protocol)) {
      window.open('teams.php', '_blank', 'noopener,noreferrer');
    } else {
      $('eduStatus').textContent = 'Zespoły CAD wymagają połączenia z portalem HTTPS.';
    }
  } catch (e) {
    $('eduStatus').textContent = e.message;
  }
};

// Context help keeps the old dialog as fallback for isolated engine tests.
function helpContext27(dialog) {
  return globalThis.CadHelpCore?.context(dialog, tool, $('cmd').value, globalThis.CadHelpData) || 'start';
}

function openHelp27(dialog) {
  if (globalThis.CadHelp) {
    if (!dialog) dialog = [...document.querySelectorAll('dialog[open]')].filter(e => e.id !== 'helpDialog').at(-1)?.id;
    globalThis.CadHelp.open(helpContext27(dialog));
  } else if (!$('helpDialog').open) $('helpDialog').showModal();
}
globalThis.CadHelpContext = helpContext27;

// 2.13: podkład do zadania z portalu szkolnego – index.html#podklad=ID otwiera projekt dołączony przez nauczyciela.
async function openTemplate213(hash = globalThis.location?.hash || '') {
  let m = /^#podklad=(\d{1,9})$/.exec(hash);
  if (!m || !/^https?:$/.test(globalThis.location?.protocol || '')) return false;
  try {
    globalThis.history?.replaceState?.(null, '', location.pathname + location.search);
  } catch {}
  if (doc.entities.length && !confirm(tr25(
      'Otworzyć podkład od nauczyciela? Bieżący rysunek zostanie zastąpiony – cofniesz to przyciskiem Cofnij albo zapisz go wcześniej.'
    ))) return false;
  try {
    let r = await fetch('edu.php?template=' + m[1], {
      credentials: 'same-origin',
      cache: 'no-store'
    });
    if (!r.ok) throw Error(r.status === 403 ? tr25('Brak dostępu – zaloguj się w portalu szkolnym jako uczeń tej klasy.') : 'HTTP ' + r.status);
    importProject(await r.text(), tr25('podkład zadania') + ' #' + m[1]);
    return true;
  } catch (e) {
    log(tr25('Nie udało się otworzyć podkładu') + ': ' + e.message);
    return false;
  }
}
globalThis.addEventListener?.('hashchange', () => openTemplate213());
openTemplate213();
