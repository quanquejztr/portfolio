import { useRef, useState } from 'react';
import GraduationBoardValue from './GraduationBoardValue';
import { submitContact } from './contactSubmission';

export default function GraduationWishes({ guestName }) {
  const [status, setStatus] = useState('idle');
  const pending = useRef(false);
  const send = async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (pending.current || !form.reportValidity()) return;
    pending.current = true;
    setStatus('sending');
    try {
      const result = await submitContact(form);
      if (result.preview) setStatus('preview');
      else { setStatus('success'); form.reset(); }
    } catch { setStatus('error'); }
    finally { pending.current = false; }
  };
  return <section className="grad-wishes contact-original" aria-label="Send warm wishes">
    <form className="original-message-box grad-wishes-form" name="graduation-wishes" method="POST" data-netlify="true" data-netlify-honeypot="bot-field" onSubmit={send} aria-label="Send graduation wishes" aria-busy={status === 'sending'}>
      <input type="hidden" name="form-name" value="graduation-wishes" />
      <input type="hidden" name="name" value={guestName} />
      <p hidden><label>Leave this field empty<input name="bot-field" tabIndex={-1} autoComplete="off" /></label></p>
      <p className="original-message-prompt">Even if you can’t be here in person, your warm wishes would mean a lot. Leave a message below.</p>
      <textarea name="message" aria-label="Your warm wishes" rows="5" required maxLength={10000} readOnly={status === 'sending'} placeholder="Leave a little warmth here…" />
      <div className="original-message-sender"><button className="contact-send-button" type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send'}</button></div>
      {status === 'success' && <p className="contact-form-status" role="status">Thank you—your wishes have been sent!</p>}
      {status === 'preview' && <p className="contact-form-status" role="status">Please use the published invitation to send your wishes.</p>}
      {status === 'error' && <p className="contact-form-status" role="alert">Your wishes couldn’t be sent. Please try again.</p>}
    </form>
    <div className="contact-links grad-wishes-links">
      <a href="mailto:stephenluong24@gmail.com"><GraduationBoardValue value="stephenluong24@gmail.com" /></a>
      <a href="tel:+18135530268"><GraduationBoardValue value="(+1) 813-553-0268" delay={90} /></a>
      <div className="contact-socials">
        <a href="https://www.linkedin.com/in/stephenluong04/" target="_blank" rel="noopener noreferrer"><GraduationBoardValue value="LinkedIn" delay={180} /></a>
        <a href="https://www.instagram.com/ltcunnn/" target="_blank" rel="noopener noreferrer"><GraduationBoardValue value="Instagram" delay={270} /></a>
        <a href="https://www.facebook.com/ltcunnn/" target="_blank" rel="noopener noreferrer"><GraduationBoardValue value="Facebook" delay={360} /></a>
      </div>
    </div>
  </section>;
}
