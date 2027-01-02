// Cipher for the IMDb index: the kino-imdb repository is public (GitHub builds it every day), but the index cannot be read without the key.
// Only the PC has the key (and the TV, which gets it once from the paired PC). GitHub Actions (node:crypto) and the TV (shim) use the same code.
// Format: "KIMDB1" | nonce (16 B) | gzip XOR HMAC-SHA256(key, nonce ‖ block counter). Test: scripts/tvimdbgh.test.mjs
export const MAGIC = 'KIMDB1';
const hex = s => Uint8Array.from(String(s).match(/../g) ?? [], b => parseInt(b, 16));
export const validKey = k => /^[0-9a-f]{64}$/.test(String(k ?? ''));

function xor(data, keyHex, nonce, createHmac) {
  const key = hex(keyHex), out = new Uint8Array(data.length), blk = new Uint8Array(20), dv = new DataView(blk.buffer);
  blk.set(nonce);
  for (let i = 0, c = 0; i < data.length; i += 32, c++) {
    dv.setUint32(16, c);
    const ks = createHmac('sha256', key).update(blk).digest();
    const n = Math.min(32, data.length - i);
    for (let j = 0; j < n; j++) out[i + j] = data[i + j] ^ ks[j];
  }
  return out;
}

export function seal(gz, keyHex, nonce, createHmac) {
  if (!validKey(keyHex)) throw new Error('invalid key');
  const head = new TextEncoder().encode(MAGIC), out = new Uint8Array(head.length + 16 + gz.length);
  out.set(head); out.set(nonce, head.length); out.set(xor(gz, keyHex, nonce, createHmac), head.length + 16);
  return out;
}

export function unseal(bin, keyHex, createHmac) {
  const b = bin instanceof Uint8Array ? bin : new Uint8Array(bin);
  if (!validKey(keyHex)) throw new Error('invalid key');
  if (new TextDecoder().decode(b.subarray(0, MAGIC.length)) !== MAGIC) throw new Error('not an encrypted IMDb index');
  const nonce = b.subarray(MAGIC.length, MAGIC.length + 16);
  return xor(b.subarray(MAGIC.length + 16), keyHex, nonce, createHmac);
}
