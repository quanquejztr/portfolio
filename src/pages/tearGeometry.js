const pct = value => `${Number(value.toFixed(3))}%`;
export function tearShapes(points, progress, base) {
  if (!points.length || !Number.isFinite(base) || base <= 0) return null;
  const edge = [{ x:base, y:0 }, { x:base, y:points[0].y }, ...points];
  const last=points[points.length-1];
  if(progress<1)edge.push({x:base,y:last.y},{x:base,y:100});
  else edge.push({x:last.x,y:100});
  const right = ['100% 0%','100% 100%',...edge.slice().reverse().map(p=>`${pct(p.x)} ${pct(p.y)}`)];
  const left = ['0% 0%',...edge.map(p=>`${pct(Math.min(100,p.x/base*100))} ${pct(p.y)}`),'0% 100%'];
  return { paper:`polygon(${right.join(',')})`,strip:`polygon(${left.join(',')})`,maxEdge:Math.max(base,...points.map(p=>p.x)) };
}
