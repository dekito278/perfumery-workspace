import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslate } from '@/hooks/useTranslate.js';
import { createMusic } from '@/scenes/sceneMusic.js';
import { startStage } from '@/scenes/maskumambang/engine.js';
import '@/scenes/day.css';
import '@/scenes/maskumambang/maskumambang.css';

// The opening of Maskumambang's page, agreed with Dekito on 26 Dec 2026: inside the womb, from the dark to the light,
// as one journey the scroll plays (engine.js). No picture of an unborn child and no sung tembang; the words are his own
// description (scenes/sceneLines.js). Under it comes the ordinary product page, in the light the journey ends on.

const media = (query) => typeof window !== 'undefined' && Boolean(window.matchMedia?.(query).matches);
const WIDE = '(min-width: 760px) and (min-aspect-ratio: 11/10)';

const Words = ({ text }) => text.split(' ').map((word, i) => (
  <React.Fragment key={`${i}-${word}`}>{i ? ' ' : ''}<span className="mk-w">{word}</span></React.Fragment>
));

// The name rises out of the ripple from the middle outwards.
const fromMiddle = (i, length) => Math.abs(i - (length - 1) / 2) - 0.5;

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
    <div className={`mk${wide ? ' mk--wide' : ''}`} ref={rootRef} key={wide ? 'wide' : 'tall'}>
      <div className="mk-stage" aria-hidden="true">
        <video className="mk-loop" muted loop playsInline preload="auto" poster={`/brand/scenes/maskumambang/drop${wide ? '-wide' : ''}.jpg`} />
        <video className="mk-fall" muted playsInline preload="auto" />
        <canvas className="mk-film" />
        <canvas className="mk-dust" />
      </div>
      <div className="mk-near" aria-hidden="true" />

      <div className="mk-story">
        <section className="mk-hero">
          <div className="mk-name">
            <h1 aria-label={name}>{[...name].map((letter, i) => <span key={i} aria-hidden="true" style={{ '--i': i, '--m': fromMiddle(i, name.length) }}>{letter}</span>)}</h1>
            <div className="mk-mirror" aria-hidden="true">{name}</div>
          </div>
          <div className="mk-hero__words">
            {tagline ? <p className="mk-tag">{tagline}</p> : null}
            {facts ? <p className="mk-facts">{facts}</p> : null}
            {children}
          </div>
        </section>
        <div className="mk-lines">
          <div className="mk-line" data-from="0.62" data-to="1.62"><p className="mk-small">{lines.intro}</p><p className="mk-say"><Words text={lines.birth} /></p></div>
          <div className="mk-line" data-from="3.2" data-to="4.35"><p className="mk-say"><Words text={lines.mother} /></p></div>
          <div className="mk-line" data-from="4.75" data-to="5.65"><p className="mk-say"><Words text={lines.prayer} /></p></div>
          <div className="mk-line mk-line--day" data-from="6.2" data-to="6.95"><p className="mk-say"><Words text={lines.blanket} /></p></div>
        </div>
      </div>

      <button type="button" className="mk-music" data-music-toggle aria-pressed={playing} aria-label={t(playing ? 'scene.musicOff' : 'scene.musicOn')} title={t(playing ? 'scene.musicOff' : 'scene.musicOn')} onClick={toggleMusic}>
        {playing ? <Volume2 className="h-5 w-5" aria-hidden="true" /> : <VolumeX className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
};

export default MaskumambangScene;
