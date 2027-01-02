// GitHub Actions in the kino-imdb repository: builds the IMDb index with the SAME code as Kino on the PC (server/imdb.mjs, copied by
// scripts/imdb-repo/sync.mjs) and encrypts it (imdb-crypt.js, secret IMDB_KEY) → out/imdb.bin + out/meta.json.
// Without the key nothing is published (never unencrypted). The TV reads the files directly (web/tv/imdb-gh.js).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import nodeCrypto from 'node:crypto';
import { seal, validKey } from './imdb-crypt.js';

const KEY = process.env.IMDB_KEY ?? '';
if (!validKey(KEY)) { console.error('The IMDB_KEY secret is missing, so nothing is published (never unencrypted).'); process.exit(1); }
process.env.DATA_DIR ||= path.resolve('data');
fs.mkdirSync(process.env.DATA_DIR, { recursive: true });
const imdb = await import('./server/imdb.mjs');
await imdb.refresh(() => false, Date.now());
const info = imdb.info();
if (!info.count) { console.error('The IMDb index is empty'); process.exit(1); }
const gz = zlib.gzipSync(fs.readFileSync(path.join(process.env.DATA_DIR, 'imdb-index.json')), { level: 9 });
fs.mkdirSync('out', { recursive: true });
fs.writeFileSync('out/imdb.bin', seal(gz, KEY, nodeCrypto.randomBytes(16), nodeCrypto.createHmac));
fs.writeFileSync('out/meta.json', JSON.stringify({ basicsAt: info.basicsAt, ratingsAt: info.ratingsAt, count: info.count }));
console.log(`IMDb index: ${info.count} titles, ${(fs.statSync('out/imdb.bin').size / 1e6).toFixed(1)} MB (encrypted)`);
