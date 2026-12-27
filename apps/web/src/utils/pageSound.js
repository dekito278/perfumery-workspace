// A soft "whoosh" on every page change in the shop (Dekito, 28 Dec 2026: "tiap pindah halaman ada sound effect
// transisi"). Made in the browser (filtered noise, half a second, quiet): no file to download. It only plays
// while the background music has sound, so a visitor who turned the music off hears nothing either.
//
// Browsers (iPhone above all) open audio only inside a touch, so the audio is woken on every touch and key;
// the page change itself comes a moment later, outside the touch.
const Ctx = typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext;
let ctx = null;

const wake = () => {
  if (!Ctx) return;
  ctx ||= new Ctx();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
};
if (Ctx) ['pointerup', 'touchend', 'keydown'].forEach((type) => window.addEventListener(type, wake, { capture: true, passive: true }));

const LENGTH = 0.55; // seconds
const LOUDNESS = 0.07; // peak gain: under the music, not over it

export const playPageSound = () => {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * LENGTH), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  // A band of air sweeping up, like a page turning past.
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.9;
  band.frequency.setValueAtTime(450, now);
  band.frequency.exponentialRampToValueAtTime(2600, now + LENGTH * 0.7);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(LOUDNESS, now + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + LENGTH);
  noise.connect(band).connect(gain).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + LENGTH);
};
