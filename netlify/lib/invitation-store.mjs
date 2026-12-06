import { getStore } from '@netlify/blobs';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import path from 'node:path';
let localQueue=Promise.resolve();
const etag=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export function invitationStore({directory}={}) {
  if(!directory){
    const store=getStore({name:'graduation-private-invitations-v1',consistency:'strong'});
    return {get:key=>store.getWithMetadata(key,{type:'json'}),set:(key,value,condition={})=>store.setJSON(key,value,condition),list:async prefix=>(await store.list({prefix})).blobs.map(item=>item.key)};
  }
  const file=path.join(directory,'guests.json');
  const read=async()=>{try{return JSON.parse(await readFile(file,'utf8'));}catch(error){if(error.code==='ENOENT')return {};throw error;}};
  return {
    get:async key=>{await localQueue;const data=(await read())[key];return data===undefined?null:{data,etag:etag(data)};},
    list:async prefix=>{await localQueue;return Object.keys(await read()).filter(key=>key.startsWith(prefix));},
    set:(key,value,condition={})=>{
      const operation=localQueue.then(async()=>{
        const all=await read(),previous=all[key];
        if(condition.onlyIfNew&&previous!==undefined||condition.onlyIfMatch&&(!previous||etag(previous)!==condition.onlyIfMatch))return {modified:false};
        all[key]=value;await mkdir(directory,{recursive:true,mode:0o700});
        const temporary=file+'.'+randomBytes(6).toString('hex');await writeFile(temporary,JSON.stringify(all),{mode:0o600});await rename(temporary,file);
        return {modified:true,etag:etag(value)};
      });localQueue=operation.catch(()=>{});return operation;
    },
  };
}
