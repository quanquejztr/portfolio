import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {handleInvitations} from '../functions/invitations.mjs';
const city={id:4174757,name:'Tampa',country:'United States',country_code:'US',latitude:27.9506,longitude:-82.4572};
const guest={slug:'close.friend_26',name:'Alex Nguyen',location:city,language:'en'};
async function fixture(){
 const directory=await mkdtemp(path.join(tmpdir(),'invitation-test-'));
 const options={directory,localConfigPath:path.join(directory,'config.json'),allowLocalSetup:true,env:{},clientIp:'test'};
 const call=(route,{method='GET',body,cookie='',origin='http://localhost:3000'}={})=>handleInvitations(new Request('http://localhost:3000/api/invitations/'+route,{method,headers:{origin,'content-type':'application/json',cookie},...(body!==undefined?{body:JSON.stringify(body)}:{})}),options);
 const setup=await call('auth/setup',{method:'POST',body:{password:'Test-only password 12345'}});const cookie=setup.headers.get('set-cookie').split(';')[0];
 return {directory,options,call,cookie,close:()=>rm(directory,{recursive:true,force:true})};
}
test('production fails closed without credentials and rejects public setup',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'invitation-closed-'));
 try{
  const options={directory:dir,env:{}};
  const status=await handleInvitations(new Request('https://site.test/api/invitations/auth'),options);assert.deepEqual(await status.json(),{configured:false,authenticated:false,localSetup:false});
  const setup=await handleInvitations(new Request('https://site.test/api/invitations/auth/setup',{method:'POST',headers:{origin:'https://site.test','content-type':'application/json'},body:JSON.stringify({password:'Cannot take over this site'})}),options);assert.equal(setup.status,403);
  assert.equal((await handleInvitations(new Request('https://site.test/api/invitations/guests'),options)).status,503);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('admin credentials are salted hashes and private routes require a valid cookie',async()=>{
 const f=await fixture();try{
  const config=JSON.parse(await readFile(f.options.localConfigPath,'utf8'));assert.match(config.passwordHash,/^scrypt\$/);assert.ok(!JSON.stringify(config).includes('Test-only password'));
  assert.equal((await f.call('guests')).status,401);
  assert.equal((await f.call('guests',{cookie:f.cookie+'tampered'})).status,401);
  assert.equal((await f.call('guests',{cookie:f.cookie})).status,200);
  assert.equal((await f.call('guests',{method:'POST',cookie:f.cookie,origin:'https://attacker.test',body:guest})).status,403);
  const login=await f.call('auth/login',{method:'POST',body:{password:'Test-only password 12345'}});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly/);assert.match(login.headers.get('set-cookie'),/SameSite=Strict/);
 }finally{await f.close();}
});
test('only admin can create/list guests, and duplicate usernames cannot overwrite a record',async()=>{
 const f=await fixture();try{
  assert.equal((await f.call('guests',{method:'POST',body:guest})).status,401);
  const created=await f.call('guests',{method:'POST',cookie:f.cookie,body:guest});assert.equal(created.status,201);assert.equal(created.headers.get('cache-control'),'no-store');
  assert.equal((await f.call('guests',{method:'POST',cookie:f.cookie,body:{...guest,name:'Overwritten'}})).status,409);
  const all=await (await f.call('guests',{cookie:f.cookie})).json();assert.equal(all.guests.length,1);assert.equal(all.guests[0].name,guest.name);assert.ok(!JSON.stringify(all).includes('editSecret'));
  const invalid=await f.call('guests',{method:'POST',cookie:f.cookie,body:{...guest,slug:'../bad'}});assert.equal(invalid.status,400);
 }finally{await f.close();}
});
test('a guest can update only their own name and city; revoked links stop working',async()=>{
 const f=await fixture();try{
  await f.call('guests',{method:'POST',cookie:f.cookie,body:guest});
  await f.call('guests',{method:'POST',cookie:f.cookie,body:{...guest,slug:'other.friend',name:'Other Guest'}});
  const opened=await f.call('guest/'+guest.slug);assert.equal(opened.status,200);const guestCookie=opened.headers.get('set-cookie').split(';')[0];const data=await opened.json();assert.deepEqual(Object.keys(data.invitation).sort(),['language','location','name','slug']);
  const changed={name:'Jamie Nguyen',location:{...city,id:1581130,name:'Hanoi',latitude:21.0245,longitude:105.8412}};
  assert.equal((await f.call('guest/'+guest.slug,{method:'PATCH',body:changed})).status,403);
  assert.equal((await f.call('guest/other.friend',{method:'PATCH',cookie:guestCookie,body:changed})).status,403);
  assert.equal((await f.call('guest/'+guest.slug,{method:'PATCH',cookie:guestCookie,body:{...changed,enabled:false}})).status,400);
  assert.equal((await f.call('guest/'+guest.slug,{method:'PATCH',cookie:guestCookie,body:changed})).status,200);
  assert.equal((await (await f.call('guest/'+guest.slug)).json()).invitation.name,'Jamie Nguyen');
  const admin=await (await f.call('guests',{cookie:f.cookie})).json();assert.ok(admin.guests.find(g=>g.slug===guest.slug).guestUpdatedAt);
  assert.equal((await f.call('guests/'+guest.slug,{method:'PATCH',cookie:f.cookie,body:{...guest,name:'Jamie Nguyen',enabled:false}})).status,200);
  assert.equal((await f.call('guest/'+guest.slug)).status,404);
  assert.equal((await f.call('guest/'+guest.slug,{method:'PATCH',cookie:guestCookie,body:changed})).status,404);
 }finally{await f.close();}
});
test('repeated password guesses are throttled persistently',async()=>{
 const f=await fixture();try{for(let i=0;i<10;i++)assert.equal((await f.call('auth/login',{method:'POST',body:{password:'wrong'}})).status,401);const limited=await f.call('auth/login',{method:'POST',body:{password:'wrong'}});assert.equal(limited.status,429);assert.equal(limited.headers.get('retry-after'),'900');}finally{await f.close();}
});
