const test = require('node:test'),
  assert = require('node:assert/strict'),
  D = require('../web/drawing.js');
test('hatch clips concave polygon, respects spacing and angle', () => {
  let ring = [
    [0, 0],
    [40, 0],
    [40, 10],
    [10, 10],
    [10, 30],
    [0, 30]
  ].map(([x, y]) => ({
    x,
    y
  }));
  let a = D.hatch([ring], 5, 0);
  assert.equal(a.length, 6);
  assert.ok(a.filter(e => e.a.y > 10).every(e => e.b.x <= 10));
  let b = D.hatch([ring], 3, 45);
  assert.ok(b.every(e => Math.abs((e.b.y - e.a.y) - (e.b.x - e.a.x)) < 1e-8));
});
test('paper sizes and drawing area fit', () => {
  for (const [format, [w, h]] of Object.entries(D.formats)) {
    let s = {
        ...D.defaults(),
        format,
        orientation: 'portrait'
      },
      b = {
        xmin: 0,
        ymin: 0,
        xmax: 100,
        ymax: 50
      },
      l = D.layout(s, b);
    assert.equal(l.w, w);
    assert.equal(l.h, h);
    assert.ok(l.fit);
    assert.equal(D.layout({
      ...s,
      orientation: 'landscape'
    }, b).w, h);
  }
  assert.equal(D.validSheet({
    ...D.defaults(),
    scale: '0:1'
  }), false);
});
