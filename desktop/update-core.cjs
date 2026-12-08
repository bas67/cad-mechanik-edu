'use strict';
const crypto = require('node:crypto');
const VERSION = /^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(?:-beta\.([1-9]\d{0,5}))?$/;
const MAX = 512 * 1024 * 1024,
  FEED_MAX = 65536;
const TARGETS = {
  'win32-x64': '.exe',
  'linux-x64': '.AppImage',
  'darwin-x64': '.dmg',
  'darwin-arm64': '.dmg'
};

function compare(a, b) {
  const x = VERSION.exec(a),
    y = VERSION.exec(b);
  if (!x || !y) throw Error('Niepoprawna wersja.');
  for (let i = 1; i <= 3; i++) {
    let d = Number(x[i]) - Number(y[i]);
    if (d) return Math.sign(d);
  }
  return x[4] === y[4] ? 0 : !x[4] ? 1 : !y[4] ? -1 : Math.sign(Number(x[4]) - Number(y[4]));
}

function channelOK(c) {
  return c === 'stable' || c === 'beta';
}

function validate(p) {
  if (!p || p.schema !== 1 || !channelOK(p.channel) || typeof p.version !== 'string' || !VERSION.test(p.version) || (p
      .channel === 'stable' && p.version.includes('-')) || !Object.hasOwn(TARGETS, p.target)) throw Error(
    'Nieprawidłowy manifest wydania.');
  const expected = `CAD-Mechanik-EDU-${p.version}-${p.target}${TARGETS[p.target]}`;
  if (p.file !== expected || typeof p.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(p.sha256) || !Number.isSafeInteger(p
      .size) || p.size < 1 || p.size > MAX || typeof p.notes !== 'string' || Buffer.byteLength(p.notes) > 8000 ||
    typeof p.published !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(p.published) || !Number.isFinite(
      Date.parse(p.published))) throw Error('Nieprawidłowe dane pakietu.');
  return p;
}

function unbase(x) {
  if (typeof x !== 'string' || x.length > FEED_MAX || !(/^[A-Za-z0-9+/]+={0,2}$/).test(x)) throw Error(
    'Nieprawidłowe kodowanie podpisu.');
  const b = Buffer.from(x, 'base64');
  if (b.toString('base64') !== x) throw Error('Nieprawidłowe Base64.');
  return b;
}

function verify(envelope, publicKey) {
  if (!publicKey) throw Error('Brak zaufanego klucza wydawcy. Aktualizacje wyłączone.');
  const key = crypto.createPublicKey(publicKey);
  if (key.asymmetricKeyType !== 'rsa' || key.asymmetricKeyDetails.modulusLength < 3072) throw Error(
    'Wymagany klucz RSA co najmniej 3072 bitów.');
  if (!envelope || typeof envelope !== 'object') throw Error('Brak manifestu.');
  const data = unbase(envelope.payload),
    sig = unbase(envelope.signature);
  if (!crypto.verify('sha256', data, {
      key,
      padding: crypto.constants.RSA_PKCS1_PADDING
    }, sig)) throw Error('Nieprawidłowy podpis wydawcy.');
  return validate(JSON.parse(data.toString('utf8')));
}

function sign(p, privateKey) {
  validate(p);
  const b = Buffer.from(JSON.stringify(p));
  return {
    payload: b.toString('base64'),
    signature: crypto.sign('sha256', b, {
      key: privateKey,
      padding: crypto.constants.RSA_PKCS1_PADDING
    }).toString('base64')
  };
}
module.exports = {
  compare,
  validate,
  verify,
  sign,
  channelOK,
  TARGETS,
  MAX,
  FEED_MAX
};
