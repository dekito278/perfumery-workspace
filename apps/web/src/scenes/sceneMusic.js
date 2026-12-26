// Music for a designed perfume page that starts by itself (Dekito, 26 Dec 2026: "saya mau musiknya auto menyala").
//
// Browsers play no sound before the visitor has touched the site. So it is tried at once — a buyer who came from the
// catalogue has already tapped, and hears it straight away — and otherwise it starts on the first tap, click or key.
// A visitor who turns it off keeps it off on the next visit.

const KEY = 'solivagant.music';
const wantsMusic = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };
const remember = (value) => { try { localStorage.setItem(KEY, value); } catch { /* private mode: only this visit */ } };

/** `loop`: seconds of music in the file, which carries half a second of the loop on either side of it. */
export const createMusic = ({ src, loop, volume = 0.8, onChange }) => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  let ctx = null; let out = null; let ready = null; let playing = false; let alive = true;
  const FIRST = ['pointerup', 'touchend', 'click', 'keydown'];

  const prepare = () => {
    if (ready) return ready;
    ctx = new Ctx();
    ready = (async () => {
      const answer = await fetch(src);
      if (!answer.ok) throw new Error(`music ${answer.status}`);
      const bytes = await answer.arrayBuffer();
      const audio = await new Promise((yes, no) => { ctx.decodeAudioData(bytes, yes, no); });
      if (!alive) return;
      out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination);
      const track = ctx.createBufferSource();
      track.buffer = audio; track.loop = true; track.loopStart = 0.25; track.loopEnd = 0.25 + loop;
      track.connect(out); track.start(0, 0.45);
    })();
    ready.catch(() => { ready = null; ctx?.close().catch(() => {}); ctx = null; });
    return ready;
  };
  const fade = (to, time) => { const now = ctx.currentTime; out.gain.cancelScheduledValues(now); out.gain.setTargetAtTime(to, now, time); };
  const set = (value) => { playing = value; onChange?.(value); };

  const start = async () => {
    const loading = prepare();
    // Asked for inside the tap itself: a phone forgets the tap by the time the file has arrived.
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    await loading;
    if (!alive || !ctx) return false;
    if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((r) => { setTimeout(r, 400); })]);
    if (!alive || ctx?.state !== 'running') return false;
    fade(volume, 0.6);
    set(true);
    unlisten();
    return true;
  };
  const stop = () => { if (out) fade(0, 0.25); set(false); };

  const onFirst = (event) => {
    if (event.target?.closest?.('[data-music-toggle]')) return; // the button answers for itself
    start().catch(() => {});
  };
  const listen = () => FIRST.forEach((type) => window.addEventListener(type, onFirst, { passive: true }));
  function unlisten() { FIRST.forEach((type) => window.removeEventListener(type, onFirst)); }
  const onHide = () => { if (!ctx || !playing) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); };

  return {
    supported: Boolean(Ctx),
    begin() {
      document.addEventListener('visibilitychange', onHide);
      if (!Ctx || !wantsMusic()) return;
      listen();
      // hasBeenActive is missing on older phones; there it is simply tried.
      if (navigator.userActivation?.hasBeenActive !== false) start().catch(() => {});
    },
    async toggle() {
      unlisten();
      if (playing) { remember('off'); stop(); return true; }
      remember('on');
      return start();
    },
    destroy() {
      alive = false;
      unlisten();
      document.removeEventListener('visibilitychange', onHide);
      const c = ctx;
      if (c && out && playing) { fade(0, 0.12); setTimeout(() => c.close().catch(() => {}), 500); } else c?.close().catch(() => {});
      ctx = null;
    },
  };
};
