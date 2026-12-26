// What moves on the Ayang-ayang page (Dekito, 26 Dec 2026: "gas"). One journey that the scroll plays: the name in the
// mist of a window; white petals in mint moonlight and one white flower the camera goes towards, which keeps drifting
// away; the light warms to amber and the petals turn to gold dust; the bottle from his own photos at the end, on cream.
// The pictures are rendered in design/ayang-ayang/render. Plain DOM work outside React, so scrolling never re-renders.

const ROOT = '/brand/scenes/ayang-ayang';
const FRAMES = 226;
// Which picture stands at which depth of the page, in screens. A monotone curve runs through them, so the speed never jumps.
const KEY = [[0, 0], [0.3, 6], [0.9, 26], [1.6, 50], [2.4, 80], [3.1, 98], [3.8, 120], [4.5, 145], [5.2, 170], [5.8, 196], [6.3, 212], [6.9, FRAMES - 1]];
const KEEP = 9; // unpacked pictures on either side of the reader: a picture of the film is a few MB in memory

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const noise = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));

export const frameUrl = (i, wide) => `${ROOT}/${wide ? 'jw' : 'j'}/${String(i).padStart(3, '0')}.webp`;
export const musicUrl = `${ROOT}/ayang.mp3`;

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
  const stage = $('.ay-stage'); const near = $('.ay-near'); const story = $('.ay-story'); const hero = $('.ay-hero');
  const words = $('.ay-lines'); const film = $('.ay-film'); const dustCanvas = $('.ay-dust');
  const lines = [...root.querySelectorAll('.ay-line')].map((el) => ({
    el, from: Number(el.dataset.from), to: Number(el.dataset.to), parts: [...el.querySelectorAll('.ay-small, .ay-w')], day: el.classList.contains('ay-line--day'), on: false,
  }));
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

  // The name comes out of the mist on the glass once, on arrival.
  root.classList.add('ay--mist');
  const clear = setTimeout(() => { root.classList.remove('ay--mist'); root.classList.add('ay--clear'); }, 120);

  if (still) {
    root.classList.add('ay--still');
    const picture = new Image();
    picture.onload = () => { if (!alive) return; size(); cover(picture, 1); film.style.opacity = '1'; };
    picture.src = frameUrl(40, wide);
    return () => { alive = false; clearTimeout(clear); picture.onload = null; root.classList.remove('ay--still', 'ay--mist', 'ay--clear'); };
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

  // Specks of light that never stop: moonlit white at first, gold once the amber comes.
  const dg = dustCanvas.getContext('2d');
  const specks = Array.from({ length: wide ? 60 : 44 }, (_, i) => ({ x: noise(i), y: noise(i + 60), z: 0.35 + noise(i + 90) * 1.3, p: noise(i + 30) * 6.28, r: i % 6 ? 0.6 + noise(i + 7) * 1.1 : 2.2 + noise(i + 7) * 3 }));
  const dust = (T, s, o) => {
    const w = dustCanvas.width; const h = dustCanvas.height; const u = h / 500;
    dg.clearRect(0, 0, w, h);
    if (o <= 0) return;
    const warm = smooth(3.4, 4.6, s);
    const small = `rgb(${mix([222, 246, 238], [255, 214, 150], warm)})`; const big = `rgb(${mix([170, 225, 210], [255, 170, 90], warm)})`;
    for (const q of specks) {
      // they drift down like petals, and down faster as the page goes down
      const y = ((((q.y + s * q.z * 0.35 + T * 0.012 * q.z) % 1) + 1) % 1) * 1.1 - 0.05;
      const a = o * (0.35 + 0.35 * Math.sin(T * 0.9 + q.p));
      if (a <= 0.02) continue;
      dg.globalAlpha = q.r > 2 ? a * 0.3 : a; dg.fillStyle = q.r > 2 ? big : small;
      dg.beginPath(); dg.arc((q.x + 0.03 * Math.sin(T * 0.3 + q.p)) * w, y * h, q.r * u, 0, 7); dg.fill();
    }
  };
  // Soft blurs close to the lens pass faster than the page, which is what gives the depth.
  const dots = Array.from({ length: wide ? 8 : 6 }, (_, i) => {
    const el = document.createElement('i'); const w = 30 + noise(i) * 90;
    el.style.cssText = `width:${w}px;height:${w}px;left:${noise(i + 20) * 100}%;opacity:${0.2 + noise(i + 9) * 0.3}`;
    near.append(el);
    return { el, w, y: noise(i + 50), s: 1.25 + noise(i + 70) * 0.9, p: noise(i + 31) * 6 };
  });

  let ss = window.scrollY; let shown = true;
  const draw = (T, dt) => {
    ss += (window.scrollY - ss) * (1 - Math.exp(-dt * 7));
    if (Math.abs(window.scrollY - ss) < 0.2) ss = window.scrollY;
    const s = ss / H; const end = story.offsetTop + story.offsetHeight;
    const visible = ss < end;
    if (visible !== shown) { shown = visible; stage.style.visibility = near.style.visibility = words.style.visibility = visible ? '' : 'hidden'; }
    if (!visible) return;
    // At rest the picture breathes a few frames back and forth, so the petals never freeze; even before the first scroll.
    const breath = (0.6 + smooth(0.2, 0.8, s)) * (1.4 * Math.sin(T * 0.7) + 0.7 * Math.sin(T * 0.43 + 1)) + (s < 0.2 ? 2 : 0);
    cur = Math.min(FRAMES - 1, Math.max(0, pictureAt(s) + breath));
    unpack();
    film.style.opacity = paint(cur) ? '1' : '0';
    const night = 1 - smooth(5.5, 6.0, s);
    dust(T, s, night);
    near.style.opacity = night.toFixed(2);
    stage.style.setProperty('--warm', smooth(3.4, 4.6, s).toFixed(3));
    for (const q of dots) {
      const y = ((((q.y + s * q.s * 0.3 + T * 0.01) % 1) + 1) % 1) * (window.innerHeight + 2 * q.w) - q.w;
      q.el.style.transform = `translate3d(${(18 * Math.sin(T * 0.3 + q.p)).toFixed(1)}px,${y.toFixed(1)}px,0)`;
    }
    stage.style.setProperty('--dawn', smooth(6.85, 7.6, s).toFixed(3));
    hero.style.opacity = (1 - smooth(0.04, 0.3, s)).toFixed(3);
    hero.style.visibility = s > 0.34 ? 'hidden' : '';
    for (const line of lines) {
      const a = (s - line.from) / 0.62; const b = 1 - smooth(line.to - 0.02, line.to + 0.3, s); const showing = a > 0 && b > 0;
      if (showing !== line.on) { line.on = showing; line.el.classList.toggle('is-on', showing); }
      if (!showing) continue;
      line.el.style.setProperty('--o', (clamp01(a * 1.6) * b).toFixed(3));
      line.parts.forEach((part, i) => {
        const k = smooth(0, 1, a * 1.9 - (i / line.parts.length) * 0.9);
        part.style.opacity = (k * b).toFixed(3);
        // words come out of a haze, like the name did
        part.style.filter = k < 0.98 ? `blur(${((1 - k) * 6).toFixed(1)}px)` : '';
        part.style.transform = `translate3d(0,${((1 - k) * 18 - (1 - b) * 30).toFixed(1)}px,0)`;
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

  return () => {
    alive = false;
    clearTimeout(clear);
    abort.abort();
    cancelAnimationFrame(frame);
    sizes.disconnect();
    dots.forEach((q) => q.el.remove());
    unpacked.forEach((picture) => picture.close?.());
    unpacked.clear();
    root.classList.remove('ay--mist', 'ay--clear');
  };
};
