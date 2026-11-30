import { useEffect, useRef, useState } from 'react';
import './Graduation.css';
import GraduationCityPicker from './GraduationCityPicker';
import GraduationCityMap from './GraduationCityMap';
import GraduationCursorTrail from './GraduationCursorTrail';
import GraduationWishes from './GraduationWishes';
import GraduationEvent from './GraduationEvent';
import GraduationLoading from './GraduationLoading';
import useGraduationReady from './useGraduationReady';
import GraduationBoardValue from './GraduationBoardValue';
import { flightDistanceKm } from './citySvgGeometry';
import { tearShapes } from './tearGeometry';
const tapMediaQuery = '(hover: none) and (pointer: coarse), (max-width: 700px)';
const tampa = { id: 4174757, name: 'Tampa', latitude: 27.9506, longitude: -82.4572 };

export default function Graduation() {
  const ready = useGraduationReady();
  const [tapToOpen, setTapToOpen] = useState(() => window.matchMedia?.(tapMediaQuery).matches ?? false);
  useEffect(() => {
    const media = window.matchMedia?.(tapMediaQuery);
    if (!media) return;
    const update = () => setTapToOpen(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [locations, setLocations] = useState([]);
  const [location, setLocation] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  const [tearProgress, setTearProgress] = useState(0);
  const [cut, setCut] = useState({ points: [], base: 0 });
  const cutPoints = useRef([]);
  const paperSurface = useRef(null);
  const strip = useRef(null);
  const gesture = useRef({ active: false, complete: false, progress: 0, lastY: null });
  const passContent = useRef(null);
  const guestForm = useRef(null);
  useEffect(() => {
    const oldTitle = document.title;
    document.title = "Cuong's Graduation | You're Invited";
    return () => { document.title = oldTitle; };
  }, []);
  useEffect(() => { if (opened) passContent.current?.focus(); }, [opened]);
  const resetTear = () => {
    gesture.current = { active: false, complete: false, progress: 0, lastY: null };
    setTearProgress(0); cutPoints.current = []; setCut({points:[],base:0});
  };
  const completeTear = () => {
    if (opened || searching || gesture.current.complete) return;
    if (!guestForm.current?.reportValidity() || !name.trim() || !city.trim()) { resetTear(); return; }
    gesture.current = { active: false, complete: true, progress: 1, lastY: null };
    setTearProgress(1);
    guestForm.current.requestSubmit();
  };
  const traceSeam = event => {
    if (opened || searching || gesture.current.complete || !name.trim() || !city.trim()) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (!bounds.height) return;
    const surface = paperSurface.current?.getBoundingClientRect();
    if(surface?.width && surface.height){
      const x=Math.max(0,Math.min(100,(event.clientX-surface.left)/surface.width*100));
      const y=Math.max(0,Math.min(100,(event.clientY-surface.top)/surface.height*100));
      const previous=cutPoints.current[cutPoints.current.length-1];
      if(!previous || y>previous.y+.5){
        cutPoints.current=[...cutPoints.current,{x,y}].slice(-240);
        setCut({points:cutPoints.current,base:strip.current.getBoundingClientRect().width/surface.width*100});
      }
    }
    if (!gesture.current.active) {
      gesture.current.active = true;
      gesture.current.lastY = event.clientY;
      return;
    }
    const distance = Math.max(0, event.clientY - gesture.current.lastY);
    gesture.current.lastY = event.clientY;
    // A forgiving freehand downward motion, anywhere over the paper edge.
    const progress = Math.min(1, gesture.current.progress + distance / (bounds.height * .8));
    gesture.current.progress = progress;
    setTearProgress(progress);
    if (progress >= .97) completeTear();
  };
  const seamKeyboard = event => {
    if (['Enter', ' '].includes(event.key)) { event.preventDefault(); completeTear(); return; }
    if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') { resetTear(); return; }
    if (!name.trim() || !city.trim() || opened || searching) return;
    const progress = event.key === 'End' ? 1 : Math.max(0, Math.min(1, gesture.current.progress + (event.key === 'ArrowDown' ? .1 : -.1)));
    gesture.current.progress = progress;
    setTearProgress(progress);
    if (progress >= .97) completeTear();
  };
  const submit = async event => {
    event.preventDefault();
    if (!name.trim() || !city.trim() || searching) return;
    gesture.current.complete = true; setTearProgress(1);
    if (location) { setName(name.trim()); setOpened(true); return; }
    setSearching(true); setError('');
    try {
      // Only the entered city is sent to the geocoder; the guest name stays local.
      const query = new URLSearchParams({ name: city.trim() });
      const response = await fetch(`/api/city-search?${query}`, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('lookup');
      const data = await response.json();
      if (!Array.isArray(data.results)) throw new Error('Invalid city lookup response');
      const matches = data.results.filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));
      if (!matches.length) { setError('No city found. Try the city name followed by its country.'); resetTear(); return; }
      setLocations(matches);
      if (matches.length === 1) { setLocation(matches[0]); setName(name.trim()); setOpened(true); }
    } catch { setError('Could not look up that city. Please try again.'); resetTear(); }
    finally { setSearching(false); }
  };
  const shapes=tearShapes(cut.points,tearProgress,cut.base);
  return <main className="graduation-page" aria-busy={!ready}>
    <GraduationLoading leaving={ready} />
    <GraduationCursorTrail />
    <section inert={!ready} aria-hidden={!ready || undefined} className={`grad-ticket-scene${opened ? ' is-open' : ''}`} aria-label="Personalized graduation invitation">
      {opened ? <h2 className="grad-section-heading grad-invitation-heading">Invitation</h2> : <p className="grad-tear-note">{searching ? 'Finding your city…' : locations.length > 1 && !location ? 'Choose your city to finish opening.' : tapToOpen ? 'Fill in your details, then tap “Open invitation”.' : 'Fill in your details, then move your mouse down the left edge to tear.'}</p>}
      <div className={`grad-ticket${opened ? '' : ' is-entry'}`} style={{ '--tear-progress': tearProgress, '--cut-max': shapes ? `${shapes.maxEdge}%` : '0px' }}>
        <div ref={paperSurface} className="grad-paper-surface" style={shapes ? {clipPath:shapes.paper} : opened ? {clipPath:'none'} : undefined} aria-hidden="true" />
        <div ref={strip} className={`grad-tear-strip${tearProgress >= 1 ? ' is-torn' : ''}${tearProgress > 0 ? ' is-peeling' : ''}`} aria-hidden="true">
          <span className="grad-tear-paper" style={shapes ? {clipPath:shapes.strip} : undefined}><span>Open invitation</span></span>
        </div>
        <div className={`grad-tear-seam${tapToOpen ? ' is-tap-to-open' : ''}`} role={tapToOpen ? 'button' : 'slider'} tabIndex={opened ? -1 : 0} aria-label={tapToOpen ? 'Open invitation' : 'Tear open your invitation'} aria-orientation={tapToOpen ? undefined : 'vertical'} aria-valuemin={tapToOpen ? undefined : 0} aria-valuemax={tapToOpen ? undefined : 100} aria-valuenow={tapToOpen ? undefined : Math.round(tearProgress * 100)} aria-valuetext={tapToOpen ? undefined : `${Math.round(tearProgress * 100)}% torn. Move down over the paper edge, or press Enter.`} aria-disabled={opened || searching}
          onClick={() => { if (tapToOpen) completeTear(); }}
          onPointerEnter={event => { if (!tapToOpen && (event.pointerType === 'mouse' || !event.pointerType)) traceSeam(event); }}
          onPointerMove={event => { if (!tapToOpen) traceSeam(event); }}
          onPointerDown={event => { if (!tapToOpen && event.pointerType !== 'mouse') { event.currentTarget.setPointerCapture?.(event.pointerId); traceSeam(event); } }}
          onPointerLeave={event => { if (!tapToOpen && event.pointerType !== 'touch' && !gesture.current.complete) resetTear(); }}
          onPointerUp={event => { if (!tapToOpen && event.pointerType === 'touch' && !gesture.current.complete) resetTear(); }}
          onPointerCancel={() => { if (!gesture.current.complete) resetTear(); }}
          onKeyDown={event => { if (!tapToOpen || ['Enter',' '].includes(event.key)) seamKeyboard(event); }}>
        </div>
        {!opened && <div className="grad-ticket-entry"><h1 id="checkin-title">YOU’RE <em>INVITED.</em></h1>
      <form ref={guestForm} id="grad-guest-form" onSubmit={submit} className="grad-form">
        <label htmlFor="guest-name">Your full name</label>
        <input id="guest-name" autoComplete="name" maxLength={80} required value={name} readOnly={searching} onChange={event => { setName(event.target.value); if (!searching) resetTear(); }} placeholder="Who’s joining me?" />
        <label htmlFor="guest-city">Where are you coming from?</label>
        <input id="guest-city" autoComplete="address-level2" maxLength={100} required value={city} readOnly={searching} onChange={event => { resetTear(); setCity(event.target.value); setLocations([]); setLocation(null); setError(''); }} placeholder="City, country" />
        {locations.length > 1 && <GraduationCityPicker locations={locations} value={location?.id} onChange={chosen => { setLocation(chosen); if (chosen && gesture.current.complete && name.trim()) { setName(name.trim()); setOpened(true); } }} />}
        {error && <p className="grad-form-error" role="alert">{error}</p>}
      </form>
        </div>}
        {opened && <div className="grad-ticket-main" role="region" aria-label="Your boarding pass" ref={passContent} tabIndex={-1}>
          <div className="grad-route">
            <div className="grad-route-end"><GraduationCityMap key={location.id} location={location} /><span className="grad-label">FROM</span></div>
            <div className="grad-route-connection"><svg viewBox="0 0 160 70" aria-hidden="true"><path d="M5 55 Q80 -25 155 55" /><circle cx="5" cy="55" r="3" /><circle cx="155" cy="55" r="3" /><text x="80" y="20" textAnchor="middle">✈</text></svg><p className="grad-route-distance"><span>Approx.</span> <strong>{flightDistanceKm(location, tampa).toLocaleString('en-US')} km</strong></p></div>
            <div className="grad-route-end"><GraduationCityMap location={tampa} /><span className="grad-label">TO</span></div>
          </div>
          <dl className="grad-details">
            {[
              ['Full name', name],
              ['Origin', [location.name, location.country].filter(Boolean).join(', ')],
              ['Event', 'Cuong’s Graduation'],
              ['Date', 'December 12, 2026'],
              ['Destination', 'University of South Florida'],
              ['Degree', 'BS in Computer Science'],
            ].map(([label, value], index) => <div key={label}><dt>{label}</dt><dd><GraduationBoardValue value={value} delay={index * 90} dateTime={label === 'Date' ? '2026-12-12' : undefined} /></dd></div>)}
          </dl>
        </div>}
        {opened && <aside className="grad-photo-stub" aria-label="Photo of Cuong"><img src="/photos/graduation/portrait-cutout.png" width="1154" height="1363" alt="Cuong smiling in glasses and a black shirt" /></aside>}
      </div>
      {opened && <button type="button" className="grad-edit" onClick={() => { setOpened(false); resetTear(); }}>Edit guest details</button>}
      {opened && <GraduationEvent />}
      {opened && <GraduationWishes guestName={name} />}
      <p className="grad-status" role="status">{opened ? `Invitation revealed for ${name}.` : 'Invitation ready to open.'}</p>
    </section>
  </main>;
}
