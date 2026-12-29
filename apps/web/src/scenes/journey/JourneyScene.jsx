import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslate } from '@/hooks/useTranslate.js';
import { createMusic } from '@/scenes/sceneMusic.js';
import { startStage } from '@/scenes/journey/engine.js';
import '@/scenes/day.css';
import '@/scenes/journey/journey.css';

// The opening of a journey page (Ayang-ayang, Lintang Asmoro): one rendered journey the scroll plays, from night to the
// cream the product page stands on, ending on the bottle from Dekito's own photos. No person is drawn; the words are his
// own description, cut by scenes/sceneLines.js and placed along the way by the perfume's scene.js (`beats`).

const media = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
const WIDE = '(min-width: 760px) and (min-aspect-ratio: 11/10)';

const Words = ({ text }) => text.split(' ').map((word, i) => (
  <React.Fragment key={`${i}-${word}`}>{i ? ' ' : ''}<span className="jr-w">{word}</span></React.Fragment>
));

const JourneyScene = ({ scene, name, tagline, facts, lines, children }) => {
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

  useEffect(() => startStage(rootRef.current, { scene, wide, still }), [scene, wide, still]);

  useEffect(() => {
    const music = createMusic({ src: scene.music, loop: scene.loop, onChange: setPlaying });
    musicRef.current = music;
    const timer = window.setTimeout(() => music.begin(), 900);
    return () => { window.clearTimeout(timer); music.destroy(); };
  }, [scene]);

  const toggleMusic = async () => {
    let ok = false;
    try { ok = await musicRef.current?.toggle(); } catch { ok = false; }
    if (!ok) toast.error(t('scene.musicFailed'), { position: 'top-center' });
  };

  return (
    <div className={`jr jr--${scene.slug}${wide ? ' jr--wide' : ''}`} ref={rootRef} key={wide ? 'wide' : 'tall'}>
      <div className="jr-stage" aria-hidden="true">
        <canvas className="jr-film" />
        <canvas className="jr-dust" />
      </div>
      <div className="jr-near" aria-hidden="true" />

      <div className="jr-story">
        <section className="jr-hero">
          <div className="jr-name">
            <h1 aria-label={name}>{name.split(' ').map((word, w, words) => {
              const start = words.slice(0, w).join(' ').length + (w ? 1 : 0);
              return (
                <React.Fragment key={w}>
                  {w ? ' ' : null}
                  <span className="jr-word" aria-hidden="true">{[...word].map((letter, i) => <span key={i} style={{ '--i': start + i }}>{letter}</span>)}</span>
                </React.Fragment>
              );
            })}</h1>
          </div>
          <div className="jr-hero__words">
            {tagline ? <p className="jr-tag">{tagline}</p> : null}
            {facts ? <p className="jr-facts">{facts}</p> : null}
            {children}
          </div>
        </section>
        <div className="jr-lines">
          {scene.beats.map(({ from, to, small, say, day }) => (
            <div key={say} className={`jr-line${day ? ' jr-line--day' : ''}`} data-from={from} data-to={to}>
              {small ? <p className="jr-small">{lines[small]}</p> : null}
              <p className="jr-say"><Words text={lines[say]} /></p>
            </div>
          ))}
        </div>
      </div>

      <button type="button" className="jr-music" data-music-toggle aria-pressed={playing} aria-label={t(playing ? 'scene.musicOff' : 'scene.musicOn')} title={t(playing ? 'scene.musicOff' : 'scene.musicOn')} onClick={toggleMusic}>
        {playing ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default JourneyScene;
