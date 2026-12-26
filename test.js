// Run: node test.js
const assert = require('node:assert');
const L = require('./lib.js');

const v = s => Object.fromEntries(s.split('/').map(p => p.split(':')));
assert.equal(L.cvss(v('AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H')), 9.8);
assert.equal(L.cvss(v('AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N')), 6.1);
assert.equal(L.cvss(v('AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H')), 9.9);
assert.equal(L.cvss(v('AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H')), 7.8);
assert.equal(L.cvss(v('AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:N')), 0);

assert.equal(L.confidence(30, 30), 50);
assert.ok(L.inScope('api.lab.example') && L.inScope('10.10.4.7'));
for (const bad of ['bank.com', 'lab.example.evil.com', 'evillab.example', '10.11.0.1', '10.10.999.1', '10.10.04.1', ''])
  assert.ok(!L.inScope(bad), bad);

(async () => {
  const key = await L.newKey();
  const log = [];
  for (const text of ['a', 'b']) log.push({ text, mac: await L.mac(key, log.at(-1)?.mac ?? '', text) });
  assert.equal(await L.brokenAt(key, log), -1);
  log[0].text = 'edited';
  assert.equal(await L.brokenAt(key, log), 0);

  const px = new Uint8ClampedArray(64 * 64 * 4).fill(200);
  const out = await L.hide(px, 'héllo', 'pw');
  assert.equal(await L.reveal(out, 'pw'), 'héllo');
  assert.ok(out.every((b, i) => Math.abs(b - px[i]) <= 1));
  await assert.rejects(L.reveal(out, 'wrong'));
  await assert.rejects(L.hide(new Uint8ClampedArray(64), 'x', 'pw'));
  console.log('All checks passed.');
})();
