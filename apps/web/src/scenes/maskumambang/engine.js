// What moves on the Maskumambang page: four short looping films (rendered in design/maskumambang/render) that the
// scroll fades and flies through, and Udan Mas. Plain DOM work outside React, so scrolling never re-renders the page.

const ROOT = '/brand/scenes/maskumambang';
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const noise = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };

export const filmUrl = (name, wide, ext) => `${ROOT}/${name}${wide ? '-wide' : ''}.${ext}`;

/** Starts the scene inside `root` and returns the function that stops it. `still`: posters only, nothing moves. */
export const startStage = (root, { wide, still }) => {
  const $ = (s) => root.querySelector(s);
  const stage = $('.mk-stage');
  const near = $('.mk-near');
  const off = [];
  const on = (target, type, fn, options) => { target.addEventListener(type, fn, options); off.push(() => target.removeEventListener(type, fn, options)); };
  let alive = true;

  const films = {};
  root.querySelectorAll('[data-film]').forEach((el) => { films[el.dataset.film] = { el, name: el.dataset.film, video: null, want: false, url: '' }; });
  // Fetched whole, just before it is needed: a film that streams stutters at the loop point.
  const load = async (film) => {
    if (film.video || still) return;
    const v = document.createElement('video');
    film.video = v;
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.onplaying = () => v.classList.add('is-on');
    film.el.append(v);
    const src = filmUrl(film.name, wide, 'mp4');
    try {
      const answer = await fetch(src);
      if (!answer.ok) throw new Error(String(answer.status));
      const blob = await answer.blob();
      if (!alive) return;
      film.url = URL.createObjectURL(blob);
      v.src = film.url;
    } catch {
      if (!alive) return;
      v.src = src;
    }
    if (film.want) v.play().catch(() => {});
  };
  const see = (film, yes) => {
    if (film.want === yes) return;
    film.want = yes;
    if (!film.video?.src) return;
    if (yes) film.video.play().catch(() => {}); else film.video.pause();
  };
  // A phone in low-power mode refuses autoplay until a touch.
  const wake = () => Object.values(films).forEach((f) => { if (f.want && f.video?.src && f.video.paused) f.video.play().catch(() => {}); });
  on(window, 'touchend', wake, { passive: true });
  on(window, 'click', wake);

  let h = 1; let base = 0; let L = {};
  const measure = () => {
    h = window.innerHeight;
    base = root.getBoundingClientRect().top + window.scrollY;
    L = Object.fromEntries([...root.querySelectorAll('[data-scene]')].map((e) => [e.dataset.scene, { top: e.offsetTop, h: e.offsetHeight }]));
  };
  measure();
  const sizes = new ResizeObserver(measure);
  sizes.observe(root); sizes.observe(document.body);

  // Light specks close to the lens pass faster than the page, which is what gives the depth.
  const dots = still ? [] : Array.from({ length: wide ? 9 : 7 }, (_, i) => {
    const el = document.createElement('i');
    const w = 26 + noise(i) * 88;
    el.style.cssText = `width:${w}px;height:${w}px;left:${noise(i + 20) * 100}%;opacity:${0.25 + noise(i + 9) * 0.4}`;
    near.append(el);
    return { el, w, y: noise(i + 50), s: 1.25 + noise(i + 70) * 0.9, p: noise(i + 31) * 6 };
  });

  const put = (film, opacity, x, y, z) => {
    film.el.style.opacity = opacity.toFixed(3);
    if (opacity > 0) film.el.style.transform = `translate3d(${x.toFixed(2)}%,${y.toFixed(2)}%,0) scale(${z.toFixed(4)})`;
    see(film, opacity > 0.01);
  };

  let s = window.scrollY;
  let shown = true;
  const draw = (T, dt) => {
    const y = window.scrollY - base;
    s += (y - s) * (1 - Math.exp(-dt * 10));
    if (Math.abs(y - s) < 0.3) s = y;
    const at = (id, o) => L[id].top + o * h;
    const end = L.blanket.top + L.blanket.h;
    const visible = s < end + 40;
    if (visible !== shown) { shown = visible; stage.style.visibility = near.style.visibility = visible ? '' : 'hidden'; }
    if (!visible) { Object.values(films).forEach((f) => see(f, false)); return; }
    const a = smooth(0, at('birth', 0), s);
    const b = smooth(at('birth', 0.28), at('mother', -0.12), s);
    const c = smooth(at('mother', 0.5), at('prayer', -0.02), s);
    const d = smooth(at('prayer', 0.1), at('blanket', 0), s);
    const sway = Math.sin(T * 0.33) * 0.5;
    if (wide) {
      put(films.drop, 1 - smooth(0.72, 1, b), sway * 0.6, 0, mix(1.03, 1.2, a) * (1 + b * b * 3.2));
      put(films.flower, smooth(0.5, 1, b) * (1 - smooth(0.45, 1, c)), -sway * 0.4, 0, mix(1.35, 1.03, b) * (1 + c * c * 0.8));
      put(films.calm, smooth(0.35, 0.9, c), 0, 0, mix(1.2, 1.03, c) * (1 + d * 0.05));
    } else {
      // On a short phone the drop moves up into the space between the name and the words under it.
      const H = stage.clientHeight;
      const y0 = Math.max(-19, Math.min(0, (((0.27 * h + h - 215) / 2) / H - 0.546) * 100));
      const z0 = Math.max(1.02, 1.03 + 2 * (Math.abs(y0) / 100 - (H - h) / H));
      put(films.drop, 1 - smooth(0.72, 1, b), sway, mix(y0, 25, a) * (1 - b) + b * 3, mix(z0, 1.54, a) * (1 + b * b * 3.4));
      put(films.flower, smooth(0.5, 1, b) * (1 - smooth(0.45, 1, c)), -sway, mix(4, -3, smooth(at('mother', -0.3), at('prayer', 0), s)), mix(1.5, 1.07, b) * (1 + c * c * 0.9));
      put(films.calm, smooth(0.35, 0.9, c), 0, -6 * c, mix(1.26, 1.13, c) * (1 + d * 0.05));
    }
    if (s > at('birth', -0.6)) load(films.flower);
    if (s > at('mother', -0.4)) load(films.calm);
    if (s > at('prayer', -0.6)) load(films.silk);
    see(films.silk, s > at('blanket', -1.1) && s < end);
    if (still) return;
    films.silk.el.style.transform = `scale(${mix(wide ? 1.12 : 1.22, 1.02, smooth(at('blanket', -0.8), at('blanket', 0.8), s)).toFixed(4)})`;
    const gone = smooth(at('blanket', -0.9), at('blanket', -0.3), s);
    near.style.opacity = (1 - gone).toFixed(2);
    if (gone < 1) dots.forEach((q) => {
      const k = (((q.y - (s / h) * q.s * 0.42 - T * 0.008) % 1) + 1) % 1;
      q.el.style.transform = `translate3d(${(18 * Math.sin(T * 0.3 + q.p)).toFixed(1)}px,${(k * (h + 2 * q.w) - q.w).toFixed(1)}px,0)`;
    });
  };

  load(films.drop);
  let frame = 0;
  if (still) {
    const once = () => draw(1, 9);
    once();
    on(window, 'scroll', once, { passive: true });
    on(window, 'resize', once);
  } else {
    let last = performance.now(); let T = 0;
    const loop = (now) => {
      frame = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now; T += dt;
      draw(T, dt);
    };
    frame = requestAnimationFrame(loop);
    // A ring in the water where the page is touched.
    on(root, 'click', (e) => {
      if (e.target.closest('a,button') || e.clientY > (L.blanket.top + base - window.scrollY)) return;
      const ring = document.createElement('div');
      ring.className = 'mk-ring';
      ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`;
      root.append(ring);
      ring.animate([{ transform: 'scale(.1)', opacity: 0.9 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 1500, easing: 'cubic-bezier(.1,.6,.3,1)' }).onfinish = () => ring.remove();
    });
  }

  return () => {
    alive = false;
    cancelAnimationFrame(frame);
    sizes.disconnect();
    off.forEach((fn) => fn());
    dots.forEach((q) => q.el.remove());
    Object.values(films).forEach((f) => { if (f.video) { f.video.pause(); f.video.remove(); } if (f.url) URL.revokeObjectURL(f.url); });
  };
};
