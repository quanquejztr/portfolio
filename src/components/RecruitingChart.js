import { useState } from 'react';
import stats from './recruitingStats.json';

const percentage = value => stats.applied ? (value / stats.applied) * 100 : 0;
const formatPercent = value => `${Number(percentage(value).toFixed(1))}%`;
const totals = [
  { key: 'applied', label: 'Applied', value: stats.applied },
  { key: 'rejected', label: 'Rejected', value: stats.rejected },
  { key: 'in-process', label: 'In process', value: stats.inProcess },
];
const other = Math.max(0, stats.applied - stats.rejected - (stats.inProcess ?? 0));

export default function RecruitingChart() {
  const [selected, setSelected] = useState('applied');
  const [hovered, setHovered] = useState(null);
  const active = hovered || selected;
  const current = totals.find(total => total.key === active);
  const rejectedShare = percentage(stats.rejected);
  const processShare = percentage(stats.inProcess ?? 0);
  return <figure className="recruiting-chart" aria-label="Application status chart">
    <div className={`recruiting-ring is-${active}`}>
      <svg viewBox="0 0 280 280" aria-hidden="true" focusable="false">
        <circle className="recruiting-ring-base" cx="140" cy="140" r="116" />
        <g transform="rotate(-90 140 140)">
          <circle className="recruiting-ring-segment is-rejected" cx="140" cy="140" r="116" pathLength="100" strokeDasharray={`${rejectedShare} ${100 - rejectedShare}`} />
          <circle className="recruiting-ring-segment is-in-process" cx="140" cy="140" r="116" pathLength="100" strokeDasharray={`${processShare} ${100 - processShare}`} strokeDashoffset={-rejectedShare} />
        </g>
      </svg>
      <div className="recruiting-ring-center" aria-live="polite" aria-atomic="true">
        <strong key={current.key}>{current.value === null ? '—' : current.value.toLocaleString('en-US')}</strong>
        <span>{current.label}</span>
        <span className="recruiting-ring-percentage">{current.value === null ? 'Not provided' : `${formatPercent(current.value)} of applications`}</span>
      </div>
    </div>
    <div className="recruiting-totals">
      {totals.map(({ key, label, value }) => <button type="button" key={key}
        className={`recruiting-total is-${key}${active === key ? ' is-active' : ''}`}
        aria-pressed={selected === key}
        aria-label={`${label}: ${value === null ? 'not provided' : value}${value === null ? '' : `, ${formatPercent(value)} of applications`}`}
        onClick={() => setSelected(key)} onMouseEnter={() => setHovered(key)} onMouseLeave={() => setHovered(null)}
        onFocus={() => setHovered(key)} onBlur={() => setHovered(null)}>
        <span className="recruiting-total-label"><span aria-hidden="true" className="recruiting-total-dot" />{label}</span>
        <span className="recruiting-total-value"><strong>{value === null ? '—' : value.toLocaleString('en-US')}</strong>
        <span className="recruiting-total-share">{value === null ? 'Not provided' : formatPercent(value)}</span></span>
      </button>)}
      <p className="recruiting-chart-note"><span aria-hidden="true" className="recruiting-other-dot" />{other.toLocaleString('en-US')} other / unreported</p>
    </div>
  </figure>;
}
