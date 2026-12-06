import { useEffect, useState } from 'react';

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const graphemes = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, {granularity:'grapheme'}) : null;
const splitLetters = text => graphemes ? Array.from(graphemes.segment(text), item => item.segment) : Array.from(text.normalize('NFC'));

// The readable value stays intact while the decorative letters settle into place.
export default function GraduationBoardValue({ value, delay = 0, dateTime }) {
  const [frame, setFrame] = useState(0);
  const [running, setRunning] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (motion?.matches) return;
    let interval, start;
    const stopAnimation = () => {
      clearTimeout(start);
      clearInterval(interval);
      setRunning(false);
    };
    const play = () => {
      if (motion?.matches || document.hidden) return;
      clearTimeout(start);
      clearInterval(interval);
      setFrame(0);
      start = setTimeout(() => {
        setRunning(true);
        let tick = 0;
        interval = setInterval(() => {
          tick += 1;
          setFrame(tick);
          if (tick >= 16) {
            clearInterval(interval);
            setRunning(false);
          }
        }, 80);
      }, delay);
    };
    play();
    const replay = setInterval(play, 30000);
    const onMotionChange = () => { if (motion.matches) stopAnimation(); };
    const onVisibilityChange = () => { if (document.hidden) stopAnimation(); };
    motion?.addEventListener?.('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
      clearInterval(replay);
      motion?.removeEventListener?.('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [value, delay]);
  const readable = dateTime ? <time dateTime={dateTime}>{value}</time> : value;
  let offset = 0;
  return <span className="grad-board-value">
    <span className="grad-board-readable">{readable}</span>
    <span aria-hidden="true">{value.split(/(\s+)/).map((word, wordIndex) => {
      if (/^\s+$/.test(word)) return word;
      return <span className="grad-board-word" key={wordIndex}>{splitLetters(word).map((char, index) => {
        const position = offset++;
        const flipping = running && frame < 7 + Math.floor(position / Math.max(value.length, 1) * 8);
        return <span className={`grad-board-char${flipping ? ' is-flipping' : ''}`} key={`${index}-${flipping ? frame : 'done'}`}><span style={flipping ? { visibility: 'hidden' } : undefined}>{char}</span>{flipping && <span className="grad-board-glyph">{letters[(frame * 7 + position * 11) % letters.length]}</span>}</span>;
      })}</span>;
    })}</span>
  </span>;
}
