'use strict';
const test = require('node:test'),
  a = require('node:assert/strict'),
  M = require('../web/model3d.js');
const close = (x, y, t = 1e-7) => a.ok(Math.abs(x - y) <= t, `${x} != ${y}`);
const make = (t, p, profile = [], origin = [0, 0, 0], n = 32) => M.object(t, p, profile, origin, n);
const scene = (...objects) => M.scene({
  ...M.empty(),
  objects
});

function closed(m) {
  let e = new Map();
  for (let face of m)
    for (let i = 0; i < 3; i++) {
      let p = face[i].map(x => Number(x.toFixed(7))).join(','),
        q = face[(i + 1) % 3].map(x => Number(x.toFixed(7))).join(',');
      a.notEqual(p, q);
      let k = [p, q].sort().join('|');
      let v = e.get(k) || [0, 0];
      v[0]++;
      v[1] += p < q ? 1 : -1;
      e.set(k, v);
    }
  for (let v of e.values()) a.deepEqual(v, [2, 0]);
}
test('1.9 box dimensions, exact volume and surface, translation', () => {
  let m = M.mesh(make('BOX', [60, 40, 30], [], [500, -200, 20]));
  let x = M.metrics(m);
  close(x.volume, 72000);
  close(x.area, 10800);
  a.deepEqual(x.size, [60, 40, 30]);
  a.equal(m.length, 12);
  closed(m);
});
test('1.9 cylinder cone sphere converge to analytical volumes', () => {
  for (let [t, p, v] of [
      ['CYLINDER', [20, 60], Math.PI * 400 * 60],
      ['CONE', [20, 60], Math.PI * 400 * 60 / 3],
      ['SPHERE', [20], 4 * Math.PI * 8000 / 3]
    ]) {
    let low = M.metrics(M.mesh(make(t, p, [], [0, 0, 0], 24))).volume,
      hi = M.metrics(M.mesh(make(t, p, [], [0, 0, 0], 96))).volume;
    a.ok(Math.abs(hi - v) < Math.abs(low - v));
    a.ok(Math.abs(hi - v) / v < .005);
  }
});
test('1.9 mechanical parts closed and volume correct within mesh approximation', () => {
  for (let [t, p, v] of [
      ['TUBE', [80, 50, 120], Math.PI * (40 ** 2 - 25 ** 2) * 120],
      ['SHAFT', [20, 40, 40, 60], Math.PI * (10 ** 2 * 40 + 20 ** 2 * 60)],
      ['PISTON', [80, 65, 3], Math.PI * (40 ** 2 * 65 - (40 ** 2 - 37 ** 2) * 65 * .12)]
    ]) {
    let m = M.mesh(make(t, p));
    closed(m);
    a.ok(Math.abs(M.metrics(m).volume - v) / v < .007);
  }
});
test('1.9 concave extrusion triangulation, CW profile, exact volume', () => {
  let p = [
    [0, 0],
    [40, 0],
    [40, 10],
    [10, 10],
    [10, 30],
    [0, 30]
  ];
  for (let raw of [p, p.slice().reverse()]) {
    let m = M.mesh(make('EXTRUDE', [20], raw));
    closed(m);
    close(M.metrics(m).volume, 12000);
  }
});
test('1.9 invalid geometry rejected', () => {
  for (let f of [() => make('BOX', [0, 10, 10]), () => make('TUBE', [20, 30, 40]), () => make('CYLINDER', [2, 3],
    [], [0, 0, 0], 32.5), () => make('REVOLVE', [], [
      [-1, 0],
      [20, 0],
      [20, 30],
      [0, 30]
    ]), () => make('EXTRUDE', [20], [
      [0, 0],
      [10, 10],
      [0, 10],
      [10, 0]
    ]), () => make('EXTRUDE', [20], [
      [0, 0],
      [1, 1],
      [2, 2]
    ]), () => make('BOX', [1, 2, 3], [], [0, 0, Infinity])]) a.throws(f);
});
test('1.9 revolve closed profile with hollow core and positive volume', () => {
  let m = M.mesh(make('REVOLVE', [], [
    [5, 0],
    [10, 0],
    [10, 30],
    [5, 30]
  ]));
  closed(m);
  a.ok(Math.abs(M.metrics(m).volume - Math.PI * 75 * 30) / (Math.PI * 75 * 30) < .007);
});
test('1.9 selected CAD profile, shuffled edges and invalid disconnected input', () => {
  let pt = (x, y) => ({
      x,
      y
    }),
    line = (x, y, u, v) => ({
      type: 'line',
      a: pt(x, y),
      b: pt(u, v)
    });
  let items = [line(0, 0, 40, 0), line(0, 20, 40, 20), line(0, 0, 0, 20), line(40, 0, 40, 20)];
  let p = M.profileFrom2D(items);
  close(M.metrics(M.mesh(make('EXTRUDE', [5], p))).volume, 4000);
  a.throws(() => M.profileFrom2D(items.slice(1)));
  a.equal(M.profileFrom2D([{
    type: 'circle',
    c: pt(0, 0),
    r: 10
  }]).length, 64);
  a.equal(M.profileFrom2D([{
    type: 'rect',
    a: pt(0, 0),
    b: pt(20, 30)
  }]).length, 4);
});
test('1.9 STL normal and OBJ indexed export, JSON roundtrip', () => {
  let d = scene(make('BOX', [10, 20, 30]));
  a.deepEqual(M.scene(JSON.parse(JSON.stringify(d))), d);
  let stl = M.stl(d),
    obj = M.obj(d);
  a.equal((stl.match(/facet normal/g) || []).length, 12);
  a.equal((obj.match(/^v /gm) || []).length, 8);
  a.equal((obj.match(/^f /gm) || []).length, 12);
  a.match(stl, /facet normal 0 0 -1/);
  a.throws(() => M.stl(M.empty()));
  a.throws(() => M.scene({
    version: 1,
    objects: []
  }));
});
test('1.9 scene triangle cap and independent format', () => {
  a.throws(() => scene(make('SPHERE', [10], [], [0, 0, 0], 96), make('SPHERE', [10], [], [30, 0, 0], 96)),
  /limit/i);
  a.throws(() => M.scene({
    format: 'cad-edu-3d',
    version: 2,
    objects: []
  }));
});
test('1.9 six academy missions and reject wrong profiles/extra objects', () => {
  for (let [i, l] of M.lessons.entries()) {
    let p = i === 3 ? [
      [0, 0],
      [40, 0],
      [40, 10],
      [10, 10],
      [10, 30],
      [0, 30]
    ] : i === 4 ? [
      [0, 0],
      [20, 0],
      [20, 30],
      [0, 30]
    ] : [];
    let o = make(l[2], l[3], p);
    a.equal(M.check(scene(o), i), true);
    a.equal(M.check(scene(o, o), i), false);
  }
  a.equal(M.check(scene(make('REVOLVE', [], [
    [0, 0],
    [10, 0],
    [10, 30],
    [0, 30]
  ])), 4), false);
});
test('1.9 preview contains axes, wireframe and valid empty view', () => {
  let d = scene(make('BOX', [10, 20, 30]));
  a.match(M.preview(d), /XYZ/);
  a.match(M.preview(d, 90, 0, 1, true), /fill="none"/);
  a.match(M.preview(M.empty()), /Dodaj pierwszą bryłę/);
});
test('1.9 Electron native file formats', () => {
  let {
    payload
  } = require('../desktop/files.cjs');
  a.equal(payload('model3d', JSON.stringify(scene(make('BOX', [1, 2, 3])))).ext, 'json');
  a.equal(payload('stl', 'solid x').ext, 'stl');
  a.equal(payload('obj', 'v 1 2 3').ext, 'obj');
  a.throws(() => payload('model3d', '{}'));
});
