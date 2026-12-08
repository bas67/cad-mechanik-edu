'use strict';
const test = require('node:test'),
  assert = require('node:assert/strict'),
  crypto = require('node:crypto'),
  fs = require('node:fs/promises'),
  os = require('node:os'),
  path = require('node:path'),
  {
    spawnSync
  } = require('node:child_process');
const C = require('../desktop/update-core.cjs'),
  {
    service
  } = require('../desktop/update-service.cjs'),
  {
    backup
  } = require('../desktop/update-backup.cjs');
const keys = crypto.generateKeyPairSync('rsa', {
  modulusLength: 3072,
  publicKeyEncoding: {
    type: 'spki',
    format: 'pem'
  },
  privateKeyEncoding: {
    type: 'pkcs8',
    format: 'pem'
  }
});
const bytes = Buffer.from('TEST ONLY - NOT AN INSTALLER');

function manifest(v = '2.4.0', channel = 'stable', target = 'win32-x64', data = bytes) {
  return {
    schema: 1,
    version: v,
    channel,
    target,
    file: `CAD-Mechanik-EDU-${v}-${target}${C.TARGETS[target]}`,
    size: data.length,
    sha256: crypto.createHash('sha256').update(data).digest('hex'),
    notes: 'Test – nowa wersja',
    published: '2026-12-07T12:00:00Z'
  };
}
const signed = p => C.sign(p, keys.privateKey);
async function fixture(t, p = manifest(), download = bytes, version = '2.3.0') {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cad-up-test-'));
  t.after(() => fs.rm(dir, {
    recursive: true,
    force: true
  }));
  let requests = [];
  const s = service({
    dir,
    version,
    target: 'win32-x64',
    publicKey: keys.publicKey,
    request: async (u, o) => {
      requests.push([String(u), o]);
      return String(u).includes('update-feed.php') ? new Response(JSON.stringify(signed(p))) : new Response(
        download);
    }
  });
  return {
    dir,
    s,
    requests
  };
}
test('semver stable beta order and numeric components', () => {
  assert.equal(C.compare('2.10.0', '2.9.9'), 1);
  assert.equal(C.compare('2.3.0-beta.2', '2.3.0-beta.10'), -1);
  assert.equal(C.compare('2.3.0', '2.3.0-beta.20'), 1);
  assert.throws(() => C.compare('02.3.0', '2.3.0'));
});
test('RSA verify exact payload, reject missing key, tampering and bad signature', () => {
  let e = signed(manifest());
  assert.deepEqual(C.verify(e, keys.publicKey), manifest());
  assert.throws(() => C.verify(e, null));
  assert.throws(() => C.verify({
    ...e,
    payload: Buffer.from(JSON.stringify(manifest('2.5.0'))).toString('base64')
  }, keys.publicKey));
  assert.throws(() => C.verify({
    ...e,
    signature: Buffer.from('fake').toString('base64')
  }, keys.publicKey));
});
test('manifest validation: path, stable beta, size, target and hash', () => {
  for (const bad of [{
      file: '../setup.exe'
    }, {
      channel: 'stable',
      version: '2.4.0-beta.1'
    }, {
      size: C.MAX + 1
    }, {
      sha256: 'bad'
    }, {
      target: 'win32-ia32'
    }]) assert.throws(() => C.validate({
    ...manifest(),
    ...bad
  }));
});
test('download signed release, persisted verification, no redirects and no duplicate fetch', async t => {
  const {
    s,
    requests
  } = await fixture(t);
  assert.equal((await s.check('stable')).status, 'available');
  let id = await s.download();
  assert.equal(id, manifest().sha256);
  assert.equal((await s.list())[0].version, '2.4.0');
  assert.equal(await s.download(), id);
  assert.equal(requests.length, 2);
  assert.ok(requests.every(([u, o]) => u.startsWith('https://cad.komputerowka.pl/') && o.redirect === 'error'));
  assert.equal((await s.checked(id)).p.sha256, id);
});
test('changed bytes of same length are rejected and temporary file removed', async t => {
  const {
    s,
    dir
  } = await fixture(t, manifest(), Buffer.alloc(bytes.length, 1));
  await s.check('stable');
  await assert.rejects(s.download(), /SHA-256/);
  assert.deepEqual(await fs.readdir(dir), []);
});
test('oversize and truncated package rejected', async t => {
  const a = await fixture(t, manifest(), Buffer.concat([bytes, Buffer.from('!')]));
  await a.s.check('stable');
  await assert.rejects(a.s.download(), /rozmiar/);
  const b = await fixture(t, manifest(), bytes.subarray(0, 5));
  await b.s.check('stable');
  await assert.rejects(b.s.download(), /SHA-256/);
});
test('current and older releases cannot be downloaded by normal flow', async t => {
  for (const [v, status] of [
      ['2.3.0', 'current'],
      ['2.2.0', 'older']
    ]) {
    const {
      s
    } = await fixture(t, manifest(v));
    assert.equal((await s.check('stable')).status, status);
    await assert.rejects(s.download());
  }
});
test('signed but wrong platform or wrong channel rejected', async t => {
  const a = await fixture(t, manifest('2.4.0', 'stable', 'linux-x64'));
  await assert.rejects(a.s.check('stable'));
  const b = await fixture(t, manifest('2.4.0-beta.1', 'beta'));
  await assert.rejects(b.s.check('stable'));
});
test('cache integrity rechecked; corrupt artifact cannot be revealed and can be removed', async t => {
  const {
    s,
    dir
  } = await fixture(t);
  await s.check('stable');
  const id = await s.download();
  await fs.writeFile(path.join(dir, id, manifest().file), Buffer.alloc(bytes.length));
  await assert.rejects(s.checked(id));
  assert.equal((await s.list())[0].invalid, true);
  await s.remove(id);
  assert.deepEqual(await s.list(), []);
  await assert.rejects(s.remove('../'));
});
test('older verified cache remains available explicitly after upgrade', async t => {
  const {
    s,
    dir
  } = await fixture(t);
  await s.check('stable');
  await s.download();
  const newer = service({
    dir,
    version: '2.5.0',
    target: 'win32-x64',
    publicKey: keys.publicKey
  });
  assert.equal((await newer.list())[0].relation, -1);
  assert.equal((await newer.checked(manifest().sha256)).p.version, '2.4.0');
});
test('without pinned key no network call; 404 empty channel', async t => {
  let called = false;
  const s = service({
    dir: os.tmpdir(),
    version: '2.3.0',
    target: 'win32-x64',
    publicKey: null,
    request: async () => {
      called = true;
    }
  });
  assert.equal(s.info().configured, false);
  await assert.rejects(s.check('stable'));
  assert.equal(called, false);
  const e = service({
    dir: os.tmpdir(),
    version: '2.3.0',
    target: 'win32-x64',
    publicKey: keys.publicKey,
    request: async () => new Response('{}', {
      status: 404
    })
  });
  assert.equal((await e.check('stable')).status, 'empty');
});
test('backup projects and queue but not token or arbitrary localStorage', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cad-backup-test-'));
  t.after(() => fs.rm(dir, {
    recursive: true,
    force: true
  }));
  await fs.writeFile(path.join(dir, 'auth.enc'), 'SECRET_TOKEN');
  await fs.writeFile(path.join(dir, 'account-2.json'), JSON.stringify({
    version: 1,
    projects: [],
    progress: {},
    remoteProgress: []
  }));
  const w = {
    '2d': {
      version: 1,
      entities: [],
      layers: []
    },
    '3d': {
      format: 'cad-edu-3d',
      version: 1,
      objects: []
    },
    electrical: {
      format: 'cad-electrical-1',
      components: []
    }
  };
  const b = await backup(dir, {
    'cad-edu-progress-v1': '{}',
    token: 'SECRET_TOKEN'
  }, w);
  assert.equal(b.format, 'cad-edu-update-backup');
  assert.deepEqual(b.projects, w);
  assert.ok(b.queues['account-2.json']);
  assert.ok(!JSON.stringify(b).includes('SECRET_TOKEN'));
});
test('PHP verifies Node signature and publishes only valid newer matching installer', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cad-pub-test-'));
  t.after(() => fs.rm(dir, {
    recursive: true,
    force: true
  }));
  await fs.writeFile(path.join(dir, 'key.pem'), keys.publicKey);
  await fs.writeFile(path.join(dir, 'manifest.json'), JSON.stringify(signed(manifest())));
  await fs.writeFile(path.join(dir, manifest().file), bytes);
  const r = spawnSync('php', [path.join(__dirname, 'update-interop.php'), dir], {
    encoding: 'utf8'
  });
  if (r.error?.code === 'ENOENT') {
    t.skip('Brak PHP w PATH – test zgodności z serwerem pominięty.');
    return;
  }
  assert.equal(r.status, 0, r.stderr + ' ' + r.stdout);
  assert.match(r.stdout, /OK/);
});
