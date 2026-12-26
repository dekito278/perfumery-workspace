import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslate } from '@/hooks/useTranslate.js';
import { createMusic } from '@/scenes/sceneMusic.js';
import { musicUrl, startStage } from '@/scenes/ayang-ayang/engine.js';
import '@/scenes/day.css';
import '@/scenes/ayang-ayang/ayang.css';

// The opening of Ayang-ayang's page, agreed with Dekito on 26 Dec 2026: sad, but warming. From a mint night to amber,
// as one journey the scroll plays (engine.js): a white flower that is never reached, petals that turn to gold, and the
// bottle from his photos at the end. No person is drawn; the words are his own description (scenes/sceneLines.js).

const media = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
const WIDE = '(min-width: 760px) and (min-aspect-ratio: 11/10)';

const Words = ({ text }) => text.split(' ').map((word, i) => (
  <React.Fragment key={`${i}-${word}`}>{i ? ' ' : ''}<span className="ay-w">{word}</span></React.Fragment>
));

const AyangScene = ({ name, tagline, facts, lines, children }) => {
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

  useEffect(() => {
    const music = createMusic({ src: musicUrl, loop: 58.1818, onChange: setPlaying });
    musicRef.current = music;
    const timer = window.setTimeout(() => music.begin(), 900);
    return () => { window.clearTimeout(timer); music.destroy(); };
  }, []);

  const toggleMusic = async () => {
    let ok = false;
    try { ok = await musicRef.current?.toggle(); } catch { ok = false; }
    if (!ok) toast.error(t('scene.musicFailed'), { position: 'top-center' });
  };

  return (
    <div className={`ay${wide ? ' ay--wide' : ''}`} ref={rootRef} key={wide ? 'wide' : 'tall'}>
      <div className="ay-stage" aria-hidden="true">
        <canvas className="ay-film" />
        <canvas className="ay-dust" />
      </div>
      <div className="ay-near" aria-hidden="true" />

      <div className="ay-story">
        <section className="ay-hero">
          <div className="ay-name">
            <h1 aria-label={name}>{[...name].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i }}>{letter}</span>)}</h1>
          </div>
          <div className="ay-hero__words">
            {tagline ? <p className="ay-tag">{tagline}</p> : null}
            {facts ? <p className="ay-facts">{facts}</p> : null}
            {children}
          </div>
        </section>
        <div className="ay-lines">
          <div className="ay-line" data-from="0.5" data-to="1.35"><p className="ay-say"><Words text={lines.question} /></p></div>
          <div className="ay-line" data-from="1.75" data-to="2.95"><p className="ay-small">{lines.origin}</p><p className="ay-say"><Words text={lines.daydream} /></p></div>
          <div className="ay-line" data-from="3.55" data-to="4.95"><p className="ay-small">{lines.scent}</p><p className="ay-say"><Words text={lines.feeling} /></p></div>
          <div className="ay-line ay-line--day" data-from="6.15" data-to="6.95"><p className="ay-say"><Words text={lines.memory} /></p></div>
        </div>
      </div>

      <button type="button" className="ay-music" data-music-toggle aria-pressed={playing} aria-label={t(playing ? 'scene.musicOff' : 'scene.musicOn')} title={t(playing ? 'scene.musicOff' : 'scene.musicOn')} onClick={toggleMusic}>
        {playing ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default AyangScene;
