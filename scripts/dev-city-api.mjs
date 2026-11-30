import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { handleCitySearch } from '../netlify/functions/city-search.mjs';
import { handleCityOutline } from '../netlify/functions/city-outline.mjs';
const cacheDir=process.env.CITY_OUTLINE_CACHE_DIR||path.join(tmpdir(),'cuong-portfolio-city-outline-cache-v1');
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1:3001');
  if(!['/api/city-outline','/api/city-search'].includes(url.pathname)){res.writeHead(404);res.end();return;}
  try{
    const response=await (url.pathname==='/api/city-search'?handleCitySearch:handleCityOutline)(new Request(url,{method:req.method}),{cacheDir});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch {res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'City API unavailable'}));}
});
server.listen(3001,'127.0.0.1',()=>console.log('City outline API: http://127.0.0.1:3001/api/city-outline'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
