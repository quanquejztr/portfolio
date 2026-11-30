// A local equal-scale projection fits only the city's boundary in the viewport.
export function boundaryPath(rings, width = 240, height = 180) {
  const points = rings.flat();
  if (!points.length || points.some(p => !p.every(Number.isFinite))) return '';
  const lon0 = points[0][0];
  const latitude = points.reduce((total, p) => total + p[1], 0) / points.length;
  const project = ([lon, lat]) => [(((lon - lon0 + 540) % 360) - 180) * Math.cos(latitude * Math.PI / 180), -lat];
  const projected = rings.map(ring => ring.map(project));
  const all = projected.flat();
  const { minX, maxX, minY, maxY } = all.reduce((b, [x, y]) => ({ minX: Math.min(b.minX, x), maxX: Math.max(b.maxX, x), minY: Math.min(b.minY, y), maxY: Math.max(b.maxY, y) }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity });
  const scale = Math.min((width - 16) / Math.max(maxX - minX, 1e-7), (height - 16) / Math.max(maxY - minY, 1e-7));
  return projected.map(ring => ring.map(([x, y], i) => `${i ? 'L' : 'M'}${((x - (minX + maxX) / 2) * scale + width / 2).toFixed(2)},${((y - (minY + maxY) / 2) * scale + height / 2).toFixed(2)}`).join('') + 'Z').join('');
}

// Fit the main city area; distant offshore dependencies must not shrink it.
export function focusCityRings(rings) {
  const parts = rings.map(ring => {
    const bounds = ring.reduce((b,[x,y]) => [Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)], [Infinity,Infinity,-Infinity,-Infinity]);
    const area = Math.abs(ring.slice(1).reduce((sum,p,i) => sum + ring[i][0]*p[1] - p[0]*ring[i][1],0)) / 2;
    return {ring,bounds,area};
  });
  const largest = parts.reduce((a,b) => b.area > a.area ? b : a);
  const b = largest.bounds, center = [(b[0]+b[2])/2,(b[1]+b[3])/2];
  const radius = Math.hypot(b[2]-b[0],b[3]-b[1])*1.25;
  return parts.filter(p => p.area > largest.area*.05 || Math.hypot((p.bounds[0]+p.bounds[2])/2-center[0],(p.bounds[1]+p.bounds[3])/2-center[1]) <= radius).map(p=>p.ring);
}

// Great-circle distance between city centers, rather than an airline itinerary.
export function flightDistanceKm(origin, destination) {
  const radians = value => value * Math.PI / 180;
  const lat1 = radians(origin.latitude), lat2 = radians(destination.latitude);
  const deltaLat = lat2 - lat1, deltaLon = radians(destination.longitude - origin.longitude);
  const h = Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(Math.max(0, Math.min(1, h)))));
}
