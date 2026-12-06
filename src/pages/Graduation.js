import { useCallback, useEffect, useRef, useState } from 'react';
import './Graduation.css';
import GraduationCityPicker from './GraduationCityPicker';
import GraduationCityMap from './GraduationCityMap';
import GraduationCursorTrail from './GraduationCursorTrail';
import GraduationVisit from './GraduationVisit';
import GraduationWishes from './GraduationWishes';
import GraduationEvent from './GraduationEvent';
import GraduationLoading from './GraduationLoading';
import useGraduationReady from './useGraduationReady';
import GraduationBoardValue from './GraduationBoardValue';
import { flightDistanceKm } from './citySvgGeometry';
import { graduationCopy, graduationCountry, readGraduationLanguage } from './graduationLanguage';
import GraduationPhotoEntry from './GraduationPhotoEntry';
import GraduationDownload from './GraduationDownload';
import GraduationGuestEditor from './GraduationGuestEditor';
import { loadGuestInvitation, saveGuestInvitation } from './invitationApi';
const tampa = { id: 4174757, name: 'Tampa', latitude: 27.9506, longitude: -82.4572 };

export default function Graduation() {
  const [inviteSlug] = useState(() => new URLSearchParams(window.location.search).get('invite') || '');
  const [uniqueInvitation,setUniqueInvitation] = useState(null);
  const [inviteLoading,setInviteLoading] = useState(Boolean(inviteSlug));
  const [inviteError,setInviteError] = useState('');
  const [language, setLanguage] = useState(() => uniqueInvitation?.language || readGraduationLanguage());
  const [editingGuest,setEditingGuest] = useState(false);
  const copy = graduationCopy[language];
  const changeLanguage = value => {
    setLanguage(value);
    try { window.localStorage.setItem('graduation-language', value); } catch { /* Language still works without storage. */ }
  };
  const assetsReady = useGraduationReady();
  const ready = assetsReady && !inviteLoading;
  const [name, setName] = useState(uniqueInvitation?.name || '');
  const [city, setCity] = useState(uniqueInvitation?.location.name || '');
  const [locations, setLocations] = useState([]);
  const [location, setLocation] = useState(uniqueInvitation?.location || null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(Boolean(uniqueInvitation));
  const [revealed, setRevealed] = useState(Boolean(uniqueInvitation));
  const invitationView = useRef(null);
  const revealInvitation = useCallback(() => setRevealed(true), []);
  const passContent = useRef(null);
  const guestForm = useRef(null);
  useEffect(() => {
    const oldTitle = document.title;
    const oldLanguage = document.documentElement.lang;
    document.title = copy.title;
    document.documentElement.lang = language;
    return () => { document.title = oldTitle; document.documentElement.lang = oldLanguage; };
  }, [language, copy.title]);
  useEffect(() => {
    document.documentElement.classList.add('graduation-scroll');
    return () => document.documentElement.classList.remove('graduation-scroll');
  }, []);
  useEffect(() => { if (ready && revealed) passContent.current?.focus(); }, [ready,revealed]);
  useEffect(() => {
    if(!inviteSlug)return;
    let active=true;
    loadGuestInvitation(inviteSlug).then(record=>{
      if(!active)return;
      setUniqueInvitation({...record,token:record.slug,server:true});
      setName(record.name);setLocation(record.location);setCity(record.location.name);setLanguage(record.language);
      setOpened(true);setRevealed(true);
    }).catch(error=>{
      if(!active)return;
      setInviteError(error.message);
    }).finally(()=>{if(active)setInviteLoading(false);});
    return()=>{active=false;};
  },[inviteSlug]);
  const updateUniqueGuest = async value => {
    if(uniqueInvitation?.server){
      const saved=await saveGuestInvitation(uniqueInvitation.token,value);
      value={name:saved.name,location:saved.location};
      setUniqueInvitation(previous=>({...previous,...saved}));
    }
    setName(value.name);setLocation(value.location);
    setCity([value.location.name,value.location.country].filter(Boolean).join(', '));
    setLocations([]);setError('');setEditingGuest(false);
  };
  const submit = async event => {
    event.preventDefault();
    if (!name.trim() || !city.trim() || searching) return;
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
      if (!matches.length) { setError('noCity'); return; }
      setLocations(matches);
      if (matches.length === 1) { setLocation(matches[0]); setName(name.trim()); setOpened(true); }
    } catch { setError('lookupError'); }
    finally { setSearching(false); }
  };
  if(inviteError)return <main className="graduation-page" lang={language}>
    <GraduationLoading leaving={ready} language={language}/>
    <section className="grad-link-error" inert={!ready} aria-hidden={!ready||undefined}><h1>{copy.linkUnavailable}</h1><p role="alert">{inviteError}</p><a href="/graduation">{copy.generalInvitation}</a></section>
  </main>;
  return <main className={`graduation-page${revealed ? '' : ' has-photo-entry'}`} lang={language} aria-busy={!ready}>
    <GraduationLoading leaving={ready} language={language} />
    <div className="grad-language-switch" role="group" aria-label="Language / Ngôn ngữ">
      <button type="button" lang="en" aria-pressed={language === 'en'} disabled={opened && !revealed} onClick={() => changeLanguage('en')}>English</button>
      <button type="button" lang="vi" aria-pressed={language === 'vi'} disabled={opened && !revealed} onClick={() => changeLanguage('vi')}>Tiếng Việt</button>
    </div>
    <GraduationVisit opened={opened} guestName={name} location={location} />
    <GraduationCursorTrail />
    <section inert={!ready} aria-hidden={!ready || undefined} className={`grad-ticket-scene${opened ? ' is-open' : ''}`} aria-label={copy.personalized}>
      {!revealed && <GraduationPhotoEntry copy={copy} language={language} opened={opened} invitationRef={invitationView} onRevealed={revealInvitation}>
      <form ref={guestForm} id="grad-guest-form" onSubmit={submit} className="grad-form grad-photo-form" aria-busy={searching || opened}>
        <label htmlFor="guest-name">{copy.fullName}</label>
        <input id="guest-name" autoComplete="name" maxLength={80} required value={name} readOnly={searching || opened} onChange={event => setName(event.target.value)} placeholder={copy.namePlaceholder} />
        <label htmlFor="guest-city">{copy.city}</label>
        <input id="guest-city" autoComplete="address-level2" maxLength={100} required value={city} readOnly={searching || opened} onChange={event => { setCity(event.target.value); setLocations([]); setLocation(null); setError(''); }} placeholder={copy.cityPlaceholder} />
        {locations.length > 1 && <GraduationCityPicker language={language} locations={locations} value={location?.id} onChange={chosen => { setLocation(chosen); if (chosen && name.trim()) { setName(name.trim()); setOpened(true); } }} />}
        {error && <p className="grad-form-error" role="alert">{copy[error]}</p>}
        <button className="grad-preview-invitation" type="submit" disabled={searching || opened}>{searching ? copy.finding : copy.previewInvitation} <span aria-hidden="true">↗</span></button>
      </form>
      </GraduationPhotoEntry>}
      {opened && <div ref={invitationView} className={`grad-invitation-view${revealed ? '' : ' is-preparing'}`} inert={!revealed} aria-hidden={!revealed || undefined}>
        <h2 className="grad-section-heading grad-invitation-heading">{copy.invitation}</h2>
        <div className="grad-ticket" style={{ '--tear-progress': 1, '--cut-max': '0px' }}>
          <div className="grad-paper-surface" style={{clipPath:'none'}} aria-hidden="true" />
        {opened && <div className="grad-ticket-main" role="region" aria-label={copy.boardingPass} ref={passContent} tabIndex={-1}>
          <div className="grad-route">
            <div className="grad-route-end"><GraduationCityMap key={location.id} location={location} language={language} /><span className="grad-label">{copy.from}</span></div>
            <div className="grad-route-connection"><svg viewBox="0 0 160 70" aria-hidden="true"><path d="M5 55 Q80 -25 155 55" /><circle cx="5" cy="55" r="3" /><circle cx="155" cy="55" r="3" /><text x="80" y="20" textAnchor="middle">✈</text></svg><p className="grad-route-distance"><span>{copy.approx}</span> <strong>{flightDistanceKm(location, tampa).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')} km</strong></p></div>
            <div className="grad-route-end"><GraduationCityMap location={tampa} language={language} /><span className="grad-label">{copy.to}</span></div>
          </div>
          <dl className="grad-details">
            {[
              [copy.passenger, name],
              [copy.origin, [location.name, graduationCountry(location, language)].filter(Boolean).join(', ')],
              [copy.event, copy.eventName],
              [copy.date, copy.dateValue],
              [copy.destination, 'University of South Florida'],
              [copy.degree, copy.degreeValue],
            ].map(([label, value], index) => <div key={label}><dt>{label}</dt><dd><GraduationBoardValue value={value} delay={index * 90} dateTime={label === copy.date ? '2026-12-12' : undefined} /></dd></div>)}
          </dl>
        </div>}
        {opened && <aside className="grad-photo-stub" aria-label={copy.photo}><img src="/photos/graduation/graduation-usf-sign.jpg" width="1800" height="1010" alt={copy.photoAlt} /></aside>}
      </div>
      {opened && <button type="button" className="grad-edit" onClick={() => { if(uniqueInvitation)setEditingGuest(true);else{setOpened(false);setRevealed(false);} }}>{copy.edit}</button>}
      {opened && <GraduationEvent language={language} />}
      {opened && <GraduationWishes guestName={name} language={language}>{revealed && <GraduationDownload name={name} location={location} language={language} invitationUrl={uniqueInvitation ? `${window.location.origin}/graduation?invite=${encodeURIComponent(uniqueInvitation.token)}` : undefined} />}</GraduationWishes>}
      </div>}
      {uniqueInvitation && editingGuest && <GraduationGuestEditor name={name} location={location} language={language} onSave={updateUniqueGuest} onClose={() => setEditingGuest(false)} />}
      <p className="grad-status" role="status">{opened ? copy.revealed(name) : copy.ready}</p>
    </section>
  </main>;
}
