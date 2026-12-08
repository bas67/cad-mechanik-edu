'use strict';
// Manual recovery only; never writes into an active application profile.
const fs = require('node:fs/promises'),
  path = require('node:path');
const CORE = require('../web/sync-core.js');
async function main() {
  const [input, out, ...rest] = process.argv.slice(2);
  if (!input || !out || rest.length) throw Error('Użycie: node tools/extract-backup.cjs KOPIA.json NOWY_KATALOG');
  const stat = await fs.stat(input);
  if (stat.size > 150000000) throw Error('Za duża kopia.');
  const b = JSON.parse(await fs.readFile(input, 'utf8'));
  if (b.format !== 'cad-edu-update-backup' || b.version !== 1) throw Error('Nieobsługiwany format.');
  const files = {};
  for (const [k, name] of Object.entries({
      '2d': 'rysunek.cad.json',
      '3d': 'model.cad3d.json',
      electrical: 'schemat.cad-elec.json'
    })) {
    if (CORE.kind(b.projects[k]) !== k) throw Error('Nieprawidłowy projekt.');
    files[name] = b.projects[k];
  }
  if (b.storage?.['cad-edu-progress-v1']) files['postepy.cad-edu.json'] = {
    format: 'cad-edu-progress',
    version: 1,
    missions: JSON.parse(b.storage['cad-edu-progress-v1'])
  };
  for (const [k, v] of Object.entries(b.queues || {})) {
    if (!/^account-[1-9]\d*\.json$/.test(k)) throw Error('Nieprawidłowa nazwa kolejki.');
    files[k] = CORE.limit(v);
  }
  await fs.mkdir(out, {
    mode: 0o700
  });
  for (const [name, data] of Object.entries(files)) await fs.writeFile(path.join(out, name), JSON.stringify(data,
    null, 2), {
    flag: 'wx',
    mode: 0o600
  });
  console.log(
    'Kopie wyodrębniono. Otwórz projekty w odpowiednich modułach CAD. Kolejki odtwarzaj tylko po zamknięciu aplikacji, dla odpowiedniego konta, po zabezpieczeniu obecnych danych.'
    );
}
main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
