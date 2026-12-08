'use strict';
const fs = require('node:fs/promises'),
  path = require('node:path');
const {
  randomUUID
} = require('node:crypto');
const CORE = require('../web/sync-core.js');
const ENDPOINT = 'https://cad.komputerowka.pl/cloud.php';
async function request(token, op, data, query = {}) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw Error('Wymagany token.');
  if (!['identity', 'list', 'get', 'sync-save', 'progress'].includes(op)) throw Error('Nieznana operacja.');
  const u = new URL(ENDPOINT);
  u.searchParams.set('api', op);
  if (op === 'get') {
    if (!Number.isInteger(query.id) || query.id < 1) throw Error('Nieprawidłowy projekt.');
    u.searchParams.set('id', query.id);
  }
  const r = await fetch(u, {
    method: data === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: 'Bearer ' + token,
      ...(data === undefined ? {} : {
        'Content-Type': 'application/json'
      })
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    redirect: 'error',
    signal: AbortSignal.timeout(12000)
  });
  const d = await r.json();
  if (!r.ok) {
    let e = Error(typeof d.error === 'string' ? d.error : 'Błąd serwera');
    e.status = r.status;
    throw e;
  }
  return d;
}
async function atomic(file, data) {
  const tmp = file + '.' + randomUUID() + '.tmp';
  try {
    await fs.writeFile(tmp, data, {
      mode: 0o600,
      flag: 'wx'
    });
    await fs.rename(tmp, file);
  } finally {
    await fs.rm(tmp, {
      force: true
    });
  }
}

function service(dir, safeStorage, api = request) {
  let identity = null,
    token = null;
  const auth = path.join(dir, 'auth.enc');
  const stateFile = () => path.join(dir, 'account-' + identity.id + '.json');
  const ready = () => fs.mkdir(dir, {
    recursive: true,
    mode: 0o700
  });

  function secure() {
    return safeStorage.isEncryptionAvailable() && safeStorage.getSelectedStorageBackend?.() !== 'basic_text';
  }
  async function read() {
    if (!identity) throw Error('Najpierw połącz konto.');
    try {
      return CORE.limit(JSON.parse(await fs.readFile(stateFile(), 'utf8')));
    } catch (e) {
      if (e.code === 'ENOENT') return CORE.empty();
      throw e;
    }
  }
  async function restore() {
    await ready();
    if (!secure()) return null;
    try {
      let v = JSON.parse(safeStorage.decryptString(await fs.readFile(auth)));
      if (!Number.isInteger(v.identity?.id) || v.identity.id < 1 || !/^[a-f0-9]{64}$/.test(v.token)) throw Error(
        'Uszkodzona autoryzacja.');
      identity = v.identity;
      token = v.token;
      return identity;
    } catch (e) {
      if (e.code === 'ENOENT') return null;
      throw e;
    }
  }
  async function connect(value, remember) {
    let i = await api(value, 'identity');
    if (i.sync !== 2 || !Number.isInteger(i.id) || i.id < 1) throw Error('Serwer nie obsługuje synchronizacji 2.2.');
    await ready();
    if (remember) {
      if (!secure()) throw Error('Brak bezpiecznego magazynu systemowego. Odznacz zapamiętywanie tokenu.');
      await atomic(auth, safeStorage.encryptString(JSON.stringify({
        identity: i,
        token: value
      })));
    } else await fs.rm(auth, {
      force: true
    });
    identity = i;
    token = value;
    return i;
  }
  async function disconnect() {
    await fs.rm(auth, {
      force: true
    });
    identity = null;
    token = null;
  }
  async function save(s) {
    if (!identity) throw Error('Brak konta.');
    await ready();
    await atomic(stateFile(), JSON.stringify(CORE.limit(s)));
  }
  async function call(op, data, query) {
    if (!token) throw Error('Brak tokenu.');
    try {
      return {
        ok: true,
        data: await api(token, op, data, query)
      };
    } catch (e) {
      return {
        ok: false,
        status: e.status || 0,
        error: e.message
      };
    }
  }
  return {
    restore,
    connect,
    disconnect,
    read,
    save,
    call,
    identity: () => identity,
    secure
  };
}
module.exports = {
  service,
  request,
  atomic
};
