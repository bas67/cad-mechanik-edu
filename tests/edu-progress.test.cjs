const test = require('node:test'),
  assert = require('node:assert/strict'),
  P = require('../web/edu-progress.js'),
  F = require('../desktop/files.cjs');

function storage() {
  let m = new Map();
  return {
    getItem: k => m.get(k),
    setItem: (k, v) => m.set(k, v)
  };
}
test('progress starts empty, tracks attempts and keeps best', () => {
  let s = storage();
  assert.deepEqual(P.read(s), {});
  P.record(s, 1, 25);
  P.record(s, 1, 100);
  P.record(s, 1, 50);
  assert.equal(P.read(s)[1].best, 100);
  assert.equal(P.read(s)[1].attempts, 3);
});
test('all 44 mission IDs can be tracked without collisions', () => {
  let s = storage();
  for (let i = 1; i <= 44; i++) P.record(s, i, i);
  assert.equal(Object.keys(P.read(s)).length, 44);
  assert.equal(P.read(s)[35].best, 35);
  assert.equal(P.read(s)[44].best, 44);
});
test('invalid IDs, scores and malformed storage are rejected', () => {
  let s = storage();
  for (let [id, v] of [
      [0, 0],
      [45, 100],
      [1, -1],
      [1, 101],
      [1, NaN],
      [1.5, 50]
    ]) assert.throws(() => P.record(s, id, v));
  s.setItem(P.KEY, 'bad');
  assert.deepEqual(P.read(s), {});
  s.setItem(P.KEY, JSON.stringify({
    1: {
      best: 100,
      attempts: 1
    },
    2: {
      best: 999,
      attempts: 1
    },
    45: {
      best: 100,
      attempts: 1
    }
  }));
  assert.deepEqual(Object.keys(P.read(s)), ['1']);
});
test('progress export and Electron file handling', () => {
  let s = storage();
  P.record(s, 29, 100);
  let d = P.exportData(s);
  assert.equal(d.format, 'cad-edu-progress');
  assert.equal(d.version, 1);
  assert.equal(d.missions[29].best, 100);
  assert.equal(F.payload('progress', JSON.stringify(d)).ext, 'json');
  assert.throws(() => F.payload('progress', '{}'));
});
