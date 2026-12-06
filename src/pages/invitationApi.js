async function request(path,{method='GET',body}={}) {
  const response=await fetch('/api/invitations/'+path,{method,credentials:'same-origin',headers:{Accept:'application/json',...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  let data;try{data=await response.json();}catch{const error=new Error('The invitation service returned an invalid response.');error.status=502;throw error;}
  if(!response.ok){const error=new Error(data.error||'The request could not be completed.');error.status=response.status;throw error;}
  return data;
}
export const adminStatus=()=>request('auth');
export const adminSignIn=(password,setup=false)=>request(setup?'auth/setup':'auth/login',{method:'POST',body:{password}});
export const adminSignOut=()=>request('auth/logout',{method:'POST'});
export const adminGuests=()=>request('guests');
export const createGuest=body=>request('guests',{method:'POST',body});
export const editGuest=(slug,body)=>request('guests/'+encodeURIComponent(slug),{method:'PATCH',body});
export async function loadGuestInvitation(slug) {
  const data=await request('guest/'+encodeURIComponent(slug));
  if(!data.invitation?.name||!Number.isFinite(data.invitation.location?.latitude)||!data.invitation.slug){const error=new Error('This invitation could not be loaded.');error.status=502;throw error;}
  return data.invitation;
}
export const saveGuestInvitation=(slug,body)=>request('guest/'+encodeURIComponent(slug),{method:'PATCH',body}).then(data=>data.invitation);
