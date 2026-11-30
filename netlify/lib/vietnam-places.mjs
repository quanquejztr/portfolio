// A static import lets Netlify bundle the catalogue with the function.
// Runtime working directories differ between local development and deployment.
import vietnamPlaces from '../data/vietnam-places.json' with { type: 'json' };

let catalogue;
export function normalizeVietnamPlace(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
    .replace(/(?:[,\s]+)(?:viet\s*nam|vn)\s*$/i, '')
    .replace(/[^a-z0-9]/g, '')
    .replace(/vietnam$/, '')
    .replace(/^(?:thanhpho|thitran|townof|cityof|tp)(?=.{3})/, '')
    .replace(/city$/, '');
}
async function loadCatalogue() {
  catalogue ||= Promise.resolve().then(() => {
    const rows = vietnamPlaces;
    const index = new Map();
    for (const row of rows) {
      const names = new Set([row[1], ...row[7]].map(normalizeVietnamPlace).filter(Boolean));
      for (const name of names) {
        if (!index.has(name)) index.set(name, []);
        index.get(name).push(row);
      }
    }
    return index;
  });
  return catalogue;
}
export async function findVietnamPlaces(query, { includeSmallPlaces = false } = {}) {
  const index = await loadCatalogue();
  const normalized = normalizeVietnamPlace(query);
  // Also accept an unspaced country suffix, e.g. HaNoiVietNam.
  const matches = index.get(normalized) || index.get(normalized.replace(/vietnam$/, '')) || [];
  const eligible = includeSmallPlaces ? matches : matches.filter(row => row[6].startsWith('PPLA') || row[6] === 'PPLC' || row[4] >= 1000);
  return [...eligible].sort((a, b) => b[4] - a[4] || a[0] - b[0]).slice(0, 8).map(row => ({
    id: row[0], name: row[1], latitude: row[2], longitude: row[3], population: row[4],
    country: 'Vietnam', country_code: 'VN', admin1_code: row[5], feature_code: row[6],
    admin1: row[8], admin2: row[9],
  }));
}
