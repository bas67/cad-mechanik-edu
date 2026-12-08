/* CAD Mechanik EDU: independent, shared geometry engine, units mm. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CadGeometry = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, () => {
  'use strict';
  const EPS = 1e-8,
    TAU = 2 * Math.PI,
    p = (x, y) => ({
      x,
      y
    }),
    add = (a, b) => p(a.x + b.x, a.y + b.y),
    sub = (a, b) => p(a.x - b.x, a.y - b.y),
    mul = (a, k) => p(a.x * k, a.y * k),
    dot = (a, b) => a.x * b.x + a.y * b.y,
    cross = (a, b) => a.x * b.y - a.y * b.x,
    len = a => Math.hypot(a.x, a.y),
    dist = (a, b) => len(sub(a, b)),
    norm = a => (a % TAU + TAU) % TAU,
    angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
    polar = (c, r, a) => add(c, p(r * Math.cos(a), r * Math.sin(a))),
    unit = a => {
      let l = len(a);
      if (l < EPS) throw Error('Odcinek jest zbyt krótki.');
      return mul(a, 1 / l);
    },
    left = a => p(-a.y, a.x),
    mid = (a, b) => mul(add(a, b), .5);

  function segments(e) {
    if (e.type === 'line') return [
      [e.a, e.b]
    ];
    if (e.type === 'rect') {
      let c = [e.a, p(e.b.x, e.a.y), e.b, p(e.a.x, e.b.y)];
      return c.map((a, i) => [a, c[(i + 1) % 4]]);
    }
    return [];
  }

  function onArc(e, q) {
    return e.type !== 'arc' || norm(angle(e.c, q) - e.start) <= (norm(e.end - e.start) || TAU) + EPS;
  }

  function lineLine(a, b, c, d, finite = true) {
    let v = sub(b, a),
      w = sub(d, c),
      den = cross(v, w);
    if (Math.abs(den) <= EPS * len(v) * len(w)) return [];
    let t = cross(sub(c, a), w) / den,
      u = cross(sub(c, a), v) / den;
    return !finite || t >= -EPS && t <= 1 + EPS && u >= -EPS && u <= 1 + EPS ? [add(a, mul(v, t))] : [];
  }

  function lineCircle(a, b, e) {
    let v = sub(b, a),
      l = len(v);
    if (l < EPS) return [];
    let u = mul(v, 1 / l),
      t = dot(sub(e.c, a), u),
      foot = add(a, mul(u, t)),
      h = e.r ** 2 - dist(foot, e.c) ** 2;
    if (h < -EPS * Math.max(1, e.r ** 2)) return [];
    let q = Math.sqrt(Math.max(0, h));
    return (q < EPS ? [t] : [t - q, t + q]).filter(z => z >= -EPS && z <= l + EPS).map(z => add(a, mul(u, z))).filter(
      z => onArc(e, z));
  }

  function circleCircle(a, b) {
    let d = dist(a.c, b.c);
    if (d < EPS || d > a.r + b.r + EPS || d < Math.abs(a.r - b.r) - EPS) return [];
    let u = mul(sub(b.c, a.c), 1 / d),
      x = (a.r * a.r - b.r * b.r + d * d) / (2 * d),
      h = Math.sqrt(Math.max(0, a.r * a.r - x * x)),
      c = add(a.c, mul(u, x));
    return (h < EPS ? [c] : [add(c, mul(left(u), h)), add(c, mul(left(u), -h))]).filter(q => onArc(a, q) && onArc(b,
      q));
  }
  const curved = e => e.type === 'circle' || e.type === 'arc';

  function intersections(a, b) {
    let out = [];
    for (let s of segments(a)) {
      for (let t of segments(b)) out.push(...lineLine(...s, ...t));
      if (curved(b)) out.push(...lineCircle(...s, b));
    }
    if (curved(a)) {
      for (let t of segments(b)) out.push(...lineCircle(...t, a));
      if (curved(b)) out.push(...circleCircle(a, b));
    }
    return out.filter((q, i) => out.findIndex(r => dist(q, r) < EPS) === i);
  }

  function anchors(e) {
    let out = [];
    const push = (kind, point) => out.push({
      kind,
      point
    });
    for (let [a, b] of segments(e)) {
      push('END', a);
      push('END', b);
      push('MID', mid(a, b));
    }
    if (curved(e)) {
      push('CEN', e.c);
      if (e.type === 'arc') {
        push('END', polar(e.c, e.r, e.start));
        push('END', polar(e.c, e.r, e.end));
        push('MID', polar(e.c, e.r, e.start + (norm(e.end - e.start) || TAU) / 2));
      }
      for (let a of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
        let q = polar(e.c, e.r, a);
        if (onArc(e, q)) push('QUAD', q);
      }
    }
    if (e.type === 'text') push('END', e.a);
    if (e.type === 'dim' || e.type === 'tdim') {
      push('END', e.a);
      push('END', e.b);
    }
    return out;
  }

  function nearGeometry(e, q, tol) {
    if (curved(e)) return Math.abs(dist(e.c, q) - e.r) <= tol;
    return segments(e).some(([a, b]) => {
      let v = sub(b, a),
        t = Math.max(0, Math.min(1, dot(sub(q, a), v) / (dot(v, v) || 1)));
      return dist(q, add(a, mul(v, t))) <= tol;
    });
  }

  function snap(q, entities, tol, modes) {
    let best = null;
    const consider = (point, kind) => {
      if (!modes[kind]) return;
      let d = dist(q, point);
      if (d <= tol && (!best || d < best.distance - EPS || Math.abs(d - best.distance) < EPS && kind === 'INT'))
        best = {
          point,
          kind,
          distance: d
        };
    };
    for (let e of entities)
      for (let a of anchors(e)) consider(a.point, a.kind);
    if (modes.INT) {
      let nearby = entities.filter(e => nearGeometry(e, q, tol));
      for (let i = 0; i < nearby.length; i++)
        for (let j = i + 1; j < nearby.length; j++)
          for (let x of intersections(nearby[i], nearby[j])) consider(x, 'INT');
    }
    return best;
  }

  function polygon(c, r, n, start = 0) {
    if (!Number.isInteger(n) || n < 3 || n > 128 || !(r > EPS)) throw Error(
    'Wielokąt: 3–128 boków, dodatni promień.');
    return Array.from({
      length: n
    }, (_, i) => polar(c, r, start + i * TAU / n));
  }

  function path(points, closed = false) {
    if (points.length < 2 || points.length > 1001) throw Error('Podaj od 2 do 1001 punktów.');
    let out = [];
    for (let i = 1; i < points.length; i++) {
      if (dist(points[i - 1], points[i]) < EPS) throw Error('Kolejne punkty muszą być różne.');
      out.push({
        type: 'line',
        a: points[i - 1],
        b: points[i]
      });
    }
    if (closed && dist(points[points.length - 1], points[0]) >= EPS) out.push({
      type: 'line',
      a: points[points.length - 1],
      b: points[0]
    });
    return out;
  }

  function offset(e, d) {
    if (Math.abs(d) < EPS) throw Error('Odsunięcie nie może być zerowe.');
    if (e.type === 'line') {
      let n = mul(left(unit(sub(e.b, e.a))), d);
      return {
        ...e,
        a: add(e.a, n),
        b: add(e.b, n)
      };
    }
    if (curved(e)) {
      if (e.r + d <= EPS) throw Error('Promień po odsunięciu musi być dodatni.');
      return {
        ...e,
        r: e.r + d
      };
    }
    throw Error('OFFSET obsługuje linie, okręgi i łuki.');
  }

  function mirror(e, a, b) {
    let u = unit(sub(b, a)),
      reflect = q => {
        let v = sub(q, a);
        return add(a, sub(mul(u, 2 * dot(v, u)), v));
      };
    if (e.type === 'rect') return segments(e).map(([x, y]) => ({
      ...e,
      type: 'line',
      a: reflect(x),
      b: reflect(y)
    }));
    let out = {
      ...e
    };
    for (let k of ['a', 'b', 'c'])
      if (e[k]) out[k] = reflect(e[k]);
    if (e.type === 'arc') {
      let axis = angle(a, b);
      out.start = 2 * axis - e.end;
      out.end = 2 * axis - e.start;
    }
    if (e.type === 'dim') out.offset = -e.offset;
    return [out];
  }

  function corner(e, f, size, kind) {
    if (e.type !== 'line' || f.type !== 'line' || !(size > EPS)) throw Error(
      'Wymagane dwie linie i dodatnia wartość.');
    let pairs = [
        [e.a, e.b, f.a, f.b],
        [e.a, e.b, f.b, f.a],
        [e.b, e.a, f.a, f.b],
        [e.b, e.a, f.b, f.a]
      ],
      j = pairs.find(x => dist(x[0], x[2]) < EPS);
    if (!j) throw Error('Linie muszą mieć wspólny koniec.');
    let [o, a, , b] = j, u = unit(sub(a, o)), v = unit(sub(b, o)), theta = Math.acos(Math.max(-1, Math.min(1, dot(u,
      v))));
    if (theta < EPS || Math.PI - theta < EPS) throw Error('Linie nie mogą być współliniowe.');
    let t = kind === 'FILLET' ? size / Math.tan(theta / 2) : size;
    if (t >= Math.min(dist(o, a), dist(o, b)) - EPS) throw Error('Wartość za duża dla tych odcinków.');
    let x = add(o, mul(u, t)),
      y = add(o, mul(v, t));
    let first = {
        ...e,
        a: dist(e.a, o) < EPS ? x : e.a,
        b: dist(e.b, o) < EPS ? x : e.b
      },
      second = {
        ...f,
        a: dist(f.a, o) < EPS ? y : f.a,
        b: dist(f.b, o) < EPS ? y : f.b
      };
    let join = {
      type: 'line',
      a: x,
      b: y
    };
    if (kind === 'FILLET') {
      let c = add(o, mul(unit(add(u, v)), size / Math.sin(theta / 2))),
        s = angle(c, x),
        z = angle(c, y);
      if (norm(z - s) > Math.PI)[s, z] = [z, s];
      join = {
        type: 'arc',
        c,
        r: size,
        start: s,
        end: z
      };
    }
    return {
      first,
      second,
      join
    };
  }
  return {
    EPS,
    dist,
    segments,
    intersections,
    anchors,
    snap,
    polygon,
    path,
    offset,
    mirror,
    corner
  };
});
