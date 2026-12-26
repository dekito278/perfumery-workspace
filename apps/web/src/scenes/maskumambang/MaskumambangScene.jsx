import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslate } from '@/hooks/useTranslate.js';
import { createMusic } from '@/scenes/sceneMusic.js';
import { filmUrl, startStage } from '@/scenes/maskumambang/engine.js';
import '@/scenes/maskumambang/maskumambang.css';

// The opening of Maskumambang's page, agreed with Dekito on 26 Dec 2026: inside the womb, from the dark to the light.
// No picture of an unborn child and no sung tembang; the words are his own description (scenes/sceneLines.js).
// Under it comes the ordinary product page, in the light the scene ends on.

const media = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
const WIDE = '(min-width: 760px) and (min-aspect-ratio: 11/10)';

const Words = ({ text }) => text.split(' ').map((word, i) => (
  <React.Fragment key={`${i}-${word}`}>{i ? ' ' : ''}<span className="mk-w" style={{ '--i': i }}>{word}</span></React.Fragment>
));

const Film = ({ name, wide }) => (
  <div className="mk-film" data-film={name}><img src={filmUrl(name, wide, 'jpg')} alt="" decoding="async" /></div>
);

const MaskumambangScene = ({ name, tagline, facts, lines, children }) => {
  const { t } = useTranslate();
  const rootRef = useRef(null);
  const musicRef = useRef(null);
  const [wide, setWide] = useState(() => media(WIDE));
  const [playing, setPlaying] = useState(false);
  const still = useMemo(() => media('(prefers-reduced-motion: reduce)') || Boolean(navigator.connection?.saveData), []);

  useEffect(() => {
    const query = window.matchMedia?.(WIDE);
    if (!query?.addEventListener) return undefined;
    const turn = () => setWide(query.matches);
    query.addEventListener('change', turn);
    return () => query.removeEventListener('change', turn);
  }, []);

  useEffect(() => startStage(rootRef.current, { wide, still }), [wide, still]);

  // The sentences surface word by word; with reduced motion they simply stand there.
  useEffect(() => {
    if (still || !('IntersectionObserver' in window)) return undefined;
    const root = rootRef.current;
    root.classList.add('is-live');
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-seen');
      observer.unobserve(entry.target);
    }), { threshold: 0.35 });
    root.querySelectorAll('.mk-say').forEach((p) => observer.observe(p));
    return () => { observer.disconnect(); root.classList.remove('is-live'); };
  }, [still, lines]);

  useEffect(() => {
    const music = createMusic({ src: '/brand/scenes/maskumambang/udan-mas.mp3', loop: 61.44, onChange: setPlaying });
    musicRef.current = music;
    // After the first film has had the line to itself.
    const timer = window.setTimeout(() => music.begin(), 900);
    return () => { window.clearTimeout(timer); music.destroy(); };
  }, []);

  const toggleMusic = async () => {
    let ok = false;
    try { ok = await musicRef.current?.toggle(); } catch { ok = false; }
    if (!ok) toast.error(t('scene.musicFailed'), { position: 'top-center' });
  };

  return (
    <div className={`mk${wide ? ' mk--wide' : ''}`} ref={rootRef}>
      <div className="mk-stage" aria-hidden="true" key={wide ? 'wide' : 'tall'}>
        <Film name="drop" wide={wide} /><Film name="flower" wide={wide} /><Film name="calm" wide={wide} />
      </div>
      <div className="mk-near" aria-hidden="true" />
      <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
        <clipPath id="mk-hem" clipPathUnits="objectBoundingBox"><path d="M0 .024C.13-.004 .27 .002 .41 .02S.70 .041 .84 .018S.97 .006 1 .012V1H0Z" /></clipPath>
      </svg>

      <section className="mk-scene mk-hero" data-scene="hero">
        <div className="mk-name">
          <h1 aria-label={name}>{[...name].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i }}>{letter}</span>)}</h1>
          <div className="mk-mirror" aria-hidden="true">{name}</div>
        </div>
        <div className="mk-hero__words">
          {tagline ? <p className="mk-tag">{tagline}</p> : null}
          {facts ? <p className="mk-facts">{facts}</p> : null}
          {children}
        </div>
      </section>

      <section className="mk-scene mk-birth" data-scene="birth"><div className="mk-words"><div className="mk-veil" />
        <p className="mk-small">{lines.intro}</p>
        <p className="mk-say"><Words text={lines.birth} /></p>
      </div></section>
      <section className="mk-scene" data-scene="mother"><div className="mk-words"><div className="mk-veil" />
        <p className="mk-say"><Words text={lines.mother} /></p>
      </div></section>
      <section className="mk-scene" data-scene="prayer"><div className="mk-words"><div className="mk-veil" />
        <p className="mk-say"><Words text={lines.prayer} /></p>
      </div></section>
      <section className="mk-scene mk-blanket" data-scene="blanket">
        <div className="mk-shade" aria-hidden="true" />
        <div className="mk-silk" aria-hidden="true"><Film name="silk" wide={wide} key={wide ? 'wide' : 'tall'} /></div>
        <p className="mk-say"><Words text={lines.blanket} /></p>
      </section>

      <button type="button" className="mk-music" data-music-toggle aria-pressed={playing} aria-label={t(playing ? 'scene.musicOff' : 'scene.musicOn')} title={t(playing ? 'scene.musicOff' : 'scene.musicOn')} onClick={toggleMusic}>
        {playing ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default MaskumambangScene;
