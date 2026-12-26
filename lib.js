// Pure logic behind the live demos. Loaded as a plain script in the browser, required by test.js in Node.
(function (root) {
  const W = {
    AV: { N: .85, A: .62, L: .55, P: .2 }, AC: { L: .77, H: .44 },
    PR: { N: .85, L: .62, H: .27 }, UI: { N: .85, R: .62 },
    C: { H: .56, L: .22, N: 0 }, I: { H: .56, L: .22, N: 0 }, A: { H: .56, L: .22, N: 0 },
  };

  function roundUp(x) {
    const n = Math.round(x * 100000);
    return n % 10000 === 0 ? n / 100000 : (Math.floor(n / 10000) + 1) / 10;
  }

  function cvss(m) {
    const changed = m.S === 'C';
    const iss = 1 - (1 - W.C[m.C]) * (1 - W.I[m.I]) * (1 - W.A[m.A]);
    const impact = changed ? 7.52 * (iss - .029) - 3.25 * (iss - .02) ** 15 : 6.42 * iss;
    if (impact <= 0) return 0;
    const pr = changed && m.PR !== 'N' ? { L: .68, H: .5 }[m.PR] : W.PR[m.PR];
    const exploit = 8.22 * W.AV[m.AV] * W.AC[m.AC] * pr * W.UI[m.UI];
    return roundUp(Math.min((changed ? 1.08 : 1) * (impact + exploit), 10));
  }

  const severity = s => s === 0 ? 'None' : s < 4 ? 'Low' : s < 7 ? 'Medium' : s < 9 ? 'High' : 'Critical';

  const confidence = (days, halfLife) => 100 * 2 ** (-days / halfLife);

  // Allow-list only: anything not explicitly in scope is refused.
  function inScope(target) {
    const t = String(target).trim().toLowerCase();
    const ip = t.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (ip) return ip.slice(1).every(o => +o <= 255 && String(+o) === o) && ip[1] === '10' && ip[2] === '10';
    return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+lab\.example$/.test(t);
  }

  const enc = new TextEncoder();
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

  const newKey = () => crypto.subtle.generateKey({ name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = async (key, prev, text) => hex(await crypto.subtle.sign('HMAC', key, enc.encode(prev + '|' + text)));

  async function brokenAt(key, log) {
    let prev = '';
    for (let i = 0; i < log.length; i++) {
      if (await mac(key, prev, log[i].text) !== log[i].mac) return i;
      prev = log[i].mac;
    }
    return -1;
  }

  async function aesKey(pass, salt) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  // Layout: 2-byte length, 16-byte salt, 12-byte IV, ciphertext; one bit per R, G and B channel.
  const channel = i => i + Math.floor(i / 3);

  async function hide(pixels, message, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(pass, salt), enc.encode(message)));
    const data = Uint8Array.from([cipher.length >> 8, cipher.length & 255, ...salt, ...iv, ...cipher]);
    if (data.length * 8 > pixels.length / 4 * 3) throw new Error('Message is too long for this picture.');
    const out = new Uint8ClampedArray(pixels);
    for (let b = 0; b < data.length * 8; b++) {
      const c = channel(b);
      out[c] = (out[c] & 254) | ((data[b >> 3] >> (7 - b % 8)) & 1);
    }
    return out;
  }

  async function reveal(pixels, pass) {
    const read = (from, len) => Uint8Array.from({ length: len }, (_, n) => {
      let v = 0;
      for (let k = 0; k < 8; k++) v = (v << 1) | (pixels[channel((from + n) * 8 + k)] & 1);
      return v;
    });
    const [hi, lo] = read(0, 2);
    const len = hi * 256 + lo;
    if ((30 + len) * 8 > pixels.length / 4 * 3) throw new Error('No hidden message found.');
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: read(18, 12) },
      await aesKey(pass, read(2, 16)), read(30, len));
    return new TextDecoder().decode(plain);
  }

  const api = { cvss, severity, confidence, inScope, newKey, mac, brokenAt, hide, reveal };
  if (typeof module !== 'undefined') module.exports = api; else root.lib = api;
})(this);
