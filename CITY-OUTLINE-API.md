# Graduation city outlines

The browser requests `GET /api/city-outline?name=Vinh&lat=18.67337&lon=105.69232&id=1562798&country=VN`. It sends only public city information, never the guest's name.

The Netlify function resolves the GeoNames ID through Wikidata, retrieves the matching OpenStreetMap boundary, clips it against server-only Natural Earth land geometry, then stores the processed outline in Netlify Blobs (`graduation-city-outlines-v1`). If no linked boundary ID exists, it tries normalized native/English names among enclosing administrative boundaries. Missing outlines are reported rather than substituting a different place.

The cache is fresh for 30 days, shared across deploys, and backed by CDN/browser caching. A stale cached outline can be returned if the provider is unavailable. The server's in-process cache is bounded at 128 entries and browser memory at 16 outlines. Stored blobs retain their stale copy for fallback; the freshness interval is not an automatic deletion policy. New cities grow the server cache, not the site's JavaScript bundle or source city catalogue.

`netlify/data/initial-cache.json` is a one-time migration of the four already verified outlines. It is server-only and is not a list that must be extended to support new cities. All other outlines, including Vinh, are resolved and cached on demand. The land geometry is a fixed global dataset, partitioned into regional files under `netlify/data/land/`; it is included with the function and never sent to browsers.

`npm start` runs React on port 3000 and a local API on 127.0.0.1:3001. The scoped CRA proxy forwards `/api/city-outline` and `/api/city-search`. Development uses an OS temporary-directory cache, outside the source checkout. Production uses Netlify Blobs automatically from the function runtime, with no credentials exposed to React. The local API is for development only.

Deploy normally with Netlify; `netlify.toml` includes the function and its data. No deployment has been performed by this change. Production Blobs persistence must be checked after deployment; local tests verify the same service using a filesystem cache.

## Geometry sources

- City boundaries: OpenStreetMap contributors, ODbL, https://www.openstreetmap.org/copyright. Stable city/GeoNames links: Wikidata (CC0).
- Coast/land geometry: Natural Earth 1:10m land, public domain. Source https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_land.geojson; simplified to 0.005 degrees for the small SVG output and clipped to fixed geographic regions. This trims offshore municipal water boundaries without inventing outlines.
- Tampa migrated outline: City of Tampa GIS, https://arcgis.tampagov.net/arcgis/rest/services/AdministrativeArea/TampaBoundary/FeatureServer/0.
- NYC migrated outline: NYC Department of City Planning, borough boundaries version 26c, https://data.cityofnewyork.us/City-Government/Borough-Boundaries/gthc-hcne.
- Ho Chi Minh City and Hai Phong migrated outlines: OSM relations 1973756 and 1902682, respectively, retrieved November 29–30, 2026.

Vinh's linked OSM relation 7033300 is tagged `boundary=historic` with `end_date=2025-06-30`. The API preserves that metadata in `boundaryNote`, shown as an attribution tooltip. It represents the last mapped city boundary, not a current legal municipality. The SVG view focuses the main city area and nearby islands instead of fitting remote offshore dependencies.

First uncached requests still depend on upstream data availability. Repeated successful requests use shared cached geometry. No generic user-supplied proxy URL or Overpass query is accepted.

## Checks

- `node --test netlify/tests/city-outline.test.mjs`
- `CI=true npm test -- --watchAll=false --runInBand --runTestsByPath src/pages/Graduation.test.js src/pages/cityOutlineStore.test.js`
- `npm run build`


## Preloaded Vietnam city names

`GET /api/city-search?name=HàNội` checks a server-only GeoNames Vietnam catalogue before using the international geocoder. The November 30, 2026 snapshot contains 41,253 populated places, including city/town administrative seats and smaller settlements. This is source coverage, not a promise that every legal city has an available map boundary. Vietnamese/English aliases normalize accents, Đ/đ, casing, whitespace, punctuation, common city prefixes, and the Vietnam country suffix. Examples: `Hà Nội`, `Ha Noi`, `Hanoi`, `HaNoi`; `Sài Gòn`, `Saigon`, `HoChiMinhCity`, `TPHCM`.

Exact city and town matches are preferred locally. Smaller-place aliases cannot override an international city such as Tampa: they are used when Vietnam is explicitly supplied, or when the international geocoder has no match. Ambiguous names return up to eight population-ranked candidates, with province/district names where the source provides them. Guest names are never sent to either API.

`netlify/data/vietnam-places.json` contains names, coordinates, identifiers, aliases, and region labels—not geometry. It is included only in the server function, never imported by React. City outline geometry remains in the shared on-demand cache described above; an unavailable outline shows the nearest scheduled-commercial airport code for five minutes rather than caching missing geometry as a successful outline.

Source: [GeoNames Vietnam country dump](https://download.geonames.org/export/dump/VN.zip), [GeoNames data documentation](https://download.geonames.org/export/dump/readme.txt), CC BY 4.0. Refresh with `python3 scripts/import-vietnam-places.py`; use `--source /path/to/VN.zip` to reproduce from an archived download. No runtime download of the full catalogue is required.

Airport fallback data: [OurAirports](https://ourairports.com/data/), public domain; the static snapshot selects IATA-coded airports marked with scheduled service. It does not provide live schedules.


## Deployment lookup packaging

The Vietnam catalogue is a static server-side JSON module import. Netlify's function bundler embeds it in the city-search function rather than relying on `process.cwd()` to find a source-repository file at runtime. A catalogue lookup exception is logged and falls back to the international geocoder; it cannot block unrelated searches such as Tampa. Upstream outages return HTTP 502 with `no-store`, and the browser distinguishes service errors from genuine zero-result searches.

After publishing these changes, check `/api/city-search?name=tampa` and `/api/city-search?name=HaNoi`: both must return HTTP 200 with a `results` array. New code requires a Netlify redeploy; a React development server or a local production build does not update the deployed function. No live deployment was performed during this fix.
