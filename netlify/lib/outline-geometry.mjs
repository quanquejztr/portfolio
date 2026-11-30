import polygonClipping from 'polygon-clipping';

export function trimToLand(rings, land) {
  const bounds = rings.flat().reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
  const nearby = land.filter(({ bounds: b }) => b[0] <= bounds[2] && b[2] >= bounds[0] && b[1] <= bounds[3] && b[3] >= bounds[1]);
  if (!nearby.length) throw new Error('Land geography unavailable');
  const city = polygonClipping.xor(...rings.map(ring => [ring]));
  const coast = polygonClipping.union(...nearby.map(item => item.coordinates));
  const clipped = polygonClipping.intersection(city, coast);
  if (!clipped.length) throw new Error('No land outline found');
  return clipped.flat();
}

