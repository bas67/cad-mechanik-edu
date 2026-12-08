'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  fs = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path');
const {
  MAX,
  payload,
  extension,
  readProject
} = require('../desktop/files.cjs');
test('valid project and allowed exports', () => {
  assert.equal(payload('project', JSON.stringify({
    version: 1,
    layers: [],
    entities: []
  })).ext, 'json');
  assert.equal(payload('svg', '<svg/>').ext, 'svg');
  assert.equal(payload('dxf', 'EOF').ext, 'dxf');
});
test('reject invalid format, payload and size', () => {
  for (const args of [
      ['exe', 'x'],
      ['__proto__', 'x'],
      ['project', '{}'],
      ['project', '{'],
      ['svg', null],
      ['svg', 'x'.repeat(MAX + 1)]
    ]) assert.throws(() => payload(...args));
});
test('filename extensions', () => {
  assert.equal(extension('part.JSON', 'json'), 'part.JSON');
  assert.equal(extension('part', 'dxf'), 'part.dxf');
});
test('read local project and reject oversize', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'cad-test-'));
  try {
    const file = path.join(tmp, 'part.json');
    await fs.writeFile(file, '{"test":"żółć"}');
    assert.equal(await readProject(file), '{"test":"żółć"}');
    await fs.truncate(file, MAX + 1);
    await assert.rejects(readProject(file));
  } finally {
    await fs.rm(tmp, {
      recursive: true,
      force: true
    });
  }
});
test('desktop accepts versions 2–4 and rejects unsupported versions', () => {
  assert.equal(payload('project', JSON.stringify({
    version: 2,
    layers: [],
    entities: []
  })).ext, 'json');
  assert.equal(payload('project', JSON.stringify({
    version: 3,
    layers: [],
    entities: []
  })).ext, 'json');
  assert.equal(payload('sheet', '<svg/>').defaultName, 'arkusz.svg');
  assert.equal(payload('project', JSON.stringify({
    version: 4,
    layers: [],
    entities: []
  })).ext, 'json');
  assert.equal(payload('mission', JSON.stringify(require('../web/missions.js').create({
    title: 'Test',
    criteria: [{
      kind: 'circle',
      c: {
        x: 0,
        y: 0
      },
      r: 5
    }]
  }))).ext, 'json');
  assert.throws(() => payload('mission', '{"format":"x"}'));
  assert.throws(() => payload('project', JSON.stringify({
    version: 5,
    layers: [],
    entities: []
  })));
});

test('1.8 native report save format', () => {
  assert.equal(payload('report', 'Raport importu').ext, 'txt');
  assert.equal(extension('raport', 'txt'), 'raport.txt');
});
