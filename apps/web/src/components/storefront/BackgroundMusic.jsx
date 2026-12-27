import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { musicAllowedOn } from '@/utils/musicPages.js';
import { SWELL_PEAK_S, audioContext, playTransitionSound } from '@/utils/pageSound.js';

// Background music in the shop (Dekito, 27–28 Dec 2026): one track on every shop page except a perfume's own page,
// at one volume. Going into a perfume page a soft swell (pageSound.js) rises while the music slips out under it;
// coming back, the music returns gently. A small floating pill shows what is playing and pauses it; a pause holds
// for the visit.
//
// It is our own audio file, not a YouTube player (28 Dec 2026): the player cost a slow phone 3–4 MB and doubled
// the load time before a note was heard, streamed video nobody saw, and only took whole volume steps. The file
// plays through the audio context, so fades are smooth on every phone (iPhone ignores an element's volume).
// Nothing is downloaded before the page has finished loading, and only what is listened to is fetched.
// A browser that allows sound straight away (a returning visitor) plays it then; otherwise the first tap, click
// or key starts it. A visitor with data saver on gets the pill only.
export const MUSIC_SRC = '/brand/music/udan-mas.m4a';
export const MUSIC_TITLE = 'Gendhing Udan Mas';
const VOLUME = 0.3; // the file is mastered loud (about −15 dBFS); this matches what the YouTube player gave
const RETURN_S = 1.8;
const PAUSE_S = 0.25;
const OFF_KEY = 'solivagant.music.off';
// Only these start sound: a scroll or swipe never counts as a touch for the browser.
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];

const BackgroundMusic = () => {
  const { t } = useTranslate();
  const { pathname } = useLocation();
  const allowed = musicAllowedOn(pathname);
  const audioRef = useRef(null);
  const gainRef = useRef(null);
  const leaveRef = useRef(null);
  // waiting = no sound yet; playing = sound wanted; paused = the visitor turned it off (or saves data).
  const [intent, setIntent] = useState(() => (sessionStorage.getItem(OFF_KEY) || navigator.connection?.saveData ? 'paused' : 'waiting'));
  const live = useRef({ intent, allowed });
  live.current = { intent, allowed };
  const [loaded, setLoaded] = useState(document.readyState === 'complete');
  const [failed, setFailed] = useState(false);
  // Sound really comes out: the element plays and the audio context runs. Until then the pill does not claim it
  // and every touch asks again.
  const [heard, setHeard] = useState(false);

  // The element and its route through the audio context, made on the first start.
  const player = () => {
    if (audioRef.current) return audioRef.current;
    const audio = new Audio();
    audio.loop = true;
    audio.preload = 'none';
    audio.src = MUSIC_SRC;
    const ctx = audioContext();
    if (ctx) {
      gainRef.current = ctx.createGain();
      gainRef.current.gain.value = VOLUME;
      ctx.createMediaElementSource(audio).connect(gainRef.current).connect(ctx.destination);
    } else audio.volume = VOLUME;
    const update = () => setHeard(!audio.paused && (!ctx || ctx.state === 'running'));
    ['playing', 'pause'].forEach((type) => audio.addEventListener(type, update));
    ctx?.addEventListener('statechange', update);
    audio.addEventListener('error', () => setFailed(true));
    audioRef.current = audio;
    return audio;
  };

  const setGain = (value) => {
    const node = gainRef.current;
    if (!node) return;
    node.gain.cancelScheduledValues(0);
    node.gain.value = value;
  };
  // The ear hears loudness, not gain, so the cube root moves evenly; drawn as a curve on the audio thread, so a
  // busy page cannot make it stutter. It starts from wherever the gain is now (a fade caught halfway turns round).
  const rampTo = (target, seconds) => {
    const node = gainRef.current;
    if (!node) return;
    const from = Math.cbrt(node.gain.value);
    const to = Math.cbrt(target);
    const curve = Float32Array.from({ length: 32 }, (_, i) => (from + ((to - from) * i) / 31) ** 3);
    node.gain.cancelScheduledValues(0);
    node.gain.setValueCurveAtTime(curve, node.context.currentTime, seconds);
  };
  const fadeOut = (seconds) => {
    clearTimeout(leaveRef.current);
    rampTo(0, seconds);
    leaveRef.current = setTimeout(() => audioRef.current?.pause(), seconds * 1000 + 50);
  };

  const refused = () => { if (live.current.intent === 'playing') setIntent('waiting'); };
  const onPlayError = (error) => { if (error?.name === 'NotAllowedError') refused(); };

  // Sound on, asked for inside the touch itself (a phone forgets the touch once anything is awaited).
  const start = () => {
    sessionStorage.removeItem(OFF_KEY);
    clearTimeout(leaveRef.current);
    const audio = player();
    const ctx = audioContext();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (audio.paused) setGain(VOLUME);
    setIntent('playing');
    audio.play().then(async () => {
      if (!ctx || ctx.state === 'running') return;
      await Promise.race([ctx.resume().catch(() => {}), new Promise((done) => { setTimeout(done, 500); })]);
      if (ctx.state !== 'running') { audio.pause(); refused(); }
    }, onPlayError);
  };

  const pause = () => {
    sessionStorage.setItem(OFF_KEY, '1');
    setIntent('paused');
  };

  useEffect(() => {
    if (loaded) return undefined;
    const onLoad = () => setLoaded(true);
    window.addEventListener('load', onLoad, { once: true });
    return () => window.removeEventListener('load', onLoad);
  }, [loaded]);

  // Page or intent changed.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) {
      // The first try, once the page has finished loading, so the music never slows the page down.
      if (allowed && loaded && intent === 'waiting') start();
      return;
    }
    if (allowed && intent === 'playing') {
      // Back from a perfume page (or caught on the way out): come in gently.
      clearTimeout(leaveRef.current);
      if (audio.paused) { setGain(0); audio.play().catch(onPlayError); }
      rampTo(VOLUME, RETURN_S);
    } else if (intent === 'playing') {
      // Into a perfume page: the swell rises and the music slips out under it, gone by the swell's peak.
      if (!audio.paused) { playTransitionSound(); fadeOut(SWELL_PEAK_S); }
    } else if (!audio.paused) fadeOut(PAUSE_S);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, intent, loaded]);

  // Back from another tab or app (a phone stops the audio while it is away): carry on by itself.
  useEffect(() => {
    const onReturn = (event) => {
      if (document.visibilityState !== 'visible' || (event.type === 'pageshow' && !event.persisted)) return;
      if (audioRef.current && live.current.allowed && live.current.intent === 'playing') start();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('pageshow', onReturn);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('pageshow', onReturn);
      clearTimeout(leaveRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Until the sound is really heard, every real touch, click or key on a shop page asks for it again.
  useEffect(() => {
    if (intent === 'paused' || heard || !allowed) return undefined;
    const onGesture = (event) => {
      if (event.target.closest?.('[data-background-music]')) return; // the pill's own button handles itself
      start();
    };
    GESTURES.forEach((type) => window.addEventListener(type, onGesture));
    return () => GESTURES.forEach((type) => window.removeEventListener(type, onGesture));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, heard, allowed]);

  if (!MUSIC_SRC || failed) return null;

  const playing = intent === 'playing' && heard;

  return (
    <div data-background-music aria-hidden={!allowed || undefined} className={`bgm${allowed ? ' is-shown' : ''}${playing ? ' is-playing' : ''}`}>
      <button type="button" className="bgm__btn" onClick={playing ? pause : start} aria-label={playing ? t('music.pause') : t('music.play')}>
        <span className="bgm__bars" aria-hidden="true"><i /><i /><i /><i /></span>
        <Play className="bgm__play" aria-hidden="true" />
        <Pause className="bgm__pause" aria-hidden="true" />
      </button>
      <span className="bgm__text" aria-live="polite">
        <span className="bgm__label">{playing ? t('music.playing') : t('music.idle')}</span>
        <span className="bgm__title">{MUSIC_TITLE}</span>
      </span>
    </div>
  );
};

export default BackgroundMusic;
