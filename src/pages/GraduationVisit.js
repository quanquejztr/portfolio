import { useEffect, useRef } from 'react';
import { submitContact } from './contactSubmission';

export default function GraduationVisit({ opened, guestName, location }) {
  const form = useRef(null);
  const recorded = useRef(new Set());
  const city = [location?.name, location?.country].filter(Boolean).join(', ');
  useEffect(() => {
    if (!opened || !guestName.trim() || !city) return;
    const key = JSON.stringify([guestName, city]);
    if (recorded.current.has(key)) return;
    recorded.current.add(key);
    form.current.elements.namedItem('visited-at').value = new Date().toISOString();
    submitContact(form.current).catch(() => {
      // Recording is best-effort and must never block a guest's invitation.
      recorded.current.delete(key);
      console.warn('Could not record invitation visit.');
    });
  }, [opened, guestName, city]);
  return <form ref={form} name="graduation-visits" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" hidden>
    <input type="hidden" name="form-name" value="graduation-visits" />
    <input type="hidden" name="name" value={guestName} />
    <input type="hidden" name="city" value={city} />
    <input type="hidden" name="visited-at" defaultValue="" />
    <input name="bot-field" tabIndex={-1} autoComplete="off" />
  </form>;
}
