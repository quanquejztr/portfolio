import { useEffect, useState } from 'react';

// Tampa is on EST (UTC−05:00) on December 12, independent of the guest's timezone.
export const graduationTime = Date.parse('2026-12-12T09:00:00-05:00');
export function remainingTime(now = Date.now()) {
  const total = Math.max(0, Math.floor((graduationTime - now) / 1000));
  return [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
}
const venue = 'Yuengling Center, 12499 USF Bull Run Drive, Tampa, FL';
const mapUrl = `https://maps.google.com/maps?${new URLSearchParams({q:venue,z:'16',iwloc:'B',output:'embed'})}`;
const directionsUrl = `https://www.google.com/maps/dir/?${new URLSearchParams({api:'1',destination:venue})}`;

export default function GraduationEvent() {
  const [remaining, setRemaining] = useState(remainingTime);
  useEffect(() => {
    const update = () => setRemaining(remainingTime());
    const timer = setInterval(update, 1000);
    document.addEventListener('visibilitychange', update);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, []);
  return <section className="grad-event" aria-labelledby="grad-countdown-title">
    <div className="grad-countdown">
      <h2 id="grad-countdown-title" className="grad-section-heading">Date</h2>
      <p className="grad-event-time"><time dateTime="2026-12-12T09:00:00-05:00">December 12, 2026 · 9:00 a.m. EST</time></p>
      <dl className="grad-countdown-digits" aria-label="Time remaining until graduation" aria-live="off">
        {['Days','Hours','Minutes','Seconds'].map((label,index) => <div key={label}><dt>{label}</dt><dd>{String(remaining[index]).padStart(2,'0')}</dd></div>)}
      </dl>
      <a className="grad-calendar-link" href="/graduation.ics" download="cuong-graduation.ics">Add to calendar <span aria-hidden="true">↗</span></a>
    </div>
    <div className="grad-venue">
      <h3 className="grad-section-heading">Location</h3>
      <p>Yuengling Center · University of South Florida</p>
      <address>12499 USF Bull Run Drive<br />Tampa, FL 33617</address>
      <iframe title="Map pinned at USF Yuengling Center" src={mapUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
      <a href={directionsUrl} target="_blank" rel="noopener noreferrer">Open directions <span aria-hidden="true">↗</span></a>
    </div>
  </section>;
}
