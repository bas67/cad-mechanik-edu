/* CAD Mechanik EDU: teacher missions – criteria generated from a model drawing, tolerant checking with feedback. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CadMissions = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const FORMAT = 'cad-mechanik-edu-mission',
    VERSION = 1,
    TAU = 2 * Math.PI,
    MAX_CRITERIA = 300,
    KINDS = ['line', 'rect', 'circle', 'arc', 'text', 'dim'];
  const pt = (x, y) => ({
      x,
      y
    }),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    polar = (c, r, a) => pt(c.x + r * Math.cos(a), c.y + r * Math.sin(a)),
    norm = a => (a % TAU + TAU) % TAU,
    num = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 1e8,
    isPt = p => p && num(p.x) && num(p.y),
    round = x => Math.round(x * 1e6) / 1e6;

  const T = {
    pl: {
      line: 'Linia', rect: 'Prostokąt', circle: 'Okrąg', arc: 'Łuk', text: 'Tekst', dim: 'Wymiar', extra: 'Brak zbędnych obiektów',
      from: 'od', at: 'w', none: 'brak w rysunku', nearest: 'najbliżej', found: 'znaleziono', other: 'w innym miejscu',
      extraN: 'zbędne obiekty', dims: 'wymiary w rysunku', noDims: 'brak wymiarów'
    },
    en: {
      line: 'Line', rect: 'Rectangle', circle: 'Circle', arc: 'Arc', text: 'Text', dim: 'Dimension', extra: 'No extra objects',
      from: 'from', at: 'at', none: 'missing in the drawing', nearest: 'nearest', found: 'found', other: 'in a different place',
      extraN: 'extra objects', dims: 'dimensions in the drawing', noDims: 'no dimensions'
    },
    de: {
      line: 'Linie', rect: 'Rechteck', circle: 'Kreis', arc: 'Bogen', text: 'Text', dim: 'Maß', extra: 'Keine überflüssigen Objekte',
      from: 'ab', at: 'bei', none: 'fehlt in der Zeichnung', nearest: 'am nächsten', found: 'gefunden', other: 'an anderer Stelle',
      extraN: 'überflüssige Objekte', dims: 'Maße in der Zeichnung', noDims: 'keine Maße'
    }
  };
  const tr = lang => T[lang] || T.pl;
  const f = n => {
    let s = (Math.round(n * 100) / 100).toFixed(2);
    return s.replace(/\.?0+$/, '') || '0';
  };
  const fp = p => `(${f(p.x)}, ${f(p.y)})`;
  const normText = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase();

  function rectBox(e) {
    return {
      x: Math.min(e.a.x, e.b.x),
      y: Math.min(e.a.y, e.b.y),
      w: Math.abs(e.b.x - e.a.x),
      h: Math.abs(e.b.y - e.a.y)
    };
  }

  function rectEdges(c) {
    let p = [pt(c.x, c.y), pt(c.x + c.w, c.y), pt(c.x + c.w, c.y + c.h), pt(c.x, c.y + c.h)];
    return p.map((a, i) => [a, p[(i + 1) % 4]]);
  }

  function label(c, lang = 'pl') {
    const t = tr(lang);
    switch (c.kind) {
      case 'line':
        return `${t.line} ${fp(c.a)} → ${fp(c.b)}`;
      case 'rect':
        return `${t.rect} ${f(c.w)} × ${f(c.h)} ${t.from} ${fp(pt(c.x, c.y))}`;
      case 'circle':
        return `${t.circle} Ø${f(2 * c.r)} ${t.at} ${fp(c.c)}`;
      case 'arc':
        return `${t.arc} R${f(c.r)} ${t.at} ${fp(c.c)}`;
      case 'text':
        return `${t.text} „${c.text}”`;
      case 'dim':
        return `${t.dim} ${f(c.value)}`;
      case 'extra':
        return t.extra;
    }
    return c.kind;
  }

  /** Criteria from a model drawing. dimValue(e) -> number|null for dimension entities. */
  function fromDrawing(entities, opts = {}) {
    const out = [];
    for (let e of entities) {
      if (out.length >= MAX_CRITERIA) break;
      if (e.type === 'line') out.push({
        kind: 'line',
        a: pt(round(e.a.x), round(e.a.y)),
        b: pt(round(e.b.x), round(e.b.y))
      });
      else if (e.type === 'rect') {
        let b = rectBox(e);
        out.push({
          kind: 'rect',
          x: round(b.x),
          y: round(b.y),
          w: round(b.w),
          h: round(b.h)
        });
      } else if (e.type === 'circle') out.push({
        kind: 'circle',
        c: pt(round(e.c.x), round(e.c.y)),
        r: round(e.r)
      });
      else if (e.type === 'arc') out.push({
        kind: 'arc',
        c: pt(round(e.c.x), round(e.c.y)),
        r: round(e.r),
        start: round(norm(e.start)),
        end: round(norm(e.end))
      });
      else if (e.type === 'text' && opts.includeText !== false) out.push({
        kind: 'text',
        a: pt(round(e.a.x), round(e.a.y)),
        text: String(e.text).slice(0, 200)
      });
      else if ((e.type === 'dim' || e.type === 'tdim') && opts.includeDims !== false && opts.dimValue) {
        let v = opts.dimValue(e);
        if (num(v) && v > 0) out.push({
          kind: 'dim',
          value: round(v)
        });
      }
    }
    return out;
  }

  function create({
    title,
    text = '',
    tolerance = 0.1,
    textTolerance = 10,
    strict = false,
    criteria
  }) {
    let m = {
      format: FORMAT,
      version: VERSION,
      title: String(title || '').trim().slice(0, 120),
      text: String(text || '').slice(0, 2000),
      tolerance: Number(tolerance),
      textTolerance: Number(textTolerance),
      strict: !!strict,
      criteria: criteria.map(c => ({
        ...c
      })),
      created: new Date().toISOString()
    };
    return validate(m);
  }

  function validate(m) {
    const fail = s => {
      throw Error('Nieprawidłowy plik misji: ' + s);
    };
    if (!m || typeof m !== 'object' || m.format !== FORMAT) fail('format');
    if (m.version !== VERSION) fail('wersja');
    if (typeof m.title !== 'string' || !m.title.trim() || m.title.length > 120) fail('tytuł');
    if (typeof m.text !== 'string' || m.text.length > 2000) fail('polecenie');
    if (!num(m.tolerance) || m.tolerance <= 0 || m.tolerance > 50) fail('tolerancja');
    if (!num(m.textTolerance) || m.textTolerance <= 0 || m.textTolerance > 500) fail('tolerancja tekstu');
    if (typeof m.strict !== 'boolean') fail('tryb');
    if (!Array.isArray(m.criteria) || !m.criteria.length || m.criteria.length > MAX_CRITERIA) fail('kryteria');
    for (let c of m.criteria) {
      if (!c || !KINDS.includes(c.kind)) fail('rodzaj kryterium');
      if (c.kind === 'line' && (!isPt(c.a) || !isPt(c.b) || dist(c.a, c.b) <= 0)) fail('linia');
      if (c.kind === 'rect' && (![c.x, c.y, c.w, c.h].every(num) || c.w <= 0 || c.h <= 0)) fail('prostokąt');
      if (c.kind === 'circle' && (!isPt(c.c) || !num(c.r) || c.r <= 0)) fail('okrąg');
      if (c.kind === 'arc' && (!isPt(c.c) || !num(c.r) || c.r <= 0 || !num(c.start) || !num(c.end))) fail('łuk');
      if (c.kind === 'text' && (!isPt(c.a) || typeof c.text !== 'string' || !c.text.trim() || c.text.length > 200)) fail('tekst');
      if (c.kind === 'dim' && (!num(c.value) || c.value <= 0)) fail('wymiar');
    }
    return m;
  }

  function parse(text) {
    let m;
    try {
      m = JSON.parse(text);
    } catch {
      throw Error('Plik misji nie jest poprawnym JSON.');
    }
    return validate(m);
  }

  /** Check a drawing. Returns {results:[{label, ok, detail}], score, passed, total}. */
  function check(m, entities, dimValue, lang = 'pl') {
    validate(m);
    const t = tr(lang),
      tol = m.tolerance,
      used = new Set(),
      usedSeg = new Set();
    // Line segments from lines and rectangle edges (a student may draw a rectangle as four lines or vice versa).
    const segs = [];
    for (let e of entities) {
      if (e.type === 'line') segs.push({
        id: e.id,
        k: e.id + ':0',
        a: e.a,
        b: e.b
      });
      if (e.type === 'rect') rectEdges(rectBox(e)).forEach(([a, b], i) => segs.push({
        id: e.id,
        k: e.id + ':' + i,
        a,
        b,
        rect: true
      }));
    }
    const segMatch = (a, b, s) => dist(a, s.a) <= tol && dist(b, s.b) <= tol || dist(a, s.b) <= tol && dist(b, s.a) <= tol;
    const findSeg = (a, b) => segs.find(s => !usedSeg.has(s.k) && segMatch(a, b, s));
    const results = [];
    // Order: specific shapes first so lines do not consume rectangle edges needed elsewhere.
    const order = ['circle', 'arc', 'rect', 'line', 'text', 'dim'];
    const crit = [...m.criteria].map((c, i) => ({
      c,
      i
    })).sort((x, y) => order.indexOf(x.c.kind) - order.indexOf(y.c.kind) || x.i - y.i);
    const res = new Array(m.criteria.length);
    for (let {
        c,
        i
      } of crit) {
      let ok = false,
        detail = '';
      if (c.kind === 'circle') {
        let cand = entities.filter(e => e.type === 'circle' && !used.has(e.id));
        let hit = cand.find(e => dist(e.c, c.c) <= tol && Math.abs(e.r - c.r) <= tol);
        if (hit) {
          ok = true;
          used.add(hit.id);
        } else {
          let n = cand.sort((x, y) => dist(x.c, c.c) - dist(y.c, c.c))[0];
          detail = n ? `${t.nearest}: Ø${f(2 * n.r)} ${t.at} ${fp(n.c)}` : t.none;
        }
      } else if (c.kind === 'arc') {
        let s = polar(c.c, c.r, c.start),
          z = polar(c.c, c.r, c.end);
        let cand = entities.filter(e => e.type === 'arc' && !used.has(e.id));
        let hit = cand.find(e => dist(e.c, c.c) <= tol && Math.abs(e.r - c.r) <= tol && dist(polar(e.c, e.r, e.start), s) <= tol && dist(polar(e.c, e.r, e.end), z) <= tol);
        if (hit) {
          ok = true;
          used.add(hit.id);
        } else {
          let n = cand.sort((x, y) => dist(x.c, c.c) - dist(y.c, c.c))[0];
          detail = n ? `${t.nearest}: R${f(n.r)} ${t.at} ${fp(n.c)}` : t.none;
        }
      } else if (c.kind === 'rect') {
        let edges = rectEdges(c);
        let rect = entities.find(e => e.type === 'rect' && !used.has(e.id) && (() => {
          let b = rectBox(e);
          return Math.abs(b.x - c.x) <= tol && Math.abs(b.y - c.y) <= tol && Math.abs(b.w - c.w) <= tol && Math.abs(b.h - c.h) <= tol;
        })());
        if (rect) {
          ok = true;
          used.add(rect.id);
          segs.filter(s => s.id === rect.id).forEach(s => usedSeg.add(s.k));
        } else {
          let found = edges.map(([a, b]) => findSeg(a, b));
          if (found.every(Boolean)) {
            ok = true;
            found.forEach(s => {
              usedSeg.add(s.k);
              used.add(s.id);
            });
          } else {
            let rs = entities.filter(e => e.type === 'rect').map(rectBox).sort((x, y) => dist(pt(x.x, x.y), pt(c.x, c.y)) - dist(pt(y.x, y.y), pt(c.x, c.y)))[0];
            detail = rs ? `${t.nearest}: ${f(rs.w)} × ${f(rs.h)} ${t.from} ${fp(pt(rs.x, rs.y))}` : t.none;
          }
        }
      } else if (c.kind === 'line') {
        let s = findSeg(c.a, c.b);
        if (s) {
          ok = true;
          usedSeg.add(s.k);
          used.add(s.id);
        } else {
          let n = segs.filter(x => !usedSeg.has(x.k)).sort((x, y) => Math.min(dist(x.a, c.a) + dist(x.b, c.b), dist(x.a, c.b) + dist(x.b, c.a)) - Math.min(dist(y.a, c.a) + dist(y.b, c.b), dist(y.a, c.b) + dist(y.b, c.a)))[0];
          detail = n ? `${t.nearest}: ${fp(n.a)} → ${fp(n.b)}` : t.none;
        }
      } else if (c.kind === 'text') {
        let cand = entities.filter(e => e.type === 'text' && !used.has(e.id) && normText(e.text) === normText(c.text));
        let hit = cand.find(e => dist(e.a, c.a) <= m.textTolerance);
        if (hit) {
          ok = true;
          used.add(hit.id);
        } else detail = cand.length ? t.other : t.none;
      } else if (c.kind === 'dim') {
        let cand = entities.filter(e => (e.type === 'dim' || e.type === 'tdim') && !used.has(e.id));
        let hit = cand.find(e => {
          let v = dimValue ? dimValue(e) : null;
          return num(v) && Math.abs(v - c.value) <= tol;
        });
        if (hit) {
          ok = true;
          used.add(hit.id);
        } else {
          let vs = cand.map(e => dimValue ? dimValue(e) : null).filter(num).slice(0, 6).map(f);
          detail = vs.length ? `${t.dims}: ${vs.join(', ')}` : t.noDims;
        }
      }
      res[i] = {
        label: label(c, lang),
        ok,
        detail,
        index: i
      };
    }
    results.push(...res);
    let extraIds = [];
    if (m.strict) {
      const counted = new Set(m.criteria.map(c => c.kind));
      let extraList = entities.filter(e => {
        let k = e.type === 'tdim' ? 'dim' : e.type;
        if ((k === 'dim' || k === 'text') && !counted.has(k)) return false;
        if (e.type === 'rect' || e.type === 'line') return !segs.filter(s => s.id === e.id).every(s => usedSeg.has(s.k)) && !used.has(e.id);
        return !used.has(e.id);
      });
      extraIds = extraList.map(e => e.id);
      let extra = extraList.length;
      results.push({
        label: t.extra,
        ok: extra === 0,
        detail: extra ? `${t.extraN}: ${extra}` : ''
      });
    }
    let passed = results.filter(r => r.ok).length;
    return {
      results,
      extraIds,
      passed,
      total: results.length,
      score: Math.round(100 * passed / results.length)
    };
  }

  return {
    FORMAT,
    VERSION,
    fromDrawing,
    create,
    validate,
    parse,
    check,
    label
  };
});
