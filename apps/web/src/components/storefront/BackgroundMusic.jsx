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
const FADE_IN_MS = 6000;
const FADE_OUT_MS = 2500;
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

  const fadeTo = (target, ms, then) => {
    clearInterval(fadeRef.current);
    const steps = Math.max(1, Math.abs(target - volumeRef.current));
    fadeRef.current = setInterval(() => {
      volumeRef.current += Math.sign(target - volumeRef.current);
      send('setVolume', [volumeRef.current]);
      if (volumeRef.current === target) { clearInterval(fadeRef.current); then?.(); }
    }, ms / steps);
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
    else fadeTo(0, intent === 'playing' ? FADE_OUT_MS : 1200, () => send('pauseVideo'));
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
    <div data-background-music aria-hidden={!allowed || undefined} className={`${allowed ? '' : 'pointer-events-none opacity-0'} fixed bottom-4 left-4 z-40 flex max-w-[min(18rem,calc(100vw-2rem))] items-center gap-2 rounded-full border border-white/15 bg-black/70 py-1.5 pl-1.5 pr-3.5 text-[11px] text-white/85 shadow-lg backdrop-blur transition-opacity duration-700`}>
      <iframe
        ref={frameRef}
        src={src}
        title={t('music.frameTitle')}
        allow="autoplay; encrypted-media"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute h-px w-px opacity-0"
        onLoad={() => frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening' }), '*')}
      />
      <button
        type="button"
        onClick={playing ? pause : start}
        aria-label={playing ? t('music.pause') : t('music.play')}
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
      >
        {playing ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
      <span className="min-w-0 truncate" aria-live="polite">
        <span className="text-white/50">{playing ? t('music.playing') : t('music.idle')}</span>
        {title ? ` · ${title}` : ''}
      </span>
    </div>
  );
};

export default BackgroundMusic;
