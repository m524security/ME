const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const tag = (el, text, level) => { el.textContent = text; el.dataset.level = level; };

// SENTRIX: confidence decay
{
  const days = $('#days');
  const draw = () => {
    const half = +$('input[name=tier]:checked').value, d = +days.value;
    const at = n => [n / 180 * 400, 135 - lib.confidence(n, half) * 1.3];
    $('#curve path').setAttribute('d', 'M' + Array.from({ length: 91 }, (_, i) => at(i * 2).join(' ')).join('L'));
    const [cx, cy] = at(d), c = lib.confidence(d, half);
    $('#curve circle').setAttribute('cx', cx);
    $('#curve circle').setAttribute('cy', cy);
    $('#days-out').textContent = d;
    $('#conf').textContent = Math.round(c) + '%';
    tag($('#conf-word'), ...(c >= 75 ? ['Proven', 'good'] : c >= 40 ? ['Going stale', 'warn'] : ['Unproven', 'bad']));
  };
  days.addEventListener('input', draw);
  $$('input[name=tier]').forEach(r => r.addEventListener('change', draw));
  $('#drill').addEventListener('click', () => { days.value = 0; draw(); });
  draw();
}

// EXONERVE: scripted containment
{
  const log = $('#exo-log'), attack = $('#attack');
  let timers = [];
  const node = (id, state) => { $(`[data-node=${id}]`).dataset.state = state; };
  const say = (text, cls = '') => {
    const li = document.createElement('li');
    li.textContent = text; li.className = cls;
    log.append(li); log.scrollTop = log.scrollHeight;
  };
  const reset = () => {
    timers.forEach(clearTimeout);
    $$('[data-node]').forEach(n => delete n.dataset.state);
    $$('#net line').forEach(l => l.classList.remove('cut'));
    log.replaceChildren();
    attack.disabled = false;
    say('All hosts quiet. Dashboard is green.', 'good');
  };
  const steps = [
    () => { node('pc', 'hit'); say('Finance PC: files being encrypted', 'bad'); },
    () => say('Sigma match: T1486, data encrypted for impact', 'bad'),
    () => say('Sigma match: T1490, shadow copies being deleted', 'bad'),
    () => { node('pc', 'isolated'); $('[data-link=pc]').classList.add('cut'); say('Response: Finance PC cut off at the network layer'); },
    () => { node('standby', 'live'); say('Failover: warm standby now serving', 'good'); },
    () => say('Verify: Finance PC tries the database. Refused.', 'good'),
    () => say('Contained, and checked.', 'good'),
  ];
  attack.addEventListener('click', () => {
    reset(); log.replaceChildren(); attack.disabled = true;
    timers = steps.map((f, i) => setTimeout(f, i * 800));
  });
  $('#heal').addEventListener('click', reset);
  reset();
}

// CORVUS: CVSS v3.1
{
  const form = $('#cvss');
  const draw = () => {
    const m = Object.fromEntries(new FormData(form));
    const s = lib.cvss(m), word = lib.severity(s);
    $('#score').textContent = s.toFixed(1);
    tag($('#sev'), word, s >= 7 ? 'bad' : s >= 4 ? 'warn' : 'good');
    $('#vector').textContent = 'CVSS:3.1/' + Object.entries(m).map(p => p.join(':')).join('/');
  };
  form.addEventListener('change', draw);
  draw();
}

// HiveBreach: scope gate and HMAC chain
if (crypto.subtle) {
  const entries = [], list = $('#audit'), result = $('#chain-result');
  const key = lib.newKey();
  let queue = Promise.resolve();
  const render = (broken = -1) => {
    list.replaceChildren(...entries.map((e, i) => {
      const li = document.createElement('li');
      li.textContent = `${e.mac.slice(0, 10)}  ${e.text}`;
      li.className = broken >= 0 && i >= broken ? 'bad' : e.text.startsWith('ALLOW') ? 'good' : '';
      return li;
    }));
    list.scrollTop = list.scrollHeight;
  };
  const add = text => queue = queue.then(async () => {
    entries.push({ text, mac: await lib.mac(await key, entries.at(-1)?.mac ?? '', text) });
    render();
  });
  $('#gate').addEventListener('submit', e => {
    e.preventDefault();
    const target = $('#target').value.trim(), action = $('#action').value;
    const why = !lib.inScope(target) ? 'out of scope' : action === 'Wipe disk' ? 'destructive action' : '';
    result.textContent = '';
    add(`${why ? 'DENY ' : 'ALLOW'} ${action} on ${target || '(empty)'}${why ? ', ' + why : ''}`);
  });
  $('#tamper').addEventListener('click', () => queue = queue.then(() => {
    if (!entries.length) return;
    entries[0].text = 'ALLOW Port scan on bank.com';
    render();
    tag(result, 'Entry 1 was rewritten quietly. Now verify.', '');
  }));
  $('#verify').addEventListener('click', () => queue = queue.then(async () => {
    const at = await lib.brokenAt(await key, entries);
    render(at);
    if (at < 0) tag(result, `Chain intact: ${entries.length} entries verified.`, 'good');
    else tag(result, `Tampering found at entry ${at + 1}.`, 'bad');
  }));
  add('ALLOW Port scan on api.lab.example');
}

// StegoSuite: encrypt, then hide in the least significant bits
if (crypto.subtle) {
  const canvas = $('#art'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  const result = $('#stego-result'), bits = $('#bits');
  const { width: w, height: h } = canvas;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#3318d6'); sky.addColorStop(1, '#ff5a76');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffc44d'; ctx.beginPath(); ctx.arc(230, 120, 38, 0, 7); ctx.fill();
  [['#1f1352', 130], ['#140a3a', 160]].forEach(([c, base]) => {
    ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 32) ctx.lineTo(x, base + 18 * Math.sin(x / 40 + base));
    ctx.lineTo(w, h); ctx.fill();
  });
  const original = ctx.getImageData(0, 0, w, h);
  let stego = original.data;
  const paint = () => {
    const on = bits.getAttribute('aria-pressed') === 'true';
    const view = new ImageData(new Uint8ClampedArray(stego), w, h);
    if (on) for (let i = 0; i < view.data.length; i += 4) {
      if ([0, 1, 2].some(k => stego[i + k] !== original.data[i + k])) view.data.set([62, 230, 176, 255], i);
    }
    ctx.putImageData(view, 0, 0);
  };
  $('#hide').addEventListener('click', async () => {
    if (!$('#secret').value || !$('#pass').value) return tag(result, 'Enter a message and a passphrase.', 'bad');
    try {
      stego = await lib.hide(original.data, $('#secret').value, $('#pass').value);
      paint();
      tag(result, 'Hidden. The picture looks the same.', 'good');
    } catch (e) { tag(result, e.message, 'bad'); }
  });
  $('#show').addEventListener('click', async () => {
    if (stego === original.data) return tag(result, 'Nothing hidden yet. Encrypt and hide first.', 'bad');
    try { tag(result, 'Extracted: ' + await lib.reveal(stego, $('#pass').value), 'good'); }
    catch { tag(result, 'Wrong passphrase. Nothing is revealed.', 'bad'); }
  });
  bits.addEventListener('click', () => {
    bits.setAttribute('aria-pressed', bits.getAttribute('aria-pressed') !== 'true');
    paint();
    if (stego === original.data) tag(result, 'No pixels changed yet. Encrypt and hide first.', '');
  });
}

// Certificate viewer (without JS the links open the image)
{
  const dlg = $('#viewer');
  $$('.cert, .shot').forEach(a => a.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const name = a.dataset.title || a.querySelector('strong').textContent;
    $('#v-title').textContent = name;
    $('#v-img').src = a.getAttribute('href');
    $('#v-img').alt = a.classList.contains('cert') ? `Certificate: ${name}` : name;
    for (const kind of ['pdf', 'verify']) {
      const link = $('#v-' + kind);
      link.hidden = !a.dataset[kind];
      if (a.dataset[kind]) link.href = a.dataset[kind];
    }
    dlg.showModal();
  }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
}
