import { useEffect, useState } from 'react';
import { graduationCopy } from './graduationLanguage';
import { boundaryPath, focusCityRings } from './citySvgGeometry';
import { cachedCityOutline, loadCityOutline } from './cityOutlineStore';

export default function GraduationCityMap({ location, language = 'en' }) {
  const copy = graduationCopy[language];
  const [outline, setOutline] = useState(() => cachedCityOutline(location));
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    const cached = cachedCityOutline(location);
    if (cached) { setOutline(cached); return undefined; }
    setError(false);
    loadCityOutline(location).then(value => { if (active) setOutline(value); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [location, attempt]);
  return <figure className="grad-city-map">
    <div className="grad-city-map-frame" data-map-status={outline?.fallback ? 'fallback' : outline ? 'ready' : error ? 'error' : 'loading'}>
      {outline?.fallback ? <div className="grad-airport-fallback" role="img" aria-label={`${copy.airport}: ${outline.nearestAirport.code}, ${outline.nearestAirport.name}`}><strong>{outline.nearestAirport.code}</strong><span>{copy.airport}</span></div> : outline ? <svg className="grad-city-outline" viewBox="0 0 240 180" role="img" aria-label={copy.cityMap(location.name)}><path d={boundaryPath(focusCityRings(outline.rings))} fillRule="evenodd" style={{ fill: 'var(--map-fill)', stroke: 'var(--map-stroke)', strokeWidth: .4, strokeDasharray: 'none' }} /></svg>
        : error ? <div className="grad-map-status">{copy.outlineUnavailable}<button type="button" onClick={() => setAttempt(value => value + 1)}>{copy.retry}</button></div>
          : <span className="grad-map-status" role="status">{copy.outlineLoading}</span>}
    </div>
    {outline && <figcaption title={outline.boundaryNote}>© <a href={outline.creditUrl} target="_blank" rel="noreferrer">{outline.credit}</a></figcaption>}
  </figure>;
}
