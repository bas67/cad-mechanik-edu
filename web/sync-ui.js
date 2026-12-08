(function() {
  'use strict';
  const $ = id => document.getElementById(id),
    C = globalThis.CadSync,
    W = window.cadSyncWorkspace,
    D = window.cadDesktop;
  let user = null,
    state = C.empty(),
    remote = [],
    chosen = '',
    busy = false,
    token = '',
    online = false,
    last = 'Nie połączono',
    dbPromise, releaseLock = null;
  const uuid = () => crypto.randomUUID();

  function db() {
    if (!dbPromise) dbPromise = new Promise((res, rej) => {
      let r = indexedDB.open('cad-sync-2', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('accounts');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbPromise;
  }
  async function idb(mode, value) {
    let b = await db();
    return new Promise((res, rej) => {
      let tx = b.transaction('accounts', mode),
        store = tx.objectStore('accounts'),
        r = mode === 'readonly' ? store.get(String(user.id)) : store.put(value, String(user.id));
      tx.oncomplete = () => res(r.result);
      tx.onerror = () => rej(tx.error);
      tx.onabort = () => rej(tx.error || Error('Zapis lokalny przerwany.'));
    });
  }
  async function lockAccount(id) {
    if (!navigator.locks) throw Error(
      'Ta przeglądarka nie obsługuje blokad Web Locks. Użyj nowszej przeglądarki lub Electron.');
    await new Promise((resolve, reject) => {
      navigator.locks.request('cad-sync-account-' + id, {
        ifAvailable: true
      }, lock => {
        if (!lock) {
          reject(Error('To konto jest otwarte w innej karcie.'));
          return;
        }
        return new Promise(done => {
          releaseLock = done;
          resolve();
        });
      }).catch(reject);
    });
  }
  async function browserApi(t, op, data, q = {}) {
    if (location.protocol !== 'https:') throw Error('CAD Cloud Web wymaga HTTPS.');
    let u = new URL('cloud.php', location.href);
    u.searchParams.set('api', op);
    if (op === 'get') u.searchParams.set('id', q.id);
    let r = await fetch(u, {
      method: data === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Bearer ' + t,
        ...(data === undefined ? {} : {
          'Content-Type': 'application/json'
        })
      },
      body: data === undefined ? undefined : JSON.stringify(data),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    });
    let j = await r.json();
    if (!r.ok) {
      let e = Error(j.error || 'Błąd serwera');
      e.status = r.status;
      throw e;
    }
    return j;
  }
  async function api(op, data, q) {
    if (D?.sync) {
      let r = await D.sync('api', op, data, q);
      if (!r.ok) {
        let e = Error(r.error);
        e.status = r.status;
        throw e;
      }
      return r.data;
    }
    return browserApi(token, op, data, q);
  }
  async function persist(s) {
    C.limit(s);
    if (D?.sync) await D.sync('save', s);
    else await idb('readwrite', s);
  }
  async function read() {
    return (D?.sync ? await D.sync('read') : await idb('readonly')) || C.empty();
  }

  function pick() {
    return state.projects.find(p => p.key === chosen);
  }

  function option(v, t) {
    let o = document.createElement('option');
    o.value = v;
    o.textContent = t;
    return o;
  }

  function render() {
    let q = state.projects.reduce((n, p) => n + p.jobs.length, 0),
      b = state.projects.filter(p => p.blocked).length;
    let status = !user ? 'Rozłączono' : online ? 'Online' : 'Offline / połączenie niepotwierdzone';
    $('syncBadge').textContent = `Cloud: ${status}${user?' · '+user.name+(q?' · '+q+' oczekuje':''):''}`;
    $('syncWho').textContent = user ? `${user.name} (${user.role}) · ${status}` :
      'Połącz konto tokenem z portalu CAD Cloud.';
    $('syncStatus').textContent = last;
    $('syncCounts').textContent =
      `Lokalne projekty: ${state.projects.length} · kolejka: ${q} · zablokowane: ${b} · wyniki do wysłania: ${Object.keys(state.progress).length}`;
    let sel = $('syncLocal');
    sel.replaceChildren(option('', '— wybierz projekt lokalny —'), ...state.projects.map(p => option(p.key,
      `${p.title} · ${p.kind} · ${p.id?'v'+p.revision:'lokalny'}${p.blocked?' · KONFLIKT/BLOKADA':p.jobs.length?' · oczekuje':''}`
      )));
    if (!state.projects.some(p => p.key === chosen)) chosen = '';
    sel.value = chosen;
    let rs = $('syncRemote'),
      rv = rs.value;
    rs.replaceChildren(option('', '— wybierz projekt serwerowy —'), ...remote.map(p => option(String(p.id),
      `${p.title} · ${p.kind} · v${p.revision}`)));
    if (remote.some(p => String(p.id) === rv)) rs.value = rv;
    let p = pick(),
      r = p && remote.find(x => Number(x.id) === p.id);
    $('syncCompare').textContent = p ?
      `Lokalna podstawa: ${p.revision||'nowy'} · serwer (ostatnia lista): ${r?r.revision:'brak danych'} · zapisy: ${p.jobs.length}${p.blocked?' · '+p.blocked.message:''}` :
      'Wybierz projekt, aby porównać wersje.';
    $('syncProgressInfo').textContent = state.remoteProgress.length ? 'Ostatnio pobrane wyniki serwera: ' + state
      .remoteProgress.map(x => 'M' + x.mission + ': ' + x.best + '%').join(' · ') : 'Brak pobranych wyników serwera.';
    for (let id of ['syncNew', 'syncSave', 'syncOpen', 'syncBackup', 'syncFork', 'syncRetry', 'syncList', 'syncPull',
        'syncNow', 'syncProgress', 'syncProgressPull', 'syncDisconnect', 'syncConnect', 'syncArchive', 'syncRemove'
      ]) $(id).disabled = busy || (!user && !['syncConnect'].includes(id));
    $('syncSave').disabled ||= !p;
    $('syncOpen').disabled ||= !p;
    $('syncBackup').disabled ||= !p;
    $('syncRemove').disabled ||= !p || !!p.jobs.length;
    $('syncFork').disabled ||= !p?.blocked;
    $('syncRetry').disabled ||= !p?.blocked;
    $('syncProgress').disabled ||= user?.role !== 'student';
    $('syncProgressPull').disabled ||= user?.role !== 'student';
    $('syncConnect').disabled = busy || !!user;
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    render();
    try {
      await fn();
    } catch (e) {
      last = e.message || String(e);
      if (!e.status || e.status === 401 || e.status >= 500) online = false;
    } finally {
      busy = false;
      render();
    }
  }
  async function refresh() {
    let r = await api('list');
    if (!Array.isArray(r.projects)) throw Error('Nieprawidłowa lista serwera.');
    remote = r.projects.map(p => ({
      ...p,
      id: Number(p.id),
      revision: Number(p.revision)
    }));
    online = true;
  }
  async function sync() {
    let sent = await C.flush(state, api, persist);
    await refresh();
    last = `Połączono. Zapisano ${sent} wersji. Zablokowane projekty wymagają decyzji.`;
  }
  async function stage(s) {
    await persist(s);
    state = s;
  }
  $('syncUI').onclick = () => {
    $('syncDialog').showModal();
    render();
  };
  $('syncClose').onclick = () => $('syncDialog').close();
  $('syncPortal').onclick = () => D?.openCloud ? D.openCloud() : window.open('cloud.php', '_blank',
    'noopener,noreferrer');
  $('syncLocal').onchange = () => {
    chosen = $('syncLocal').value;
    render();
  };
  async function connectWith(t, remember) {
    let u = D?.sync ? await D.sync('connect', t, remember) : await browserApi(t, 'identity');
    if (u.sync !== 2 || !Number.isInteger(u.id) || u.id < 1) throw Error('Serwer nie obsługuje wersji 2.2.');
    if (!D?.sync) {
      await lockAccount(u.id);
      token = t;
    }
    user = u;
    state = await read();
    chosen = '';
    online = true;
    await sync();
  }
  $('syncConnect').onclick = () => run(async () => {
    let t = $('syncToken').value.trim();
    $('syncToken').value = '';
    if (!/^[a-f0-9]{64}$/.test(t)) throw Error('Wklej 64-znakowy token z CAD Cloud.');
    await connectWith(t, $('syncRemember').checked);
  });
  // 2.10.0: web editor on the portal's own server – connect automatically with the logged-in portal account.
  async function sessionConnect() {
    if (D?.sync || user || !/^https?:$/.test(location.protocol)) return false;
    let r;
    try {
      r = await fetch(new URL('cloud.php?api=session-token', location.href), {
        method: 'POST',
        headers: {
          'X-CAD-Session': '1'
        },
        credentials: 'same-origin',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(8000)
      });
    } catch {
      return false;
    }
    if (!r.ok) return false;
    let j = await r.json().catch(() => null);
    if (!/^[a-f0-9]{64}$/.test(j?.token || '')) return false;
    await connectWith(j.token, false);
    last = 'Połączono automatycznie kontem zalogowanym w portalu.';
    return true;
  }
  $('syncDisconnect').onclick = () => run(async () => {
    if (!confirm('Rozłączyć konto? Kolejka i kopie pozostaną lokalnie na tym urządzeniu.')) return;
    if (D?.sync) await D.sync('disconnect');
    if (releaseLock) {
      releaseLock();
      releaseLock = null;
    }
    token = '';
    user = null;
    state = C.empty();
    remote = [];
    chosen = '';
    online = false;
    last = 'Rozłączono. Dane lokalne zachowano.';
  });
  $('syncNew').onclick = () => run(async () => {
    let r = C.checkpoint(state, {
      title: $('syncTitle').value,
      project: W.snapshot($('syncKind').value)
    }, uuid);
    await stage(r.state);
    chosen = r.key;
    last = 'Zapisano lokalnie. Oczekuje na automatyczną wysyłkę.';
  });
  $('syncSave').onclick = () => run(async () => {
    let p = pick();
    if (!p || !confirm('Zapisać aktualną zawartość edytora ' + p.kind + ' jako kolejną wersję „' + p.title +
        '”?')) return;
    let r = C.checkpoint(state, {
      key: p.key,
      title: p.title,
      project: W.snapshot(p.kind)
    }, uuid);
    await stage(r.state);
    last = 'Punkt zapisu zachowany lokalnie.';
  });
  $('syncOpen').onclick = () => run(async () => {
    let p = pick();
    if (!p || !confirm('Zastąpić bieżącą zawartość edytora ' + p.kind +
        '? Najpierw zapisz niezachowane zmiany w osobnym pliku.')) return;
    $('syncDialog').close();
    W.open(p.kind, p.latest);
    last = 'Otwarto lokalną kopię. Zapis kolejnej wersji wykonaj w centrum synchronizacji.';
  });
  $('syncBackup').onclick = () => run(async () => {
    let p = pick();
    if (!p) return;
    let n = Number($('syncBackupIndex').value),
      d = n === 0 ? p.latest : p.backups[n - 1];
    if (!d) throw Error('Brak wybranej kopii.');
    await W.backup(p.kind, d);
  });
  $('syncFork').onclick = () => run(async () => {
    if (!confirm('Utworzyć nowy projekt z lokalnej wersji? Oryginał na serwerze pozostanie bez zmian.')) return;
    await stage(C.fork(state, chosen, uuid));
    last = 'Kopia lokalna oczekuje na wysłanie jako nowy projekt.';
  });
  $('syncRetry').onclick = () => run(async () => {
    let n = JSON.parse(JSON.stringify(state)),
      p = n.projects.find(x => x.key === chosen);
    if (!p) return;
    p.blocked = null;
    await stage(n);
    await sync();
  });
  $('syncList').onclick = () => run(async () => {
    await refresh();
    last = 'Pobrano listę serwera.';
  });
  $('syncPull').onclick = () => run(async () => {
    let r = remote.find(x => String(x.id) === $('syncRemote').value);
    if (!r) throw Error('Wybierz projekt serwerowy.');
    let data = await api('get', undefined, {
      id: r.id
    });
    let n = C.importRemote(state, r, data, uuid);
    await stage(n.state);
    chosen = n.key;
    online = true;
    last = 'Pobrano kopię do biblioteki lokalnej. Otwórz ją osobnym przyciskiem.';
  });
  $('syncNow').onclick = () => run(sync);
  $('syncProgress').onclick = () => run(async () => {
    if (!confirm('Przesłać lokalne wyniki Akademii do konta ' + user.name +
        '? Na wspólnym komputerze upewnij się, że są to Twoje wyniki.')) return;
    let n = JSON.parse(JSON.stringify(state)),
      m = {};
    for (let [id, v] of Object.entries(W.progress())) m[id] = v.best;
    C.mergeProgress(n, m);
    await stage(n);
    last = 'Wyniki dodano do kolejki. Serwer zachowuje najwyższy wynik.';
  });
  $('syncProgressPull').onclick = () => run(async () => {
    let r = await api('progress');
    if (!Array.isArray(r.missions)) throw Error('Nieprawidłowa odpowiedź wyników.');
    await stage({
      ...state,
      remoteProgress: r.missions
    });
    online = true;
    last = 'Pobrano najlepsze wyniki konta. Lokalne próby pozostają bez zmian.';
  });
  $('syncArchive').onclick = () => run(async () => {
    let raw = JSON.stringify({
      format: 'cad-sync-local-1',
      account: user.id,
      state
    });
    if (D?.sync) {
      await D.saveFile('syncarchive', raw);
      return;
    }
    let blob = new Blob([raw], {
        type: 'application/json'
      }),
      u = URL.createObjectURL(blob),
      a = document.createElement('a');
    a.href = u;
    a.download = 'cad-sync-local-backup.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  });
  $('syncRemove').onclick = () => run(async () => {
    let p = pick();
    if (!p || p.jobs.length || !confirm(
        'Usunąć lokalną kopię wraz z jej historią? Projekt na serwerze pozostanie.')) return;
    await stage({
      ...state,
      projects: state.projects.filter(x => x.key !== chosen)
    });
    chosen = '';
    last = 'Usunięto kopię lokalną.';
  });
  // Automatic delivery of explicitly saved checkpoints; no silent publishing of anonymous edits.
  window.addEventListener('online', () => {
    if (user && !busy) run(sync);
  });
  window.addEventListener('offline', () => {
    online = false;
    render();
  });
  setInterval(() => {
    if (user && !busy) run(sync);
  }, 30000);
  (async () => {
    try {
      if (D?.sync) {
        $('syncRemember').disabled = !(await D.sync('secure'));
        if ($('syncRemember').disabled) $('syncRemember').checked = false;
        let u = await D.sync('identity');
        if (u) {
          user = u;
          state = await read();
          last = 'Odczytano lokalną kolejkę.';
          run(sync);
        }
      } else {
        $('syncRememberWrap').hidden = true;
        $('syncBrowserNote').hidden = false;
        busy = true;
        try {
          await sessionConnect();
        } catch (e) {
          last = e.message;
        } finally {
          busy = false;
        }
      }
    } catch (e) {
      last = e.message;
    }
    render();
  })();
})();
