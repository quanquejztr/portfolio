import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { getOutline, parseLocation } from '../lib/city-outline-service.mjs';
import { handleCityOutline } from '../functions/city-outline.mjs';

const location={name:'Outline test city',latitude:30.3,longitude:-97.7,id:'123',country_code:'US'};
const osm={elements:[
 {type:'node',id:1,lon:-98,lat:30},{type:'node',id:2,lon:-97,lat:30},{type:'node',id:3,lon:-97,lat:31},{type:'node',id:4,lon:-98,lat:31},
 {type:'way',id:10,nodes:[1,2,3,4,1]},
 {type:'relation',id:999,tags:{boundary:'historic',end_date:'2025-06-30'},members:[{type:'way',ref:10,role:'outer'}]},
]};
function provider(){const calls=[];return {calls,fetcher:async url=>{calls.push(url);const parsed=new URL(url);return Response.json(parsed.searchParams.get('action')==='query'?{query:{search:[{title:'Q123'}]}}:parsed.searchParams.get('action')==='wbgetentities'?{entities:{Q123:{claims:{P402:[{mainsnak:{datavalue:{value:'999'}}}]}}}}:osm);}};}
test('validates city coordinates and identifiers before querying providers',()=>{
 assert.throws(()=>parseLocation('https://site/api/city-outline?name=Vinh&lat=no&lon=105'),{status:400});
 assert.throws(()=>parseLocation('https://site/api/city-outline?name=Vinh&lat=18&lon=105&id=anything'),{status:400});
});
test('resolves historical city IDs, caches the processed outline and deduplicates concurrent misses',async()=>{
 const cacheDir=await mkdtemp(path.join(tmpdir(),'outline-test-'));const {calls,fetcher}=provider();
 try{
  const [first,parallel]=await Promise.all([getOutline(location,{cacheDir,fetcher}),getOutline(location,{cacheDir,fetcher})]);
  assert.ok(first.outline.rings.length);assert.deepEqual(first.outline,parallel.outline);
  assert.match(first.outline.boundaryNote,/2025-06-30/);assert.equal(calls.length,3);
  const second=await getOutline(location,{cacheDir,fetcher});assert.equal(second.cache,'HIT');assert.equal(calls.length,3);
  assert.equal((await readdir(cacheDir)).length,1);
 }finally{await rm(cacheDir,{recursive:true,force:true});}
});
test('migrates an existing outline server-side without any external lookup',async()=>{
 const cacheDir=await mkdtemp(path.join(tmpdir(),'outline-seed-test-'));
 try{const result=await getOutline({name:'Tampa',latitude:27.9506,longitude:-82.4572,country_code:'US',id:'4174757'},{cacheDir,fetcher:()=>{throw new Error('Unexpected external call');}});assert.ok(result.outline.rings.length);assert.equal(result.cache,'MIGRATED');}
 finally{await rm(cacheDir,{recursive:true,force:true});}
});
test('the API rejects POST and malformed requests without contacting providers',async()=>{
 assert.equal((await handleCityOutline(new Request('https://site/api/city-outline',{method:'POST'}))).status,405);
 assert.equal((await handleCityOutline(new Request('https://site/api/city-outline?name=x'))).status,400);
});
test('failed providers do not write an invalid outline into the cache',async()=>{
 const cacheDir=await mkdtemp(path.join(tmpdir(),'outline-fail-test-'));
 try{await assert.rejects(getOutline({...location,name:'Missing outline test',id:''},{cacheDir,fetcher:async()=>{throw new Error('offline');}}));assert.equal((await readdir(cacheDir)).length,0);}
 finally{await rm(cacheDir,{recursive:true,force:true});}
});

test('missing city boundaries return the nearest scheduled commercial airport',async()=>{
 const { nearestCommercialAirport }=await import('../lib/commercial-airports.mjs');
 const airport=await nearestCommercialAirport({latitude:18.67337,longitude:105.69232});
 assert.equal(airport.code,'VII');
 const cacheDir=await mkdtemp(path.join(tmpdir(),'outline-airport-test-'));
 try{
  const response=await handleCityOutline(new Request('https://site/api/city-outline?name=AirportFallbackTest&lat=18.67337&lon=105.69232'),{cacheDir,fetcher:async()=>{throw new Error('offline');}});
  const body=await response.json();assert.equal(response.status,200);assert.equal(body.fallback,true);assert.equal(body.nearestAirport.code,'VII');assert.equal(response.headers.get('X-City-Outline-Cache'),'FALLBACK');
 }finally{await rm(cacheDir,{recursive:true,force:true});}
});
