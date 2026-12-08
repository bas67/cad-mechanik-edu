(function() {
  'use strict';
  const $ = id => document.getElementById(id),
    api = window.cadDesktop?.update,
    dialog = $('updateDialog');
  if (!dialog) return;
  let info = null,
    busy = false,
    available = false;
  const status = t => {
    $('upStatus').textContent = t;
  };
  const channel = () => $('upChannel').value;

  function setting(k, v) {
    try {
      if (v === undefined) return localStorage.getItem('cad-update-' + k);
      localStorage.setItem('cad-update-' + k, v);
    } catch {}
  }
  $('upChannel').value = setting('channel') === 'beta' ? 'beta' : 'stable';
  $('upAuto').checked = setting('auto') === '1';

  function buttons() {
    const ok = !!info?.configured && !busy;
    $('upCheck').disabled = !ok;
    $('upDownload').disabled = !ok || !available;
    $('upChannel').disabled = busy;
    $('upList').disabled = !ok;
    $('upBackup').disabled = busy || !api;
  }
  async function run(fn) {
    if (busy) return;
    busy = true;
    buttons();
    try {
      await fn();
    } catch (e) {
      status(e.message || 'Operacja nie powiodła się.');
    } finally {
      busy = false;
      buttons();
    }
  }
  async function getInfo() {
    if (!api) {
      $('upDesktop').hidden = true;
      $('upInfo').textContent =
        'Wersja internetowa 2.3.0. Aktualizacje przez administratora serwera / PWA. Zamknij i ponownie otwórz wszystkie karty po wdrożeniu.';
      return;
    }
    info = await api('info');
    $('upInfo').textContent =
      `Wersja ${info.version} · ${info.target} · ${info.packaged?'instalacja':'tryb deweloperski'} · ${info.configured?'klucz wydawcy skonfigurowany':'brak klucza wydawcy: aktualizacje wyłączone'}`;
    buttons();
  }
  async function check() {
    available = false;
    $('upNotes').textContent = '';
    status('Sprawdzanie podpisanego manifestu…');
    const r = await api('check', channel());
    if (r.release) $('upNotes').textContent =
      `${r.release.version} · ${r.release.target} · ${(r.release.size/1048576).toFixed(1)} MiB\n${r.release.published}\n\n${r.release.notes}\n\nSHA-256: ${r.release.sha256}`;
    available = r.status === 'available';
    status({
      available: 'Nowe podpisane wydanie jest dostępne.',
      current: 'Masz aktualną wersję.',
      older: 'Kanał zawiera starszą wersję. Automatyczny downgrade zablokowany.',
      empty: 'Brak opublikowanego wydania dla tego kanału i platformy.'
    } [r.status] || 'Nieznany status.');
    return available;
  }

  function addButton(parent, label, fn) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.onclick = () => run(fn);
    parent.append(b);
  }
  async function list() {
    const rows = await api('list'),
      root = $('upPackages');
    root.replaceChildren();
    if (!rows.length) {
      root.textContent = 'Brak lokalnych zweryfikowanych pakietów.';
      return;
    }
    for (const p of rows) {
      const row = document.createElement('section'),
        t = document.createElement('p');
      t.textContent = p.invalid ? 'Uszkodzony pakiet — nie można uruchomić. ' + p.id.slice(0, 12) :
        `${p.version} · ${p.channel} · ${p.relation<0?'starsza wersja':p.relation===0?'bieżąca':'nowsza'} · zweryfikowany`;
      row.append(t);
      if (!p.invalid) addButton(row, 'Pokaż instalator', async () => {
        await api('reveal', p.id);
      });
      addButton(row, 'Usuń pakiet', async () => {
        if (confirm('Usunąć pobrany pakiet? Projekty nie zostaną usunięte.')) {
          await api('remove', p.id);
          await list();
        }
      });
      root.append(row);
    }
  }
  $('updateUI').onclick = () => {
    if (!dialog.open) dialog.showModal();
    run(getInfo);
  };
  $('upClose').onclick = () => dialog.close();
  $('upChannel').onchange = () => {
    setting('channel', channel());
    available = false;
    $('upNotes').textContent = '';
    status('Zmieniono kanał. Sprawdź aktualizacje.');
    buttons();
  };
  $('upAuto').onchange = () => setting('auto', $('upAuto').checked ? '1' : '0');
  $('upCheck').onclick = () => run(check);
  $('upDownload').onclick = () => run(async () => {
    status('Pobieranie i sprawdzanie SHA-256…');
    await api('download');
    status('Pakiet zweryfikowany i zapisany. Wykonaj kopię przed ręczną instalacją.');
    await list();
  });
  $('upList').onclick = () => run(list);
  $('upBackup').onclick = () => run(async () => {
    const keys = ['cad-mechanik-edu-v1', 'cad-mechanik-edu-electrical-v1', 'cad-mechanik-edu-3d-v1',
        'cad-edu-progress-v1', 'cad-edu-command-history', 'cad-edu-exam-practice-v1'
      ],
      local = {},
      workspace = {};
    for (const k of keys) {
      const v = localStorage.getItem(k);
      if (v !== null) local[k] = v;
    }
    for (const k of ['2d', '3d', 'electrical']) workspace[k] = window.cadSyncWorkspace.snapshot(k);
    const name = await api('backup', local, workspace);
    status(name ? 'Kopia zapisana: ' + name : 'Anulowano zapis kopii.');
  });
  if (api) {
    window.cadDesktop.onMenu(a => {
      if (a === 'updateUI') $('updateUI').click();
    });
    if ($('upAuto').checked) run(async () => {
      await getInfo();
      if (info?.configured && await check()) {
        $('updateUI').textContent = 'Aktualizacje • nowe wydanie';
      }
    });
  }
})();
