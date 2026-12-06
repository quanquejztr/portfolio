import { useEffect, useRef, useState } from 'react';
import GraduationFlagLayer from './GraduationFlagLayer';
import { graduationCover } from './graduationPhotoAssets';

export default function GraduationPhotoEntry({ copy, language, opened, invitationRef, onRevealed, children }) {
  const [coverSource, setCoverSource] = useState(graduationCover.src);
  const scene = useRef(null), photo = useRef(null), board = useRef(null), preview = useRef(null);
  useEffect(() => {
    if (!opened) return;
    let cancelled = false;
    const animations = [];
    const frame = requestAnimationFrame(async () => {
      const actual = invitationRef.current;
      if (!actual || !board.current || !preview.current) return;
      // The reverse uses the real invitation markup; the live page remains mounted for maps and forms.
      const reverse = preview.current;
      reverse.replaceChildren();
      for (const selector of ['.grad-invitation-heading', '.grad-ticket']) {
        const clone = actual.querySelector(selector).cloneNode(true);
        clone.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
        clone.querySelectorAll('.grad-board-value').forEach(node => {
          const value = node.querySelector('.grad-board-readable')?.textContent;
          if (value) node.textContent = value;
        });
        reverse.append(clone);
      }
      const bounds = board.current.getBoundingClientRect(), target = actual.getBoundingClientRect();
      reverse.style.width = target.width + 'px';
      const invitationHeight = reverse.offsetHeight;
      const initialScale = Math.min((bounds.width - 24) / target.width, (bounds.height - 20) / invitationHeight);
      reverse.style.transform = `translate(-50%,-50%) scale(${initialScale})`;
      const zoom = target.width / bounds.width, rise = target.top - bounds.top;
      const duration = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 1000;
      if (!board.current.animate || !Number.isFinite(zoom) || bounds.width === 0) { onRevealed(); return; }
      scene.current.classList.add('is-turning');
      const animate = (element, frames) => {
        const animation = element.animate(frames, {duration, easing:'cubic-bezier(.4,0,.2,1)', fill:'forwards'});
        animations.push(animation);
        return animation.finished;
      };
      try {
        await Promise.all([
          animate(board.current, [
            {transform:'translateY(0) rotateY(0deg) scale(1)', height:bounds.height+'px'},
            {transform:`translateY(${rise}px) rotateY(180deg) scale(${zoom})`, height:invitationHeight/zoom+'px'},
          ]),
          animate(photo.current, [{opacity:1},{opacity:0}]),
          animate(reverse, [
            {transform:`translate(-50%,-50%) scale(${initialScale})`},
            {transform:`translate(-50%,-50%) scale(${1/zoom})`},
          ]),
        ]);
        if (!cancelled) onRevealed();
      } catch { if (!cancelled) onRevealed(); }
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); animations.forEach(animation => animation.cancel()); };
  }, [opened, invitationRef, onRevealed]);

  return <div className="grad-photo-entry" ref={scene} lang={language}>
    <div className="grad-entry-photo" ref={photo}>
      <img src={graduationCover.src} srcSet={graduationCover.srcSet} sizes={graduationCover.sizes} width="6000" height="3368" fetchPriority="high" onLoad={event => setCoverSource(event.currentTarget.currentSrc)} alt={copy.flagPhotoAlt} />
      <h1>{copy.invitedLead} <em>{copy.invitedWord}</em></h1>
    </div>
    <GraduationFlagLayer src={coverSource} />
    <div className="grad-entry-board" ref={board}>
      <div className="grad-entry-front" inert={opened}>{children}</div>
      <div className="grad-entry-back" aria-hidden="true" inert><div className="grad-entry-reverse" ref={preview} /></div>
    </div>
  </div>;
}
