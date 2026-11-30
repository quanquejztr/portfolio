import { loadCityOutline } from './cityOutlineStore';
const location={name:'Client cache test',latitude:10,longitude:106,country_code:'VN',id:123};
beforeEach(()=>{AbortSignal.timeout=jest.fn(()=>new AbortController().signal);});
test('requests only the selected city from the same-origin API and deduplicates requests',async()=>{
 const outline={rings:[[[0,0],[1,0],[1,1],[0,0]]],credit:'OpenStreetMap'};
 global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>outline});
 const values=await Promise.all([loadCityOutline(location),loadCityOutline(location)]);
 expect(values[0]).toEqual(outline);expect(fetch).toHaveBeenCalledTimes(1);
 expect(fetch.mock.calls[0][0]).toMatch(/^\/api\/city-outline\?/);
 await loadCityOutline(location);expect(fetch).toHaveBeenCalledTimes(1);
});
test('does not cache service failures as valid shapes',async()=>{
 const city={...location,name:'Retry city'};
 global.fetch=jest.fn().mockResolvedValueOnce({ok:false,json:async()=>({error:'Try again'})}).mockResolvedValueOnce({ok:true,json:async()=>({rings:[[[0,0],[1,0],[1,1],[0,0]]]})});
 await expect(loadCityOutline(city)).rejects.toThrow('Try again');
 await expect(loadCityOutline(city)).resolves.toHaveProperty('rings');
 expect(fetch).toHaveBeenCalledTimes(2);
});

test('accepts a nearest-airport fallback instead of treating it as a failed map',async()=>{
 global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({fallback:true,nearestAirport:{code:'VII',name:'Vinh Airport'},credit:'OurAirports'})});
 await expect(loadCityOutline({...location,name:'Airport fallback client test'})).resolves.toHaveProperty('nearestAirport.code','VII');
});
