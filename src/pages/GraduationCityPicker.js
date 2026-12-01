import { useEffect, useId, useRef, useState } from 'react';
import { graduationCopy, graduationCountry } from './graduationLanguage';

const regionLabel = (item, language) => [...new Set([item.admin2, item.admin1, graduationCountry(item, language)])].filter(value => value && value !== item.name).join(', ');
export default function GraduationCityPicker({ locations, value, onChange, language = 'en' }) {
  const copy = graduationCopy[language];
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const search = useRef({text:'',time:0});
  const listId = useId();
  const selected = locations.find(item => item.id === value);
  useEffect(() => {
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({block:'nearest'});
  }, [open, active, listId]);
  const choose = index => { setOpen(false); onChange(locations[index]); };
  const keyDown = event => {
    if (event.key === 'Escape' || event.key === 'Tab') { setOpen(false); return; }
    if (['ArrowDown','ArrowUp','Home','End'].includes(event.key)) {
      event.preventDefault();
      setOpen(true);
      setActive(index => event.key === 'Home' ? 0 : event.key === 'End' ? locations.length-1 : !open ? 0 : (index + (event.key === 'ArrowDown' ? 1 : -1) + locations.length) % locations.length);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (open) choose(active); else setOpen(true);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const text = (Date.now()-search.current.time < 750 ? search.current.text : '') + event.key.toLowerCase();
      search.current = {text,time:Date.now()};
      const index = locations.findIndex(item => `${item.name} ${regionLabel(item, language)}`.toLowerCase().startsWith(text));
      if (index >= 0) { setOpen(true); setActive(index); }
    }
  };
  return <div className="grad-city-picker" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label id={`${listId}-label`} htmlFor="guest-location">{copy.chooseCity}</label>
    <button id="guest-location" className="grad-city-trigger" type="button" role="combobox" aria-labelledby={`${listId}-label`} aria-haspopup="listbox" aria-expanded={open} aria-controls={listId} aria-activedescendant={open ? `${listId}-${active}` : undefined} onClick={() => { setOpen(!open); setActive(Math.max(0,locations.findIndex(item => item.id === value))); }} onKeyDown={keyDown}>
      <span>{selected ? [selected.name, regionLabel(selected, language)].filter(Boolean).join(', ') : copy.selectCity}</span>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
    </button>
    {open && <ul className="grad-city-options" id={listId} role="listbox" aria-labelledby={`${listId}-label`}>
      {locations.map((item,index) => <li id={`${listId}-${index}`} key={item.id} role="option" aria-selected={value === item.id} className={index === active ? 'is-active' : ''} onPointerMove={() => setActive(index)} onPointerDown={event => event.preventDefault()} onClick={() => choose(index)}>
        <span><strong>{item.name}</strong><span className="grad-city-region">{regionLabel(item, language)}</span></span><span className="grad-city-check" aria-hidden="true">{value === item.id ? '✓' : ''}</span>
      </li>)}
    </ul>}
  </div>;
}
