export default function EscapeDot({ averageEscape, sampleCount }) {
  const hasValue = Number.isFinite(averageEscape);
  const left = hasValue ? `${(averageEscape / 4) * 100}%` : '0%';

  return (
    <div className="escape-widget">
      <div className="escape-scale">
        <div className="escape-line" />
        {hasValue ? <div className="escape-dot" style={{ left }} /> : null}
      </div>

      <div className="escape-value">
        {hasValue ? averageEscape.toFixed(2) : '—'}
        <span className="escape-sample">({sampleCount})</span>
      </div>
    </div>
  );
}
