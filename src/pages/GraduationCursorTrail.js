import { useEffect, useRef } from 'react';

export default function GraduationCursorTrail() {
  const canvas = useRef(null);
  useEffect(() => {
    const element=canvas.current,context=element.getContext('2d');
    if(!context)return undefined;
    const trailColor=window.getComputedStyle(element).getPropertyValue('--trail-rgb').trim()||'136,102,37';
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let points=[],frame=0;
    const resize=()=>{const ratio=Math.min(window.devicePixelRatio||1,2);element.width=window.innerWidth*ratio;element.height=window.innerHeight*ratio;context.setTransform(ratio,0,0,ratio,0,0);points=[];};
    const clear=()=>{points=[];cancelAnimationFrame(frame);frame=0;context.clearRect(0,0,window.innerWidth,window.innerHeight);};
    const draw=now=>{
      context.clearRect(0,0,window.innerWidth,window.innerHeight);
      points=points.filter(point=>now-point.time<450);
      context.lineCap='round';context.lineJoin='round';context.lineWidth=1.6;
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i];
        context.strokeStyle=`rgba(${trailColor},${Math.max(0,1-(now-b.time)/450)*.5})`;
        context.beginPath();context.moveTo(a.x,a.y);context.lineTo(b.x,b.y);context.stroke();
      }
      frame=points.length?requestAnimationFrame(draw):0;
    };
    const move=event=>{
      if(event.pointerType!=='mouse'||reduced.matches)return;
      const now=performance.now(),last=points[points.length-1];
      if(last&&now-last.time>100)points=[];
      if(last&&Math.hypot(event.clientX-last.x,event.clientY-last.y)<2)return;
      points.push({x:event.clientX,y:event.clientY,time:now});if(points.length>60)points.shift();
      if(!frame)frame=requestAnimationFrame(draw);
    };
    const leave=event=>{if(!event.relatedTarget)clear();};
    resize();window.addEventListener('resize',resize);window.addEventListener('pointermove',move,{passive:true});window.addEventListener('pointerout',leave);reduced.addEventListener?.('change',clear);
    return()=>{clear();window.removeEventListener('resize',resize);window.removeEventListener('pointermove',move);window.removeEventListener('pointerout',leave);reduced.removeEventListener?.('change',clear);};
  },[]);
  return <canvas className="grad-cursor-trail" ref={canvas} aria-hidden="true" />;
}
