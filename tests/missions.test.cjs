const test = require('node:test'),
  assert = require('node:assert/strict'),
  M = require('../web/missions.js'),
  D = require('../web/dxf-import.js');
const P = (x, y) => ({
  x,
  y
});
const model = [{
  id: 1,
  type: 'rect',
  a: P(0, 0),
  b: P(100, 60)
}, {
  id: 2,
  type: 'circle',
  c: P(15, 30),
  r: 5
}, {
  id: 3,
  type: 'circle',
  c: P(85, 30),
  r: 5
}, {
  id: 4,
  type: 'text',
  a: P(5, 65),
  h: 5,
  angle: 0,
  text: 'Płytka montażowa'
}, {
  id: 5,
  type: 'dim',
  a: P(0, 0),
  b: P(100, 0),
  offset: -10
}];
const dimValue = e => Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
const mission = () => M.create({
  title: 'Płytka',
  text: 'Narysuj płytkę',
  strict: true,
  criteria: M.fromDrawing(model, {
    dimValue
  })
});

test('mission from model drawing passes on the model', () => {
  let m = mission();
  assert.equal(m.format, 'cad-mechanik-edu-mission');
  assert.equal(m.criteria.length, 5);
  let r = M.check(m, model, dimValue);
  assert.equal(r.passed, r.total);
  assert.equal(r.score, 100);
  assert.deepEqual(M.parse(JSON.stringify(m)).criteria, m.criteria);
});

test('mission accepts rectangle drawn as four lines and reports details', () => {
  let m = mission(),
    lines = [
      [0, 0, 100, 0],
      [100, 0, 100, 60],
      [100, 60, 0, 60],
      [0, 60, 0, 0]
    ].map(([x, y, X, Y], i) => ({
      id: 10 + i,
      type: 'line',
      a: P(x, y),
      b: P(X, Y)
    })),
    student = [...lines, {
      id: 20,
      type: 'circle',
      c: P(15, 30),
      r: 10
    }, {
      id: 21,
      type: 'circle',
      c: P(85, 30),
      r: 5
    }, {
      id: 22,
      type: 'text',
      a: P(6, 66),
      h: 5,
      angle: 0,
      text: 'płytka  montażowa'
    }, {
      id: 23,
      type: 'line',
      a: P(200, 0),
      b: P(210, 0)
    }];
  let r = M.check(m, student, dimValue);
  let byOk = r.results.map(x => x.ok);
  assert.equal(r.results[0].ok, true, 'rectangle from 4 lines');
  assert.equal(r.results[1].ok, false);
  assert.match(r.results[1].detail, /Ø20/);
  assert.equal(r.results[2].ok, true);
  assert.equal(r.results[3].ok, true, 'text normalized within tolerance');
  assert.equal(r.results[4].ok, false, 'missing dimension');
  assert.equal(byOk.at(-1), false, 'strict: extra objects');
  assert.ok(r.score < 100 && r.score > 0);
  let en = M.check(m, student, dimValue, 'en');
  assert.notEqual(en.results[0].label, r.results[0].label);
});

test('mission validation rejects broken files', () => {
  assert.throws(() => M.parse('nie json'), /JSON/);
  assert.throws(() => M.parse('{"format":"x"}'), /format/);
  let m = mission();
  m.criteria[0].w = -1;
  assert.throws(() => M.validate(m), /prostokąt/);
  assert.throws(() => M.create({
    title: '',
    criteria: [{
      kind: 'dim',
      value: 1
    }]
  }), /tytuł/);
  assert.throws(() => M.create({
    title: 'x',
    criteria: []
  }), /kryteria/);
});

test('DXF import reads TEXT and MTEXT with special characters', () => {
  const L = (...a) => a.join('\n');
  let r = D.parse(L('0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2',
    'ENTITIES', '0', 'TEXT', '8', '0', '10', '5', '20', '6', '40', '3.5', '50', '90', '1', 'Otw%%c10 \\U+0141',
    '0', 'MTEXT', '8', 'T', '10', '1', '20', '2', '40', '2', '3', '{\\fArial|b1;Linia 1}\\P', '1', 'Linia 2',
    '0', 'ENDSEC', '0', 'EOF'));
  assert.deepEqual(r.entities.map(e => e.text), ['OtwØ10 Ł', 'Linia 1 Linia 2']);
  assert.ok(Math.abs(r.entities[0].angle - Math.PI / 2) < 1e-12);
  assert.equal(r.entities[0].h, 3.5);
  assert.equal(r.counts.MTEXT, 1);
});
