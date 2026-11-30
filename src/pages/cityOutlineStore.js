const memory=new Map(), pending=new Map();
const keyFor=location=>JSON.stringify([location.name,location.country_code||'',location.latitude,location.longitude]);
const validRings=rings=>Array.isArray(rings)&&rings.length>0&&rings.every(ring=>Array.isArray(ring)&&ring.length>=4&&ring.every(point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite)));
export const cachedCityOutline=location=>{const item=memory.get(keyFor(location));if(!item)return null;if(item.fallback && Date.now()-item.cachedAt>300000){memory.delete(keyFor(location));return null;}return item;};
export function loadCityOutline(location) {
  const key=keyFor(location),cached=cachedCityOutline(location);
  if(cached)return Promise.resolve(cached);
  if(pending.has(key))return pending.get(key);
  const params=new URLSearchParams({name:location.name,lat:String(location.latitude),lon:String(location.longitude),country:location.country_code||'',id:String(location.id||'')});
  const task=fetch(`/api/city-outline?${params}`,{signal:AbortSignal.timeout(25000)}).then(async response=>{
    const outline=await response.json();
    const validAirport=outline.fallback&&/^[A-Z]{3}$/.test(outline.nearestAirport?.code||'');
    if(!response.ok||(!validRings(outline.rings)&&!validAirport))throw new Error(outline.error||'City outline unavailable');
    if(validAirport)outline.cachedAt=Date.now();
    if(memory.size>=16)memory.delete(memory.keys().next().value);
    memory.set(key,outline);return outline;
  }).finally(()=>pending.delete(key));
  pending.set(key,task);return task;
}
