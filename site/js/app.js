// Palmora concept v3: scrubbed films, parallax fruit, word reveal, sideways
// process, giant type, 3D cylinder, word search and a pretend order form.
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = () => innerWidth <= 900;

  // progress of a tall section through the viewport: 0 at its top, 1 when its end reaches the bottom
  const progressOf = el => {
    const r = el.getBoundingClientRect();
    const run = r.height - innerHeight;
    return run > 0 ? clamp(-r.top / run) : clamp(1 - r.bottom / (innerHeight + r.height));
  };
  // -1..1 as an element travels from below the screen to above it
  const travel = el => {
    const r = el.getBoundingClientRect();
    return clamp(((r.top + r.height / 2) - innerHeight / 2) / (innerHeight / 2 + r.height / 2), -1, 1);
  };

  $$('.pin').forEach(s => s.style.setProperty('--len', s.dataset.len || 260));

  // ---------- scrubbed films ----------
  // Clips carry a keyframe every 6 frames. Each one is downloaded whole, one after
  // another in page order, and played from memory, so scrubbing never waits on the
  // network. Until a film arrives its poster shows.
  const films = $$('.pin').map(sec => {
    const v = $('video', sec);
    const f = { sec, v, shown: 0, dur: 0 };
    v.addEventListener('loadedmetadata', () => { f.dur = v.duration || 8; });
    return f;
  });
  const loadFilms = async list => {
    for (const v of list) {
      const url = v.dataset.src;
      try {
        const blob = await (await fetch(url)).blob();
        v.src = URL.createObjectURL(blob);
      } catch (e) {
        v.src = url; // fall back to streaming
      }
      v.preload = 'auto';
      const p = v.play(); // some browsers only decode after one play()
      if (p && p.then) await p.then(() => v.pause()).catch(() => {});
    }
  };
  const meter = $('[data-meter]');
  const stamp = $('.stamp');

  // ---------- story: split into words, keep the inline icons ----------
  const reveal = $('[data-words]');
  const words = [];
  if (reveal) {
    const wrap = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = part;
            frag.appendChild(s); words.push(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          n.classList.add('w'); words.push(n);
        }
      });
    };
    wrap(reveal);
  }
  const story = $('#story');
  const counters = $$('[data-count]');
  let counted = false;
  const countTo = (el, to) => {
    if (reduce || to === 0) { el.textContent = to; return; }
    const t0 = performance.now();
    const step = now => {
      const t = clamp((now - t0) / 900);
      el.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ---------- parallax bits ----------
  const speeders = $$('[data-speed]');
  // ---------- hero story ----------
  // 0-.12 headline leaves, .1-.42 the wavy window grows and pushes into the stall,
  // .38-.48 the stall hands over to the bottle film, which scrubs over .44-1.
  const hero = $('#hero');
  const heroStage = $('.hero-stage');
  const heroFilm = $('.hero-film');
  const heroLines = $$('.hero-lines li').map(li => ({ li, at: li.dataset.at.split(',').map(Number) }));
  const drifters = $$('[data-drift]');
  const waveSecs = $$('.wave, .foot');
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const smooth = t => t * t * (3 - 2 * t);
  let heroShown = 0, heroDur = 0;
  const heroReady = () => { heroDur = heroFilm.duration || 8; };
  heroFilm.addEventListener('loadedmetadata', heroReady);
  // hero film first, then the others in the order you scroll to them
  loadFilms([heroFilm, ...films.map(f => f.v)]);
  const tiltBottle = $('[data-tilt]');
  const spinBottle = $('[data-spin]');
  const slides = $$('[data-slide]');
  const daily = $('#daily');
  const blobImg = $('.blob-photo img');

  // ---------- process: pinned, moves sideways ----------
  const proc = $('#process');
  const track = $('.track', proc);
  const dots = $$('.dots i', proc);
  const sizeProcess = () => {
    if (mobile()) { proc.style.removeProperty('--plen'); track.style.transform = ''; return; }
    const extra = track.scrollWidth - innerWidth;
    proc.style.setProperty('--plen', (innerHeight + extra + innerHeight * 0.4) + 'px');
  };
  sizeProcess();
  addEventListener('resize', sizeProcess);
  addEventListener('load', sizeProcess);

  // ---------- main loop ----------
  function frame() {
    const vh = innerHeight;

    films.forEach(f => {
      const r = f.sec.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) return;
      const p = progressOf(f.sec);
      f.shown += (p - f.shown) * (reduce ? 1 : 0.18);
      if (Math.abs(p - f.shown) < 0.0005) f.shown = p;
      if (f.dur) {
        const t = Math.min(f.dur - 0.05, f.shown * f.dur);
        if (Math.abs(f.v.currentTime - t) > 0.02 && !f.v.seeking) f.v.currentTime = t;
      }
      if (f.sec.id === 'pour') {
        meter.textContent = Math.round(clamp(f.shown / 0.55) * +meter.dataset.meter);
        stamp.classList.toggle('on', f.shown > 0.72);
      }
    });

    // hero story (also with reduced motion: it only follows the scroll)
    {
      const p = progressOf(hero);
      heroShown += (p - heroShown) * (reduce ? 1 : 0.16);
      if (Math.abs(p - heroShown) < 0.0005) heroShown = p;
      const q = heroShown, st = heroStage.style;
      st.setProperty('--out', seg(q, 0, 0.12).toFixed(3));
      st.setProperty('--g', smooth(seg(q, 0.1, 0.42)).toFixed(4));
      st.setProperty('--zoom', (1 + 0.35 * smooth(seg(q, 0.14, 0.46))).toFixed(4));
      st.setProperty('--film', seg(q, 0.38, 0.48).toFixed(3));
      if (heroDur) {
        const t = Math.min(heroDur - 0.05, seg(q, 0.44, 1) * heroDur);
        if (Math.abs(heroFilm.currentTime - t) > 0.02 && !heroFilm.seeking) heroFilm.currentTime = t;
      }
      heroLines.forEach(({ li, at: [a, b] }) => {
        const o = Math.min(seg(q, a, a + 0.05), 1 - seg(q, b - 0.05, b));
        li.style.setProperty('--o', o.toFixed(3));
      });
    }

    if (!reduce) {
      // section edges swell as they cross the middle of the screen, flat elsewhere
      waveSecs.forEach(s => {
        const top = s.getBoundingClientRect().top;
        if (top < -100 || top > vh + 100) return;
        const near = clamp(1 - Math.abs(top - vh * 0.55) / (vh * 0.55));
        s.style.setProperty('--wamp', (0.7 + 0.9 * near * near).toFixed(3));
      });
      // hero fruit drift away at their own speeds as the story plays
      drifters.forEach(el => { el.style.translate = `0 ${heroShown * +el.dataset.drift * -60}vh`; });
      speeders.forEach(el => {
        const s = +el.dataset.speed;
        const r = el.parentElement.getBoundingClientRect();
        const y = (r.top + r.height / 2 - vh / 2) * s;
        el.style.transform = `translateY(${y}px)`;
      });
      if (tiltBottle) tiltBottle.style.setProperty('--rot', (travel(tiltBottle) * -10).toFixed(2) + 'deg');
      if (daily) {
        const t = travel(daily);
        slides.forEach(el => { el.style.transform = `translateX(${t * 18 * +el.dataset.slide}vw)`; });
        spinBottle.style.transform = `rotate(${t * 14}deg)`;
      }
      if (blobImg) blobImg.style.setProperty('--z', (1.12 - travel(blobImg) * 0.08).toFixed(3));
    }

    // story words
    if (story) {
      const r = story.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh) * 1.25);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
      if (!counted && p > 0.85) { counted = true; counters.forEach(el => countTo(el, +el.dataset.count)); }
    }

    // sideways process
    if (!mobile()) {
      const r = proc.getBoundingClientRect();
      const run = r.height - vh;
      const p = run > 0 ? clamp(-r.top / run) : 0;
      const extra = track.scrollWidth - innerWidth;
      track.style.transform = `translateX(${-p * extra}px)`;
      const k = Math.min(dots.length - 1, Math.floor(p * dots.length));
      dots.forEach((d, i) => d.classList.toggle('on', i === k));
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------- 3D cylinder ----------
  const cyl = $('.cyl');
  if (cyl) {
    const faces = $$('figure', cyl);
    const step = 360 / faces.length;
    let angle = 0, target = 0, drag = null, auto = !reduce;
    const radius = () => {
      const w = faces[0].getBoundingClientRect().width || 300;
      return w / (2 * Math.tan(Math.PI / faces.length)) + 24;
    };
    const setR = () => cyl.style.setProperty('--r', radius() + 'px');
    // width is read after layout; figures use the CSS width, not the rotated box
    const measure = () => {
      const w = parseFloat(getComputedStyle(faces[0]).width) || 300;
      cyl.style.setProperty('--r', (w / (2 * Math.tan(Math.PI / faces.length)) + 24) + 'px');
    };
    measure();
    addEventListener('resize', measure);
    const tick = () => {
      if (auto && !drag) target -= 0.06;
      angle += (target - angle) * 0.1;
      cyl.style.transform = `translateZ(calc(var(--r) * -1)) rotateY(${angle}deg)`;
      requestAnimationFrame(tick);
    };
    tick();
    cyl.tabIndex = 0;
    cyl.addEventListener('pointerdown', e => { drag = { x: e.clientX, t: target }; auto = false; cyl.setPointerCapture(e.pointerId); });
    cyl.addEventListener('pointermove', e => { if (drag) target = drag.t + (e.clientX - drag.x) * 0.25; });
    const end = () => { if (!drag) return; drag = null; target = Math.round(target / step) * step; };
    cyl.addEventListener('pointerup', end);
    cyl.addEventListener('pointercancel', end);
    cyl.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { auto = false; target = Math.round(target / step) * step + step; e.preventDefault(); }
      if (e.key === 'ArrowRight') { auto = false; target = Math.round(target / step) * step - step; e.preventDefault(); }
    });
    void setR;
  }

  // ---------- word search ----------
  const grid = $('#grid');
  if (grid) {
    const rows = ['PALMXQTRBE', 'KOZUWEHNCO', 'DAWNLJFSYV', 'GHIRCTOPAB', 'MNUEXEJKDQ',
      'STLVANRZOW', 'BCYPFDKMUJ', 'QWOIGEXHAL', 'NUZBSRTCVK', 'HJLMOPYWEF'];
    const cells = [];
    rows.forEach((row, r) => [...row].forEach((ch, c) => {
      const d = document.createElement('div');
      d.textContent = ch; grid.appendChild(d); cells.push(d);
    }));
    const at = (r, c) => cells[r * 10 + c];
    const words = { PALM: [0, 1, 2, 3].map(c => at(0, c)), DAWN: [0, 1, 2, 3].map(c => at(2, c)), TENDER: [3, 4, 5, 6, 7, 8].map(r => at(r, 5)) };
    [...'TENDER'].forEach((ch, i) => { words.TENDER[i].textContent = ch; });
    const found = new Set();
    const out = $('#found');
    let sel = [], down = false;
    const cellFrom = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.parentElement === grid ? el : null; };
    const clear = () => { sel.forEach(c => c.classList.remove('sel')); sel = []; };
    grid.addEventListener('pointerdown', e => { down = true; clear(); const c = cellFrom(e); if (c) { sel.push(c); c.classList.add('sel'); } });
    grid.addEventListener('pointermove', e => { if (!down) return; const c = cellFrom(e); if (c && !sel.includes(c)) { sel.push(c); c.classList.add('sel'); } });
    const finish = () => {
      if (!down) return; down = false;
      const w = sel.map(c => c.textContent).join('');
      const hit = Object.keys(words).find(k => k === w || k === [...w].reverse().join(''));
      if (hit && !found.has(hit)) {
        found.add(hit); words[hit].forEach(c => c.classList.add('hit'));
        out.textContent = found.size === 3 ? 'All 3 found. Nice.' : `${found.size} of 3 found`;
        if (found.size === 3) toast('All three found');
      }
      clear();
    };
    addEventListener('pointerup', finish);
    addEventListener('pointercancel', finish);
  }

  // ---------- order ----------
  const NAME = { pure: 'Pure', sunrise: 'Sunrise', lime: 'Lime Dusk' };
  const PRICE = { pure: 60, sunrise: 70, lime: 70 };
  const SIZE = { 250: 0.8, 330: 1, 500: 1.4 };
  const order = { flavour: 'sunrise', size: '330', qty: 1 };
  const totalEl = $('#total'), qtyEl = $('#qty'), orderImg = $('#orderImg');
  const render = () => {
    totalEl.textContent = '₹' + Math.round(PRICE[order.flavour] * SIZE[order.size]) * order.qty;
    qtyEl.textContent = order.qty;
  };
  const setOrder = (group, v) => {
    order[group] = v;
    $$(`[data-group="${group}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
    if (group === 'flavour') {
      orderImg.classList.add('pop');
      setTimeout(() => { orderImg.src = `assets/img/bottle-${v}.webp`; orderImg.classList.remove('pop'); }, 180);
    }
    render();
  };
  $$('.opts').forEach(g => $$('button', g).forEach(b => b.addEventListener('click', () => setOrder(g.dataset.group, b.dataset.v))));
  $$('[data-q]').forEach(b => b.addEventListener('click', () => { order.qty = clamp(order.qty + +b.dataset.q, 1, 24); render(); }));
  $('#orderForm').addEventListener('submit', e => { e.preventDefault(); toast(`Added ${order.qty} × ${NAME[order.flavour]} (concept, nothing is sent)`); });
  render();

  // ---------- toast ----------
  const toastEl = $('#toast');
  let timer;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(timer); timer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }
  $$('[data-toast]').forEach(b => b.addEventListener('click', () => toast(b.dataset.toast)));

  // ---------- process loops: play only while on screen, never with reduced motion ----------
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { const p = e.target.play(); if (p && p.catch) p.catch(() => {}); }
      else e.target.pause();
    }), { threshold: 0.15 });
    $$('video.loop').forEach(v => io.observe(v));
  }
})();
