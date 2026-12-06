# Graduation invitation assets

- Cover photo: user-provided IMG_1329.JPG, with responsive 1800px, 3600px, and original 6000px copies. The foreground Vietnamese flag reuses the browser-selected cover for matching sharpness.
- Invitation photo: user-provided IMG_1134.JPG, beside the University of South Florida sign and bull logo. `graduation-usf-sign.jpg` is resized proportionally to 1800px wide.
- City outlines and land geometry are resolved and cached server-side. Sources, licenses, historical-boundary notes, and cache behavior are documented in `CITY-OUTLINE-API.md` at the project root.
- City lookup: Open-Meteo / GeoNames, https://open-meteo.com/en/docs/geocoding-api. Only the city query is sent to the geocoder.
