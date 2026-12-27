// The sound that carries the visitor into a perfume's own page (Dekito, 28 Dec 2026: the music's fade there sounded
// "patah-patah"). The background music has to leave there; this airy swell, made in the browser, rises over its
// short fade, then lets the perfume page begin. It runs on the audio thread, so a heavy page cannot stutter it.
//
// Browsers (iPhone above all) open audio only inside a touch, so the audio is woken on every touch and key;
// the page change itself comes a moment later, outside the touch.
const Ctx = typeof window === 'undefined' ? null : window.AudioContext || window.webkitAudioContext;
let ctx = null;

/** The shop's one audio context (the background music plays through it too), or null where there is none. */
export const audioContext = () => {
  if (Ctx) ctx ||= new Ctx();
  return ctx;
};
const wake = () => {
  if (audioContext()?.state !== 'running') ctx?.resume().catch(() => {});
};
if (Ctx) ['pointerup', 'touchend', 'keydown'].forEach((type) => window.addEventListener(type, wake, { capture: true, passive: true }));

const LENGTH = 1.6; // seconds in all
export const SWELL_PEAK_S = 0.38; // the music is gone by here
const LOUDNESS = 0.22; // peak gain: about as loud as the music it covers

const swell = () => {
  const now = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * LENGTH), ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  // A wide band of air drifting up and settling, like a curtain drawn.
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.7;
  band.frequency.setValueAtTime(320, now);
  band.frequency.exponentialRampToValueAtTime(1900, now + SWELL_PEAK_S + 0.35);
  band.frequency.exponentialRampToValueAtTime(900, now + LENGTH);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(LOUDNESS, now + SWELL_PEAK_S);
  gain.gain.setTargetAtTime(0.0001, now + SWELL_PEAK_S + 0.1, 0.3); // a long, soft tail
  noise.connect(band).connect(gain).connect(ctx.destination);
  noise.start(now);
  noise.stop(now + LENGTH);
};

// The touch that led here may have only just asked the audio to wake: then the swell starts once it is awake.
export const playTransitionSound = () => {
  if (!ctx) return;
  if (ctx.state === 'running') swell();
  else ctx.resume().then(swell, () => {});
};
