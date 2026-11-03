import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import processes from './interviewProcesses.json';
import './InterviewProcesses.css';
import RecruitingChart from './RecruitingChart';

const ACCESS_HASH = '17ade5c1bc087ff75d6ec34f57b56ba7b09e941d40c7df6b61d43826fbf951c1';

export async function matchesAccessCode(value) {
  const digest = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('') === ACCESS_HASH;
}

export default function InterviewProcesses({ open, onClose, unlocked, onUnlock }) {
  const dialog = useRef(null);
  const section = useRef(null);
  const list = useRef(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const attempt = useRef(0);

  useEffect(() => {
    if (!open) return undefined;
    const node = dialog.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    setCode('');
    setError('');
    setChecking(false);
    node.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      attempt.current += 1;
      node.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!unlocked) return undefined;
    const scroller = list.current;
    const table = scroller?.querySelector('table');
    if (!table) return undefined;
    const measure = () => {
      const tableWidth = table.getBoundingClientRect().width;
      if (tableWidth > 0) section.current?.style.setProperty('--recruiting-table-width', `${tableWidth}px`);
      const rows = [...table.querySelectorAll('tbody tr')].slice(0, 6);
      const last = rows[rows.length - 1];
      if (!last) return;
      const height = Math.ceil(last.getBoundingClientRect().bottom - table.getBoundingClientRect().top);
      if (height > 0) scroller.style.setProperty('--interview-list-height', `${height}px`);
    };
    measure();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    observer?.observe(table);
    window.addEventListener('resize', measure);
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure); };
  }, [unlocked]);

  useEffect(() => {
    if (!unlocked) return;
    const frame = window.requestAnimationFrame(() => {
      section.current?.scrollIntoView?.({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      section.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [unlocked]);

  const submit = async event => {
    event.preventDefault();
    const currentAttempt = ++attempt.current;
    setChecking(true);
    setError('');
    try {
      const matches = await matchesAccessCode(code);
      if (currentAttempt !== attempt.current) return;
      if (matches) { setCode(''); onUnlock(); }
      else setError('That’s not quite it. Try again.');
    } catch {
      if (currentAttempt === attempt.current) setError('Unable to check the code. Please try again over HTTPS.');
    } finally {
      if (currentAttempt === attempt.current) setChecking(false);
    }
  };
  const visible = processes;

  return <>
    {unlocked && <section className="interview-processes" aria-labelledby="interview-processes-heading" tabIndex={-1} ref={section}>
      <h2 id="interview-processes-heading">RECRUITING STATS</h2>
      <RecruitingChart />
      <div className="interview-list" role="region" aria-label="Recruiting stats" tabIndex={0} ref={list}>
        <table>
          <colgroup><col className="interview-company-column" /><col className="interview-role-column" /><col className="interview-stage-column" /></colgroup>
          <thead><tr><th scope="col">Company</th><th scope="col">Role</th><th scope="col">Stage</th></tr></thead>
          <tbody>{visible.length ? visible.map(process => <tr key={process.id}>
            <th scope="row"><span className="interview-company">{process.logo && <img src={process.logo} alt={process.company} title={process.company} className={process.monochrome ? 'is-monochrome' : undefined} width="48" height="48" />}<span>{process.company}</span></span></th>
            <td>{process.role}</td><td>{process.stage}</td>
          </tr>) : <tr><td colSpan={3} className="interview-empty">Interview processes will be added here.</td></tr>}</tbody>
        </table>
      </div>
    </section>}
    <dialog className="more-content-dialog" ref={dialog} aria-labelledby="more-content-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="more-content-panel">
        <button className="more-content-close" type="button" onClick={onClose} aria-label="Close">×</button>
        <h2 id="more-content-title">More content</h2>
        <form onSubmit={submit}>
          <label htmlFor="more-content-code">Enter Birth of Date</label>
          <input id="more-content-code" type="password" value={code} onChange={event => { setCode(event.target.value); setError(''); }} autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} required aria-describedby={error ? 'more-content-error' : undefined} aria-invalid={Boolean(error)} />
          {error && <p id="more-content-error" role="alert">{error}</p>}
          <button type="submit" disabled={checking}>{checking ? 'Checking…' : 'Unlock'}</button>
        </form>
      </div>
    </dialog>
  </>;
}
