# Graduation invitation assets

- `portrait-cutout.png`: temporary cutout generated from Cuong's user-supplied portrait. Replace with a graduation photograph when available.
- `tampa-map.png`: user-supplied reference graphic, retained as a reference. The page renders city outlines as SVG.
- City outlines and land geometry are resolved and cached server-side. Full sources, licenses, historical-boundary notes, and cache behavior are documented in `CITY-OUTLINE-API.md` at the project root.
- City lookup: Open-Meteo / GeoNames, https://open-meteo.com/en/docs/geocoding-api. Only the city query is sent; the guest name stays in React state.
