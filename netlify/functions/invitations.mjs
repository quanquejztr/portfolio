import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { invitationStore } from '../lib/invitation-store.mjs';
import { authConfiguration,configureLocalAdmin,verifyPassword,signSession,readSession,cookieName,getCookie,sessionCookie,equal } from '../lib/invitation-auth.mjs';
export const config={path:'/api/invitations/*'};
const JSON_HEADERS={'Cache-Control':'no-store','Netlify-CDN-Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff','Vary':'Cookie'};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{...JSON_HEADERS,...headers}});
class ApiError extends Error {constructor(message,status=400){super(message);this.status=status;}}
const slugFor=value=>{const slug=String(value||'').trim().replace(/^@/,'').toLowerCase();if(!/^[a-z0-9._]{1,30}$/.test(slug)||/^\.+$/.test(slug)||['admin','auth','guest','guests','setup','login','logout'].includes(slug))throw new ApiError('Use a username with 1–30 letters, numbers, periods, or underscores.');return slug;};
function cleanLocation(value) {
  if(!value||typeof value.name!=='string'||!value.name.trim()||value.name.length>160||!Number.isFinite(value.latitude)||Math.abs(value.latitude)>90||!Number.isFinite(value.longitude)||Math.abs(value.longitude)>180)throw new ApiError('Select a valid city.');
  const result={name:value.name.trim(),latitude:value.latitude,longitude:value.longitude};
  if(value.id!==undefined&&/^\d{1,12}$/.test(String(value.id)))result.id=value.id;
  for(const field of ['country','country_code','admin1','admin2'])if(typeof value[field]==='string')result[field]=value[field].slice(0,160);
  return result;
}
function cleanGuest(body,{guest=false}={}) {
  const allowed=guest?['name','location']:['name','location','slug','language','enabled'];
  if(Object.keys(body).some(key=>!allowed.includes(key)))throw new ApiError('Unsupported invitation field.');
  if(typeof body.name!=='string'||!body.name.trim()||body.name.trim().length>80)throw new ApiError('Enter a name up to 80 characters.');
  const value={name:body.name.trim(),location:cleanLocation(body.location)};
  if(!guest){value.slug=slugFor(body.slug);value.language=body.language==='vi'?'vi':'en';if(body.enabled!==undefined&&typeof body.enabled!=='boolean')throw new ApiError('Invalid invitation status.');value.enabled=body.enabled!==false;}
  return value;
}
const publicGuest=record=>({name:record.name,location:record.location,language:record.language,slug:record.slug});
const adminGuest=record=>({...publicGuest(record),enabled:record.enabled,createdAt:record.createdAt,updatedAt:record.updatedAt,guestUpdatedAt:record.guestUpdatedAt||null});
async function bodyJSON(request) {
  if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new ApiError('Use JSON for this request.',415);
  const raw=await request.text();if(raw.length>12000)throw new ApiError('Request too large.',413);
  try{const value=JSON.parse(raw);if(!value||Array.isArray(value)||typeof value!=='object')throw Error();return value;}catch{throw new ApiError('Invalid JSON.');}
}
async function throttle(store,key,limit,now) {
  const bucket=Math.floor(now/900000),id='limits/'+createHash('sha256').update(`${key}:${bucket}`).digest('hex');
  for(let i=0;i<6;i++){const old=await store.get(id);if((old?.data.count||0)>=limit)throw new ApiError('Too many attempts. Please try again in 15 minutes.',429);const result=await store.set(id,{count:(old?.data.count||0)+1},{...(old?{onlyIfMatch:old.etag}:{onlyIfNew:true})});if(result.modified)return;}
  throw new ApiError('Please wait a moment and try again.',429);
}
export async function handleInvitations(request,options={}) {
  try{
    const url=new URL(request.url),route=url.pathname.replace(/^\/api\/invitations\/?/,'').replace(/\/$/,'');
    const now=options.now?.()??Date.now();
    if(!['GET','POST','PATCH'].includes(request.method))return json({error:'Method not allowed.'},405,{Allow:'GET, POST, PATCH'});
    if(request.method!=='GET'){
      if(request.headers.get('origin')!==url.origin)throw new ApiError('This request must come from the invitation website.',403);
      if(request.headers.get('sec-fetch-site')==='cross-site')throw new ApiError('Cross-site requests are not allowed.',403);
    }
    const store=options.store||invitationStore({directory:options.directory});
    let auth=await authConfiguration(options);
    const localSetup=Boolean(options.allowLocalSetup&&options.localConfigPath&&['localhost','127.0.0.1','[::1]'].includes(url.hostname));
    const adminCookie=cookieName(request),adminSession=auth&&readSession(getCookie(request,adminCookie),auth.sessionSecret,now);
    const isAdmin=adminSession?.role==='admin';
    if(route==='auth'&&request.method==='GET')return json({configured:Boolean(auth),authenticated:isAdmin,localSetup:!auth&&localSetup});
    if(route==='auth/setup'&&request.method==='POST'){
      if(auth||!localSetup)throw new ApiError('Admin setup is not available on this site.',403);
      const body=await bodyJSON(request);if(typeof body.password!=='string'||body.password.length<14||body.password.length>256)throw new ApiError('Use a password between 14 and 256 characters.');
      try{auth=await configureLocalAdmin(body.password,options.localConfigPath);}catch(error){if(error.code==='EEXIST')throw new ApiError('Admin is already configured.',409);throw error;}
      const session=signSession({role:'admin',exp:now+8*3600000,nonce:randomBytes(16).toString('hex')},auth.sessionSecret);
      return json({authenticated:true},201,{'Set-Cookie':sessionCookie(request,adminCookie,session,8*3600)});
    }
    if(!auth)throw new ApiError('Invitation administration has not been configured.',503);
    if(route==='auth/login'&&request.method==='POST'){
      await throttle(store,'login:'+(request.headers.get('x-nf-client-connection-ip')||options.clientIp||'unknown'),10,now);
      const body=await bodyJSON(request);if(!await verifyPassword(body.password,auth.passwordHash))throw new ApiError('Incorrect password.',401);
      const session=signSession({role:'admin',exp:now+8*3600000,nonce:randomBytes(16).toString('hex')},auth.sessionSecret);
      return json({authenticated:true},200,{'Set-Cookie':sessionCookie(request,adminCookie,session,8*3600)});
    }
    if(route==='auth/logout'&&request.method==='POST')return json({authenticated:false},200,{'Set-Cookie':sessionCookie(request,adminCookie,'',0)});
    const guestMatch=/^guest\/([^/]+)$/.exec(route);
    if(guestMatch){
      const slug=slugFor(decodeURIComponent(guestMatch[1])),key='guests/'+slug,stored=await store.get(key),record=stored?.data;
      if(!record||!record.enabled)throw new ApiError('This invitation is not available.',404);
      const guestCookie=cookieName(request,'guest',slug);
      if(request.method==='GET'){
        const capability=signSession({role:'guest',slug,version:record.editSecret,exp:now+30*86400000},auth.sessionSecret);
        return json({invitation:publicGuest(record)},200,{'Set-Cookie':sessionCookie(request,guestCookie,capability,30*86400)});
      }
      if(request.method==='PATCH'){
        const session=readSession(getCookie(request,guestCookie),auth.sessionSecret,now);
        if(!session||session.role!=='guest'||session.slug!==slug||!equal(session.version||'',record.editSecret))throw new ApiError('Open your invitation link again before editing.',403);
        const changes=cleanGuest(await bodyJSON(request),{guest:true});
        const updated={...record,...changes,updatedAt:new Date(now).toISOString(),guestUpdatedAt:new Date(now).toISOString()};
        const saved=await store.set(key,updated,{onlyIfMatch:stored.etag});if(!saved.modified)throw new ApiError('This invitation changed. Reopen the link and try again.',409);
        return json({invitation:publicGuest(updated)});
      }
      throw new ApiError('Method not allowed.',405);
    }
    if(!isAdmin)throw new ApiError('Sign in to manage invitations.',401);
    if(route==='guests'&&request.method==='GET'){
      const keys=await store.list('guests/');const guests=(await Promise.all(keys.map(key=>store.get(key)))).filter(Boolean).map(item=>adminGuest(item.data)).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));return json({guests});
    }
    if(route==='guests'&&request.method==='POST'){
      const guest=cleanGuest(await bodyJSON(request));const record={...guest,id:randomUUID(),editSecret:randomBytes(32).toString('hex'),createdAt:new Date(now).toISOString(),updatedAt:new Date(now).toISOString()};
      const saved=await store.set('guests/'+guest.slug,record,{onlyIfNew:true});if(!saved.modified)throw new ApiError('That invitation username is already in use.',409);return json({guest:adminGuest(record)},201);
    }
    const adminMatch=/^guests\/([^/]+)$/.exec(route);
    if(adminMatch&&request.method==='PATCH'){
      const slug=slugFor(decodeURIComponent(adminMatch[1])),stored=await store.get('guests/'+slug);if(!stored)throw new ApiError('Invitation not found.',404);
      const guest=cleanGuest(await bodyJSON(request));if(guest.slug!==slug)throw new ApiError('Keep the original username so existing links still work.');
      const updated={...stored.data,...guest,updatedAt:new Date(now).toISOString()};const saved=await store.set('guests/'+slug,updated,{onlyIfMatch:stored.etag});if(!saved.modified)throw new ApiError('This invitation changed. Refresh and try again.',409);return json({guest:adminGuest(updated)});
    }
    return json({error:'Not found.'},404);
  }catch(error){
    if(error instanceof ApiError)return json({error:error.message},error.status,error.status===429?{'Retry-After':'900'}:{});
    console.error('Invitation API failed:',error.message);return json({error:'The invitation service is unavailable. Please try again.'},503);
  }
}
export default request=>handleInvitations(request);
