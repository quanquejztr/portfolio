// Join OSM boundary ways by shared endpoints. Keep islands and interior holes;
// reject incomplete rings rather than closing them with invented borders.
export function boundaryRings(element) {
  if (element.type === 'way') {
    const ring = (element.geometry || []).map(p => [p.lon, p.lat]);
    return ring.length > 3 && same(ring[0], ring[ring.length - 1]) ? [ring] : [];
  }
  const rings = [];
  for (const role of ['outer', 'inner']) {
    const remaining = (element.members || []).filter(m => m.type === 'way' && (m.role || 'outer') === role && m.geometry?.length > 1).map(m => m.geometry.map(p => [p.lon, p.lat]));
    while (remaining.length) {
      const ring = remaining.pop();
      while (!same(ring[0], ring[ring.length - 1])) {
        const end = ring[ring.length - 1];
        const index = remaining.findIndex(line => same(end, line[0]) || same(end, line[line.length - 1]));
        if (index < 0) break;
        const line = remaining.splice(index, 1)[0];
        if (!same(end, line[0])) line.reverse();
        ring.push(...line.slice(1));
      }
      if (ring.length > 3 && same(ring[0], ring[ring.length - 1])) rings.push(ring);
    }
  }
  return rings;
}
const same = (a, b) => a && b && Math.abs(a[0] - b[0]) < 1e-7 && Math.abs(a[1] - b[1]) < 1e-7;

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
export function boundaryQuery(location) {
  const { latitude, longitude } = location;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Invalid location');
  const filters = ['name', 'name:en', 'official_name:en'].map(key => `rel(around:150000,${latitude},${longitude})["boundary"="administrative"][${JSON.stringify(key)}=${JSON.stringify(location.name)}];`);
  if (/^\d+$/.test(String(location.id))) filters.push(`rel(around:150000,${latitude},${longitude})["boundary"="administrative"]["geonames:id"="${location.id}"];`);
  return `[out:json][timeout:20];(${filters.join('')});out geom;`;
}
export const normalizeCityName = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/^(city of|thanh pho|municipality of)\s+/, '').replace(/[^a-z0-9]/g, '');
