import { useEffect, useId, useRef, useState } from 'react';
import GraduationCityPicker from './GraduationCityPicker';
import { graduationCopy, graduationCountry } from './graduationLanguage';

export default function GraduationGuestEditor({name,location,language,onSave,onClose}) {
  const copy=graduationCopy[language],titleId=useId(),dialog=useRef(null),nameInput=useRef(null),active=useRef(true);
  const [draftName,setDraftName]=useState(name);
  const [city,setCity]=useState([location.name,graduationCountry(location,language)].filter(Boolean).join(', '));
  const [selected,setSelected]=useState(location),[matches,setMatches]=useState([]),[searching,setSearching]=useState(false),[error,setError]=useState('');
  useEffect(()=>{
    active.current=true;const previous=document.activeElement,node=dialog.current;
    if(node.showModal)node.showModal();else node.setAttribute('open','');
    nameInput.current?.focus();
    return ()=>{active.current=false;if(node.close)node.close();previous?.focus();};
  },[]);
  const save=async event=>{
    event.preventDefault();if(searching)return;
    if(!draftName.trim()||!city.trim()){setError(copy.editRequired);return;}
    const commit=async chosen=>{if(active.current)await onSave({name:draftName.trim(),location:chosen});};
    setSearching(true);setError('');
    try {
      if(selected){await commit(selected);return;}
      const response=await fetch(`/api/city-search?${new URLSearchParams({name:city.trim()})}`,{signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error('lookup');const data=await response.json();
      if(!Array.isArray(data.results))throw Error('lookup');
      const choices=data.results.filter(item=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude));
      if(!active.current)return;
      if(!choices.length){setError(copy.noCity);return;}
      if(choices.length===1){await commit(choices[0]);return;}
      setMatches(choices);
    } catch(error) {if(active.current)setError(error.status?error.message:copy.lookupError);}
    finally {if(active.current)setSearching(false);}
  };
  return <dialog className="grad-guest-editor" ref={dialog} aria-modal="true" aria-labelledby={titleId}
    onCancel={event=>{event.preventDefault();onClose();}}
    onClick={event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)onClose();}}}>
    <h2 id={titleId}>{copy.edit}</h2><p>{copy.editIntro}</p>
    <form className="grad-form" onSubmit={save} aria-busy={searching}>
      <label htmlFor="invite-edit-name">{copy.fullName}</label>
      <input ref={nameInput} id="invite-edit-name" autoComplete="name" required maxLength={80} value={draftName} readOnly={searching} onChange={event=>setDraftName(event.target.value)}/>
      <label htmlFor="invite-edit-city">{copy.city}</label>
      <input id="invite-edit-city" autoComplete="address-level2" required maxLength={100} value={city} readOnly={searching} onChange={event=>{setCity(event.target.value);setSelected(null);setMatches([]);setError('');}}/>
      {matches.length>1&&<GraduationCityPicker locations={matches} value={selected?.id} onChange={setSelected} language={language}/>}
      {error&&<p className="grad-form-error" role="alert">{error}</p>}
      <div className="grad-guest-editor-actions"><button type="button" onClick={onClose}>{copy.cancelEdit}</button><button type="submit" disabled={searching}>{searching?copy.finding:copy.saveGuest}</button></div>
    </form>
  </dialog>;
}
