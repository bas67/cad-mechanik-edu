const test = require('node:test'),
  assert = require('node:assert/strict'),
  P = require('../web/parts.js');
const origin = {
  x: 0,
  y: 0
};
test('1.6 all thirteen generators yield finite editable geometry and preview', () => {
  assert.equal(Object.keys(P.catalog).length, 13);
  for (let [k, s] of Object.entries(P.catalog)) {
    let items = P.generate(k, origin, s.fields.map(f => f.value));
    assert.ok(items.length > 0, k);
    for (let e of items) {
      assert.ok(['0', '1', 'hidden15'].includes(e.layer));
      if (e.type === 'circle') {
        assert.ok(e.r > 0);
        assert.ok(Number.isFinite(e.c.x) && Number.isFinite(e.c.y));
      } else {
        assert.ok([e.a.x, e.a.y, e.b.x, e.b.y].every(Number.isFinite));
        assert.ok(Math.hypot(e.a.x - e.b.x, e.a.y - e.b.y) > 0);
      }
    }
    assert.match(P.preview(items), /^<svg/);
    assert.doesNotMatch(P.preview(items), /NaN|Infinity/);
  }
});
test('1.6 nut across flats and origin offsets', () => {
  let o = {
      x: 11,
      y: 7
    },
    items = P.generate('NUT', o, [19, 12]),
    lines = items.filter(e => e.type === 'line' && e.layer === '0');
  assert.equal(lines.length, 6);
  for (let e of lines) {
    let dx = e.b.x - e.a.x,
      dy = e.b.y - e.a.y;
    assert.ok(Math.abs(Math.abs(dx * (o.y - e.a.y) - dy * (o.x - e.a.x)) / Math.hypot(dx, dy) - 9.5) < 1e-8);
  }
  assert.deepEqual(items.find(e => e.type === 'circle').c, o);
});
test('1.6 bolt circle precision and non-overlap checks', () => {
  let es = P.generate('FLANGE', origin, [100, 30, 70, 8, 6]);
  let holes = es.filter(e => e.type === 'circle' && e.r === 4);
  assert.equal(holes.length, 6);
  for (let h of holes) assert.ok(Math.abs(Math.hypot(h.c.x, h.c.y) - 35) < 1e-8);
  assert.throws(() => P.generate('FLANGE', origin, [100, 30, 70, 30, 20]));
  assert.throws(() => P.generate('BEARING', origin, [62, 30, 20, 8]));
});
test('1.6 schematic gear has correct count of tooth tip segments', () => {
  let es = P.generate('GEAR', origin, [2, 20, 16]);
  let tips = es.filter(e => e.type === 'line' && e.layer === '0' && [e.a, e.b].every(p => Math.abs(Math.hypot(p.x, p
    .y) - 22) < 1e-8));
  assert.equal(tips.length, 20);
});
