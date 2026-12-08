const test = require('node:test'),
  assert = require('node:assert/strict'),
  E = require('../web/electrical.js'),
  C = E.component;
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-8, `${x} != ${y}`);
test('1.7 series circuit: Ohm law including source resistance and Kirchhoff current', () => {
  let d = E.project('Test', [C('B', 'BATTERY', 'P', '0', 12), C('R1', 'RESISTOR', 'P', 'X', 2), C('R2', 'RESISTOR',
      'X', '0', 4)]),
    s = E.solve(d),
    i = 12 / 6.05;
  near(s.rows[1].current, i);
  near(s.rows[2].current, i);
  near(s.rows[0].current, -i);
  near(s.voltages.X, 4 * i);
});
test('1.7 parallel lights and KCL', () => {
  let s = E.solve(E.presets.LIGHT());
  near(s.rows[3].current, s.rows[4].current);
  near(s.rows[1].current, s.rows[3].current + s.rows[4].current);
  assert.ok(s.rows[3].voltage > 11);
});
test('1.7 floating island not reported as zero voltage', () => {
  let s = E.solve(E.project('Floating', [C('B', 'BATTERY', 'A', 'B'), C('R', 'RESISTOR', 'A', 'B')]));
  assert.equal(s.rows[1].current, null);
  assert.equal(s.voltages.A, undefined);
  near(s.voltages['0'], 0);
});
test('1.7 automatic relay and starter with stable voltage', () => {
  let d = E.presets.START(),
    s = E.solve(d);
  assert.equal(s.relays.K1, true);
  assert.ok(s.rows.find(r => r.id === 'M1').current > 50);
  d.components.find(c => c.id === 'S1').closed = false;
  s = E.solve(d);
  assert.equal(s.relays.K1, false);
  near(s.rows.find(r => r.id === 'M1').current, 0);
});
test('1.7 all six lessons require repair then pass', () => {
  for (const [i, l] of E.lessons.entries()) {
    let d = l.preset();
    assert.equal(l.check(E.solve(d)), false, l.name);
    if (i === 5) {
      let t = E.trip(d);
      assert.deepEqual(t.tripped, ['F1']);
      d = t.project;
    } else d.components.forEach(c => {
      c.fault = 'OK';
      c.closed = true;
    });
    assert.equal(l.check(E.solve(d)), true, l.name);
  }
});
test('1.7 charging current into battery positive, alternator negative', () => {
  let s = E.solve(E.presets.CHARGE());
  assert.ok(s.rows[0].current > 0);
  assert.ok(s.rows[1].current < 0);
});
test('1.7 reject malformed project, invalid resistance, duplicate ID and voltage', () => {
  let d = E.presets.LIGHT();
  for (let edit of [d => d.components[0].a = 123, d => d.components[0].a = 'X<&', d => d.components[0].value = 61,
      d => d.components[3].value = 0, d => d.components[1].id = 'B1', d => d.components[0].b = 'B'
    ]) {
    let x = JSON.parse(JSON.stringify(d));
    edit(x);
    assert.throws(() => E.solve(x));
  }
});
test('1.7 symbols and SVG: 13 vector symbols, escaped title, no script', () => {
  assert.equal(Object.keys(E.types).length, 13);
  for (let t of Object.keys(E.types)) {
    let g = E.symbol(t);
    assert.ok(g.paths.length + g.circles.length > 0);
  }
  let d = E.presets.LIGHT();
  d.title = '<script>alert(1)</script>';
  let svg = E.svg(d, E.solve(d));
  assert.match(svg, /&lt;script&gt;/);
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /Połączenia przez identyczne etykiety/);
});
test('1.7 ground resistance and high resistance fault change voltage', () => {
  let d = E.project('Ground', [C('B', 'BATTERY', 'P', '0'), C('L', 'LAMP', 'P', 'M', 6), C('G', 'GROUND', 'M',
    '0')]);
  let normal = E.solve(d);
  d.components[2].fault = 'HIGH_R';
  let fault = E.solve(d);
  assert.ok(fault.voltages.M > 5);
  assert.ok(normal.voltages.M < .1);
});
test('1.7 unstable relay detected', () => {
  let d = E.project('Feedback', [C('B', 'BATTERY', 'P', '0', 12), C('W', 'RESISTOR', 'P', 'X', 1), C('K', 'COIL',
    'X', '0', 80), C('S', 'RELAY', 'X', '0', 0, true, 'OK', 'K')]);
  assert.throws(() => E.solve(d), /Niestabilne/);
});
