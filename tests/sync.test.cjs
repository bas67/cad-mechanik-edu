const {
  test
} = require('node:test'), assert = require('node:assert/strict'), C = require('../web/sync-core.js'), {
  service
} = require('../desktop/sync.cjs'), fs = require('node:fs/promises'), os = require('node:os'), path = require(
  'node:path');
let i = 0;
const uuid = () => String(++i).padStart(36, '0'),
  doc = n => ({
    version: 1,
    entities: [{
      id: n
    }],
    layers: []
  }),
  copy = x => JSON.parse(JSON.stringify(x));

function seed() {
  return C.checkpoint(C.empty(), {
    title: 'Tarcza',
    project: doc(1)
  }, uuid);
}
test('offline checkpoint and coalescing unsent changes', () => {
  let {
    state,
    key
  } = seed(), r = C.checkpoint(state, {
    key,
    title: 'Tarcza',
    project: doc(2)
  }, uuid);
  assert.equal(r.state.projects[0].jobs.length, 1);
  assert.deepEqual(r.state.projects[0].latest, doc(2));
  assert.deepEqual(r.state.projects[0].backups[0], doc(1));
  assert.equal(state.projects[0].latest.entities[0].id, 1);
});
test('prepared job remains immutable when next edit is queued', () => {
  let {
    state,
    key
  } = seed();
  let req = copy(C.prepare(state, key));
  let r = C.checkpoint(state, {
    key,
    title: 'Tarcza',
    project: doc(2)
  }, uuid);
  assert.equal(r.state.projects[0].jobs.length, 2);
  assert.deepEqual(C.prepare(r.state, key), req);
});
test('lost response, restart, exact idempotent retry and revision chain', async () => {
  let {
    state,
    key
  } = seed(), saved, server = new Map(), seq = 0;
  let api = async (op, req) => {
    if (server.has(req.request_id)) return server.get(req.request_id);
    let res = {
      id: 77,
      revision: ++seq
    };
    server.set(req.request_id, res);
    if (seq === 1) throw Error('Połączenie zerwane po zatwierdzeniu');
    return res;
  };
  await assert.rejects(C.flush(state, api, async x => {
    saved = copy(x);
  }), /zerwane/);
  let next = C.checkpoint(saved, {
    key,
    title: 'Tarcza',
    project: doc(2)
  }, uuid).state;
  assert.equal(await C.flush(next, api, async x => {
    saved = copy(x);
  }), 2);
  assert.equal(server.size, 2);
  assert.equal(saved.projects[0].revision, 2);
  assert.equal(saved.projects[0].jobs.length, 0);
});
test('conflict does not destroy pending data; save as copy', async () => {
  let {
    state,
    key
  } = seed();
  C.prepare(state, key);
  C.ack(state, key, {
    id: 5,
    revision: 1
  });
  state = C.checkpoint(state, {
    key,
    title: 'Tarcza',
    project: doc(2)
  }, uuid).state;
  let error = Object.assign(Error('Projekt ma nowszą wersję'), {
    status: 409
  });
  await C.flush(state, async () => {
    throw error;
  }, async () => {});
  let p = state.projects[0];
  assert.equal(p.blocked.status, 409);
  assert.equal(p.jobs.length, 1);
  assert.throws(() => C.importRemote(state, {
    id: 5,
    title: 'Tarcza',
    kind: '2d'
  }, {
    revision: 2,
    project: doc(3)
  }, uuid));
  let fork = C.fork(state, key, uuid);
  assert.equal(fork.projects[0].id, null);
  assert.deepEqual(fork.projects[0].latest, doc(2));
  assert.equal(state.projects[0].id, 5);
});
test('one blocked project does not prevent other projects', async () => {
  let {
    state
  } = seed();
  state = C.checkpoint(state, {
    title: 'Drugi',
    project: doc(3)
  }, uuid).state;
  await C.flush(state, async (op, r) => {
    if (r.title === 'Tarcza') throw Object.assign(Error('Limit'), {
      status: 413
    });
    return {
      id: 10,
      revision: 1
    };
  }, async () => {});
  assert.equal(state.projects[0].blocked.status, 413);
  assert.equal(state.projects[1].revision, 1);
});
test('remote pull stores a local copy and old revision as backup', () => {
  let m = {
      id: 2,
      title: 'Test',
      kind: '2d'
    },
    r = C.importRemote(C.empty(), m, {
      revision: 1,
      project: doc(1)
    }, uuid);
  let x = C.importRemote(r.state, m, {
    revision: 2,
    project: doc(2)
  }, uuid);
  assert.equal(x.key, r.key);
  assert.deepEqual(x.state.projects[0].backups[0], doc(1));
  assert.equal(x.state.projects[0].jobs.length, 0);
});
test('invalid response cannot acknowledge a queued job', () => {
  let {
    state,
    key
  } = seed();
  C.prepare(state, key);
  assert.throws(() => C.ack(state, key, {
    id: 1,
    revision: 9
  }));
  assert.equal(state.projects[0].jobs.length, 1);
});
test('progress merge preserves best result and sends only declared scores', async () => {
  let s = C.empty();
  C.mergeProgress(s, {
    1: 80,
    2: 40
  });
  C.mergeProgress(s, {
    1: 10,
    2: 90
  });
  await C.flush(s, async (op, r) => {
    assert.equal(op, 'progress');
    assert.deepEqual(r.missions, {
      1: 80,
      2: 90
    });
    return {
      missions: [{
        mission: 1,
        best: 100
      }, {
        mission: 2,
        best: 90
      }]
    };
  }, async () => {});
  assert.deepEqual(s.progress, {});
  assert.equal(s.remoteProgress[0].best, 100);
  assert.throws(() => C.mergeProgress(s, {
    45: 100
  }));
});
test('desktop storage restores saved account, separates users and removes credentials on logout', async () => {
  let dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cad22-'));
  let safe = {
    isEncryptionAvailable: () => true,
    getSelectedStorageBackend: () => 'kwallet',
    encryptString: s => Buffer.from(s).reverse(),
    decryptString: b => Buffer.from(b).reverse().toString()
  };
  let api = async (t, op) => ({
    id: t[0] === 'a' ? 1 : 2,
    name: 'User',
    role: 'student',
    sync: 2
  });
  try {
    let a = service(dir, safe, api),
      t = 'a'.repeat(64);
    await a.connect(t, true);
    await a.save(seed().state);
    let b = service(dir, safe, api);
    assert.equal((await b.restore()).id, 1);
    assert.equal((await b.read()).projects.length, 1);
    await b.disconnect();
    await b.connect('b'.repeat(64), false);
    assert.equal((await b.read()).projects.length, 0);
    await b.disconnect();
    assert.equal(await service(dir, safe, api).restore(), null);
    await a.connect(t, false);
    assert.equal((await a.read()).projects.length, 1);
  } finally {
    await fs.rm(dir, {
      recursive: true,
      force: true
    });
  }
});
test('insecure Electron storage refuses remembered token', async () => {
  let dir = await fs.mkdtemp(path.join(os.tmpdir(), 'cad22-'));
  try {
    let a = service(dir, {
      isEncryptionAvailable: () => true,
      getSelectedStorageBackend: () => 'basic_text'
    }, async () => ({
      id: 1,
      sync: 2
    }));
    await assert.rejects(a.connect('a'.repeat(64), true), /magazynu/);
    assert.equal(await a.restore(), null);
  } finally {
    await fs.rm(dir, {
      recursive: true,
      force: true
    });
  }
});
test('limit and type validation', () => {
  assert.throws(() => C.check({}));
  assert.throws(() => C.check({
    ...doc(1),
    x: 'a'.repeat(1000000)
  }));
  assert.equal(C.kind({
    format: 'cad-edu-3d',
    version: 1,
    objects: []
  }), '3d');
  assert.equal(C.kind({
    format: 'cad-electrical-1',
    components: []
  }), 'electrical');
});
