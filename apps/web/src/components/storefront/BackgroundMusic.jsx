import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pause, Play } from 'lucide-react';
import { useTranslate } from '@/hooks/useTranslate.js';
import { musicAllowedOn } from '@/utils/musicPages.js';

// Background music while browsing the shop (Dekito, 27 Dec 2026): one YouTube video that keeps playing
// across the home page, the catalogue, journal and the other browsing pages, and fades out (never cuts) on a
// product page, the cart/checkout/payment pages and everything else. Browsers never let a page start sound
// by itself, so the video starts muted and fades in on the visitor's first tap, click or key. A small
// floating pill shows what is playing and pauses it; a pause is remembered for the visit.
export const MUSIC_VIDEO_ID = 'fpGOOJidaXo';
const TARGET_VOLUME = 30; // of 100
const FADE_IN_MS = 5000;
const FADE_OUT_MS = 1200;
const OFF_KEY = 'solivagant.music.off';

const BackgroundMusic = () => {
  const { t } = useTranslate();
  const { pathname } = useLocation();
  const allowed = musicAllowedOn(pathname);
  const frameRef = useRef(null);
  const fadeRef = useRef(null);
  const volumeRef = useRef(0);
  // waiting = muted until the first gesture; playing = the visitor wants sound; paused = they turned it off.
  const [intent, setIntent] = useState(() => (sessionStorage.getItem(OFF_KEY) ? 'paused' : 'waiting'));
  // The player is only created on the first music page, and then kept so music resumes where it was.
  const [mounted, setMounted] = useState(allowed);
  const [title, setTitle] = useState('');
  const [failed, setFailed] = useState(false);

  const send = (func, args = []) => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');

  // The ear hears loudness, not the volume number: a straight 30→0 still sounds loud at 15 and then cuts out
  // (Dekito, 27 Dec 2026: "berhentinya delay"). Fading the cube root makes the drop sound even. The player
  // takes fractions, so every tick moves a little instead of whole steps (2→1→0 was heard as steps).
  // A tick counts at most 50 ms: when a heavy page holds the main thread, the fade waits for it and goes on
  // smoothly instead of jumping to the end (an audible cut: "kadang terputus").
  const fadeTo = (target, ms, then) => {
    clearInterval(fadeRef.current);
    const from = Math.cbrt(volumeRef.current);
    const to = Math.cbrt(target);
    let progress = 0;
    let last = performance.now();
    fadeRef.current = setInterval(() => {
      const now = performance.now();
      progress = Math.min(1, progress + Math.min(now - last, 50) / ms);
      last = now;
      volumeRef.current = (from + (to - from) * progress) ** 3;
      send('setVolume', [Math.round(volumeRef.current * 100) / 100]);
      if (progress === 1) { clearInterval(fadeRef.current); then?.(); }
    }, 25);
  };

  const start = () => {
    sessionStorage.removeItem(OFF_KEY);
    if (intent !== 'playing') { volumeRef.current = 0; send('setVolume', [0]); }
    send('unMute');
    setIntent('playing');
  };

  const pause = () => {
    sessionStorage.setItem(OFF_KEY, '1');
    setIntent('paused');
  };

  useEffect(() => { if (allowed) setMounted(true); }, [allowed]);

  // Route or intent changed: fade in on a music page, fade out and pause everywhere else.
  useEffect(() => {
    if (!mounted) return;
    if (allowed && intent === 'playing') { send('playVideo'); fadeTo(TARGET_VOLUME, FADE_IN_MS); }
    else if (allowed && intent === 'waiting') send('playVideo'); // still muted
    else fadeTo(0, intent === 'playing' ? FADE_OUT_MS : 800, () => send('pauseVideo'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, intent, mounted]);

  // The first gesture anywhere on a music page starts the fade-in, unless the visitor already turned it off.
  useEffect(() => {
    if (intent !== 'waiting' || !mounted) return undefined;
    const onGesture = (event) => {
      if (event.target.closest?.('[data-background-music]')) return; // the pill's own button handles itself
      start();
    };
    window.addEventListener('pointerdown', onGesture, { once: true });
    window.addEventListener('keydown', onGesture, { once: true });
    return () => {
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, mounted]);

  // The player reports its title and errors (e.g. a video that does not allow embedding) by postMessage.
  useEffect(() => {
    const onMessage = (event) => {
      if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(event.origin)) return;
      let data;
      try { data = JSON.parse(event.data); } catch { return; }
      if (data.event === 'onError') setFailed(true);
      const videoTitle = data.info?.videoData?.title;
      if (videoTitle) setTitle(videoTitle);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      clearInterval(fadeRef.current);
    };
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
