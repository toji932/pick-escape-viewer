function displayLabel(label) {
  return label;
}

function formatAverageEscape(value) {
  return Number.isFinite(value) ? value.toFixed(2) : '—';
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

export default function StackedPickBar({
  totalPickCount,
  sectionMatchCount,
  barSegments,
  colorByLabel,
  viewMode,
  averageEscape,
  escapeSampleCount,
  displayLabelByKey,
}) {
  const safeTotal = Math.max(totalPickCount || 0, 0);
  const safeSectionCount = Math.max(sectionMatchCount || 0, 1);

  const totalWidthPercent = clamp((safeTotal / safeSectionCount) * 100, 0, 100);
  const orderedSegments = [...(barSegments ?? [])];

  const hasAverage = Number.isFinite(averageEscape);
  const avgLeftPercent = hasAverage
    ? clamp((averageEscape / 4) * 100, 0, 100)
    : 0;

  return (
    <div className="stacked-bar-wrap">
      <div className="stacked-bar-shell avg-overlay-shell">
        <div
          className="stacked-bar"
          style={{ width: `${totalWidthPercent}%` }}
        >
          {orderedSegments.map((segment) => {
            const segmentWidthPercent =
              safeTotal > 0 ? ((segment.value || 0) / safeTotal) * 100 : 0;

            const label =
              displayLabelByKey?.[segment.label] ?? displayLabel(segment.label);

            return (
              <div
                key={String(segment.label)}
                className="stacked-segment"
                title={`${label}: ${segment.value}`}
                style={{
                  width: `${segmentWidthPercent}%`,
                  backgroundColor: colorByLabel?.[segment.label] ?? '#9ca3af',
                }}
              >
                {segmentWidthPercent >= 18 ? (
                  <span className="segment-text">{label}</span>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="avg-overlay">
          <div className="avg-overlay-track">
            {hasAverage ? (
              <div
                className="avg-overlay-dot"
                style={{ left: `${avgLeftPercent}%` }}
              />
            ) : null}
          </div>

          <div className="avg-overlay-label-group">
            <span className="avg-overlay-value">
              {formatAverageEscape(averageEscape)}
            </span>
            <span className="avg-overlay-sample">
              ({escapeSampleCount ?? 0})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}