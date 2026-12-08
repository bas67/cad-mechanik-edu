// Parity: server-side PHP mission checking must give the same results as web/missions.js.
const test = require('node:test'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  {
    spawnSync
  } = require('node:child_process'),
  M = require('../web/missions.js');
const php = spawnSync('php', ['-v']).status === 0;
const runner = `<?php require ${JSON.stringify(path.join(__dirname, '../web/missions-lib.php'))};
$in=json_decode(stream_get_contents(STDIN),true,64,JSON_THROW_ON_ERROR);$out=[];
foreach($in as $c){try{$out[]=cadMissionCheck(cadMissionValidate($c['m']),cadMissionEntities($c['p']),$c['lang']);}catch(DomainException $e){$out[]=['error'=>$e->getMessage()];}}
echo json_encode($out,JSON_UNESCAPED_UNICODE);`;
const P = (x, y) => ({
  x,
  y
});

function rng(seed) {
  return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
}

function sample(r, n) {
  let e = [],
    id = 1,
    q = () => Math.round(r() * 20) * 5,
    jit = () => r() < .25 ? Math.round((r() - .5) * 4) / 10 : 0;
  for (let i = 0; i < n; i++) {
    let k = Math.floor(r() * 7);
    if (k === 0) e.push({
      id: id++,
      type: 'line',
      layer: '0',
      a: P(q(), q()),
      b: P(q() + 5, q() + jit())
    });
    if (k === 1) e.push({
      id: id++,
      type: 'rect',
      layer: '0',
      a: P(q(), q()),
      b: P(q() + 100 + jit(), q() + 105)
    });
    if (k === 2) e.push({
      id: id++,
      type: 'circle',
      layer: '0',
      c: P(q(), q() + jit()),
      r: 5 + Math.floor(r() * 3) * 5
    });
    if (k === 3) e.push({
      id: id++,
      type: 'arc',
      layer: '0',
      c: P(q(), q()),
      r: 10,
      start: 0,
      end: Math.PI / 2 * (1 + Math.floor(r() * 3))
    });
    if (k === 4) e.push({
      id: id++,
      type: 'text',
      layer: '0',
      a: P(q(), q()),
      h: 3.5,
      angle: 0,
      text: ['Płytka', 'PŁYTKA  ', 'Wałek Ø20'][Math.floor(r() * 3)]
    });
    if (k === 5) e.push({
      id: id++,
      type: 'dim',
      layer: '0',
      a: P(0, 0),
      b: P(q() + 5, 0),
      offset: 10
    });
    if (k === 6) e.push({
      id: id++,
      type: 'tdim',
      layer: r() < .2 ? 'hidden' : '0',
      mode: ['horizontal', 'vertical', 'aligned', 'radius', 'diameter', 'angle'][Math.floor(r() * 6)],
      a: P(0, 0),
      b: P(q() + 5, q() + 5),
      c: P(q(), q() + 3),
      axis: 0,
      offset: 10
    });
  }
  return e;
}
test('PHP mission check matches JS on random drawings', {
  skip: !php && 'PHP not installed'
}, () => {
  let r = rng(42),
    cases = [];
  for (let k = 0; k < 60; k++) {
    let model = sample(r, 3 + Math.floor(r() * 6)).filter(e => e.layer === '0'),
      tech = e => e.type === 'dim' ? Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) : null;
    if (!model.length) continue;
    let crit = M.fromDrawing(model, {
      dimValue: e => e.type === 'dim' ? tech(e) : null
    });
    if (!crit.length) continue;
    let m = M.create({
        title: 'T' + k,
        tolerance: [0.1, 0.5][k % 2],
        strict: k % 3 === 0,
        criteria: crit
      }),
      student = r() < .3 ? model : sample(r, 2 + Math.floor(r() * 8)).concat(r() < .5 ? model.slice(0, 2) : []);
    student = student.map((e, i) => ({
      ...e,
      id: i + 1
    }));
    cases.push({
      m,
      p: {
        version: 4,
        layers: [{
          id: '0',
          visible: true
        }, {
          id: 'hidden',
          visible: false
        }],
        entities: student
      },
      lang: ['pl', 'en', 'de'][k % 3]
    });
  }
  let out = spawnSync('php', ['-r', runner.replace(/^<\?php /, '')], {
    input: JSON.stringify(cases),
    encoding: 'utf8'
  });
  assert.equal(out.status, 0, out.stderr);
  let got = JSON.parse(out.stdout);
  const dimValue = e => {
    if (e.type === 'dim') return Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
    let v = (b, a) => P(b.x - a.x, b.y - a.y);
    if (['aligned', 'horizontal', 'vertical'].includes(e.mode)) {
      let d = v(e.b, e.a);
      return Math.abs(d.x * Math.cos(e.axis) + d.y * Math.sin(e.axis));
    }
    if (e.mode === 'angle') {
      let t = 2 * Math.PI,
        d = ((Math.atan2(e.c.y - e.a.y, e.c.x - e.a.x) - Math.atan2(e.b.y - e.a.y, e.b.x - e.a.x)) % t + t) % t;
      if (d > Math.PI) d = t - d;
      return d * 180 / Math.PI;
    }
    let rr = Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y);
    return e.mode === 'radius' ? rr : 2 * rr;
  };
  cases.forEach((c, i) => {
    let js = M.check(c.m, c.p.entities.filter(e => e.layer === '0'), dimValue, c.lang);
    assert.deepEqual(got[i].results, js.results.map(({
      label,
      ok,
      detail
    }) => ({
      label,
      ok,
      detail
    })), 'case ' + i);
    assert.equal(got[i].score, js.score);
  });
  assert.ok(cases.length > 30);
});
test('PHP mission validation rejects broken files', {
  skip: !php && 'PHP not installed'
}, () => {
  let out = spawnSync('php', ['-r', runner.replace(/^<\?php /, '')], {
    input: JSON.stringify([{
      m: {
        format: 'x'
      },
      p: {},
      lang: 'pl'
    }]),
    encoding: 'utf8'
  });
  assert.match(JSON.parse(out.stdout)[0].error, /format/);
});
