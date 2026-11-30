import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { getStore } from '@netlify/blobs';
import { boundaryRings, normalizeCityName } from './boundary-geometry.mjs';
import { trimToLand } from './outline-geometry.mjs';

const dataUrl = pathToFileURL(path.join(process.cwd(),'netlify/data')+path.sep);
const month = 30 * 86400000;
const pending = new Map();
let seedData;
const memory = new Map(), landFiles = new Map();
const remember=(key,item)=>{if(memory.size>=128&&!memory.has(key))memory.delete(memory.keys().next().value);memory.set(key,item);};
export class OutlineError extends Error { constructor(message,status=502){super(message);this.status=status;} }
export function parseLocation(url) {
  const q = new URL(url).searchParams;
  const name=(q.get('name')||'').trim(), latitude=Number(q.get('lat')), longitude=Number(q.get('lon'));
  const id=q.get('id')||'',country=(q.get('country')||'').toUpperCase();
  if(name.length<1||name.length>100||!q.get('lat')?.trim()||!q.get('lon')?.trim()||!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>85||Math.abs(longitude)>180||id&&!/^\d{1,12}$/.test(id)||country&&!/^[A-Z]{2}$/.test(country)) throw new OutlineError('Enter a valid city.',400);
  return { name,latitude,longitude,id,country_code:country };
}
export const cacheKey = location => createHash('sha256').update(JSON.stringify([normalizeCityName(location.name),location.latitude.toFixed(3),location.longitude.toFixed(3),location.country_code])).digest('hex');
async function readCached(key,cacheDir) {
  if(memory.has(key))return memory.get(key);
  try {
    const item=cacheDir ? JSON.parse(await readFile(`${cacheDir}/${key}.json`,'utf8')) : await getStore('graduation-city-outlines-v1').get(key,{type:'json'});
    if(item?.outline?.rings?.length){remember(key,item);return item;}
  } catch(error) { if(!cacheDir)console.warn('City outline cache read failed:',error.message); }
  return null;
}
async function writeCached(key,item,cacheDir) {
  remember(key,item);
  if(cacheDir){await mkdir(cacheDir,{recursive:true});await writeFile(`${cacheDir}/${key}.json`,JSON.stringify(item));}
  else await getStore('graduation-city-outlines-v1').setJSON(key,item);
}
async function getSeed(location) {
  seedData ||= readFile(new URL('initial-cache.json',dataUrl),'utf8').then(JSON.parse);
  const name=normalizeCityName(location.name);
  return (await seedData).find(item=>item.names.some(value=>normalizeCityName(value)===name)&&(!location.country_code||item.country===location.country_code)&&Math.abs(item.latitude-location.latitude)<.4&&Math.abs(item.longitude-location.longitude)<.4);
}
async function jsonRequest(url,fetcher,timeout=6500) {
  const response=await fetcher(url,{signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'CuongGraduation/1.0 (+https://ltcunnn.netlify.app/graduation)','Accept':'application/json'}});
  if(!response.ok)throw new OutlineError('The city boundary provider is temporarily unavailable.');
  return response.json();
}
async function resolveBoundary(location,fetcher) {
  const endpoint=process.env.CITY_BOUNDARY_OVERPASS_URL||'https://maps.mail.ru/osm/tools/overpass/api/interpreter';
  const query=async text=>(await jsonRequest(`${endpoint}?${new URLSearchParams({data:text})}`,fetcher)).elements||[];
  let ids=[];
  // GeoNames IDs avoid localized-name mismatches, including former city boundaries.
  if(location.id){
    try {
      const search=await jsonRequest('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'query',list:'search',srsearch:`haswbstatement:P1566=${location.id}`,format:'json'}),fetcher,4500);
      const entityIds=(search.query?.search||[]).map(item=>item.title).filter(value=>/^Q\d+$/.test(value)).slice(0,3);
      if(entityIds.length){
        const entities=await jsonRequest('https://www.wikidata.org/w/api.php?'+new URLSearchParams({action:'wbgetentities',ids:entityIds.join('|'),props:'claims',format:'json'}),fetcher,4500);
        ids=Object.values(entities.entities||{}).flatMap(item=>(item.claims?.P402||[]).map(claim=>String(claim.mainsnak?.datavalue?.value||''))).filter(value=>/^\d+$/.test(value));
      }
    } catch { /* Fall back to normalized native/English OSM names. */ }
  }
  if(!ids.length){
    const elements=await query(`[out:json][timeout:5];is_in(${location.latitude},${location.longitude})->.a;rel(pivot.a)["boundary"="administrative"];out tags;`);
    const name=normalizeCityName(location.name);
    ids=elements.filter(element=>['name','name:en','official_name','official_name:en','short_name','alt_name'].some(key=>(element.tags?.[key]||'').split(';').some(value=>normalizeCityName(value)===name))||element.tags?.['geonames:id']===location.id).sort((a,b)=>Number(b.tags?.admin_level||0)-Number(a.tags?.admin_level||0)).slice(0,3).map(item=>String(item.id));
  }
  if(!ids.length)throw new OutlineError('No city outline was found for this location.',404);
  let elements=[];
  try {
    const full=await jsonRequest(`https://api.openstreetmap.org/api/0.6/relation/${ids[0]}/full.json`,fetcher,6500);
    const nodes=new Map((full.elements||[]).filter(item=>item.type==='node').map(item=>[item.id,item]));
    const ways=new Map((full.elements||[]).filter(item=>item.type==='way').map(item=>[item.id,item]));
    elements=(full.elements||[]).filter(item=>item.type==='relation'&&String(item.id)===ids[0]).map(item=>({...item,members:(item.members||[]).map(member=>({...member,geometry:ways.get(member.ref)?.nodes.map(id=>nodes.get(id)).filter(Boolean)}))}));
  } catch { elements=await query(`[out:json][timeout:5];rel(id:${ids.join(',')});out geom;`); }
  for(const element of elements){
    const rings=boundaryRings(element);
    if(!rings.length)continue;
    const b=rings.flat().reduce((v,[x,y])=>[Math.min(v[0],x),Math.min(v[1],y),Math.max(v[2],x),Math.max(v[3],y)],[Infinity,Infinity,-Infinity,-Infinity]);
    if(location.longitude>=b[0]-.05&&location.longitude<=b[2]+.05&&location.latitude>=b[1]-.05&&location.latitude<=b[3]+.05)return {rings,boundaryNote:element.tags?.boundary==='historic'?`Last mapped city boundary${element.tags.end_date?' through '+element.tags.end_date:''}`:undefined};
  }
  throw new OutlineError('No matching city outline was found.',404);
}
async function loadLand(rings){
  const b=rings.flat().reduce((v,[x,y])=>[Math.min(v[0],x),Math.min(v[1],y),Math.max(v[2],x),Math.max(v[3],y)],[Infinity,Infinity,-Infinity,-Infinity]);
  const clamp=value=>Math.max(0,Math.min(5,value));const files=[];
  for(let row=clamp(Math.floor((b[1]+90)/30));row<=clamp(Math.floor((b[3]+90)/30));row++)for(let col=clamp(Math.floor((b[0]+180)/60));col<=clamp(Math.floor((b[2]+180)/60));col++){
    const key=`${row}-${col}`;
    if(!landFiles.has(key))landFiles.set(key,readFile(new URL(`land/${key}.json`,dataUrl),'utf8').then(JSON.parse));
    files.push(landFiles.get(key));
  }
  return (await Promise.all(files)).flat();
}
export async function getOutline(location,{cacheDir,fetcher=fetch}={}) {
  const key=cacheKey(location),cached=await readCached(key,cacheDir);
  if(cached&&Date.now()-cached.saved<month)return {outline:cached.outline,cache:'HIT'};
  if(pending.has(key))return pending.get(key);
  const task=(async()=>{
    try {
      const seed=cached?null:await getSeed(location);
      let outline;
      if(seed)outline={rings:seed.rings,credit:seed.credit,creditUrl:seed.creditUrl};
      else {
        const resolved=await resolveBoundary(location,fetcher);
        outline={rings:trimToLand(resolved.rings,await loadLand(resolved.rings)),boundaryNote:resolved.boundaryNote,credit:'OpenStreetMap',creditUrl:'https://www.openstreetmap.org/copyright'};
      }
      try {await writeCached(key,{saved:Date.now(),outline},cacheDir);}catch(error){console.warn('City outline cache write failed:',error.message);}
      return {outline,cache:seed?'MIGRATED':'MISS'};
    }catch(error){if(cached)return{outline:cached.outline,cache:'STALE'};console.warn('City outline lookup failed:',error.message);throw error;}
  })().finally(()=>pending.delete(key));
  pending.set(key,task);return task;
}
