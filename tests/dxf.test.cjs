const test = require('node:test'),
  assert = require('node:assert/strict'),
  D = require('../web/dxf-import.js');
const parse = (s, o) => D.parse(s, o),
  fixture = (arr) => [0, 'SECTION', 2, 'ENTITIES', ...arr, 0, 'ENDSEC', 0, 'EOF'].join('\n');
test('1.8 four training examples: dimensions and layers', () => {
  let a = parse(D.examples['plytka-mm']);
  assert.equal(a.entities.length, 6);
  assert.deepEqual(a.bounds, {
    xmin: 0,
    ymin: 0,
    xmax: 100,
    ymax: 60
  });
  assert.equal(a.layers.length, 2);
  let b = parse(D.examples['cale-auto']);
  assert.equal(b.factor, 25.4);
  assert.equal(b.entities[0].b.x, 50.8);
  assert.equal(b.entities[1].r, 12.7);
  let c = parse(D.examples['luk-poly']);
  assert.equal(c.entities[0].type, 'arc');
  assert.equal(c.entities[0].r, 10);
  assert.equal(c.entities[0].c.x, 10);
  let d = parse(D.examples.warstwy);
  assert.equal(d.layers[0].color, '#00ff00');
  assert.equal(d.layers[1].color, '#ff0000');
});
test('1.8 manual units and scale; no header assumed mm', () => {
  let a = parse(D.examples['cale-auto'], {
    unit: 10,
    scale: 2
  });
  assert.equal(a.factor, 20);
  assert.equal(a.entities[0].b.x, 40);
  let b = parse(fixture([0, 'LINE', 10, 0, 20, 0, 11, 1, 21, 0]));
  assert.equal(b.factor, 1);
  assert.match(b.warnings[0].message, /mm/);
  assert.throws(() => parse(D.examples['cale-auto'], {
    scale: 0
  }));
});
test('1.8 legacy polyline with negative bulge, closes and retains radius', () => {
  let r = parse(fixture([0, 'POLYLINE', 70, 1, 0, 'VERTEX', 10, 0, 20, 0, 42, -1, 0, 'VERTEX', 10, 20, 20, 0, 0,
    'VERTEX', 10, 20, 20, 20, 0, 'SEQEND'
  ]));
  assert.equal(r.entities.length, 3);
  let a = r.entities[0];
  assert.equal(a.r, 10);
  assert.equal(a.start, 0);
  assert.equal(Math.abs(a.end), Math.PI);
  assert.equal(r.entities[2].b.x, 0);
});
test('1.8 arcs, skipped text, paper space, nonplanar geometry, invalid radius', () => {
  let a = parse(fixture([0, 'ARC', 10, 0, 20, 0, 40, 5, 50, 350, 51, 10, 0, 'TEXT', 1, 'hi', 0, 'LINE', 67, 1, 10,
    0, 20, 0, 11, 5, 21, 5, 0, 'CIRCLE', 10, 0, 20, 0, 30, 1, 40, 2, 0, 'CIRCLE', 10, 0, 20, 0, 40, -2
  ]));
  assert.equal(a.entities.length, 1);
  assert.equal(a.skipped.TEXT, 1);
  assert.equal(a.skipped.LINE, 1);
  assert.equal(a.skipped.CIRCLE, 2);
  assert.match(D.preview(a), /A/);
});
test('1.8 true color, visibility, entity color override and SVG injection resistance', () => {
  let s = [0, 'SECTION', 2, 'TABLES', 0, 'LAYER', 2, '<script>', 62, -1, 420, 1193046, 0, 'ENDSEC', 0, 'SECTION', 2,
    'ENTITIES', 0, 'LINE', 8, '<script>', 10, 0, 20, 0, 11, 10, 21, 10, 0, 'CIRCLE', 8, '<script>', 62, 3, 10, 0,
    20, 0, 40, 3, 0, 'ENDSEC', 0, 'EOF'
  ].join('\n');
  let r = parse(s);
  assert.equal(r.layers.length, 2);
  assert.equal(r.layers[0].color, '#123456');
  assert.equal(r.layers[0].visible, false);
  assert.equal(r.layers[1].color, '#00ff00');
  assert.doesNotMatch(D.preview(r), /<script>/);
});
test('1.8 reject malformed and binary inputs and excessive object count', () => {
  for (let s of ['AutoCAD Binary DXF\0', '0\nSECTION\n2\nENTITIES', 'garbage\nEOF', '0\nSECTION\n2\nENTITIES\n0'])
    assert.throws(() => parse(s));
  let items = Array.from({
    length: 10001
  }, () => [0, 'LINE', 10, 0, 20, 0, 11, 1, 21, 0]).flat();
  assert.throws(() => parse(fixture(items)), /limit/);
});
