// Theme, one gentle reveal, videos that play only while visible.
(() => {
  const root = document.documentElement;
  root.classList.add('js');
  let theme;
  try { theme = localStorage.getItem('theme'); } catch (e) { /* storage blocked: follow the system */ }
  if (theme !== 'dark' && theme !== 'light') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.theme = theme;

  document.addEventListener('DOMContentLoaded', () => {
    const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const btn = $('#theme'), meta = $('meta[name=theme-color]');
    const mark = () => {
      const dark = root.dataset.theme === 'dark';
      btn.setAttribute('aria-pressed', String(dark));
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      meta.content = getComputedStyle(root).getPropertyValue('--tc').trim() || meta.content;
    };
    btn.addEventListener('click', () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) { /* not saved */ }
      mark();
    });
    mark();

    const photo = $('#photo'), me = $('#me');
    const has = () => photo.classList.add('has');
    me.addEventListener('load', has);
    me.addEventListener('error', () => me.remove());
    if (me.complete) me.naturalWidth ? has() : me.remove();

    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { threshold: .12 });
    $$('.rv').forEach((el) => io.observe(el));

    if (!calm) {
      const vio = new IntersectionObserver((entries) => entries.forEach((en) => {
        const v = en.target;
        if (en.isIntersecting) v.play().catch(() => {}); else v.pause();
      }), { threshold: .4 });
      $$('.screen video').forEach((v) => vio.observe(v));
    }
  });
})();
