import { randomBytes, createHmac, timingSafeEqual, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const derive=promisify(scrypt);
const HASH=/^scrypt\$32768\$8\$1\$([a-f0-9]{32})\$([a-f0-9]{128})$/;
export const equal=(a,b)=>{const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);};
export async function hashPassword(password) {
  if(typeof password!=='string'||password.length<14||password.length>256)throw Error('Use a password between 14 and 256 characters.');
  const salt=randomBytes(16).toString('hex');const key=await derive(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});
  return `scrypt$32768$8$1$${salt}$${key.toString('hex')}`;
}
export async function verifyPassword(password,hash) {
  const match=HASH.exec(hash||'');if(!match||typeof password!=='string'||password.length>256)return false;
  const key=await derive(password,match[1],64,{N:32768,r:8,p:1,maxmem:64*1024*1024});return equal(key.toString('hex'),match[2]);
}
export async function authConfiguration({env=process.env,localConfigPath}={}) {
  if(HASH.test(env.INVITATION_ADMIN_PASSWORD_HASH||'')&&(env.INVITATION_SESSION_SECRET||'').length>=32)
    return {passwordHash:env.INVITATION_ADMIN_PASSWORD_HASH,sessionSecret:env.INVITATION_SESSION_SECRET};
  if(localConfigPath){try{const config=JSON.parse(await readFile(localConfigPath,'utf8'));if(HASH.test(config.passwordHash)&&(config.sessionSecret||'').length>=32)return config;}catch(error){if(error.code!=='ENOENT')throw error;}}
  return null;
}
export async function configureLocalAdmin(password,file) {
  const config={passwordHash:await hashPassword(password),sessionSecret:randomBytes(32).toString('hex')};
  await mkdir(path.dirname(file),{recursive:true,mode:0o700});await writeFile(file,JSON.stringify(config),{mode:0o600,flag:'wx'});return config;
}
export function signSession(payload,secret) {
  const content=Buffer.from(JSON.stringify(payload)).toString('base64url');return content+'.'+createHmac('sha256',secret).update(content).digest('base64url');
}
export function readSession(token,secret,now=Date.now()) {
  if(!token||token.length>2048)return null;const parts=token.split('.');if(parts.length!==2)return null;
  const expected=createHmac('sha256',secret).update(parts[0]).digest('base64url');if(!equal(parts[1],expected))return null;
  try{const value=JSON.parse(Buffer.from(parts[0],'base64url').toString());return Number.isFinite(value.exp)&&value.exp>now?value:null;}catch{return null;}
}
export function cookieName(request,kind='admin',slug='') {
  const prefix=new URL(request.url).protocol==='https:'?'__Host-':'';
  return `${prefix}graduation_${kind}${slug?'_'+createHmac('sha256','guest-cookie-name').update(slug).digest('hex').slice(0,12):''}`;
}
export function getCookie(request,name) {
  const item=(request.headers.get('cookie')||'').split(';').map(value=>value.trim()).find(value=>value.startsWith(name+'='));return item?item.slice(name.length+1):'';
}
export function sessionCookie(request,name,value,maxAge) {
  return `${name}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(request.url).protocol==='https:'?'; Secure':''}`;
}
