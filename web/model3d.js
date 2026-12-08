/* CAD Mechanik EDU 1.9 – independent triangle mesh engine, mm. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Cad3D = api;
})(globalThis, function() {
  'use strict';
  const EPS = 1e-8,
    MAX = 12000,
    TAU = 2 * Math.PI;
  const sub = (a, b) => a.map((v, i) => v - b[i]),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
    mag = a => Math.hypot(...a),
    orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

  function num(v, lo = 0, hi = 100000) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) throw Error('Parametr poza zakresem ' + lo +
      '–' + hi + '.');
    return v;
  }

  function pos(v) {
    return num(v, .01);
  }

  function segments(v) {
    num(v, 12, 96);
    if (!Number.isInteger(v)) throw Error('Liczba segmentów musi być całkowita.');
    return v;
  }

  function coords(p, n) {
    if (!Array.isArray(p) || p.length !== n) throw Error('Nieprawidłowe współrzędne.');
    return p.map(v => num(v, -100000, 100000));
  }

  function equal(a, b) {
    return Math.hypot(...sub(a, b)) < EPS;
  }

  function intersects(a, b, c, d) {
    let o = [orient(a, b, c), orient(a, b, d), orient(c, d, a), orient(c, d, b)];
    if (((o[0] > EPS && o[1] < -EPS) || (o[1] > EPS && o[0] < -EPS)) && ((o[2] > EPS && o[3] < -EPS) || (o[3] > EPS &&
        o[2] < -EPS))) return true;
    let on = (p, q, r) => Math.abs(orient(p, q, r)) < EPS && r.every((v, i) => v >= Math.min(p[i], q[i]) - EPS && v <=
      Math.max(p[i], q[i]) + EPS);
    return on(a, b, c) || on(a, b, d) || on(c, d, a) || on(c, d, b);
  }

  function polygon(raw) {
    if (!Array.isArray(raw) || raw.length < 3 || raw.length > 128) throw Error('Profil wymaga 3–128 punktów.');
    let p = raw.map(x => coords(x, 2));
    if (equal(p[0], p.at(-1))) p.pop();
    for (let changed = true; changed && p.length > 3;) {
      changed = false;
      for (let i = 0; i < p.length; i++) {
        let a = p[(i + p.length - 1) % p.length],
          b = p[i],
          c = p[(i + 1) % p.length];
        if (equal(a, b) || Math.abs(orient(a, b, c)) < EPS && dot(sub(b, a), sub(c, b)) >= 0) {
          p.splice(i, 1);
          changed = true;
          break;
        }
      }
    }
    if (p.length < 3) throw Error('Profil zdegenerowany.');
    for (let i = 0; i < p.length; i++) {
      if (equal(p[i], p[(i + 1) % p.length])) throw Error('Powtórzony punkt profilu.');
      for (let j = i + 1; j < p.length; j++) {
        if (j === i + 1 || i === 0 && j === p.length - 1) continue;
        if (intersects(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) throw Error(
          'Profil samoprzecinający się.');
      }
    }
    let a = p.reduce((s, v, i) => s + v[0] * p[(i + 1) % p.length][1] - v[1] * p[(i + 1) % p.length][0], 0) / 2;
    if (Math.abs(a) < EPS) throw Error('Profil ma zerowe pole.');
    return a < 0 ? p.reverse() : p;
  }

  function triangulate(p) {
    let ids = p.map((_, i) => i),
      out = [];
    while (ids.length > 3) {
      let found = false;
      for (let i = 0; i < ids.length; i++) {
        let a = ids[(i + ids.length - 1) % ids.length],
          b = ids[i],
          c = ids[(i + 1) % ids.length];
        if (orient(p[a], p[b], p[c]) <= EPS) continue;
        if (ids.some(k => k !== a && k !== b && k !== c && orient(p[a], p[b], p[k]) >= -EPS && orient(p[b], p[c], p[
            k]) >= -EPS && orient(p[c], p[a], p[k]) >= -EPS)) continue;
        out.push([a, b, c]);
        ids.splice(i, 1);
        found = true;
        break;
      }
      if (!found) throw Error('Nie można triangulować profilu.');
    }
    out.push(ids);
    return out;
  }

  function tri(out, a, b, c) {
    if (mag(cross(sub(b, a), sub(c, a))) > EPS) out.push([a, b, c]);
  }

  function extrude(raw, h) {
    let p = polygon(raw);
    pos(h);
    let a = p.map(([x, y]) => [x, y, 0]),
      b = p.map(([x, y]) => [x, y, h]),
      out = [];
    for (let [i, j, k] of triangulate(p)) {
      tri(out, a[k], a[j], a[i]);
      tri(out, b[i], b[j], b[k]);
    }
    for (let i = 0; i < p.length; i++) {
      let j = (i + 1) % p.length;
      tri(out, a[i], a[j], b[j]);
      tri(out, a[i], b[j], b[i]);
    }
    return out;
  }

  function revolve(raw, n) {
    let p = polygon(raw);
    segments(n);
    if (p.some(([r]) => r < 0)) throw Error('Promień profilu obrotowego nie może być ujemny.');
    let axis = p.map(([r], i) => r === 0 ? i : -1).filter(i => i >= 0);
    if (axis.length > 2 || axis.length === 2 && axis[1] - axis[0] !== 1 && axis[1] - axis[0] !== p.length - 1)
    throw Error('Profil może dotykać osi w jednym punkcie lub na jednej krawędzi.');
    const at = (i, j) => {
      let [r, z] = p[j], a = TAU * (i % n) / n;
      return [r * Math.cos(a), r * Math.sin(a), z];
    };
    let out = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < p.length; j++) {
        let k = (j + 1) % p.length,
          a = at(i, j),
          b = at(i + 1, j),
          c = at(i + 1, k),
          d = at(i, k);
        tri(out, a, b, c);
        tri(out, a, c, d);
      }
    if (!out.length || out.length > MAX) throw Error('Przekroczono limit siatki lub brak geometrii.');
    return out;
  }
  const defs = {
    BOX: ['Prostopadłościan', 'szerokość X, głębokość Y, wysokość Z', '60 40 30', 3],
    CYLINDER: ['Walec', 'promień, wysokość', '20 60', 2],
    CONE: ['Stożek', 'promień podstawy, wysokość', '25 50', 2],
    SPHERE: ['Kula', 'promień', '25', 1],
    TUBE: ['Tuleja', 'średnica zewnętrzna, wewnętrzna, długość', '80 50 120', 3],
    SHAFT: ['Wałek stopniowany', 'średnica 1, długość 1, średnica 2, długość 2', '20 40 40 60', 4],
    PISTON: ['Tłok uproszczony', 'średnica, wysokość, głębokość rowka', '80 65 3', 3],
    EXTRUDE: ['Wyciągnięcie', 'wysokość; profil XY poniżej', '30', 1],
    REVOLVE: ['Bryła obrotowa', 'profil R,Z poniżej; pełny obrót 360°', '', 0]
  };

  function mesh(s) {
    if (!s || !Object.hasOwn(defs, s.type) || !Array.isArray(s.params) || s.params.length !== defs[s.type][3])
    throw Error('Nieznany typ lub liczba parametrów.');
    let p = s.params.map(pos),
      n = segments(s.segments),
      t = coords(s.origin, 3),
      m;
    switch (s.type) {
      case 'BOX':
        m = extrude([
          [0, 0],
          [p[0], 0],
          [p[0], p[1]],
          [0, p[1]]
        ], p[2]);
        break;
      case 'CYLINDER':
        m = revolve([
          [0, 0],
          [p[0], 0],
          [p[0], p[1]],
          [0, p[1]]
        ], n);
        break;
      case 'CONE':
        m = revolve([
          [0, 0],
          [p[0], 0],
          [0, p[1]]
        ], n);
        break;
      case 'SPHERE': {
        let r = p[0],
          q = Math.ceil(n / 2),
          profile = Array.from({
            length: q + 1
          }, (_, i) => i === 0 ? [0, -r] : i === q ? [0, r] : [r * Math.sin(Math.PI * i / q), -r * Math.cos(Math
            .PI * i / q)]);
        m = revolve(profile, n);
        break;
      }
      case 'TUBE':
        if (p[1] >= p[0]) throw Error('Średnica wewnętrzna musi być mniejsza.');
        m = revolve([
          [p[1] / 2, 0],
          [p[0] / 2, 0],
          [p[0] / 2, p[2]],
          [p[1] / 2, p[2]]
        ], n);
        break;
      case 'SHAFT':
        m = revolve([
          [0, 0],
          [p[0] / 2, 0],
          [p[0] / 2, p[1]],
          [p[2] / 2, p[1]],
          [p[2] / 2, p[1] + p[3]],
          [0, p[1] + p[3]]
        ], n);
        break;
      case 'PISTON': {
        let [d, h, g] = p, r = d / 2;
        if (g >= r || h < 10) throw Error('Zbyt głęboki rowek lub zbyt niski tłok.');
        let a = h * .68,
          b = h * .74,
          c = h * .8,
          e = h * .86;
        m = revolve([
          [0, 0],
          [r, 0],
          [r, a],
          [r - g, a],
          [r - g, b],
          [r, b],
          [r, c],
          [r - g, c],
          [r - g, e],
          [r, e],
          [r, h],
          [0, h]
        ], n);
        break;
      }
      case 'EXTRUDE':
        m = extrude(s.profile, p[0]);
        break;
      case 'REVOLVE':
        m = revolve(s.profile, n);
        break;
    }
    return m.map(face => face.map(v => v.map((x, i) => x + t[i])));
  }

  function object(type, params, profile = [], origin = [0, 0, 0], n = 32) {
    let o = {
      type,
      params,
      profile: ['EXTRUDE', 'REVOLVE'].includes(type) ? polygon(profile) : [],
      origin,
      segments: n
    };
    mesh(o);
    return o;
  }

  function scene(d) {
    if (!d || d.format !== 'cad-edu-3d' || d.version !== 1 || !Array.isArray(d.objects) || d.objects.length > 40)
      throw Error('Nieprawidłowy projekt 3D.');
    let objects = [],
      count = 0;
    for (let s of d.objects) {
      let o = object(s.type, s.params, s.profile, s.origin, s.segments);
      count += mesh(o).length;
      if (count > MAX) throw Error('Limit 12 000 trójkątów na scenę.');
      objects.push(o);
    }
    return {
      format: 'cad-edu-3d',
      version: 1,
      objects
    };
  }

  function empty() {
    return {
      format: 'cad-edu-3d',
      version: 1,
      objects: []
    };
  }

  function metrics(m) {
    if (!m.length) return {
      volume: 0,
      area: 0,
      size: [0, 0, 0]
    };
    let ref = m[0][0],
      lo = [...ref],
      hi = [...ref],
      v = 0,
      a = 0;
    for (let [p, q, r] of m) {
      a += mag(cross(sub(q, p), sub(r, p))) / 2;
      v += dot(sub(p, ref), cross(sub(q, ref), sub(r, ref))) / 6;
      for (let x of [p, q, r])
        for (let i = 0; i < 3; i++) {
          lo[i] = Math.min(lo[i], x[i]);
          hi[i] = Math.max(hi[i], x[i]);
        }
    }
    return {
      volume: Math.abs(v),
      area: a,
      size: sub(hi, lo)
    };
  }

  function profileFrom2D(items) {
    if (items.length === 1) {
      let e = items[0];
      if (e.type === 'rect') return polygon([
        [e.a.x, e.a.y],
        [e.b.x, e.a.y],
        [e.b.x, e.b.y],
        [e.a.x, e.b.y]
      ]);
      if (e.type === 'circle') return polygon(Array.from({
        length: 64
      }, (_, i) => [e.c.x + e.r * Math.cos(TAU * i / 64), e.c.y + e.r * Math.sin(TAU * i / 64)]));
    }
    if (items.length < 3 || items.length > 128 || items.some(e => e.type !== 'line')) throw Error(
      'Zaznacz jeden prostokąt, okrąg lub jeden zamknięty kontur odcinków.');
    let remaining = items.map(e => [
        [e.a.x, e.a.y],
        [e.b.x, e.b.y]
      ]),
      [a, b] = remaining.shift(),
      p = [a, b];
    while (remaining.length) {
      let i = remaining.findIndex(([a, b]) => equal(a, p.at(-1)) || equal(b, p.at(-1)));
      if (i < 0) throw Error('Kontur nie jest połączony.');
      let [a, b] = remaining.splice(i, 1)[0];
      p.push(equal(a, p.at(-1)) ? b : a);
    }
    if (!equal(p[0], p.at(-1))) throw Error('Kontur nie jest zamknięty.');
    p.pop();
    return polygon(p);
  }

  function all(d) {
    return d.objects.flatMap(mesh);
  }

  function fmt(x) {
    return Number(x.toFixed(7)).toString();
  }

  function stl(d) {
    let m = all(scene(d));
    if (!m.length) throw Error('Scena jest pusta.');
    return 'solid CAD_Mechanik_EDU\n' + m.map(([a, b, c]) => {
      let n = cross(sub(b, a), sub(c, a)),
        l = mag(n);
      return '  facet normal ' + n.map(x => fmt(x / l)).join(' ') + '\n    outer loop\n' + [a, b, c].map(p =>
        '      vertex ' + p.map(fmt).join(' ')).join('\n') + '\n    endloop\n  endfacet';
    }).join('\n') + '\nendsolid CAD_Mechanik_EDU\n';
  }

  function obj(d) {
    let m = all(scene(d));
    if (!m.length) throw Error('Scena jest pusta.');
    let vertices = [],
      faces = [],
      seen = new Map();
    for (let f of m) {
      faces.push(f.map(p => {
        let key = p.map(fmt).join(' ');
        if (!seen.has(key)) {
          vertices.push('v ' + key);
          seen.set(key, vertices.length);
        }
        return seen.get(key);
      }));
    }
    return '# CAD Mechanik EDU – units mm\n' + vertices.join('\n') + '\n' + faces.map(f => 'f ' + f.join(' ')).join(
      '\n') + '\n';
  }

  function preview(d, az = 45, el = 30, zoom = 1, wire = false) {
    let m = all(d),
      rad = Math.PI / 180,
      a = az * rad,
      b = el * rad,
      project = ([x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), -(x * Math.sin(a) + y * Math.cos(a)) * Math.sin(
        b) + z * Math.cos(b), (x * Math.sin(a) + y * Math.cos(a)) * Math.cos(b) + z * Math.sin(b)
      ];
    let f = m.map(t => t.map(project)),
      points = f.flat(),
      lo = [Infinity, Infinity],
      hi = [-Infinity, -Infinity];
    for (let p of points)
      for (let i = 0; i < 2; i++) {
        lo[i] = Math.min(lo[i], p[i]);
        hi[i] = Math.max(hi[i], p[i]);
      }
    let s = points.length ? zoom * Math.min(610 / Math.max(1, hi[0] - lo[0]), 390 / Math.max(1, hi[1] - lo[1])) : 1,
      xy = p => `${fmt(340+(p[0]-(lo[0]+hi[0])/2)*s)},${fmt(225-(p[1]-(lo[1]+hi[1])/2)*s)}`;
    f.sort((p, q) => p.reduce((s, v) => s + v[2], 0) - q.reduce((s, v) => s + v[2], 0));
    let shapes = f.map(t => {
      let normal = cross(sub(t[1], t[0]), sub(t[2], t[0])),
        shade = Math.max(0, Math.abs(normal[2]) / mag(normal)),
        fill = `rgb(${Math.round(28+65*shade)},${Math.round(65+95*shade)},${Math.round(91+110*shade)})`;
      return `<polygon points="${t.map(xy).join(' ')}" fill="${wire?'none':fill}" stroke="${wire?'#65d5e5':'#23465c'}" stroke-width="${wire?.65:.3}"/>`;
    }).join('');
    let axes = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ].map((v, i) => {
      let p = project(v),
        x = 52 + 30 * p[0],
        y = 390 - 30 * p[1],
        c = ['#ef8080', '#80e4a0', '#80b8ff'][i];
      return `<path d="M52 390L${x} ${y}" stroke="${c}" stroke-width="2"/><text x="${x+3}" y="${y-3}" fill="${c}">${'XYZ'[i]}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 680 450"><rect width="680" height="450" fill="#0e1c2b"/>${shapes}${axes}<text x="16" y="23" fill="#a8bfd3" font-family="sans-serif" font-size="13">CAD Mechanik EDU · XYZ · mm</text>${!m.length?'<text x="340" y="225" text-anchor="middle" fill="#a8bfd3">Dodaj pierwszą bryłę</text>':''}</svg>`;
  }
  const lessons = [
    ['39 · Prostopadłościan', 'Dodaj jedną bryłę BOX 60 40 30. Objętość 72 000 mm³.', 'BOX', [60, 40, 30]],
    ['40 · Walec', 'Dodaj walec o promieniu 20 mm i wysokości 60 mm.', 'CYLINDER', [20, 60]],
    ['41 · Tuleja', 'Dodaj tuleję Ø80/Ø50, długość 120 mm.', 'TUBE', [80, 50, 120]],
    ['42 · Wyciągnięcie profilu',
      'Wyciągnij profil L: 0,0 40,0 40,10 10,10 10,30 0,30 na 20 mm. Objętość 12 000 mm³.', 'EXTRUDE', [20]
    ],
    ['43 · Bryła obrotowa', 'Obróć profil R,Z: 0,0 20,0 20,30 0,30. Powstanie walec.', 'REVOLVE', []],
    ['44 · Wałek stopniowany', 'Dodaj wałek Ø20 × 40 oraz Ø40 × 60.', 'SHAFT', [20, 40, 40, 60]]
  ];

  function check(d, i) {
    let l = lessons[i];
    if (!l || d.objects.length !== 1) return false;
    let o = d.objects[0];
    if (o.type !== l[2] || !o.params.every((v, j) => Math.abs(v - l[3][j]) < EPS)) return false;
    if (i === 3) {
      let p = polygon(o.profile),
        target = polygon([
          [0, 0],
          [40, 0],
          [40, 10],
          [10, 10],
          [10, 30],
          [0, 30]
        ]);
      if (p.length !== target.length || !target.some((_, k) => p.every((v, j) => equal(v, target[(j + k) % target
          .length])))) return false;
    }
    if (i === 4) {
      let p = polygon(o.profile),
        target = polygon([
          [0, 0],
          [20, 0],
          [20, 30],
          [0, 30]
        ]);
      if (p.length !== target.length || !target.some((_, k) => p.every((v, j) => equal(v, target[(j + k) % target
          .length])))) return false;
    }
    return true;
  }
  return {
    defs,
    polygon,
    triangulate,
    extrude,
    revolve,
    mesh,
    object,
    scene,
    empty,
    metrics,
    profileFrom2D,
    all,
    stl,
    obj,
    preview,
    lessons,
    check
  };
});
