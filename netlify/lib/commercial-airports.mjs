import { readFile } from 'node:fs/promises';
import path from 'node:path';
let airports;
export async function nearestCommercialAirport(location) {
  airports ||= readFile(path.join(process.cwd(),'netlify/data/commercial-airports.json'),'utf8').then(JSON.parse);
  const rad=value=>value*Math.PI/180;
  let nearest=null,closest=Infinity;
  for(const [code,name,latitude,longitude] of await airports){
    const h=Math.sin(rad(latitude-location.latitude)/2)**2+Math.cos(rad(location.latitude))*Math.cos(rad(latitude))*Math.sin(rad(longitude-location.longitude)/2)**2;
    if(h<closest){closest=h;nearest={code,name,distanceKm:Math.round(6371*2*Math.asin(Math.sqrt(Math.min(1,h))))};}
  }
  return nearest;
}
