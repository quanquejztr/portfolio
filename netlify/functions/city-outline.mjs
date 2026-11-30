import { getOutline, parseLocation, OutlineError } from '../lib/city-outline-service.mjs';
import { nearestCommercialAirport } from '../lib/commercial-airports.mjs';
export const config = { path: '/api/city-outline' };
export async function handleCityOutline(request,options={}) {
  if(request.method!=='GET'&&request.method!=='HEAD')return Response.json({error:'Method not allowed'},{status:405,headers:{Allow:'GET, HEAD','Cache-Control':'no-store'}});
  let location;
  try {
    location=parseLocation(request.url);
    const {outline,cache}=await getOutline(location,options);
    const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=86400','Netlify-CDN-Cache-Control':'public, s-maxage=2592000, stale-while-revalidate=86400','X-City-Outline-Cache':cache};
    return new Response(request.method==='HEAD'?null:JSON.stringify(outline),{headers});
  }catch(error){
    const status=error instanceof OutlineError?error.status:502;
    if(location && status!==400){
      try {
        const airport=await (options.airportLookup || nearestCommercialAirport)(location);
        if(airport)return Response.json({fallback:true,nearestAirport:airport,credit:'OurAirports',creditUrl:'https://ourairports.com/data/'},{headers:{'Cache-Control':'public, max-age=300','Netlify-CDN-Cache-Control':'public, s-maxage=300','X-City-Outline-Cache':'FALLBACK'}});
      }catch { /* Retain the explicit error if airport data is unavailable. */ }
    }
    return Response.json({error:status===400?error.message:status===404?'No city outline is available for this location yet.':'The outline service is temporarily unavailable. Please try again.'},{status,headers:{'Cache-Control':'no-store'}});
  }
}
export default request=>handleCityOutline(request);
