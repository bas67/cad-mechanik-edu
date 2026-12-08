'use strict';
const fs = require('node:fs/promises'),
  path = require('node:path');
const CORE = require('../web/sync-core.js');
const KEYS = ['cad-mechanik-edu-v1', 'cad-mechanik-edu-electrical-v1', 'cad-mechanik-edu-3d-v1', 'cad-edu-progress-v1',
  'cad-edu-command-history', 'cad-edu-exam-practice-v1'
];
async function backup(dir, local, workspace) {
  if (!local || typeof local !== 'object' || !workspace || typeof workspace !== 'object') throw Error(
    'Brak danych edytora.');
  const storage = {};
  for (const k of KEYS) {
    if (typeof local[k] === 'string') {
      if (Buffer.byteLength(local[k]) > 8 * 1024 * 1024) throw Error('Za duże dane lokalne.');
      JSON.parse(local[k]);
      storage[k] = local[k];
    }
  }
  const projects = {};
  for (const k of ['2d', '3d', 'electrical']) {
    if (CORE.kind(workspace[k]) !== k) throw Error('Nieprawidłowy projekt kopii.');
    if (Buffer.byteLength(JSON.stringify(workspace[k])) > 8 * 1024 * 1024) throw Error('Projekt jest za duży.');
    projects[k] = workspace[k];
  }
  const queues = {};
  let total = 0;
  let items = [];
  try {
    items = await fs.readdir(dir, {
      withFileTypes: true
    });
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  for (const item of items) {
    if (!item.isFile() || !/^account-[1-9]\d*\.json$/.test(item.name)) continue;
    const file = path.join(dir, item.name),
      s = await fs.stat(file);
    total += s.size;
    if (s.size > 20000000 || total > 100000000) throw Error(
      'Kolejki są za duże na jedną kopię. Skopiuj katalog cloud-sync po zamknięciu aplikacji, z pominięciem auth.enc.'
      );
    queues[item.name] = CORE.limit(JSON.parse(await fs.readFile(file, 'utf8')));
  }
  return {
    format: 'cad-edu-update-backup',
    version: 1,
    created: new Date().toISOString(),
    storage,
    projects,
    queues
  };
}
module.exports = {
  backup,
  KEYS
};
