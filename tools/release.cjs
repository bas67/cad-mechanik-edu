'use strict';
const fs = require('node:fs/promises'),
  path = require('node:path'),
  crypto = require('node:crypto');
const {
  sign,
  verify,
  TARGETS
} = require('../desktop/update-core.cjs');
const {
  hashFile
} = require('../desktop/update-service.cjs');
async function main() {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'keygen' && a.length === 1) {
    const dir = path.resolve(a[0]);
    await fs.mkdir(dir, {
      mode: 0o700
    });
    const k = crypto.generateKeyPairSync('rsa', {
      modulusLength: 3072,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });
    await fs.writeFile(path.join(dir, 'private.pem'), k.privateKey, {
      flag: 'wx',
      mode: 0o600
    });
    await fs.writeFile(path.join(dir, 'public.pem'), k.publicKey, {
      flag: 'wx'
    });
    console.log('Klucze utworzone. Zachowaj private.pem poza projektem i serwerem.');
    return;
  }
  if (cmd === 'sign' && a.length === 7) {
    const [keyFile, channel, version, target, installer, notesFile, out] = a;
    if (!Object.hasOwn(TARGETS, target)) throw Error('Nieobsługiwana platforma.');
    const p = {
      schema: 1,
      channel,
      version,
      target,
      file: path.basename(installer),
      ...await hashFile(installer),
      notes: await fs.readFile(notesFile, 'utf8'),
      published: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z')
    };
    const key = await fs.readFile(keyFile);
    const envelope = sign(p, key);
    verify(envelope, crypto.createPublicKey(key).export({
      type: 'spki',
      format: 'pem'
    }));
    await fs.writeFile(out, JSON.stringify(envelope, null, 2), {
      flag: 'wx'
    });
    console.log('Podpisano ' + p.file);
    return;
  }
  throw Error(
    'Użycie: node tools/release.cjs keygen KATALOG | sign PRIVATE_PEM CHANNEL VERSION TARGET INSTALLER NOTES_TXT MANIFEST_JSON'
    );
}
main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
