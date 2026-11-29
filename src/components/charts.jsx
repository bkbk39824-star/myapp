import { useI18n } from '../i18n.js';

const TONES = {
  indigo: '#2f6df0',
  teal: '#0f9d8f',
  violet: '#7c5cf0',
  amber: '#e59a2b',
  rose: '#e04a63',
  slate: '#7b8794',
  green: '#1f9d55',
};

export function BarChart({ data, height = 190, showLegend = true }) {
  const { t } = useI18n();
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <div className="bar-chart">
      <div className="bar-plot" style={{ height }}>
        {data.map((item) => {
          const total = Math.max(0, item.value);
          const secondary = Math.max(0, item.secondary ?? 0);
          const totalHeight = Math.round((total / max) * 100);
          const secondaryHeight = total ? Math.round((secondary / total) * totalHeight) : 0;
          return (
            <div className="bar-column" key={item.key ?? item.label}>
              <span className="bar-value">{total}</span>
              <div className="bar-track" title={`${item.label}: ${total}`}>
                <span className="bar-fill" style={{ height: `${totalHeight}%` }}>
                  <span className="bar-fill-secondary" style={{ height: `${(secondaryHeight / Math.max(totalHeight, 1)) * 100}%` }} />
                </span>
              </div>
              <span className="bar-label">{item.label}</span>
            </div>
          );
        })}
      </div>
      {showLegend ? (
        <div className="chart-legend">
          <span className="legend-item">
            <i className="legend-dot" style={{ background: TONES.indigo }} />
            {t('dash.total')}
          </span>
          <span className="legend-item">
            <i className="legend-dot" style={{ background: TONES.green }} />
            {t('status.completed')}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function DonutChart({ slices, size = 168, thickness = 18, centerLabel, centerValue }) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="donut-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={centerLabel}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#eef1f8" strokeWidth={thickness} />
        {total > 0
          ? slices.map((slice) => {
              const length = (slice.value / total) * circumference;
              const circle = (
                <circle
                  key={slice.key ?? slice.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={TONES[slice.tone] ?? TONES.indigo}
                  strokeWidth={thickness}
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
              );
              offset += length;
              return circle;
            })
          : null}
        <text x="50%" y="47%" textAnchor="middle" className="donut-value">
          {centerValue ?? total}
        </text>
        <text x="50%" y="60%" textAnchor="middle" className="donut-label">
          {centerLabel}
        </text>
      </svg>
      <ul className="donut-legend">
        {slices.map((slice) => (
          <li key={slice.key ?? slice.label}>
            <i className="legend-dot" style={{ background: TONES[slice.tone] ?? TONES.indigo }} />
            <span>{slice.label}</span>
            <strong>{slice.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HBars({ data, tone = 'indigo' }) {
  const max = Math.max(1, ...data.map((item) => item.value));
  return (
    <ul className="hbars">
      {data.map((item) => (
        <li key={item.key ?? item.label}>
          <div className="hbar-head">
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
          <div className="hbar-track">
            <span
              className="hbar-fill"
              style={{ width: `${Math.round((item.value / max) * 100)}%`, background: item.color ?? TONES[tone] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export { TONES };
