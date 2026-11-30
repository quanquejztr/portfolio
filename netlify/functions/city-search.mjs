import { findVietnamPlaces } from '../lib/vietnam-places.mjs';
export const config = { path: '/api/city-search' };
export async function handleCitySearch(request, { fetcher = fetch } = {}) {
  if (!['GET', 'HEAD'].includes(request.method)) return Response.json({error:'Method not allowed'}, {status:405, headers:{Allow:'GET, HEAD'}});
  const name = (new URL(request.url).searchParams.get('name') || '').trim();
  if (!name || name.length > 150) return Response.json({error:'Enter a city name.'}, {status:400});
  try {
    const explicitVietnam = /(?:viet\s*nam|việt\s*nam|[,\s]vn)\s*$/i.test(name);
    let results = await findVietnamPlaces(name, {includeSmallPlaces:explicitVietnam});
    let source = 'GeoNames Vietnam catalogue';
    if (!results.length) {
      const query = new URLSearchParams({name, count:'5', language:'en', format:'json'});
      const response = await fetcher(`https://geocoding-api.open-meteo.com/v1/search?${query}`, {signal:AbortSignal.timeout(10000)});
      if (!response.ok) throw new Error('lookup');
      const data = await response.json();
      results = (data.results || []).filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude));
      source = 'Open-Meteo / GeoNames';
      if (!results.length) {
        results = await findVietnamPlaces(name, {includeSmallPlaces:true});
        source = 'GeoNames Vietnam catalogue';
      }
    }
    return new Response(request.method === 'HEAD' ? null : JSON.stringify({results, source}), {headers:{'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'public, max-age=86400'}});
  } catch {
    return Response.json({error:'Could not look up that city. Please try again.'}, {status:502, headers:{'Cache-Control':'no-store'}});
  }
}
export default request => handleCitySearch(request);
