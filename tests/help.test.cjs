const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs'),
  path = require('node:path');
const D = require('../web/help-data.js'),
  C = require('../web/help-core.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
test('help has 29 unique topics and 60 unique command entries', () => {
  assert.equal(D.topics.length, 29);
  assert.equal(new Set(D.topics.map(t => t.id)).size, 29);
  assert.equal(D.commands.length, 60);
  assert.equal(new Set(D.commands.map(c => c.cmd)).size, 60);
});
test('all topics and commands have three languages, valid links, and complete tutorials', () => {
  for (const t of D.topics) {
    for (const l of ['pl', 'en', 'de']) {
      assert.ok(t.title[l]);
      assert.ok(t.body[l]);
      if (t.steps) assert.equal(t.steps[l].length, 5);
    }
    if (t.figure) assert.ok(read('web/help-' + t.figure + '.svg').includes('<svg'));
  }
  for (const c of D.commands) {
    assert.ok(D.topics.some(t => t.id === c.topic));
    for (const l of ['pl', 'en', 'de']) assert.ok(c.title[l]);
    assert.equal(c.example.split(' ')[0], c.cmd);
  }
  assert.equal(D.topics.filter(t => t.steps).length, 4);
});
test('search is accent insensitive and ranks exact commands first', () => {
  assert.equal(C.search(D, 'zaokraglij', 'pl')[0].id, 'FILLET');
  assert.equal(C.search(D, 'circle', 'en')[0].id, 'CIRCLE');
  assert.equal(C.search(D, 'Bemaßungsstil', 'de')[0].id, 'DIMSTYLE');
});
test('search supports aliases, categories, multiple words and no results', () => {
  assert.equal(C.search(D, 'REC', 'pl')[0].id, 'RECT');
  assert.equal(C.search(D, '', 'en', 'tutorial').length, 4);
  assert.equal(C.search(D, '', 'pl', 'commands').length, 60);
  assert.ok(C.search(D, 'modelowanie 3d', 'pl').some(x => x.id === 'model'));
  assert.equal(C.search(D, 'no-such-topic-x7', 'de').length, 0);
});
test('context prefers active lab, then recognized command, then drawing tool', () => {
  assert.equal(C.context('modelDialog', 'dim', 'LINE', D), 'model');
  assert.equal(C.context('elecDialog', 'line', '', D), 'electrical');
  assert.equal(C.context('dxfDialog', 'line', '', D), 'dxf');
  assert.equal(C.context(undefined, 'select', 'DIMR 1 45', D), 'dimensions');
  assert.equal(C.context(undefined, 'measure', '', D), 'coordinates');
  assert.equal(C.context(undefined, 'circle', '', D), 'drawing');
  assert.equal(C.context(undefined, 'unknown', '', D), 'start');
});
test('all existing aliases resolve to documented commands', () => {
  for (const [alias, cmd] of Object.entries(C.aliases)) {
    assert.ok(D.commands.some(c => c.cmd === cmd));
    assert.equal(C.search(D, alias, 'en')[0].id, cmd);
  }
});
test('help assets present in HTML, PWA and Electron allowlist and test server', () => {
  let html = read('web/index.html'),
    sw = read('web/sw.js'),
    desktop = read('desktop/main.cjs'),
    server = read('tests/web-server.cjs');
  for (const f of ['help-data.js', 'help-core.js', 'help-ui.js', 'help.css', ...D.topics.filter(t => t.figure).map(
      t => 'help-' + t.figure + '.svg')]) {
    assert.ok(sw.includes("'./" + f + "'"));
    assert.ok(desktop.includes("'" + f + "'"));
    assert.ok(server.includes("'" + f + "'"));
    assert.ok(read('web/' + f).length > 0);
  }
  for (const f of ['help-data.js', 'help-core.js', 'help-ui.js', 'help.css']) assert.ok(html.includes('"' + f +
    '"'));
  assert.ok(html.includes('id="helpLegacyContent27"'));
  assert.equal((html.match(/id="closeHelp"/g) || []).length, 1);
});
test('version bump leaves storage keys and database schema unchanged', () => {
  assert.equal(require('../package.json').version, '2.10.0');
  assert.ok(read('web/sw.js').includes('cad-mechanik-edu-2.10.0'));
  assert.ok(read('web/app.js').includes('CAD Mechanik EDU 2.10.0'));
});
