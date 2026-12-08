(function(root) {
  'use strict';
  const copy = x => JSON.parse(JSON.stringify(x));
  const bytes = x => new TextEncoder().encode(JSON.stringify(x)).length;

  function empty() {
    return {
      version: 1,
      projects: [],
      progress: {},
      remoteProgress: []
    };
  }

  function kind(d) {
    if (d?.format === 'cad-edu-3d' && d.version === 1 && Array.isArray(d.objects)) return '3d';
    if (d?.format === 'cad-electrical-1' && Array.isArray(d.components)) return 'electrical';
    if ([1, 2, 3, 4].includes(d?.version) && Array.isArray(d.entities) && Array.isArray(d.layers)) return '2d';
    throw Error('Nieobsługiwany projekt.');
  }

  function check(d) {
    let k = kind(d);
    if (bytes(d) > 1000000) throw Error('Projekt przekracza 1 MB.');
    return k;
  }

  function limit(s) {
    if (s.projects.length > 100 || s.projects.reduce((n, p) => n + p.jobs.length, 0) > 100 || bytes(s) > 20000000)
      throw Error('Limit lokalnej kolejki (100 projektów/operacji, 20 MB). Wyeksportuj dane i zwolnij miejsce.');
    return s;
  }

  function checkpoint(s, {
    key,
    title,
    project
  }, uuid) {
    let next = copy(s),
      k = check(project);
    if (typeof title !== 'string' || !title.trim() || new TextEncoder().encode(title.trim()).length > 160)
    throw Error('Nazwa projektu: 1–160 bajtów.');
    let p = next.projects.find(x => x.key === key);
    if (!p) {
      p = {
        key: uuid(),
        title: title.trim(),
        kind: k,
        id: null,
        revision: 0,
        latest: null,
        jobs: [],
        backups: [],
        blocked: null
      };
      next.projects.push(p);
    }
    if (p.kind !== k) throw Error('Niezgodny typ projektu.');
    if (p.latest && JSON.stringify(p.latest) === JSON.stringify(project)) return {
      state: next,
      key: p.key
    };
    if (p.latest) {
      p.backups.unshift(p.latest);
      p.backups = p.backups.slice(0, 3);
    }
    p.latest = copy(project);
    let tail = p.jobs.at(-1);
    if (tail && !tail.request) {
      tail.project = copy(project);
    } else p.jobs.push({
      key: uuid(),
      project: copy(project),
      request: null
    });
    return {
      state: limit(next),
      key: p.key
    };
  }

  function importRemote(s, meta, data, uuid) {
    let next = copy(s);
    if (!Number.isInteger(meta.id) || !Number.isInteger(data.revision) || data.revision < 1 || check(data.project) !==
      meta.kind) throw Error('Nieprawidłowa odpowiedź serwera.');
    let p = next.projects.find(x => x.id === meta.id);
    if (p?.jobs.length) throw Error(
    'Projekt ma lokalne zmiany. Najpierw rozwiąż konflikt lub zsynchronizuj kolejkę.');
    if (!p) {
      p = {
        key: uuid(),
        title: meta.title,
        kind: meta.kind,
        id: meta.id,
        revision: data.revision,
        latest: null,
        jobs: [],
        backups: [],
        blocked: null
      };
      next.projects.push(p);
    }
    if (p.latest) {
      p.backups.unshift(p.latest);
      p.backups = p.backups.slice(0, 3);
    }
    p.latest = copy(data.project);
    p.revision = data.revision;
    p.title = meta.title;
    p.blocked = null;
    return {
      state: limit(next),
      key: p.key
    };
  }

  function prepare(s, key) {
    let p = s.projects.find(x => x.key === key),
      j = p?.jobs[0];
    if (!j || p.blocked) return null;
    if (!j.request) {
      j.request = {
        request_id: j.key,
        title: p.title,
        project: copy(j.project)
      };
      if (p.id !== null) {
        j.request.id = p.id;
        j.request.expected_revision = p.revision;
      }
    }
    return j.request;
  }

  function ack(s, key, response) {
    let p = s.projects.find(x => x.key === key),
      j = p?.jobs[0];
    if (!j?.request || !Number.isInteger(response.id) || response.id < 1 || response.revision !== p.revision + 1 || (p
        .id !== null && p.id !== response.id)) throw Error('Nieprawidłowe potwierdzenie serwera.');
    p.id = response.id;
    p.revision = response.revision;
    p.jobs.shift();
    p.blocked = null;
  }

  function fork(s, key, uuid) {
    let n = copy(s),
      p = n.projects.find(x => x.key === key);
    if (!p?.blocked) throw Error('Brak zablokowanego projektu.');
    p.id = null;
    p.revision = 0;
    p.title = (p.title.slice(0, 45) + ' – kopia lokalna');
    while (new TextEncoder().encode(p.title).length > 160) p.title = p.title.slice(0, -1);
    p.jobs = [{
      key: uuid(),
      project: copy(p.latest),
      request: null
    }];
    p.blocked = null;
    return limit(n);
  }

  function mergeProgress(s, missions) {
    for (let [m, v] of Object.entries(missions)) {
      if (!/^(?:[1-9]|[1-3][0-9]|4[0-4])$/.test(m) || !Number.isInteger(v) || v < 0 || v > 100) throw Error(
        'Nieprawidłowy wynik.');
      s.progress[m] = Math.max(s.progress[m] ?? 0, v);
    }
    return s;
  }
  async function flush(s, api, persist) {
    let sent = 0;
    for (let p of s.projects) {
      while (p.jobs.length && !p.blocked) {
        let req = prepare(s, p.key);
        await persist(s);
        let r;
        try {
          r = await api('sync-save', req);
        } catch (e) {
          if ([400, 403, 404, 409, 413, 415].includes(e.status)) {
            p.blocked = {
              status: e.status,
              message: e.message
            };
            await persist(s);
            break;
          }
          throw e;
        }
        ack(s, p.key, r);
        await persist(s);
        sent++;
      }
    }
    if (Object.keys(s.progress).length) {
      let r = await api('progress', {
        missions: s.progress
      });
      if (!Array.isArray(r.missions)) throw Error('Nieprawidłowa odpowiedź wyników.');
      s.remoteProgress = r.missions;
      s.progress = {};
      await persist(s);
    }
    return sent;
  }
  const api = {
    empty,
    kind,
    check,
    limit,
    checkpoint,
    importRemote,
    prepare,
    ack,
    fork,
    mergeProgress,
    flush
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadSync = api;
})(globalThis);
