import { useRef, useState } from 'react';
import { graduationCopy } from './graduationLanguage';

export default function GraduationDownload({ name, location, language, invitationUrl }) {
  const copy=graduationCopy[language],pending=useRef(false);
  const [status,setStatus]=useState('idle');
  const download=async()=>{
    if(pending.current)return;pending.current=true;setStatus('preparing');
    try {
      const {createGraduationInvitation}=await import('./graduationInvitationImage');
      const {blob,filename}=await createGraduationInvitation({name,location,language,...(invitationUrl?{invitationUrl}:{})});
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;
      document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);setStatus('ready');
    } catch { setStatus('error'); }
    finally { pending.current=false; }
  };
  return <div className="grad-download">
    <button type="button" onClick={download} disabled={status==='preparing'}>{status==='preparing'?copy.downloadPreparing:copy.downloadInvitation} <span aria-hidden="true">↓</span></button>
    {status==='preparing'&&<p role="status">{copy.downloadHint}</p>}
    {status==='ready'&&<p role="status">{copy.downloadReady}</p>}
    {status==='error'&&<p role="alert">{copy.downloadError}</p>}
  </div>;
}
