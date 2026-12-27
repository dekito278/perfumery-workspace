import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { musicAllowedOn } from '@/utils/musicPages.js';
import { SWELL_PEAK_S, playTransitionSound } from '@/utils/pageSound.js';

// Background music in the shop (Dekito, 27–28 Dec 2026): one YouTube video on every shop page except a perfume's
// own page. One volume, always the same. Going into a perfume page a soft swell (pageSound.js) rises while the
// music slips out under it; coming back, the music returns gently. It tries to start with sound as soon as the
// page opens; most browsers refuse a first visit until the visitor touches the page, so it plays muted and the
// first tap, click or key turns the sound on. Back from another tab or app, it carries on by itself. A small
// floating pill shows what is playing and pauses it; a pause holds for the visit.
export const MUSIC_VIDEO_ID = 'fpGOOJidaXo';
const VOLUME = 30; // of 100, the same from the first second
// The player takes whole steps only, and the last ones (3, 2, 1) are the ones heard as steps: a fade starts or
// stops at FLOOR, and the step to silence happens under the swell.
const FLOOR = 3;
const SLIP_OUT_MS = SWELL_PEAK_S * 1000;
const RETURN_MS = 1800;
const OFF_KEY = 'solivagant.music.off';
// Only these start sound: a scroll or swipe never counts as a touch for the browser (pointerdown did, and the
// sound it asked for was refused).
const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];

const BackgroundMusic = () => {
  const { t } = useTranslate();
  const { pathname } = useLocation();
  const allowed = musicAllowedOn(pathname);
  const frameRef = useRef(null);
  const fadeRef = useRef(null);
  const checkRef = useRef(null);
  const playerRef = useRef({ state: -1, muted: true }); // as the player last reported it
  const levelRef = useRef(VOLUME); // the volume the player should be at, now
  // waiting = no sound yet (playing muted); playing = sound on; paused = the visitor turned it off.
  const [intent, setIntent] = useState(() => (sessionStorage.getItem(OFF_KEY) ? 'paused' : 'waiting'));
  const live = useRef({ intent, allowed });
  live.current = { intent, allowed };
  // The player is only created on the first music page, and then kept so music resumes where it was.
  const [mounted, setMounted] = useState(allowed);
  const [title, setTitle] = useState('');
  const [failed, setFailed] = useState(false);
  // The player says it is playing with sound. Until then the pill does not claim it and every touch asks again.
  const [heard, setHeard] = useState(false);

  const send = (func, args = []) => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
  const setLevel = (level) => { levelRef.current = level; send('setVolume', [Math.round(level)]); };
  const stopFade = () => { clearInterval(fadeRef.current); fadeRef.current = null; };

  // The ear hears loudness, not the volume number, so the cube root is faded. Timed by the clock, so a busy
  // page cannot hold it at half volume.
  const fadeTo = (target, ms, then) => {
    stopFade();
    const from = Math.cbrt(levelRef.current);
    const to = Math.cbrt(target);
    const startedAt = performance.now();
    fadeRef.current = setInterval(() => {
      const progress = Math.min(1, (performance.now() - startedAt) / ms);
      setLevel((from + (to - from) * progress) ** 3);
      if (progress === 1) { stopFade(); then?.(); }
    }, 25);
  };

  // Did the browser really give sound? A refusal can leave the video unstarted without a word (seen live,
  // 28 Dec 2026: silent, the pill saying "playing"), and a slow phone can take seconds to start. So: look every
  // 1.5 s; sound playing = done; muted or paused = refused; still loading = look again, up to 9 s. Refused means
  // play on muted and let the next touch ask again.
  const confirmSound = (tries = 6) => {
    clearTimeout(checkRef.current);
    checkRef.current = setTimeout(() => {
      const { intent: wanted, allowed: here } = live.current;
      if (wanted !== 'playing' || !here) return;
      const { state, muted } = playerRef.current;
      if (state === 1 && !muted) return;
      if (!muted && state !== 2 && tries > 1) { confirmSound(tries - 1); return; }
      send('mute');
      send('playVideo');
      setIntent('waiting');
    }, 1500);
  };

  // Sound on, at the one volume, at once.
  const start = () => {
    sessionStorage.removeItem(OFF_KEY);
    stopFade();
    setLevel(VOLUME);
    send('unMute');
    send('playVideo');
    setIntent('playing');
    confirmSound();
  };

  const pause = () => {
    sessionStorage.setItem(OFF_KEY, '1');
    setIntent('paused');
  };

  useEffect(() => { if (allowed) setMounted(true); }, [allowed]);

  // Page or intent changed.
  useEffect(() => {
    if (!mounted) return;
    if (allowed && intent === 'playing') {
      send('playVideo');
      // Back from a perfume page: come in from the floor, not from silence (0→1→2 is heard as steps).
      if (levelRef.current < VOLUME) { if (levelRef.current < FLOOR) setLevel(FLOOR); fadeTo(VOLUME, RETURN_MS); }
    } else if (allowed && intent === 'waiting') {
      send('playVideo'); // muted until a touch
    } else if (intent === 'playing') {
      // Into a perfume page: the swell rises and the music slips out under it, gone by the swell's peak.
      playTransitionSound();
      fadeTo(FLOOR, SLIP_OUT_MS, () => { setLevel(0); send('pauseVideo'); });
    } else {
      stopFade();
      levelRef.current = VOLUME;
      send('pauseVideo');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, intent, mounted]);

  // Back from another tab or app (a phone pauses the video while it is away): carry on by itself.
  useEffect(() => {
    if (!mounted) return undefined;
    const onReturn = (event) => {
      if (document.visibilityState !== 'visible' || (event.type === 'pageshow' && !event.persisted)) return;
      const { intent: wanted, allowed: here } = live.current;
      if (!here) return;
      if (wanted === 'playing') start();
      else if (wanted === 'waiting') send('playVideo');
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('pageshow', onReturn);
    return () => {
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('pageshow', onReturn);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // Until the sound is really heard, every real touch, click or key on a shop page asks for it again (a touch
  // while a refused start was still being checked used to be lost, live 28 Dec 2026).
  useEffect(() => {
    if (intent === 'paused' || heard || !mounted || !allowed) return undefined;
    const onGesture = (event) => {
      if (event.target.closest?.('[data-background-music]')) return; // the pill's own button handles itself
      if (fadeRef.current) return; // coming back from a perfume page: let it fade in
      start();
    };
    GESTURES.forEach((type) => window.addEventListener(type, onGesture));
    return () => GESTURES.forEach((type) => window.removeEventListener(type, onGesture));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, heard, mounted, allowed]);

  // What the player reports: its title, errors (a video that refuses embedding), and its state.
  useEffect(() => {
    const onMessage = (event) => {
      if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(event.origin)) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      const { intent: wanted, allowed: here } = live.current;
      if (data.event === 'onError') setFailed(true);
      // Ready: try sound straight away. A browser that allows it (a returning visitor) plays it now.
      if (data.event === 'onReady' && wanted === 'waiting' && here) start();
      const info = data.info || {};
      if (info.videoData?.title) setTitle(info.videoData.title);
      if (typeof info.playerState === 'number') playerRef.current.state = info.playerState;
      if (typeof info.muted === 'boolean') playerRef.current.muted = info.muted;
      setHeard(playerRef.current.state === 1 && !playerRef.current.muted);
      // Never louder or softer than the one volume (the first play once came out at full volume).
      if (wanted === 'playing' && here && !fadeRef.current && typeof info.volume === 'number' && Math.abs(info.volume - levelRef.current) > 2) {
        send('setVolume', [Math.round(levelRef.current)]);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      stopFade();
      clearTimeout(checkRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!MUSIC_VIDEO_ID || failed || !mounted) return null;

  const id = MUSIC_VIDEO_ID;
  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;
  const playing = intent === 'playing' && heard;

  return (
    <div data-background-music aria-hidden={!allowed || undefined} className={`bgm${allowed ? ' is-shown' : ''}${playing ? ' is-playing' : ''}`}>
      <iframe
        ref={frameRef}
        src={src}
        title={t('music.frameTitle')}
        allow="autoplay; encrypted-media"
        tabIndex={-1}
        aria-hidden="true"
        className="bgm__frame"
        onLoad={() => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')}
      />
      <button type="button" className="bgm__btn" onClick={playing ? pause : start} aria-label={playing ? t('music.pause') : t('music.play')}>
        <span className="bgm__bars" aria-hidden="true"><i /><i /><i /><i /></span>
        <Play className="bgm__play" aria-hidden="true" />
        <Pause className="bgm__pause" aria-hidden="true" />
      </button>
      <span className="bgm__text" aria-live="polite">
        <span className="bgm__label">{playing ? t('music.playing') : t('music.idle')}</span>
        {title ? <span className="bgm__title">{title}</span> : null}
      </span>
    </div>
  );
};

export default BackgroundMusic;
