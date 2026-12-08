'use strict';
const fs = require('node:fs/promises'),
  path = require('node:path'),
  crypto = require('node:crypto');
const {
  createReadStream
} = require('node:fs');
const {
  compare,
  verify,
  channelOK,
  TARGETS,
  FEED_MAX
} = require('./update-core.cjs');
const BASE = 'https://cad.komputerowka.pl/';
async function hashFile(file) {
  const h = crypto.createHash('sha256');
  let size = 0;
  for await (const chunk of createReadStream(file)) {
    size += chunk.length;
    h.update(chunk);
  }
  return {
    size,
    sha256: h.digest('hex')
  };
}
async function boundedJSON(r) {
  if (!r.body) throw Error('Brak odpowiedzi serwera.');
  let n = 0,
    a = [];
  for await (const c of r.body) {
    n += c.length;
    if (n > FEED_MAX) throw Error('Manifest jest za duży.');
    a.push(Buffer.from(c));
  }
  return JSON.parse(Buffer.concat(a).toString('utf8'));
}

function service({
  dir,
  version,
  target,
  publicKey,
  request = fetch
}) {
  let offered = null,
    busy = false;
  const ready = () => fs.mkdir(dir, {
    recursive: true,
    mode: 0o700
  });

  function supported() {
    return Boolean(publicKey && Object.hasOwn(TARGETS, target));
  }

  function requireSupported() {
    if (!supported()) throw Error('Aktualizacje niedostępne: brak klucza wydawcy lub nieobsługiwana platforma.');
  }
  async function checked(id) {
    requireSupported();
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw Error('Nieprawidłowy identyfikator pakietu.');
    const folder = path.join(dir, id);
    if (!(await fs.lstat(folder)).isDirectory()) throw Error('Nieprawidłowy katalog.');
    const meta = path.join(folder, 'manifest.json');
    const ms = await fs.lstat(meta);
    if (!ms.isFile() || ms.size > FEED_MAX) throw Error('Nieprawidłowy manifest.');
    const p = verify(JSON.parse(await fs.readFile(meta, 'utf8')), publicKey);
    if (p.target !== target || p.sha256 !== id) throw Error('Nieprawidłowy pakiet platformy.');
    const file = path.join(folder, p.file);
    const s = await fs.lstat(file);
    if (!s.isFile() || s.size !== p.size) throw Error('Rozmiar pakietu jest niezgodny.');
    const hash = await hashFile(file);
    if (hash.size !== p.size || hash.sha256 !== p.sha256) throw Error('Suma SHA-256 jest niezgodna.');
    return {
      p,
      file
    };
  }
  async function list() {
    if (!supported()) return [];
    await ready();
    const out = [];
    for (const e of await fs.readdir(dir, {
        withFileTypes: true
      })) {
      if (!e.isDirectory() || !/^[a-f0-9]{64}$/.test(e.name)) continue;
      try {
        const {
          p
        } = await checked(e.name);
        out.push({
          ...p,
          id: e.name,
          relation: compare(p.version, version)
        });
      } catch {
        out.push({
          id: e.name,
          invalid: true
        });
      }
    }
    return out.sort((a, b) => a.invalid && b.invalid ? 0 : a.invalid ? 1 : b.invalid ? -1 : compare(b.version, a
      .version));
  }
  async function check(channel) {
    requireSupported();
    if (!channelOK(channel)) throw Error('Nieprawidłowy kanał.');
    if (busy) throw Error('Pobieranie w toku.');
    offered = null;
    const u = new URL('update-feed.php', BASE);
    u.searchParams.set('channel', channel);
    u.searchParams.set('target', target);
    const r = await request(u, {
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(15000)
    });
    if (r.status === 404) {
      await r.body?.cancel();
      return {
        status: 'empty'
      };
    }
    if (!r.ok) {
      await r.body?.cancel();
      throw Error('Serwer aktualizacji: HTTP ' + r.status);
    }
    const envelope = await boundedJSON(r);
    const p = verify(envelope, publicKey);
    if (p.channel !== channel || p.target !== target) throw Error('Manifest innego kanału lub platformy.');
    const relation = compare(p.version, version);
    if (relation > 0) offered = {
      p,
      envelope
    };
    return {
      status: relation > 0 ? 'available' : relation === 0 ? 'current' : 'older',
      release: p
    };
  }
  async function download() {
    requireSupported();
    if (busy || !offered) throw Error('Najpierw sprawdź dostępność aktualizacji.');
    busy = true;
    const {
      p,
      envelope
    } = offered;
    let tmp = null;
    try {
      await ready();
      try {
        const cached = await checked(p.sha256);
        if (cached.p.file !== p.file || cached.p.version !== p.version) throw Error(
          'Istnieje pakiet o tej samej sumie, lecz innych metadanych.');
        return p.sha256;
      } catch (e) {
        if (e.code !== 'ENOENT') throw e;
      }
      const existing = (await fs.readdir(dir, {
        withFileTypes: true
      })).filter(e => e.isDirectory() && /^[a-f0-9]{64}$/.test(e.name));
      if (existing.length >= 6) throw Error('Limit 6 pakietów. Usuń niepotrzebny pakiet z centrum.');
      tmp = await fs.mkdtemp(path.join(dir, '.partial-'));
      const file = path.join(tmp, p.file);
      const r = await request(new URL('releases/' + p.file, BASE), {
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(15 * 60 * 1000)
      });
      if (!r.ok || !r.body) {
        await r.body?.cancel();
        throw Error('Nie można pobrać pakietu: HTTP ' + r.status);
      }
      let handle = await fs.open(file, 'wx', 0o600);
      let n = 0,
        h = crypto.createHash('sha256');
      try {
        for await (const c of r.body) {
          n += c.length;
          if (n > p.size) throw Error('Przekroczony podpisany rozmiar.');
          h.update(c);
          let b = Buffer.from(c),
            off = 0;
          while (off < b.length) {
            let w = await handle.write(b, off, b.length - off);
            if (!w.bytesWritten) throw Error('Błąd zapisu pakietu.');
            off += w.bytesWritten;
          }
        }
        await handle.sync();
      } finally {
        await handle.close();
      }
      if (n !== p.size || h.digest('hex') !== p.sha256) throw Error('Pakiet uszkodzony lub zmodyfikowany (SHA-256).');
      await fs.writeFile(path.join(tmp, 'manifest.json'), JSON.stringify(envelope), {
        flag: 'wx',
        mode: 0o600
      });
      await fs.rename(tmp, path.join(dir, p.sha256));
      tmp = null;
      return p.sha256;
    } finally {
      try {
        if (tmp) await fs.rm(tmp, {
          recursive: true,
          force: true
        });
      } finally {
        busy = false;
      }
    }
  }
  async function remove(id) {
    if (busy) throw Error('Pobieranie w toku.');
    requireSupported();
    if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) throw Error('Nieprawidłowy identyfikator.');
    const folder = path.join(dir, id);
    const st = await fs.lstat(folder);
    if (!st.isDirectory()) throw Error('Nieprawidłowy katalog.');
    await fs.rm(folder, {
      recursive: true
    });
  }
  return {
    info: () => ({
      version,
      target,
      configured: supported(),
      busy,
      base: BASE
    }),
    check,
    download,
    list,
    checked,
    remove
  };
}
module.exports = {
  service,
  hashFile,
  boundedJSON
};
