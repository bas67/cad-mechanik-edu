const test = require('node:test'),
  a = require('node:assert/strict'),
  P = require('../web/exam-practice.js');
test('practice filter and question limits', () => {
  a.equal(P.draw('2d', 'basic', 2).length, 2);
  a.throws(() => P.draw('2d', 'basic', 3));
  a.equal(new Set(P.draw('mixed', 'mixed', 12).map(x => x.text)).size, 12);
});
test('practice answer shuffle preserves correct answer', () => {
  let q = P.draw('2d', 'basic', 2, () => 0);
  for (let x of q) a.ok(['LINE', '12 mm'].includes(x.options[x.correct]));
});
test('practice weighted score and blank answers', () => {
  let q = P.draw('mixed', 'mixed', 4);
  let r = P.result(q, {
    0: q[0].correct,
    1: q[1].correct
  }, 80);
  a.equal(r.correct, 2);
  a.equal(r.percent, 59);
  a.equal(P.result(q, {}, null).percent, 0);
});
test('deadline and capped history', () => {
  a.equal(P.remaining(10001, 10000), 1);
  a.equal(P.remaining(10000, 10000), 0);
  let v = '',
    s = {
      getItem: () => v,
      setItem: (_, x) => v = x
    };
  for (let i = 0; i < 25; i++) P.record(s, {
    percent: i
  });
  a.equal(P.history(s).length, 20);
  a.equal(P.history(s)[0].percent, 24);
});
