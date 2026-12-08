'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const MAX = 8_000_000;
const FORMATS = Object.freeze({
  syncarchive: {
    name: 'Kopia kolejki CAD Sync',
    ext: 'json',
    defaultName: 'cad-sync-local-backup.json'
  },
  progress: {
    name: 'Wyniki Akademii CAD',
    ext: 'json',
    defaultName: 'postepy.cad-edu.json'
  },
  model3d: {
    name: 'Scena CAD 3D',
    ext: 'json',
    defaultName: 'model.cad3d.json'
  },
  stl: {
    name: 'Siatka STL',
    ext: 'stl',
    defaultName: 'model.stl'
  },
  obj: {
    name: 'Siatka OBJ',
    ext: 'obj',
    defaultName: 'model.obj'
  },
  report: {
    name: 'Raport importu DXF',
    ext: 'txt',
    defaultName: 'raport-dxf.txt'
  },
  electrical: {
    name: 'Schemat elektryczny EDU',
    ext: 'json',
    defaultName: 'schemat.electrical.json'
  },
  mission: {
    name: 'Misja nauczyciela CAD',
    ext: 'json',
    defaultName: 'misja.cad-mission.json'
  },
  project: {
    name: 'Projekt CAD Mechanik EDU',
    ext: 'json',
    defaultName: 'projekt.cad-edu.json'
  },
  sheet: {
    name: 'Arkusz dokumentacji SVG',
    ext: 'svg',
    defaultName: 'arkusz.svg'
  },
  svg: {
    name: 'Rysunek SVG',
    ext: 'svg',
    defaultName: 'rysunek.svg'
  },
  dxf: {
    name: 'Rysunek DXF',
    ext: 'dxf',
    defaultName: 'rysunek.dxf'
  }
});

function payload(kind, data) {
  if (!Object.hasOwn(FORMATS, kind) || typeof data !== 'string' || Buffer.byteLength(data, 'utf8') > (kind ===
      'syncarchive' ? 21000000 : MAX)) throw Error('Nieprawidłowy format lub przekroczono limit rozmiaru pliku.');
  if (kind === 'syncarchive') {
    const d = JSON.parse(data);
    if (d?.format !== 'cad-sync-local-1' || !Number.isInteger(d.account) || !Array.isArray(d.state?.projects))
    throw Error('Nieprawidłowa kopia kolejki.');
  }
  if (kind === 'progress') {
    const d = JSON.parse(data);
    if (d?.format !== 'cad-edu-progress' || d.version !== 1 || !d.missions || typeof d.missions !== 'object')
    throw Error('Nieprawidłowy plik wyników.');
  }
  if (kind === 'model3d') require('../web/model3d.js').scene(JSON.parse(data));
  if (kind === 'electrical') require('../web/electrical.js').validate(JSON.parse(data));
  if (kind === 'mission') require('../web/missions.js').parse(data);
  if (kind === 'project') {
    const d = JSON.parse(data);
    if (!d || ![1, 2, 3, 4].includes(d.version) || !Array.isArray(d.entities) || !Array.isArray(d.layers)) throw Error(
      'Nieprawidłowy projekt CAD.');
  }
  return FORMATS[kind];
}

function extension(file, ext) {
  return path.extname(file).toLowerCase() === '.' + ext ? file : file + '.' + ext;
}
async function readProject(file) {
  const handle = await fs.open(file, 'r');
  try {
    const st = await handle.stat();
    if (!st.isFile() || st.size > MAX) throw Error('Plik projektu jest za duży lub niedostępny.');
    const buf = Buffer.alloc(st.size + 1);
    let offset = 0;
    while (offset < buf.length) {
      const {
        bytesRead
      } = await handle.read(buf, offset, buf.length - offset, null);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset > st.size) throw Error('Plik zmienił się podczas odczytu.');
    return buf.subarray(0, offset).toString('utf8');
  } finally {
    await handle.close();
  }
}
module.exports = {
  MAX,
  FORMATS,
  payload,
  extension,
  readProject
};
