import { graduationCopy, graduationCountry } from './graduationLanguage';
import { cachedCityOutline, loadCityOutline } from './cityOutlineStore';
import { boundaryPath, focusCityRings, flightDistanceKm } from './citySvgGeometry';

const TAMPA = { id:4174757, name:'Tampa', latitude:27.9506, longitude:-82.4572 };
const PAPER = '#e9d3b2', INK = '#1c2d1d', GOLD = '#d8ab21';
const WIDTH = 3200, HEIGHT = 3200;

function loadPhoto(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load invitation photo'));
    image.src = src;
  });
}
function cover(ctx, image, x, y, width, height, position = .5) {
  const ratio = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const sw = width / ratio, sh = height / ratio;
  ctx.drawImage(image, (image.naturalWidth-sw)*position, (image.naturalHeight-sh)/2, sw, sh, x, y, width, height);
}
function roundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();ctx.moveTo(x+radius,y);ctx.arcTo(x+width,y,x+width,y+height,radius);
  ctx.arcTo(x+width,y+height,x,y+height,radius);ctx.arcTo(x,y+height,x,y,radius);ctx.arcTo(x,y,x+width,y,radius);ctx.closePath();
}
function linesFor(ctx, value, width) {
  const lines = [];
  for (const word of String(value).normalize('NFC').split(/\s+/)) {
    const last = lines[lines.length-1];
    if (last && ctx.measureText(last+' '+word).width <= width) lines[lines.length-1] += ' '+word;
    else if (ctx.measureText(word).width <= width) lines.push(word);
    else {
      let part = '';
      for (const character of Array.from(word)) {
        if (part && ctx.measureText(part+character).width > width) { lines.push(part); part=''; }
        part += character;
      }
      if (part) lines.push(part);
    }
  }
  return lines;
}
function fittedText(ctx, value, x, y, width, {size=43, min=24, weight=400, family='DM Sans', maxLines=2, color=INK}={}) {
  let lines;
  do { ctx.font=`${weight} ${size}px "${family}"`;lines=linesFor(ctx,value,width);if(lines.length<=maxLines)break;size-=1; } while(size>min);
  ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='top';
  lines.forEach((line,index)=>ctx.fillText(line,x,y+index*size*1.28));
}
async function outlineFor(location) {
  const cached = cachedCityOutline(location);
  if (cached) return cached;
  let timer;
  try { return await Promise.race([loadCityOutline(location),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),6000);})]); }
  catch { return null; }
  finally { clearTimeout(timer); }
}
function drawMap(ctx, outline, location, centerX, top, label, copy, body) {
  const width=340,height=250;
  if (outline?.rings?.length) {
    ctx.save();ctx.translate(centerX-width/2,top);ctx.fillStyle=INK;
    ctx.fill(new Path2D(boundaryPath(focusCityRings(outline.rings),width,height)),'evenodd');ctx.restore();
  } else {
    ctx.font=`600 100px "Roboto Condensed"`;ctx.fillStyle=INK;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(outline?.nearestAirport?.code || location.name,centerX,top+height/2,width+80);
  }
  ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#4b5547';ctx.font=`17px "${body}"`;
  if (outline?.credit) ctx.fillText('© '+outline.credit,centerX,top+height+7,440);
  ctx.fillStyle=INK;ctx.font='600 48px "Roboto Condensed"';ctx.fillText(label,centerX,top+height+44);
}
function plane(ctx, x, y) {
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/2);ctx.fillStyle=INK;ctx.beginPath();
  [[0,-25],[5,-8],[29,8],[29,14],[5,5],[4,22],[12,29],[12,34],[0,29],[-12,34],[-12,29],[-4,22],[-5,5],[-29,14],[-29,8],[-5,-8]].forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));
  ctx.closePath();ctx.fill();ctx.restore();
}

export function invitationFilename(name) {
  const guest = name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60) || 'guest';
  return `cuong-graduation-${guest}.png`;
}

export async function createGraduationInvitation({ name, location, language='en', invitationUrl }) {
  const copy=graduationCopy[language],body=language==='vi'?'Be Vietnam Pro':'DM Sans';
  const fontSample=[name,location.name,graduationCountry(location,language),...Object.values(copy).filter(value=>typeof value==='string')].join(' ').normalize('NFC');
  const [background,photo,originOutline,tampaOutline] = await Promise.all([
    loadPhoto('/photos/graduation/graduation-flag-6000.jpg'),
    loadPhoto('/photos/graduation/graduation-usf-sign.jpg'),
    outlineFor(location),outlineFor(TAMPA),
    document.fonts?.load(`600 200px "Roboto Condensed"`,fontSample),
    document.fonts?.load(`italic 600 200px "Roboto Condensed"`,fontSample),
    document.fonts?.load(`400 44px "${body}"`,fontSample),
  ]);
  const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is unavailable');
  ctx.fillStyle=INK;ctx.fillRect(0,0,WIDTH,HEIGHT);
  cover(ctx,background,0,0,WIDTH,2400,.65);
  const ground=ctx.createLinearGradient(0,2160,0,2400);ground.addColorStop(0,'rgba(28,45,29,0)');ground.addColorStop(1,INK);ctx.fillStyle=ground;ctx.fillRect(0,2160,WIDTH,240);
  // Keep the same invitation heading, with a restrained shadow over the photograph.
  let headingSize=210,leadWidth,wordWidth;
  do {
    ctx.font=`600 ${headingSize}px "Roboto Condensed"`;leadWidth=ctx.measureText(copy.invitedLead+' ').width;
    ctx.font=`italic 600 ${headingSize}px "Roboto Condensed"`;wordWidth=ctx.measureText(copy.invitedWord).width;
    if(leadWidth+wordWidth<WIDTH-240)break;headingSize-=4;
  }while(headingSize>100);
  const headingX=(WIDTH-leadWidth-wordWidth)/2;
  ctx.textBaseline='top';ctx.textAlign='left';ctx.fillStyle=GOLD;ctx.shadowColor='#0009';ctx.shadowBlur=22;
  ctx.font=`600 ${headingSize}px "Roboto Condensed"`;ctx.fillText(copy.invitedLead+' ',headingX,155);
  ctx.font=`italic 600 ${headingSize}px "Roboto Condensed"`;ctx.fillText(copy.invitedWord,headingX+leadWidth,155);ctx.shadowBlur=0;

  const x=160,y=2200,width=2880,height=880,photoWidth=1210,detailWidth=width-photoWidth,feather=256;
  ctx.save();roundedRect(ctx,x,y,width,height,45);ctx.clip();ctx.fillStyle=PAPER;ctx.fillRect(x,y,width,height);
  const photoCanvas=document.createElement('canvas');photoCanvas.width=photoWidth+feather;photoCanvas.height=height;
  const photoCtx=photoCanvas.getContext('2d');cover(photoCtx,photo,0,0,photoCanvas.width,height);
  photoCtx.globalCompositeOperation='destination-in';const fade=photoCtx.createLinearGradient(0,0,feather,0);
  fade.addColorStop(0,'transparent');fade.addColorStop(.3,'rgba(0,0,0,.2)');fade.addColorStop(.8,'rgba(0,0,0,.8)');fade.addColorStop(1,'#000');
  photoCtx.fillStyle=fade;photoCtx.fillRect(0,0,photoCanvas.width,height);ctx.drawImage(photoCanvas,x+detailWidth-feather,y);

  const left=x+58,contentWidth=detailWidth-100;
  drawMap(ctx,originOutline,location,left+contentWidth*.19,y+38,copy.from,copy,body);
  drawMap(ctx,tampaOutline,TAMPA,left+contentWidth*.81,y+38,copy.to,copy,body);
  const routeX=left+contentWidth*.5,routeY=y+175;
  ctx.strokeStyle='#806515';ctx.lineWidth=4;ctx.setLineDash([12,12]);ctx.beginPath();ctx.moveTo(routeX-180,routeY+35);ctx.quadraticCurveTo(routeX,routeY-130,routeX+180,routeY+35);ctx.stroke();ctx.setLineDash([]);plane(ctx,routeX,routeY-47);
  ctx.font=`30px "${body}"`;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillStyle='#4b5547';ctx.fillText(`${copy.approx} ${flightDistanceKm(location,TAMPA).toLocaleString(language==='vi'?'vi-VN':'en-US')} km`,routeX,routeY+86,360);
  const fields=[
    [copy.passenger,name],[copy.origin,[location.name,graduationCountry(location,language)].filter(Boolean).join(', ')],[copy.event,copy.eventName],
    [copy.date,copy.dateValue],[copy.destination,'University of South Florida'],[copy.degree,copy.degreeValue],
  ];
  fields.forEach(([label,value],index)=>{
    const col=index%3,row=Math.floor(index/3),fieldX=left+col*contentWidth/3,fieldY=y+410+row*180,fieldWidth=contentWidth/3-38;
    fittedText(ctx,label,fieldX,fieldY,fieldWidth,{size:24,min:22,maxLines:2,family:body,color:'#4b5547'});
    fittedText(ctx,value,fieldX,fieldY+72,fieldWidth,{size:40,min:24,family:body});
  });
  fittedText(ctx,copy.eventTime,left,y+790,contentWidth-80,{size:27,min:24,family:body,maxLines:1});
  fittedText(ctx,'Yuengling Center · 12499 USF Bull Run Drive, Tampa, FL 33617',left,y+838,contentWidth-80,{size:24,min:20,family:body,maxLines:1,color:'#4b5547'});
  ctx.restore();
  ctx.font=`24px "${body}"`;ctx.fillStyle=PAPER;ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText('ltcunnn.netlify.app/graduation',WIDTH/2,3136);
  if(invitationUrl) {
    const {default:qrcode}=await import('../vendor/qrCodeGenerator');
    const qr=qrcode(0,'M');qr.addData(invitationUrl);qr.make();
    const count=qr.getModuleCount(),moduleSize=6,size=(count+8)*moduleSize,qrX=70,qrY=70;
    ctx.fillStyle='#fff';ctx.fillRect(qrX,qrY,size,size);ctx.strokeStyle=PAPER;ctx.lineWidth=2;ctx.strokeRect(qrX,qrY,size,size);
    ctx.fillStyle=INK;
    for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(qr.isDark(row,col))ctx.fillRect(qrX+(col+4)*moduleSize,qrY+(row+4)*moduleSize,moduleSize,moduleSize);
  }
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not create invitation image')),'image/png'));
  return {blob,filename:invitationFilename(name)};
}
