/* CAD Mechanik EDU: bounded ASCII DXF reader, 2D model space only. */
(function(root) {
  'use strict';
  const MAX = 10000,
    TAU = 2 * Math.PI,
    units = {
      1: ['cale', 25.4],
      2: ['stopy', 304.8],
      3: ['mile', 1609344],
      4: ['mm', 1],
      5: ['cm', 10],
      6: ['m', 1000],
      7: ['km', 1e6],
      8: ['mikrocale', .0000254],
      9: ['mil', .0254],
      10: ['jardy', 914.4],
      11: ['ångström', 1e-7],
      12: ['nm', 1e-6],
      13: ['µm', .001],
      14: ['dm', 100]
    };
  const point = (x, y) => ({
      x,
      y
    }),
    dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const get = (r, c, d) => r.find(x => x[0] === c)?.[1] ?? d;

  function num(r, c, d) {
    let v = get(r, c, d);
    if (v === undefined || String(v).trim() === '' || !Number.isFinite(Number(v))) throw Error(
      'Brak lub błędna grupa ' + c);
    return Number(v);
  }

  function pairs(text) {
    if (typeof text !== 'string' || text.length > 8e6 || text.includes('\0') || /^AutoCAD Binary DXF/.test(text))
      throw Error('Obsługiwany jest tekstowy DXF do 8 MB, nie binarny DXF/DWG.');
    let a = text.replace(/^\uFEFF/, '').split(/\r\n|\n|\r/);
    while (a.length && a.at(-1).trim() === '') a.pop();
    if (a.length % 2) throw Error('Niekompletna para grup DXF.');
    let p = [];
    for (let i = 0; i < a.length; i += 2) {
      if (!/^\s*\d{1,4}\s*$/.test(a[i])) throw Error('Błędny kod grupy w wierszu ' + (i + 1));
      p.push([Number(a[i]), a[i + 1].trim()]);
    }
    return p;
  }

  function records(p) {
    let out = [],
      r = null;
    for (let [c, v] of p) {
      if (c === 0) {
        r = {
          type: v.toUpperCase(),
          data: []
        };
        out.push(r);
      } else if (r) r.data.push([c, v]);
      else if (c !== 999) throw Error('Nieprawidłowy początek DXF.');
    }
    return out;
  }

  function color(r, fallback = '#e4edf7') {
    let rgb = get(r, 420);
    if (rgb !== undefined) {
      let n = Number(rgb);
      if (Number.isInteger(n) && n >= 0 && n <= 0xffffff) return '#' + n.toString(16).padStart(6, '0');
    }
    let n = Math.abs(Number(get(r, 62, 256)));
    if (n === 0 || n === 256) return fallback;
    let basic = ['', '#ff0000', '#ffff00', '#00ff00', '#00ffff', '#0000ff', '#ff00ff', '#e4edf7', '#808080',
      '#c0c0c0'];
    if (n < 10) return basic[n] || fallback;
    if (n >= 250 && n <= 255) {
      let v = [51, 80, 105, 130, 190, 255][n - 250];
      return '#' + v.toString(16).padStart(2, '0').repeat(3);
    }
    if (n >= 10 && n < 250) {
      let h = Math.floor((n - 10) / 10) * 15 / 60,
        k = (n - 10) % 10,
        V = [255, 204, 153, 127, 76][Math.floor(k / 2)],
        S = k % 2 ? .5 : 1,
        c = V * S,
        x = c * (1 - Math.abs(h % 2 - 1)),
        m = V - c;
      let a = [
        [c, x, 0],
        [x, c, 0],
        [0, c, x],
        [0, x, c],
        [x, 0, c],
        [c, 0, x]
      ][Math.floor(h) % 6];
      return '#' + a.map(v => Math.round(v + m).toString(16).padStart(2, '0')).join('');
    }
    return fallback;
  }

  function cleanText(s, mtext) {
    s = String(s).replace(/\\U\+([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±').replace(/%%%/g, '%')
      .replace(/%%[uUoOkK]/g, '');
    if (mtext) s = s.replace(/\\\\/g, '\u0001').replace(/\\P/g, ' ')
      .replace(/\\~/g, ' ').replace(/\\[ACFHQTWfacfhqtwp][^;]*;/g, '').replace(/\\[LlOoKk]/g, '')
      .replace(/\\S([^;]*);/g, (_, x) => x.replace(/[#^]/g, '/')).replace(/[{}]/g, '').replace(/\u0001/g, '\\');
    return s.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
  }

  function parse(text, options = {}) {
    let rec = records(pairs(text)),
      sec = '',
      header = [],
      sourceLayers = new Map(),
      raw = [],
      version = 'nieznana',
      eof = false,
      found = false,
      warnings = new Map(),
      skipped = Object.create(null),
      counts = Object.create(null),
      entities = [],
      layers = new Map();
    const warn = s => warnings.set(s, (warnings.get(s) || 0) + 1),
      skip = (t, s) => {
        skipped[t] = (skipped[t] || 0) + 1;
        warn(t + ': ' + s);
      };
    for (let r of rec) {
      if (r.type === 'SECTION') {
        sec = get(r.data, 2, '').toUpperCase();
        if (sec === 'HEADER') header = r.data;
        if (sec === 'ENTITIES') found = true;
        continue;
      }
      if (r.type === 'ENDSEC') {
        sec = '';
        continue;
      }
      if (r.type === 'EOF') {
        eof = true;
        break;
      }
      if (sec === 'TABLES' && r.type === 'LAYER') {
        let name = get(r.data, 2, '0'),
          f = Number(get(r.data, 70, 0));
        sourceLayers.set(name, {
          name,
          color: color(r.data),
          visible: Number(get(r.data, 62, 7)) >= 0 && !(f & 1),
          linetype: get(r.data, 6, 'CONTINUOUS')
        });
      }
      if (sec === 'ENTITIES') raw.push(r);
    }
    if (!eof || !found) throw Error('Brak sekcji ENTITIES lub znacznika EOF.');
    let code = 0;
    for (let i = 0; i < header.length - 1; i++) {
      if (header[i][0] === 9 && header[i][1] === '$INSUNITS') code = Number(header[i + 1][1]);
      if (header[i][0] === 9 && header[i][1] === '$ACADVER') version = header[i + 1][1];
    }
    let unit = units[code],
      factor = options.unit === 'auto' || options.unit === undefined ? (unit?.[1] || 1) : Number(options.unit);
    let multiplier = Number(options.scale ?? 1);
    if (!Number.isFinite(factor) || factor <= 0 || !Number.isFinite(multiplier) || multiplier <= 0 || multiplier >
      1e6) throw Error('Nieprawidłowa jednostka lub skala.');
    factor *= multiplier;
    if (!unit && (options.unit === 'auto' || options.unit === undefined)) warn(
      'Brak obsługiwanej jednostki $INSUNITS: przyjęto mm.');

    function xy(r, c = 10) {
      let p = point(num(r, c) * factor, num(r, c + 10) * factor);
      if (Math.max(Math.abs(p.x), Math.abs(p.y)) > 1e8) throw Error('Współrzędne poza zakresem CAD');
      return p;
    }

    function planar(r) {
      if (num(r, 67, 0) !== 0 || get(r, 410, 'Model').toLowerCase() !== 'model') throw Error('Przestrzeń papieru');
      if (Math.abs(num(r, 210, 0)) > 1e-8 || Math.abs(num(r, 220, 0)) > 1e-8 || Math.abs(num(r, 230, 1) - 1) > 1e-8)
        throw Error('Niestandardowa płaszczyzna OCS');
      for (let c of [30, 31, 38, 39])
        if (Math.abs(num(r, c, 0)) > 1e-8) throw Error('Geometria poza płaszczyzną XY');
    }

    function segment(a, b, bulge = 0) {
      let d = dist(a, b);
      if (d < 1e-9) throw Error('Zerowa długość odcinka');
      if (Math.abs(bulge) < 1e-10) return {
        type: 'line',
        a,
        b
      };
      let h = d * (1 - bulge * bulge) / (4 * bulge),
        c = point((a.x + b.x) / 2 - (b.y - a.y) / d * h, (a.y + b.y) / 2 + (b.x - a.x) / d * h),
        r = dist(c, a),
        sa = Math.atan2(a.y - c.y, a.x - c.x),
        ea = Math.atan2(b.y - c.y, b.x - c.x);
      return {
        type: 'arc',
        c,
        r,
        start: bulge > 0 ? sa : ea,
        end: bulge > 0 ? ea : sa
      };
    }

    function poly(v, closed) {
      if (v.length < 2) throw Error('Za mało wierzchołków');
      let a = [];
      for (let i = 0; i < v.length - (closed ? 0 : 1); i++) {
        let j = (i + 1) % v.length;
        if (dist(v[i].p, v[j].p) < 1e-9) {
          if (closed && j === 0) continue;
          throw Error('Powtórzony wierzchołek');
        }
        a.push(segment(v[i].p, v[j].p, v[i].b));
      }
      return a;
    }

    function safe(e) {
      if (e.type === 'text') {
        if (!Number.isFinite(e.a.x) || !Number.isFinite(e.a.y) || Math.max(Math.abs(e.a.x), Math.abs(e.a.y)) > 1e8 ||
          !(e.h > 0 && e.h <= 1e4) || !Number.isFinite(e.angle) || !e.text) throw Error('Tekst poza zakresem');
        return;
      }
      let p = e.c ? [e.c] : [e.a, e.b];
      if (!p.every(v => Number.isFinite(v.x) && Number.isFinite(v.y) && Math.max(Math.abs(v.x), Math.abs(v.y)) <=
        1e8) || e.c && (!Number.isFinite(e.r) || e.r <= 0 || e.r > 1e8)) throw Error('Geometria poza zakresem');
    }
    for (let i = 0; i < raw.length; i++) {
      let {
        type: t,
        data: r
      } = raw[i], vtx = [];
      if (t === 'POLYLINE') {
        while (raw[i + 1]?.type === 'VERTEX') vtx.push(raw[++i].data);
        if (raw[i + 1]?.type === 'SEQEND') i++;
      }
      try {
        planar(r);
        let a = [],
          p, q;
        if (t === 'LINE') a = [segment(xy(r), xy(r, 11))];
        else if (t === 'CIRCLE' || t === 'ARC') {
          p = xy(r);
          let rad = num(r, 40) * factor;
          if (rad <= 0) throw Error('Promień niedodatni');
          let e = {
            type: t.toLowerCase(),
            c: p,
            r: rad
          };
          if (t === 'ARC') {
            let s = num(r, 50),
              z = num(r, 51);
            if (Math.abs(s - z) < 1e-10) throw Error('Łuk o zerowym kącie');
            e.start = ((s % 360 + 360) % 360) * Math.PI / 180;
            e.end = ((z % 360 + 360) % 360) * Math.PI / 180;
          }
          a = [e];
        } else if (t === 'LWPOLYLINE') {
          let v = [],
            cur;
          for (let [c, x] of r) {
            if (c === 10) {
              cur = {
                x: Number(x),
                y: NaN,
                b: 0
              };
              v.push(cur);
            } else if (c === 20 && cur) cur.y = Number(x);
            else if (c === 42 && cur) cur.b = Number(x);
          }
          if (v.length !== num(r, 90, v.length) || v.some(p => ![p.x, p.y, p.b].every(Number.isFinite))) throw Error(
            'Błędne wierzchołki');
          a = poly(v.map(p => ({
            p: point(p.x * factor, p.y * factor),
            b: p.b
          })), Boolean(num(r, 70, 0) & 1));
        } else if (t === 'POLYLINE') {
          if (num(r, 70, 0) & 126) throw Error('Polilinia 3D, siatka lub krzywa dopasowana');
          a = poly(vtx.map(v => {
            planar(v);
            if (num(v, 70, 0) & 240) throw Error('Wierzchołek 3D');
            return {
              p: xy(v),
              b: num(v, 42, 0)
            };
          }), Boolean(num(r, 70, 0) & 1));
        } else if (t === 'TEXT' || t === 'MTEXT') {
          let content = t === 'MTEXT' ? r.filter(([c]) => c === 3).map(([, x]) => x).join('') + get(r, 1, '') : get(r,
              1, ''),
            h = num(r, 40, 2.5) * factor,
            angle = num(r, 50, 0) * Math.PI / 180;
          if (t === 'MTEXT' && r.some(([c]) => c === 11)) angle = Math.atan2(num(r, 21, 0), num(r, 11, 1));
          if (t === 'TEXT' && (num(r, 72, 0) || num(r, 73, 0)) && r.some(([c]) => c === 11)) p = xy(r, 11);
          else p = xy(r);
          let txt = cleanText(content, t === 'MTEXT');
          if (!txt) throw Error('Pusty tekst');
          if (!(h > 0)) throw Error('Wysokość tekstu niedodatnia');
          a = [{
            type: 'text',
            a: p,
            h,
            angle: ((angle % TAU) + TAU) % TAU,
            text: txt
          }];
        } else {
          skip(t, 'typ nieobsługiwany');
          continue;
        }
        if (!a.length) throw Error('Brak geometrii');
        a.forEach(safe);
        if (entities.length + a.length > MAX) throw Error('LIMIT');
        let name = get(r, 8, '0'),
          base = sourceLayers.get(name) || {
            name,
            color: '#e4edf7',
            visible: true
          },
          c = color(r, base.color),
          key = JSON.stringify([name, c]);
        if (!layers.has(key)) {
          if (layers.size >= 100) throw Error('LIMIT');
          layers.set(key, {
            id: 'dxf' + (layers.size + 1),
            name: (name + (c !== base.color ? ' [' + c + ']' : '')).slice(0, 80),
            color: c,
            visible: base.visible,
            source: name
          });
        }
        if (base.linetype && base.linetype.toUpperCase() !== 'CONTINUOUS') warn('Typ linii warstwy uproszczono.');
        let layer = layers.get(key).id;
        for (let e of a) entities.push({
          ...e,
          layer
        });
        counts[t] = (counts[t] || 0) + 1;
        if (get(r, 6, 'BYLAYER').toUpperCase() !== 'BYLAYER' && get(r, 6, '').toUpperCase() !== 'CONTINUOUS') warn(
          'Niestandardowy typ linii uproszczono.');
        if ((t === 'LWPOLYLINE' || t === 'POLYLINE') && [40, 41, 43].some(c => [r, ...vtx].some(v => v.some(x => x[
            0] === c && Number(x[1]) !== 0)))) warn('Szerokość polilinii pominięto.');
      } catch (e) {
        if (e.message === 'LIMIT') throw Error('Import przekracza limit 10 000 obiektów lub 100 warstw.');
        skip(t, e.message);
      }
    }
    let box = null;
    for (let e of entities) {
      let ps = e.type === 'text' ? [e.a, point(e.a.x + e.text.length * e.h * .6, e.a.y + e.h)] : e.c ? [point(e.c.x -
        e.r, e.c.y - e.r), point(e.c.x + e.r, e.c.y + e.r)] : [e.a, e.b];
      for (let p of ps) box = box ? {
        xmin: Math.min(box.xmin, p.x),
        ymin: Math.min(box.ymin, p.y),
        xmax: Math.max(box.xmax, p.x),
        ymax: Math.max(box.ymax, p.y)
      } : {
        xmin: p.x,
        ymin: p.y,
        xmax: p.x,
        ymax: p.y
      };
    }
    return {
      version,
      unit: unit?.[0] || 'nieokreślona',
      factor,
      entities,
      layers: [...layers.values()],
      counts,
      skipped,
      warnings: [...warnings].map(([message, count]) => ({
        message,
        count
      })),
      bounds: box
    };
  }

  function preview(r) {
    let b = r.bounds;
    if (!b) return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 160"/>';
    let w = Math.max(b.xmax - b.xmin, 1),
      h = Math.max(b.ymax - b.ymin, 1),
      s = Math.min(280 / w, 140 / h),
      x = p => 10 + (p.x - b.xmin) * s,
      y = p => 150 - (p.y - b.ymin) * s;
    let a = r.entities.slice(0, 5000).map(e => {
      let c = r.layers.find(l => l.id === e.layer)?.color || '#e4edf7';
      if (e.type === 'line') return `<path stroke="${c}" d="M${x(e.a)} ${y(e.a)}L${x(e.b)} ${y(e.b)}"/>`;
      if (e.type === 'text') return `<text fill="${c}" stroke="none" font-size="${Math.max(1, e.h * s)}" x="${x(e.a)}" y="${y(e.a)}" transform="rotate(${-e.angle * 180 / Math.PI} ${x(e.a)} ${y(e.a)})">${e.text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`;
      if (e.type === 'circle') return `<circle stroke="${c}" cx="${x(e.c)}" cy="${y(e.c)}" r="${e.r*s}"/>`;
      let p = t => point(e.c.x + e.r * Math.cos(t), e.c.y + e.r * Math.sin(t)),
        u = p(e.start),
        v = p(e.end),
        d = ((e.end - e.start) % TAU + TAU) % TAU;
      if (d < 1e-10) return `<circle stroke="${c}" cx="${x(e.c)}" cy="${y(e.c)}" r="${e.r*s}"/>`;
      return `<path stroke="${c}" d="M${x(u)} ${y(u)}A${e.r*s} ${e.r*s} 0 ${d>Math.PI?1:0} 0 ${x(v)} ${y(v)}"/>`;
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 160"><rect width="300" height="160" fill="#101a28"/><g fill="none" stroke-width="0.9">${a.join('')}</g></svg>`;
  }

  function example(unit, items, ls = []) {
    return [0, 'SECTION', 2, 'HEADER', 9, '$ACADVER', 1, 'AC1015', 9, '$INSUNITS', 70, unit, 0, 'ENDSEC', 0,
      'SECTION', 2, 'TABLES', 0, 'TABLE', 2, 'LAYER', 70, ls.length, ...ls.flatMap(([n, c]) => [0, 'LAYER', 2, n,
        70, 0, 62, c, 6, 'CONTINUOUS'
      ]), 0, 'ENDTAB', 0, 'ENDSEC', 0, 'SECTION', 2, 'ENTITIES', ...items.flat(), 0, 'ENDSEC', 0, 'EOF'
    ].join('\n') + '\n';
  }
  const line = (x, y, X, Y, l = '0') => [0, 'LINE', 8, l, 10, x, 20, y, 11, X, 21, Y],
    circle = (x, y, r, l = '0') => [0, 'CIRCLE', 8, l, 10, x, 20, y, 40, r];
  const examples = Object.freeze({
    'plytka-mm': example(4, [
      [0, 'LWPOLYLINE', 8, 'KONTUR', 90, 4, 70, 1, 10, 0, 20, 0, 10, 100, 20, 0, 10, 100, 20, 60, 10, 0, 20,
        60
      ], circle(15, 30, 5, 'OTWORY'), circle(85, 30, 5, 'OTWORY')
    ], [
      ['KONTUR', 7],
      ['OTWORY', 3]
    ]),
    'cale-auto': example(1, [line(0, 0, 2, 0), circle(1, 1, .5)]),
    'luk-poly': example(4, [
      [0, 'LWPOLYLINE', 90, 3, 70, 0, 10, 0, 20, 0, 42, 1, 10, 20, 20, 0, 10, 20, 20, 20]
    ]),
    'warstwy': example(4, [line(0, 0, 50, 0, 'KONTUR'), circle(25, 20, 8, 'OTWORY')], [
      ['KONTUR', 3],
      ['OTWORY', 1]
    ])
  });
  const api = {
    parse,
    preview,
    units,
    examples
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadDXF = api;
})(globalThis);
