// What moves on the Maskumambang page (Dekito, 26 Dec 2026: "gas"). One unbroken journey that the scroll plays:
// a gold drop falls into the water and its ripple brings the name; the camera swims into the drop; a jasmine bud opens
// as the page goes down and closes again as it goes up; the scent rises as smoke and turns into cream cloth.
// The pictures are rendered in design/maskumambang/render. Plain DOM work outside React, so scrolling never re-renders.

const ROOT = '/brand/scenes/maskumambang';
const FRAMES = 234;
// Which picture stands at which depth of the page, in screens. A monotone curve runs through them, so the speed never jumps.
const KEY = [[0, 0], [0.3, 3], [0.9, 23], [1.45, 28], [2.05, 46], [2.5, 62], [3.3, 112], [3.9, 132], [4.5, 142], [5.1, 166], [5.7, 190], [6.25, 212], [6.9, FRAMES - 1]];
const KEEP = 9; // unpacked pictures on either side of the reader: a picture of the film is a few MB in memory

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const noise = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };

export const filmUrl = (name, wide, ext) => `${ROOT}/${name}${wide ? '-wide' : ''}.${ext}`;
export const frameUrl = (i, wide) => `${ROOT}/${wide ? 'jw' : 'j'}/${String(i).padStart(3, '0')}.webp`;

const slopes = (() => {
  const n = KEY.length; const d = []; const m = [];
  for (let i = 0; i < n - 1; i += 1) d[i] = (KEY[i + 1][1] - KEY[i][1]) / (KEY[i + 1][0] - KEY[i][0]);
  m[0] = d[0]; m[n - 1] = 0;
  for (let i = 1; i < n - 1; i += 1) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return m;
})();
/** The picture that belongs at `s` screens down the page. */
export const pictureAt = (s) => {
  const last = KEY.length - 1;
  if (s <= 0) return 0;
  if (s >= KEY[last][0]) return FRAMES - 1;
  let i = 0;
  while (s > KEY[i + 1][0]) i += 1;
  const h = KEY[i + 1][0] - KEY[i][0]; const t = (s - KEY[i][0]) / h; const a = t * t; const b = a * t;
  return (2 * b - 3 * a + 1) * KEY[i][1] + (b - 2 * a + t) * h * slopes[i] + (-2 * b + 3 * a) * KEY[i + 1][1] + (b - a) * h * slopes[i + 1];
};

/** Starts the scene inside `root` and returns the function that stops it. `still`: one picture, nothing moves. */
export const startStage = (root, { wide, still }) => {
  const $ = (s) => root.querySelector(s);
  const stage = $('.mk-stage'); const near = $('.mk-near'); const story = $('.mk-story'); const hero = $('.mk-hero');
  const words = $('.mk-lines'); const film = $('.mk-film'); const dustCanvas = $('.mk-dust');
  const loop = $('.mk-loop'); const fall = $('.mk-fall');
  const lines = [...root.querySelectorAll('.mk-line')].map((el) => ({
    el, from: Number(el.dataset.from), to: Number(el.dataset.to), parts: [...el.querySelectorAll('.mk-small, .mk-w')], day: el.classList.contains('mk-line--day'), on: false,
  }));
  const off = [];
  const on = (target, type, fn, options) => { target.addEventListener(type, fn, options); off.push(() => target.removeEventListener(type, fn, options)); };
  const abort = new AbortController();
  let alive = true; let frame = 0;
  const g = film.getContext('2d', { alpha: false });
  let cw = 0; let ch = 0; let H = 1; let drawn = -1;

  const size = () => {
    const r = film.getBoundingClientRect();
    const q = Math.min(2, window.devicePixelRatio || 1);
    const k = Math.min(1, 1400 / Math.max(1, r.height * q));
    cw = film.width = Math.max(1, Math.round(r.width * q * k)); ch = film.height = Math.max(1, Math.round(r.height * q * k));
    dustCanvas.width = Math.max(1, cw >> 1); dustCanvas.height = Math.max(1, ch >> 1);
    H = stage.clientHeight || window.innerHeight; drawn = -1;
  };
  const cover = (picture, alpha) => {
    const k = Math.max(cw / picture.width, ch / picture.height); const w = picture.width * k; const h = picture.height * k;
    g.globalAlpha = alpha; g.drawImage(picture, (cw - w) / 2, (ch - h) / 2, w, h);
  };

  if (still) {
    root.classList.add('mk--still');
    const picture = new Image();
    picture.onload = () => { if (!alive) return; size(); cover(picture, 1); film.style.opacity = '1'; };
    picture.src = frameUrl(150, wide);
    return () => { alive = false; picture.onload = null; root.classList.remove('mk--still'); };
  }

  // Kept as small files; only the pictures around the reader are unpacked. Every 8th first, so one is always near.
  const files = new Array(FRAMES); const unpacked = new Map(); const unpacking = new Set(); const queue = [];
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < FRAMES; i += step) if (!queue.includes(i)) queue.push(i);
  queue.splice(4, 0, ...queue.splice(queue.indexOf(FRAMES - 1), 1));
  let loading = 0; let cur = 0;
  const pull = () => {
    while (alive && loading < 6 && queue.length) {
      let pick = 0; let best = Infinity;
      for (let q = 0; q < Math.min(queue.length, 40); q += 1) { const cost = q * 2 + Math.abs(queue[q] - cur - 12) * 0.5; if (cost < best) { best = cost; pick = q; } }
      const i = queue.splice(pick, 1)[0];
      loading += 1;
      fetch(frameUrl(i, wide), { signal: abort.signal })
        .then((answer) => (answer.ok ? answer.blob() : Promise.reject(new Error(String(answer.status)))))
        .then((blob) => { files[i] = blob; })
        .catch(() => { if (alive) setTimeout(() => { queue.push(i); pull(); }, 1500); })
        .finally(() => { loading -= 1; if (alive) pull(); });
    }
  };
  const unpack = () => {
    const c = Math.round(cur);
    for (const [i, picture] of unpacked) if (Math.abs(i - c) > KEEP + 3) { picture.close?.(); unpacked.delete(i); }
    for (let d = 0; d <= KEEP && unpacking.size < 4; d += 1) {
      for (const i of d ? [c + d, c - d] : [c]) {
        if (!files[i] || unpacked.has(i) || unpacking.has(i) || unpacking.size >= 4) continue;
        unpacking.add(i);
        createImageBitmap(files[i]).then((picture) => { if (alive) unpacked.set(i, picture); else picture.close?.(); })
          .catch(() => { files[i] = null; queue.push(i); }).finally(() => unpacking.delete(i));
      }
    }
  };
  const nearest = (i, dir) => { for (let d = 0; d <= KEEP + 5; d += 1) if (unpacked.has(i + d * dir)) return i + d * dir; return -1; };
  const paint = (f) => {
    const a = nearest(Math.floor(f), -1); const b = nearest(Math.floor(f) + 1, 1);
    const lo = a < 0 ? b : a; const hi = b < 0 ? a : b;
    if (lo < 0) return false;
    const m = hi === lo ? 0 : clamp01((f - lo) / (hi - lo)); const key = lo * 1000 + hi + m;
    if (Math.abs(key - drawn) < 0.004) return true;
    drawn = key;
    cover(unpacked.get(lo), 1);
    if (m > 0.01) cover(unpacked.get(hi), m);
    g.globalAlpha = 1;
    return true;
  };

  // Light specks that never stop, so the picture stays alive while the finger rests.
  const dg = dustCanvas.getContext('2d');
  const specks = Array.from({ length: wide ? 60 : 44 }, (_, i) => ({ x: noise(i), y: noise(i + 60), z: 0.35 + noise(i + 90) * 1.3, p: noise(i + 30) * 6.28, r: i % 6 ? 0.6 + noise(i + 7) * 1.1 : 2.2 + noise(i + 7) * 3 }));
  const dust = (T, s, o) => {
    const w = dustCanvas.width; const h = dustCanvas.height; const u = h / 500;
    dg.clearRect(0, 0, w, h);
    if (o <= 0) return;
    for (const q of specks) {
      const y = ((((q.y - s * q.z * 0.55 - T * 0.01 * q.z) % 1) + 1) % 1) * 1.1 - 0.05;
      const a = o * (0.35 + 0.35 * Math.sin(T * 0.9 + q.p));
      if (a <= 0.02) continue;
      dg.globalAlpha = q.r > 2 ? a * 0.35 : a; dg.fillStyle = q.r > 2 ? '#ffb066' : '#ffd9a0';
      dg.beginPath(); dg.arc((q.x + 0.02 * Math.sin(T * 0.35 + q.p)) * w, y * h, q.r * u, 0, 7); dg.fill();
    }
  };
  // Bokeh close to the lens passes faster than the page, which is what gives the depth.
  const dots = Array.from({ length: wide ? 8 : 6 }, (_, i) => {
    const el = document.createElement('i'); const w = 30 + noise(i) * 90;
    el.style.cssText = `width:${w}px;height:${w}px;left:${noise(i + 20) * 100}%;opacity:${0.22 + noise(i + 9) * 0.3}`;
    near.append(el);
    return { el, w, y: noise(i + 50), s: 1.25 + noise(i + 70) * 0.9, p: noise(i + 31) * 6 };
  });

  // The fall plays once, then the drop floats in its loop until the reader dives in.
  let settled = false; let deep = false;
  const greet = () => { root.classList.remove('mk--wait'); root.classList.add('mk--ripple'); };
  const settle = () => {
    if (settled) return;
    settled = true;
    loop.play().catch(() => {});
    const swap = () => { loop.classList.add('is-on'); setTimeout(() => { fall.classList.remove('is-on'); fall.pause(); }, 260); };
    if (loop.readyState > 2 && !loop.paused) swap(); else loop.addEventListener('playing', swap, { once: true });
  };
  loop.src = filmUrl('drop', wide, 'mp4');
  if (window.scrollY > 40) { greet(); settle(); } else {
    root.classList.add('mk--wait');
    fall.src = filmUrl('fall', wide, 'mp4');
    fall.addEventListener('playing', () => fall.classList.add('is-on'), { once: true });
    const watch = () => { if (!alive) return; if (fall.currentTime > 0.52) greet(); else if (!settled) requestAnimationFrame(watch); };
    fall.play().then(watch).catch(() => { greet(); settle(); });
    fall.addEventListener('ended', settle, { once: true });
    setTimeout(() => { if (alive && !fall.classList.contains('is-on')) { greet(); settle(); } }, 3500);
  }
  // A phone in low-power mode refuses autoplay until a touch.
  on(window, 'touchend', () => { if (settled && !deep && loop.paused) loop.play().catch(() => {}); }, { passive: true });

  let ss = window.scrollY; let shown = true;
  const draw = (T, dt) => {
    ss += (window.scrollY - ss) * (1 - Math.exp(-dt * 7));
    if (Math.abs(window.scrollY - ss) < 0.2) ss = window.scrollY;
    const s = ss / H; const end = story.offsetTop + story.offsetHeight;
    const visible = ss < end;
    if (visible !== shown) { shown = visible; stage.style.visibility = near.style.visibility = words.style.visibility = visible ? '' : 'hidden'; }
    if (!visible) return;
    // At rest the picture breathes a few frames back and forth: the bud, the smoke and the cloth are never frozen.
    const breath = s > 0.35 ? smooth(0.35, 0.8, s) * (1.9 * Math.sin(T * 0.75) + 0.9 * Math.sin(T * 0.41 + 1)) : 0;
    cur = Math.min(FRAMES - 1, Math.max(0, pictureAt(s) + breath));
    unpack();
    film.style.opacity = paint(cur) ? smooth(0.02, 0.22, s).toFixed(3) : '0';
    if ((s > 0.3) !== deep) { deep = s > 0.3; if (settled) { if (deep) loop.pause(); else loop.play().catch(() => {}); } }
    if (s > 0.12 && !settled) { greet(); settle(); }
    const night = 1 - smooth(5.7, 6.2, s);
    dust(T, s, night * (s < 0.02 ? 0.6 : 1));
    near.style.opacity = night.toFixed(2);
    for (const q of dots) {
      const y = ((((q.y - s * q.s * 0.42 - T * 0.008) % 1) + 1) % 1) * (window.innerHeight + 2 * q.w) - q.w;
      q.el.style.transform = `translate3d(${(18 * Math.sin(T * 0.3 + q.p)).toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
    stage.style.setProperty('--dawn', smooth(6.75, 7.6, s).toFixed(3));
    hero.style.opacity = (1 - smooth(0.04, 0.26, s)).toFixed(3);
    hero.style.visibility = s > 0.3 ? 'hidden' : '';
    for (const line of lines) {
      const a = (s - line.from) / 0.62; const b = 1 - smooth(line.to - 0.02, line.to + 0.3, s); const showing = a > 0 && b > 0;
      if (showing !== line.on) { line.on = showing; line.el.classList.toggle('is-on', showing); }
      if (!showing) continue;
      line.el.style.setProperty('--o', (clamp01(a * 1.6) * b).toFixed(3));
      line.parts.forEach((part, i) => {
        const k = smooth(0, 1, a * 1.9 - (i / line.parts.length) * 0.9);
        part.style.opacity = (k * b).toFixed(3);
        part.style.transform = `translate3d(0,${((1 - k) * 26 - (1 - b) * 34).toFixed(1)}px,0)`;
      });
      if (line.day) line.el.style.translate = s > 6.8 ? `0 ${(-(s - 6.8) * H).toFixed(1)}px` : '';
    }
  };

  size();
  const sizes = new ResizeObserver(size);
  sizes.observe(stage);
  pull();
  let last = performance.now(); let T = 0;
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now; T += dt;
    draw(T, dt);
  };
  frame = requestAnimationFrame(tick);
  // A ring in the water where the page is touched.
  on(root, 'click', (e) => {
    if (e.target.closest('a,button') || ss / H > 5.8) return;
    const ring = document.createElement('div');
    ring.className = 'mk-ring';
    ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`;
    root.append(ring);
    ring.animate([{ transform: 'scale(.1)', opacity: 0.9 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.1,.6,.3,1)' }).onfinish = () => ring.remove();
  });

  return () => {
    alive = false;
    abort.abort();
    cancelAnimationFrame(frame);
    sizes.disconnect();
    off.forEach((fn) => fn());
    dots.forEach((q) => q.el.remove());
    unpacked.forEach((picture) => picture.close?.());
    unpacked.clear();
    for (const v of [loop, fall]) { v.pause(); v.removeAttribute('src'); v.load(); v.classList.remove('is-on'); }
    root.classList.remove('mk--wait', 'mk--ripple');
  };
};
