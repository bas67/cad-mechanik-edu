'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs');
require('../web/locale-data.js');
const L = require('../web/locale.js');
const P = require('../web/exam-practice.js');
test('locale validation and untranslated fallback', () => {
  assert.equal(L.normalize('es'), 'pl');
  assert.equal(L.translate('Nowy', 'en'), 'New');
  assert.equal(L.translate('Nowy', 'de'), 'Neu');
  assert.equal(L.translate('unknown project', 'en'), 'unknown project');
  assert.equal(L.translate('constructor', 'en'), 'constructor');
});
test('all 44 missions retain numbers in all languages', () => {
  for (let i = 1; i <= 44; i++)
    for (let lang of L.supported) {
      let m = L.mission(i, lang);
      assert.ok(m[0].startsWith(String(i).padStart(2, '0') + ' · '));
      assert.ok(m[1].length > 15);
    }
});
test('mission translations cover exact source text', () => {
  let m = Object.values(global.CadLocaleMissions);
  for (let r of m)
    for (let lang of ['en', 'de']) {
      assert.equal(L.translate(r.pl[0], lang), r[lang][0]);
      assert.equal(L.translate(r.pl[1], lang), r[lang][1]);
    }
});
test('offline exam score and correct option positions unchanged across languages', () => {
  let sets = {};
  for (const lang of L.supported) {
    global.CadLocale = {
      t: s => L.translate(s, lang)
    };
    sets[lang] = P.draw('mixed', 'mixed', 12, () => .42);
    let a = Object.fromEntries(sets[lang].map((q, i) => [i, q.correct]));
    assert.equal(P.result(sets[lang], a).percent, 100);
  }
  for (let lang of ['en', 'de']) {
    assert.deepEqual(sets[lang].map(q => q.correct), sets.pl.map(q => q.correct));
    assert.notEqual(sets[lang][0].text, sets.pl[0].text);
  }
  delete global.CadLocale;
});
test('school question text not bundled with client language data', () => {
  assert.equal(Object.hasOwn(global.CadLocaleData, 'Współrzędne punktu na osi X mają postać:'), false);
});
test('offline and Electron asset lists include translations', () => {
  for (const p of ['web/sw.js', 'desktop/main.cjs', 'tests/web-server.cjs', 'web/index.html'])
    for (const asset of ['locale-data.js', 'locale.js']) assert.ok(fs.readFileSync(p, 'utf8').includes(asset));
});
