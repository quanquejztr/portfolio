import { useEffect, useRef, useState } from 'react';
import GraduationCityPicker from './GraduationCityPicker';
import GraduationDownload from './GraduationDownload';
import {adminStatus,adminSignIn,adminSignOut,adminGuests,createGuest,editGuest} from './invitationApi';
import './Graduation.css';
import './GraduationAdmin.css';

export default function GraduationAdmin() {
  const [auth,setAuth]=useState(null),[guests,setGuests]=useState([]),[status,setStatus]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  const [name,setName]=useState(''),[slug,setSlug]=useState(''),[city,setCity]=useState(''),[location,setLocation]=useState(null),[matches,setMatches]=useState([]),[language,setLanguage]=useState('en'),[editing,setEditing]=useState(null);
  const [confirmDeactivate,setConfirmDeactivate]=useState(null);
  const password=useRef(null),confirmation=useRef(null),pending=useRef(false);
  const loadGuests=async()=>{const data=await adminGuests();setGuests(data.guests);};
  useEffect(()=>{document.title='Guest invitations | Admin';let active=true;adminStatus().then(async value=>{if(!active)return;setAuth(value);if(value.authenticated){const data=await adminGuests();if(active)setGuests(data.guests);}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);
  const handleError=e=>{setError(e.message);if(e.status===401){setAuth(value=>({...value,authenticated:false}));setGuests([]);}};
  const signIn=async event=>{
    event.preventDefault();if(pending.current)return;setError('');setStatus('');
    if(!auth.configured&&password.current.value!==confirmation.current.value){setError('The passwords do not match.');return;}
    pending.current=true;setBusy(true);
    try{await adminSignIn(password.current.value,!auth.configured);setAuth({configured:true,authenticated:true,localSetup:false});await loadGuests();}catch(e){handleError(e);}finally{pending.current=false;setBusy(false);}
  };
  const resetForm=()=>{setName('');setSlug('');setCity('');setLocation(null);setMatches([]);setLanguage('en');setEditing(null);};
  const save=async event=>{
    event.preventDefault();if(pending.current)return;setError('');setStatus('');pending.current=true;setBusy(true);
    try{
      let selected=location;
      if(!selected){
        const response=await fetch('/api/city-search?'+new URLSearchParams({name:city.trim()}),{signal:AbortSignal.timeout(10000)});
        const data=await response.json();if(!response.ok||!Array.isArray(data.results))throw Error('Could not look up that city. Please try again.');
        const choices=data.results.filter(item=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude));
        if(!choices.length)throw Error('No city found. Include the country and try again.');
        if(choices.length>1){setMatches(choices);setStatus('Choose the matching city, then save the invitation.');return;}
        selected=choices[0];setLocation(selected);
      }
      const body={name:name.trim(),slug:slug.trim().replace(/^@/,''),location:selected,language,enabled:editing?editing.enabled:true};
      if(editing)await editGuest(editing.slug,body);else await createGuest(body);
      resetForm();await loadGuests();setStatus(editing?'Invitation updated.':'Invitation created. You can copy its link or download the image below.');
    }catch(e){handleError(e);}finally{pending.current=false;setBusy(false);}
  };
  const startEdit=guest=>{setEditing(guest);setName(guest.name);setSlug(guest.slug);setLocation(guest.location);setCity([guest.location.name,guest.location.country].filter(Boolean).join(', '));setLanguage(guest.language);setMatches([]);setError('');setStatus('');document.getElementById('admin-guest-name')?.focus();};
  const setEnabled=async guest=>{
    if(pending.current)return;pending.current=true;setBusy(true);setError('');
    try{await editGuest(guest.slug,{name:guest.name,slug:guest.slug,location:guest.location,language:guest.language,enabled:!guest.enabled});await loadGuests();setConfirmDeactivate(null);if(editing?.slug===guest.slug)resetForm();setStatus(guest.enabled?'Invitation deactivated. Its link no longer opens.':'Invitation reactivated.');}catch(e){handleError(e);}finally{pending.current=false;setBusy(false);}
  };
  const linkFor=guest=>`${window.location.origin}/graduation?invite=${encodeURIComponent(guest.slug)}`;
  const copyLink=async guest=>{try{await navigator.clipboard.writeText(linkFor(guest));setStatus('Link copied for '+guest.name+'.');}catch{setStatus('Select and copy this link: '+linkFor(guest));}};
  const logout=async()=>{try{await adminSignOut();setAuth(value=>({...value,authenticated:false}));setGuests([]);resetForm();setError('');setStatus('');}catch(e){handleError(e);}};
  return <main className="graduation-page grad-admin-page">
    <header className="grad-admin-header"><div><h1>Guest invitations</h1><p>Create personal invitations for your friends.</p></div>{auth?.authenticated&&<button type="button" className="admin-text-button" onClick={logout}>Sign out</button>}</header>
    {error&&<p className="admin-error" role="alert">{error}</p>}
    {status&&<p className="admin-status" role="status">{status}</p>}
    {!auth&&<p role="status">Loading admin…</p>}
    {auth&&!auth.authenticated&&<section className="admin-signin">
      {!auth.configured&&!auth.localSetup?<><h2>Admin setup required</h2><p>Configure the administrator password hash and session secret in this deployment before signing in. Guest management is locked until then.</p></>:
      <><h2>{auth.localSetup?'Set your admin password':'Admin sign-in'}</h2><p>{auth.localSetup?'Choose a private password of at least 14 characters. This local setup is available only on your computer.':'Enter your private administrator password.'}</p>
      <form onSubmit={signIn}>
        <label htmlFor="admin-password">Password</label><input ref={password} id="admin-password" type="password" autoComplete={auth.localSetup?'new-password':'current-password'} minLength={auth.localSetup?14:undefined} maxLength={256} required disabled={busy}/>
        {auth.localSetup&&<><label htmlFor="admin-password-confirm">Confirm password</label><input ref={confirmation} id="admin-password-confirm" type="password" autoComplete="new-password" minLength={14} maxLength={256} required disabled={busy}/></>}
        <button className="admin-primary-button" type="submit" disabled={busy}>{busy?'Signing in…':auth.localSetup?'Set password & open admin':'Sign in'}</button>
      </form></>}
    </section>}
    {auth?.authenticated&&<>
      <div className="admin-workspace"><section className="admin-guest-form-panel"><h2>{editing?'Edit invitation':'New invitation'}</h2>
        <form onSubmit={save}>
          <label htmlFor="admin-guest-name">Guest name</label><input id="admin-guest-name" value={name} onChange={e=>setName(e.target.value)} maxLength={80} required disabled={busy} autoComplete="off"/>
          <label htmlFor="admin-guest-slug">Instagram username</label><input id="admin-guest-slug" value={slug} onChange={e=>setSlug(e.target.value)} maxLength={31} pattern="@?[A-Za-z0-9._]{1,30}" required readOnly={Boolean(editing)} disabled={busy} autoComplete="off"/>
          <p className="admin-field-hint">{editing?'The username stays fixed so already-shared links keep working.':'This becomes the personal invitation link. An Instagram login is not required.'}</p>
          <label htmlFor="admin-guest-city">City</label><input id="admin-guest-city" value={city} onChange={e=>{setCity(e.target.value);setLocation(null);setMatches([]);}} maxLength={150} required disabled={busy} placeholder="City, country" autoComplete="off"/>
          {matches.length>1&&<GraduationCityPicker locations={matches} value={location?.id} onChange={setLocation}/>}
          <label htmlFor="admin-guest-language">Invitation language</label><select id="admin-guest-language" value={language} onChange={e=>setLanguage(e.target.value)} disabled={busy}><option value="en">English</option><option value="vi">Tiếng Việt</option></select>
          <div className="admin-form-actions"><button className="admin-primary-button" type="submit" disabled={busy}>{busy?'Saving…':editing?'Save changes':'Create invitation'}</button>{editing&&<button className="admin-text-button" type="button" onClick={resetForm} disabled={busy}>Cancel edit</button>}</div>
        </form>
      </section><section className="admin-guest-list"><div className="admin-list-heading"><h2>Your guests</h2><button className="admin-text-button" type="button" onClick={()=>loadGuests().catch(handleError)} disabled={busy}>Refresh</button></div>
        {!guests.length&&<p className="admin-empty">No invitations yet. Add your first guest to create a personal link.</p>}
        {guests.map(guest=><article className="admin-guest-row" key={guest.slug}><div className="admin-guest-row-heading"><h3>{guest.name}</h3><span>{guest.enabled?'Active':'Inactive'}</span></div><p>@{guest.slug} · {guest.language==='vi'?'Tiếng Việt':'English'}</p><p>{[guest.location.name,guest.location.country].filter(Boolean).join(', ')}</p>
          {guest.guestUpdatedAt&&<p className="admin-field-hint">Guest updated their details.</p>}
          <a className="admin-guest-url" href={linkFor(guest)} target="_blank" rel="noreferrer">{linkFor(guest)}</a>
          <div className="admin-row-actions"><button className="admin-text-button" type="button" onClick={()=>copyLink(guest)}>Copy link</button><button className="admin-text-button" type="button" onClick={()=>startEdit(guest)} disabled={busy}>Edit</button>
            {confirmDeactivate===guest.slug?<><button className="admin-text-button admin-danger" type="button" onClick={()=>setEnabled(guest)} disabled={busy}>Confirm deactivate</button><button className="admin-text-button" type="button" onClick={()=>setConfirmDeactivate(null)}>Keep active</button></>:<button className="admin-text-button" type="button" onClick={()=>guest.enabled?setConfirmDeactivate(guest.slug):setEnabled(guest)} disabled={busy}>{guest.enabled?'Deactivate':'Reactivate'}</button>}
          </div>
          {guest.enabled&&<GraduationDownload name={guest.name} location={guest.location} language={guest.language} invitationUrl={linkFor(guest)}/>}
        </article>)}
      </section></div>
    </>}
  </main>;
}
