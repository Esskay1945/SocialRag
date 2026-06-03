// MetricCard.jsx — Reusable analytics dashboard metric card.
// Displays: large metric value, label, delta indicator (▲/▼), mini comparison bar.
// Used in the overview row of the AnalyticsDashboard.

import React from 'react';

/**
 * Formats large numbers with K/M suffixes for compact display.
 * 1,234 → "1.2K", 1,234,567 → "1.2M", 42 → "42"
 */
function formatCompactNumber(rawValue) {
  const numericValue = Number(rawValue);
  if (isNaN(numericValue)) return rawValue;

  if (numericValue >= 1000000) {
    return `${(numericValue / 1000000).toFixed(1)}M`;
  }
  if (numericValue >= 1000) {
    return `${(numericValue / 1000).toFixed(1)}K`;
  }
  return numericValue.toLocaleString();
}

/**
 * Formats duration in seconds to a readable MM:SS or HH:MM:SS string.
 */
function formatDurationValue(totalSeconds) {
  const numericSeconds = Number(totalSeconds);
  if (isNaN(numericSeconds) || numericSeconds === 0) return '0:00';

  const hours = Math.floor(numericSeconds / 3600);
  const minutes = Math.floor((numericSeconds % 3600) / 60);
  const seconds = numericSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Selects the correct display format for the metric value.
 */
function formatMetricValue(rawValue, formatType) {
  switch (formatType) {
    case 'percent':
      return `${rawValue}%`;
    case 'duration':
      return formatDurationValue(rawValue);
    case 'number':
    default:
      return formatCompactNumber(rawValue);
  }
}

/**
 * Renders a single analytics metric card with comparison data.
 *
 * Layout:
 * ┌──────────────────┐
 * │ TOTAL VIEWS       │
 * │ 1.2M              │ ← large value (Video A)
 * │ vs 890K           │ ← comparison (Video B)
 * │ ▲ +34.8%          │ ← delta badge
 * │ ████████░░        │ ← mini bar
 * └──────────────────┘
 */
export default function MetricCard({ metricLabel, valueA, valueB, deltaPercent, format, labelA, labelB }) {
  const numericDelta = parseFloat(deltaPercent);
  const isPositiveDelta = numericDelta > 0;
  const isNeutralDelta = numericDelta === 0;

  const deltaClassName = isNeutralDelta
    ? 'metric-delta neutral'
    : isPositiveDelta
      ? 'metric-delta positive'
      : 'metric-delta negative';

  const deltaSymbol = isNeutralDelta ? '—' : isPositiveDelta ? '▲' : '▼';

  // mini comparison bar widths — normalized to the larger value
  const maxBarValue = Math.max(Number(valueA) || 0, Number(valueB) || 0, 1);
  const barWidthA = ((Number(valueA) || 0) / maxBarValue) * 100;
  const barWidthB = ((Number(valueB) || 0) / maxBarValue) * 100;

  return (
    <div className="metric-card">
      <span className="metric-card-label">{metricLabel}</span>

      <div className="metric-card-values">
        <span className="metric-value-primary">{formatMetricValue(valueA, format)}</span>
        <span className="metric-value-secondary">vs {formatMetricValue(valueB, format)}</span>
      </div>

      <span className={deltaClassName}>
        {deltaSymbol} {isNeutralDelta ? 'Equal' : `${Math.abs(numericDelta).toFixed(1)}%`}
      </span>

      <div className="metric-mini-bars">
        <div className="metric-mini-bar-row">
          <span className="metric-mini-bar-label">{labelA || 'A'}</span>
          <div className="metric-mini-bar-track">
            <div className="metric-mini-bar-fill video-a" style={{ width: `${barWidthA}%` }} />
          </div>
        </div>
        <div className="metric-mini-bar-row">
          <span className="metric-mini-bar-label">{labelB || 'B'}</span>
          <div className="metric-mini-bar-track">
            <div className="metric-mini-bar-fill video-b" style={{ width: `${barWidthB}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
