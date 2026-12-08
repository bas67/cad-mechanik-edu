const test = require('node:test'),
  assert = require('node:assert/strict'),
  G = require('../web/geometry.js');
const p = (x, y) => ({
    x,
    y
  }),
  l = (a, b) => ({
    type: 'line',
    a,
    b
  }),
  c = (x, y, r) => ({
    type: 'circle',
    c: p(x, y),
    r
  }),
  near = (a, b) => assert.ok(G.dist(a, b) < 1e-7, JSON.stringify([a, b]));
test('finite line crossing and parallel', () => {
  near(G.intersections(l(p(0, 0), p(10, 10)), l(p(0, 10), p(10, 0)))[0], p(5, 5));
  assert.equal(G.intersections(l(p(0, 0), p(1, 0)), l(p(2, -1), p(2, 1))).length, 0);
  assert.equal(G.intersections(l(p(0, 0), p(2, 0)), l(p(0, 1), p(2, 1))).length, 0);
});
test('circle line crossing, tangency, arc filter', () => {
  let x = G.intersections(l(p(-10, 0), p(10, 0)), c(0, 0, 5));
  near(x[0], p(-5, 0));
  near(x[1], p(5, 0));
  assert.equal(G.intersections(l(p(-10, 5), p(10, 5)), c(0, 0, 5)).length, 1);
  let arc = {
    ...c(0, 0, 5),
    type: 'arc',
    start: 0,
    end: Math.PI / 2
  };
  assert.equal(G.intersections(l(p(-10, 0), p(10, 0)), arc).length, 1);
});
test('circle circle', () => {
  let x = G.intersections(c(0, 0, 5), c(6, 0, 5));
  near(x[0], p(3, 4));
  near(x[1], p(3, -4));
  assert.equal(G.intersections(c(0, 0, 5), c(10, 0, 5)).length, 1);
});
test('snap intersection and toggles', () => {
  let entities = [l(p(0, 0), p(10, 10)), l(p(0, 10), p(10, 0))];
  assert.equal(G.snap(p(5.1, 5), entities, .5, {
    MID: true,
    INT: true
  }).kind, 'INT');
  assert.equal(G.snap(p(5.1, 5), entities, .5, {
    END: true
  }), null);
});
test('polygon and polyline', () => {
  let poly = G.polygon(p(0, 0), 20, 6);
  assert.equal(G.path(poly, true).length, 6);
  for (let e of G.path(poly, true)) assert.ok(Math.abs(G.dist(e.a, e.b) - 20) < 1e-8);
  assert.throws(() => G.polygon(p(0, 0), 20, 2));
  assert.throws(() => G.path([p(0, 0), p(0, 0)]));
});
test('offset line and circles', () => {
  near(G.offset(l(p(0, 0), p(10, 0)), 5).a, p(0, 5));
  assert.equal(G.offset(c(0, 0, 25), -5).r, 20);
  assert.throws(() => G.offset(c(0, 0, 5), -5));
});
test('mirror line, arc, rectangle, dimension', () => {
  let a = p(0, 0),
    b = p(0, 1);
  near(G.mirror(l(p(2, 3), p(4, 5)), a, b)[0].a, p(-2, 3));
  let arc = G.mirror({
    ...c(2, 0, 5),
    type: 'arc',
    start: 0,
    end: Math.PI / 2
  }, a, b)[0];
  near(arc.c, p(-2, 0));
  assert.ok(Math.abs(arc.start - Math.PI / 2) < 1e-8);
  assert.equal(G.mirror({
    type: 'rect',
    a: p(0, 0),
    b: p(5, 6)
  }, a, b).length, 4);
  assert.equal(G.mirror({
    type: 'dim',
    a: p(0, 0),
    b: p(5, 6),
    offset: 4
  }, a, b)[0].offset, -4);
});
test('fillet and chamfer right angle, invalid corner', () => {
  let a = l(p(0, 0), p(40, 0)),
    b = l(p(40, 0), p(40, 40));
  let r = G.corner(a, b, 10, 'FILLET');
  near(r.first.b, p(30, 0));
  near(r.second.a, p(40, 10));
  near(r.join.c, p(30, 10));
  assert.equal(r.join.r, 10);
  let q = G.corner(a, b, 5, 'CHAMFER');
  near(q.join.a, p(35, 0));
  near(q.join.b, p(40, 5));
  assert.throws(() => G.corner(a, b, 100, 'FILLET'));
  assert.throws(() => G.corner(a, l(p(40, 1), p(40, 40)), 5, 'FILLET'));
});
