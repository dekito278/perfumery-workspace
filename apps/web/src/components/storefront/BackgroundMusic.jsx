import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { musicAllowedOn } from '@/utils/musicPages.js';
import { playPageSound } from '@/utils/pageSound.js';

// Background music in the shop (Dekito, 27–28 Dec 2026): one YouTube video that plays on every shop page except
// a perfume's own page, where it fades out (that page may have its own music) and fades back in after. One
// volume, always the same. It tries to start with sound as soon as the page opens; most browsers refuse a
// first visit until the visitor touches the page, and then it plays muted and the first tap, click or key
// turns the sound on. A small floating pill shows what is playing and pauses it; a pause holds for the visit.
export const MUSIC_VIDEO_ID = 'fpGOOJidaXo';
const VOLUME = 30; // of 100, the same from the first second
const FADE_OUT_MS = 1200;
const FADE_BACK_MS = 1500;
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

  const send = (func, args = []) => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');

  // The ear hears loudness, not the volume number, so the cube root is faded (a straight 30→0 sounds loud and
  // then cuts out). Fractions every 25 ms, and a tick counts at most 50 ms so a busy page pauses the fade
  // instead of making it jump to its end.
  const fadeTo = (target, ms, then) => {
    clearInterval(fadeRef.current);
    const from = Math.cbrt(levelRef.current);
    const to = Math.cbrt(target);
    let progress = 0;
    let last = performance.now();
    fadeRef.current = setInterval(() => {
      const now = performance.now();
      progress = Math.min(1, progress + Math.min(now - last, 50) / ms);
      last = now;
      levelRef.current = (from + (to - from) * progress) ** 3;
      send('setVolume', [Math.round(levelRef.current * 100) / 100]);
      if (progress === 1) { clearInterval(fadeRef.current); fadeRef.current = null; then?.(); }
    }, 25);
  };

  // Sound on, at the one volume, at once.
  const start = () => {
    sessionStorage.removeItem(OFF_KEY);
    clearInterval(fadeRef.current);
    fadeRef.current = null;
    levelRef.current = VOLUME;
    send('setVolume', [VOLUME]);
    send('unMute');
    send('playVideo');
    setIntent('playing');
    // Did the browser allow sound? It may leave the video paused or unstarted without saying so (seen on the
    // live site, 28 Dec 2026: silent, the pill saying "playing"). If there is no sound, play on muted and let
    // the next touch ask again. Buffering counts as playing.
    clearTimeout(checkRef.current);
    checkRef.current = setTimeout(() => {
      const { state, muted } = playerRef.current;
      const { intent: wanted, allowed: here } = live.current;
      if (wanted === 'playing' && here && (muted || ![1, 3].includes(state))) { send('mute'); send('playVideo'); setIntent('waiting'); }
    }, 2000);
  };

  const pause = () => {
    sessionStorage.setItem(OFF_KEY, '1');
    setIntent('paused');
  };

  useEffect(() => { if (allowed) setMounted(true); }, [allowed]);

  // Page or intent changed: on a perfume's page fade out and pause; back on a shop page, fade back in.
  useEffect(() => {
    if (!mounted) return;
    if (allowed && intent === 'playing') { send('playVideo'); if (levelRef.current < VOLUME) fadeTo(VOLUME, FADE_BACK_MS); }
    else if (allowed && intent === 'waiting') send('playVideo'); // muted until a touch
    else if (intent === 'playing') fadeTo(0, FADE_OUT_MS, () => send('pauseVideo'));
    else { levelRef.current = VOLUME; send('pauseVideo'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, intent, mounted]);

  // A soft whoosh on every page change, while the music has sound (pageSound.js).
  const pathRef = useRef(pathname);
  useEffect(() => {
    const from = pathRef.current;
    if (from === pathname) return;
    pathRef.current = pathname;
    // Into, out of and between shop pages (a perfume page included); never inside Studio.
    if (live.current.intent === 'playing' && (musicAllowedOn(from) || musicAllowedOn(pathname))) playPageSound();
  }, [pathname]);

  // Until the sound is on, every real touch, click or key on a shop page asks for it again.
  useEffect(() => {
    if (intent !== 'waiting' || !mounted || !allowed) return undefined;
    const onGesture = (event) => {
      if (event.target.closest?.('[data-background-music]')) return; // the pill's own button handles itself
      start();
    };
    GESTURES.forEach((type) => window.addEventListener(type, onGesture));
    return () => GESTURES.forEach((type) => window.removeEventListener(type, onGesture));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, mounted, allowed]);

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
      if (wanted !== 'playing' || !here) return;
      // Never louder or softer than the one volume (the first play once came out at full volume).
      if (typeof info.volume === 'number' && !fadeRef.current && Math.abs(info.volume - levelRef.current) > 2) send('setVolume', [levelRef.current]);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      clearInterval(fadeRef.current);
      clearTimeout(checkRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!MUSIC_VIDEO_ID || failed || !mounted) return null;

  const id = MUSIC_VIDEO_ID;
  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;
  const playing = intent === 'playing';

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
