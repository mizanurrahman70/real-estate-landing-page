/* One script for every page: entrances, loading screen and film (home), header, page change,
   services steps, project filter and viewer, land size converter, contact form. */
(() => {
  const root = document.documentElement;
  const film = document.querySelector('.film');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- split headings into words so they can move ---------- */
  const split = el => {
    let n = 0;
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    words.forEach((word, i) => {
      const box = document.createElement('span');
      box.className = 'w';
      for (const part of [word]) {
        const s = document.createElement('span');
        s.textContent = part;
        s.style.setProperty('--c', n++);
        box.append(s);
      }
      el.append(box, i < words.length - 1 ? ' ' : '');
    });
  };
  document.querySelectorAll('h1:not(.sr), h2').forEach(e => split(e));

  /* ---------- start each entrance when it comes on screen ---------- */
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: .2 });
  const watch = (sel, cls) => document.querySelectorAll(sel).forEach(e => {
    if (cls) e.classList.add(...cls.split(' '));
    e.style.setProperty('--c', [...e.parentElement.children].filter(x => x.matches(sel)).indexOf(e));
    seen.observe(e);
  });
  watch('h1:not(.sr), h2');
  watch('.ph-text p, .ph-text .btn, .ph-type p, .lead, .job .more, .ask .btn, .path .btn, .units label, .talk .form > *, .filter button', 'rise');
  watch('.rows > div, .path li, .docs tr', 'rule');
  watch('.tiles li, .job-pics, .reach');
  watch('.svc-text p, .svc-text .more, .papers-text > p, .form label, .form .btn, .contact dl > div', 'rise');
  watch('.svc-text li', 'rule rise');
  watch('.papers details', 'rule');
  watch('.gallery li');
  watch('.foot-logo');

  if (film) {                                // home page only
  /* ---------- loading screen ---------- */
  const loader = document.querySelector('.loader');
  const num = loader.querySelector('.load-num');
  const words = loader.querySelector('.load-words');
  const start = performance.now();
  let again = false;                         // second visit in the same tab: short version
  try { again = sessionStorage.getItem('shafir') === '1'; sessionStorage.setItem('shafir', '1'); } catch {}
  const MIN = again ? 700 : 2700, MAX = 6500; // shortest and longest time on screen (ms)
  let shown = 0, done = false;

  const finish = quick => {
    if (done) return;
    done = true;
    if (quick) root.classList.add('quick');
    root.classList.add('is-ready');
    if (!calm) setTimeout(() => film.play().catch(() => {}), quick ? 0 : 2300); // autoplay blocked: the poster stays
    setTimeout(() => loader.remove(), calm ? 0 : quick ? 1000 : 4300);
  };
  const tick = now => {
    if (done) return;
    const t = now - start;
    const goal = film.readyState >= 3 || film.error || t > MAX ? 100 : 88;
    const k = Math.min(1, t / MIN);
    shown = Math.max(shown, Math.min(goal, 100 * (k < .5 ? 2 * k ** 2 : 1 - (2 - 2 * k) ** 2 / 2)));
    loader.style.setProperty('--p', shown / 100);
    words.style.setProperty('--w', Math.min(3, Math.floor(shown / 25)));
    num.textContent = Math.round(shown);
    shown >= 99.9 ? finish(again) : requestAnimationFrame(tick);
  };
  calm ? finish(true) : requestAnimationFrame(tick);
  loader.addEventListener('click', () => {   // click to skip
    if (!done) return finish(true);
    root.classList.add('quick');
    film.play().catch(() => {});
    setTimeout(() => loader.remove(), 1000);
  });

  /* ---------- film chapters ---------- */
  const STEP = 4;                            // seconds per chapter
  const steps = [...document.querySelectorAll('.wheel li')];
  const pause = document.querySelector('.pause');
  let current = -1;
  const paint = () => {
    const t = film.currentTime, n = Math.min(steps.length - 1, Math.floor((t + .3) / STEP));
    steps[n].style.setProperty('--f', Math.min(1, (t + .3 - n * STEP) / STEP));
    if (n !== current) {
      current = n;
      steps.forEach((s, i) => {
        const d = i - n;
        s.style.setProperty('--d', d);
        s.classList.toggle('now', d === 0);
        s.classList.toggle('next', d > 0);
        s.classList.toggle('near', Math.abs(d) === 1);
        s.classList.toggle('far', Math.abs(d) === 2);
        const b = s.firstElementChild;
        d === 0 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
      });
    }
    if (!film.paused) requestAnimationFrame(paint);
  };
  film.addEventListener('play', () => { pause.classList.remove('is-paused'); pause.setAttribute('aria-label', 'Pause film'); paint(); });
  film.addEventListener('pause', () => { pause.classList.add('is-paused'); pause.setAttribute('aria-label', 'Play film'); });
  film.addEventListener('seeked', paint);
  steps.forEach(s => { const b = s.firstElementChild; b.addEventListener('click', () => { film.currentTime = +b.dataset.t + .3; }); });
  paint();
  let byUser = calm;
  pause.classList.toggle('is-paused', calm);
  pause.addEventListener('click', () => { byUser = !film.paused; film.paused ? film.play() : film.pause(); });
  new IntersectionObserver(([e]) => {        // save battery when the film is off screen
    if (!done || byUser) return;
    e.isIntersecting ? film.play().catch(() => {}) : film.pause();
  }).observe(film);

  }

  /* ---------- header hides on the way down, returns on the way up ---------- */
  let last = scrollY;
  const opener = document.querySelector('.ph'), edge = () => (opener ? opener.offsetHeight : innerHeight) * .8;
  addEventListener('scroll', () => {
    const y = scrollY;
    root.classList.toggle('is-scrolled', y > edge());
    if (Math.abs(y - last) > 6) { root.classList.toggle('is-down', y > last && y > 200); last = y; }
  }, { passive: true });

  /* ---------- round label that follows the mouse over the project photos ---------- */
  const tag = document.querySelector('.tag'), gallery = document.querySelector('.gallery');
  let tx = 0, ty = 0, x = 0, y = 0, live = false;
  const follow = () => {
    x += (tx - x) * .16; y += (ty - y) * .16;
    tag.style.transform = `translate(${x}px, ${y}px)`;
    if (live || Math.abs(tx - x) > .5) requestAnimationFrame(follow);
  };
  if (!calm && gallery) gallery.addEventListener('pointermove', e => {
    const on = e.pointerType === 'mouse' && !!e.target.closest('figure');
    tx = e.clientX; ty = e.clientY;
    tag.classList.toggle('on', on);
    if (on && !live) { live = true; x = tx; y = ty; follow(); }
  });
  const hide = () => { live = false; tag.classList.remove('on'); };
  gallery?.addEventListener('pointerleave', hide);

  /* ---------- mobile menu ---------- */
  const burger = document.querySelector('.burger'), menu = document.querySelector('.menu');
  const toggle = open => { root.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); };
  burger.addEventListener('click', () => toggle(!root.classList.contains('menu-open')));
  menu.addEventListener('click', e => e.target.closest('a') && toggle(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { toggle(false); burger.focus(); } });

  /* ---------- page change ---------- */
  addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || calm || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    const to = new URL(a.href);
    if (to.protocol !== location.protocol || to.host !== location.host || to.pathname === location.pathname) return;
    e.preventDefault();
    root.classList.add('leaving');
    setTimeout(() => { location.href = a.href; }, 560);
  });
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving'); }); // back button

  /* ---------- services: the photo follows the step you are reading ---------- */
  const run = [...document.querySelectorAll('.run-steps li')], shots = [...document.querySelectorAll('.run-photos figure')];
  if (run.length) {
    let step = -1;
    const read = () => {                     // the last step whose top has passed the reading line
      const line = innerHeight * (innerWidth > 800 ? .62 : .78);
      const n = Math.max(0, run.filter(r => r.getBoundingClientRect().top < line).length - 1);
      if (n === step) return;
      step = n;
      run.forEach((r, i) => r.classList.toggle('on', i === n));
      shots.forEach((f, i) => f.classList.toggle('on', i <= n));
    };
    addEventListener('scroll', read, { passive: true });
    read();
  }

  /* ---------- projects: filter and large viewer ---------- */
  const tiles = [...document.querySelectorAll('.tiles li')], view = document.querySelector('.viewer');
  document.querySelectorAll('.filter button').forEach(b => b.addEventListener('click', () => {
    const apply = () => {
      document.querySelectorAll('.filter button').forEach(x => x.setAttribute('aria-pressed', x === b));
      tiles.forEach(t => { t.hidden = b.dataset.f !== 'all' && t.dataset.k !== b.dataset.f; t.classList.add('in'); });
    };
    document.startViewTransition && !calm ? document.startViewTransition(apply) : apply();
  }));
  if (view) {
    let at = 0;
    const open = n => {
      const list = tiles.filter(t => !t.hidden);
      at = (n + list.length) % list.length;
      const from = list[at].querySelector('img'), to = view.querySelector('img');
      to.srcset = from.srcset; to.sizes = '100vw'; to.src = from.src; to.alt = from.alt;
      view.querySelector('b').textContent = list[at].querySelector('h3').textContent;
      view.querySelector('span').textContent = list[at].querySelector('p').textContent;
      if (!view.open) view.showModal();
    };
    tiles.forEach(t => t.querySelector('button').addEventListener('click', () => open(tiles.filter(x => !x.hidden).indexOf(t))));
    view.addEventListener('click', e => {
      const go = e.target.dataset?.go;
      if (go === '0' || e.target === view) view.close(); else if (go) open(at + +go);
    });
    view.addEventListener('keydown', e => { if (e.key === 'ArrowRight') open(at + 1); if (e.key === 'ArrowLeft') open(at - 1); });
  }

  /* ---------- land: size converter ---------- */
  const units = [...document.querySelectorAll('.units input')];
  const convert = src => {
    const feet = src.value * src.dataset.u;
    units.forEach(u => { if (u !== src) u.value = src.value === '' ? '' : +(feet / u.dataset.u).toFixed(u.dataset.u === '1' ? 0 : 3); });
  };
  units.forEach(u => u.addEventListener('input', () => convert(u)));
  if (units.length) convert(units[0]);

  /* ---------- contact: choice comes from the link, and changes the hint ---------- */
  const need = [...document.querySelectorAll('.need input')], hint = document.querySelector('.hint');
  if (need.length) {
    const HINTS = {
      building: 'It helps to know the number of floors, and whether you have drawings.',
      piling: 'It helps to know if you have a soil report and a pile layout.',
      land: 'It helps to know the area you want and your budget.',
      own: 'It helps to know how wide the road is, and what is on the land now.'
    };
    const say = () => { hint.textContent = HINTS[need.find(r => r.checked).value]; };
    const want = new URLSearchParams(location.search).get('need');
    need.forEach(r => { if (r.value === want) r.checked = true; r.addEventListener('change', say); });
    say();
  }
})();
