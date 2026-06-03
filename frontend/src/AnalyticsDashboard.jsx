// AnalyticsDashboard.jsx — Clean, Instagram-Professional-Dashboard-style analytics.
// viewMode controls which section renders:
//   'overview'    → summary metric cards
//   'comparison'  → full comparison (metric cards + bar chart + radar + doughnuts)
//   'audience'    → engagement breakdown, follower comparison, reach
//   'transcript'  → transcript snippets + word count + content structure
//   'trends'      → hashtag analysis, virality scores, content efficiency

import React, { useMemo } from 'react';
import { Bar, Doughnut, Radar, Line } from 'react-chartjs-2';
import {
  createComparisonBarOptions,
  createDoughnutOptions,
  createRadarOptions,
  createVideoADataset,
  createVideoBDataset,
  DOUGHNUT_COLORS,
  VIDEO_A_COLOR,
  VIDEO_B_COLOR,
  VIDEO_A_COLOR_TRANSPARENT,
  VIDEO_B_COLOR_TRANSPARENT,
  CHART_TEXT_COLOR,
  CHART_GRID_COLOR,
  CHART_MUTED_COLOR,
} from './chartConfig';

// --- Formatters ---
function fmt(num) {
  if (num === null || num === undefined) return '0';
  const n = Number(num);
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return n.toLocaleString();
}

function fmtDuration(s) {
  if (!s) return '0:00';
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}` : `${m}:${String(sec).padStart(2,'0')}`;
}

// --- Stat Comparison Card (the core reusable card) ---
function StatCard({ label, valueA, valueB, format = 'number', icon }) {
  let fA, fB;
  if (format === 'percent') { fA = `${valueA}%`; fB = `${valueB}%`; }
  else if (format === 'duration') { fA = fmtDuration(valueA); fB = fmtDuration(valueB); }
  else { fA = fmt(valueA); fB = fmt(valueB); }

  const nA = Number(valueA) || 0, nB = Number(valueB) || 0;
  const max = Math.max(nA, nB, 1);
  const pctA = (nA / max) * 100;
  const pctB = (nB / max) * 100;

  return (
    <div className="stat-card">
      <div className="stat-card-header">
        {icon && <span className="stat-card-icon">{icon}</span>}
        <span className="stat-card-label">{label}</span>
      </div>
      <div className="stat-card-body">
        <div className="stat-row">
          <span className="stat-video-label" style={{ color: VIDEO_A_COLOR }}>Video A</span>
          <div className="stat-bar-track">
            <div className="stat-bar-fill video-a" style={{ width: `${pctA}%` }} />
          </div>
          <span className="stat-value">{fA}</span>
        </div>
        <div className="stat-row">
          <span className="stat-video-label" style={{ color: VIDEO_B_COLOR }}>Video B</span>
          <div className="stat-bar-track">
            <div className="stat-bar-fill video-b" style={{ width: `${pctB}%` }} />
          </div>
          <span className="stat-value">{fB}</span>
        </div>
      </div>
    </div>
  );
}

// --- Winner Banner ---
function WinnerBanner({ label, winnerLabel, reason }) {
  return (
    <div className="winner-banner">
      <span className="winner-badge">🏆</span>
      <div>
        <strong>{winnerLabel}</strong> wins on <strong>{label}</strong>
        {reason && <span className="winner-reason"> — {reason}</span>}
      </div>
    </div>
  );
}

export default function AnalyticsDashboard({ analyticsData, videoAData, videoBData, viewMode }) {
  const vALabel = videoAData.platform;
  const vBLabel = videoBData.platform;

  // --- Chart Data ---
  const comparisonBarData = useMemo(() => {
    const bars = analyticsData.comparisonBars.slice(0, 4);
    return {
      labels: bars.map(b => b.metric),
      datasets: [
        { ...createVideoADataset(`${vALabel} (A)`), data: bars.map(b => b.normalizedA) },
        { ...createVideoBDataset(`${vBLabel} (B)`), data: bars.map(b => b.normalizedB) },
      ],
    };
  }, [analyticsData.comparisonBars, vALabel, vBLabel]);

  const radarData = useMemo(() => ({
    labels: analyticsData.radarScores.labels,
    datasets: [
      { ...createVideoADataset(`${vALabel} (A)`), data: analyticsData.radarScores.videoA, fill: true },
      { ...createVideoBDataset(`${vBLabel} (B)`), data: analyticsData.radarScores.videoB, fill: true },
    ],
  }), [analyticsData.radarScores, vALabel, vBLabel]);

  const likesDoughnutData = useMemo(() => ({
    labels: [`Video A (${vALabel})`, `Video B (${vBLabel})`],
    datasets: [{
      data: [Number(videoAData.likes) || 0, Number(videoBData.likes) || 0],
      backgroundColor: [VIDEO_A_COLOR, VIDEO_B_COLOR],
      borderWidth: 0
    }],
  }), [videoAData.likes, videoBData.likes, vALabel, vBLabel]);

  const commentsDoughnutData = useMemo(() => ({
    labels: [`Video A (${vALabel})`, `Video B (${vBLabel})`],
    datasets: [{
      data: [Number(videoAData.comments) || 0, Number(videoBData.comments) || 0],
      backgroundColor: [VIDEO_A_COLOR, VIDEO_B_COLOR],
      borderWidth: 0
    }],
  }), [videoAData.comments, videoBData.comments, vALabel, vBLabel]);

  // --- Views Trend growth simulated ---
  const trendData = useMemo(() => {
    const viewsA = Number(videoAData.views) || 0;
    const viewsB = Number(videoBData.views) || 0;
    const multipliers = [0.05, 0.15, 0.35, 0.60, 0.80, 0.92, 1.0];

    return {
      labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
      datasets: [
        {
          label: `${videoAData.platform} (A) - Views Trend`,
          data: multipliers.map(m => Math.round(viewsA * m)),
          borderColor: VIDEO_A_COLOR,
          backgroundColor: VIDEO_A_COLOR_TRANSPARENT,
          borderWidth: 2,
          pointBackgroundColor: VIDEO_A_COLOR,
          tension: 0.3,
          fill: true,
        },
        {
          label: `${videoBData.platform} (B) - Views Trend`,
          data: multipliers.map(m => Math.round(viewsB * m)),
          borderColor: VIDEO_B_COLOR,
          backgroundColor: VIDEO_B_COLOR_TRANSPARENT,
          borderWidth: 2,
          pointBackgroundColor: VIDEO_B_COLOR,
          tension: 0.3,
          fill: true,
        }
      ]
    };
  }, [videoAData.views, videoBData.views, videoAData.platform, videoBData.platform]);

  const lineOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: 'top',
        labels: {
          color: CHART_TEXT_COLOR,
          font: { family: "'Inter', sans-serif", size: 11 },
          boxWidth: 12,
        },
      },
      tooltip: {
        backgroundColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        titleColor: '#0f172a',
        bodyColor: '#475569',
        cornerRadius: 4,
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: CHART_MUTED_COLOR },
      },
      y: {
        grid: { color: CHART_GRID_COLOR },
        ticks: {
          color: CHART_MUTED_COLOR,
          callback: (value) => {
            if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
            if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
            return value;
          }
        },
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart',
    },
  }), []);

  // --- Overview Metrics ---
  const metrics = analyticsData.overviewMetrics;
  const hashtagData = analyticsData.hashtagAnalysis;
  const durationData = analyticsData.durationAnalysis;

  // ========================================================================
  // RENDER BASED ON VIEW MODE
  // ========================================================================

  // --- OVERVIEW VIEW ---
  if (viewMode === 'overview') {
    return (
      <div className="analytics-dashboard">
        <div className="section-header">
          <h3 className="section-title">📊 Key Metrics at a Glance</h3>
          <span className="section-subtitle">Quick comparison of both videos</span>
        </div>
        <div className="stat-grid">
          {metrics.slice(0, 4).map((m, i) => (
            <StatCard key={i} label={m.metricLabel} valueA={m.valueA} valueB={m.valueB} format={m.format} />
          ))}
        </div>
      </div>
    );
  }

  // --- COMPARISON VIEW (full) ---
  if (viewMode === 'comparison') {
    const engWinner = Number(videoAData.engagement) >= Number(videoBData.engagement) ? 'Video A' : 'Video B';
    const viewsWinner = videoAData.views >= videoBData.views ? 'Video A' : 'Video B';

    return (
      <div className="analytics-dashboard">
        {/* Quick Wins */}
        <div className="winner-row">
          <WinnerBanner label="Engagement Rate" winnerLabel={engWinner} reason={`${engWinner === 'Video A' ? videoAData.engagement : videoBData.engagement}%`} />
          <WinnerBanner label="Total Views" winnerLabel={viewsWinner} reason={fmt(viewsWinner === 'Video A' ? videoAData.views : videoBData.views)} />
        </div>

        {/* All Stat Cards */}
        <div className="section-header">
          <h3 className="section-title">📈 Performance Metrics</h3>
          <span className="section-subtitle">Side-by-side comparison with actual values</span>
        </div>
        <div className="stat-grid">
          {metrics.map((m, i) => (
            <StatCard key={i} label={m.metricLabel} valueA={m.valueA} valueB={m.valueB} format={m.format} />
          ))}
        </div>

        {/* Charts Row */}
        <div className="charts-row">
          <div className="chart-card">
            <span className="chart-card-title">Core Analytics Comparison</span>
            <p className="chart-card-desc">Normalized to 100% scale — higher bar = better relative performance</p>
            <div style={{ height: '240px', position: 'relative' }}>
              <Bar data={comparisonBarData} options={createComparisonBarOptions()} />
            </div>
          </div>
          <div className="chart-card">
            <span className="chart-card-title">Performance Radar</span>
            <p className="chart-card-desc">Multi-axis comparison across 6 key dimensions</p>
            <div style={{ height: '260px', position: 'relative' }}>
              <Radar data={radarData} options={createRadarOptions()} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- AUDIENCE VIEW ---
  if (viewMode === 'audience') {
    return (
      <div className="analytics-dashboard">
        <div className="section-header">
          <h3 className="section-title">👥 Audience & Engagement Breakdown</h3>
          <span className="section-subtitle">How audiences interacted with each video</span>
        </div>

        <div className="stat-grid">
          <StatCard label="Total Views" valueA={videoAData.views} valueB={videoBData.views} icon="👁️" />
          <StatCard label="Total Likes" valueA={videoAData.likes} valueB={videoBData.likes} icon="❤️" />
          <StatCard label="Total Comments" valueA={videoAData.comments} valueB={videoBData.comments} icon="💬" />
          <StatCard label="Engagement Rate" valueA={videoAData.engagement} valueB={videoBData.engagement} format="percent" icon="📊" />
          <StatCard label="Followers" valueA={videoAData.followers} valueB={videoBData.followers} icon="👤" />
          <StatCard label="Estimated Reach" valueA={metrics[4]?.valueA || 0} valueB={metrics[4]?.valueB || 0} icon="📡" />
        </div>

        {/* Engagement Doughnuts */}
        <div className="charts-row">
          <div className="chart-card">
            <span className="chart-card-title">Likes Share Comparison</span>
            <p className="chart-card-desc">Share of total likes between Video A and Video B</p>
            <div style={{ height: '220px', position: 'relative' }}>
              <Doughnut data={likesDoughnutData} options={createDoughnutOptions()} />
            </div>
          </div>
          <div className="chart-card">
            <span className="chart-card-title">Comments Share Comparison</span>
            <p className="chart-card-desc">Share of total comments between Video A and Video B</p>
            <div style={{ height: '220px', position: 'relative' }}>
              <Doughnut data={commentsDoughnutData} options={createDoughnutOptions()} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- TRANSCRIPT VIEW ---
  if (viewMode === 'transcript') {
    const transcriptA = videoAData.transcript || 'No transcript available';
    const transcriptB = videoBData.transcript || 'No transcript available';
    const wordCountA = transcriptA.split(/\s+/).length;
    const wordCountB = transcriptB.split(/\s+/).length;

    return (
      <div className="analytics-dashboard">
        <div className="section-header">
          <h3 className="section-title">📝 Transcript Insights</h3>
          <span className="section-subtitle">Content structure and word analysis</span>
        </div>

        <div className="stat-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
          <StatCard label="Word Count" valueA={wordCountA} valueB={wordCountB} icon="📖" />
          <StatCard label="Duration" valueA={videoAData.duration} valueB={videoBData.duration} format="duration" icon="⏱️" />
        </div>

        {/* Transcript Preview Cards */}
        <div className="transcript-cards">
          <div className="transcript-card">
            <div className="transcript-card-header">
              <span className="transcript-card-label" style={{ color: VIDEO_A_COLOR }}>Video A — {videoAData.title}</span>
              <span className="transcript-word-count">{wordCountA} words</span>
            </div>
            <div className="transcript-text">{transcriptA.substring(0, 800)}{transcriptA.length > 800 ? '...' : ''}</div>
          </div>
          <div className="transcript-card">
            <div className="transcript-card-header">
              <span className="transcript-card-label" style={{ color: VIDEO_B_COLOR }}>Video B — {videoBData.title}</span>
              <span className="transcript-word-count">{wordCountB} words</span>
            </div>
            <div className="transcript-text">{transcriptB.substring(0, 800)}{transcriptB.length > 800 ? '...' : ''}</div>
          </div>
        </div>
      </div>
    );
  }

  // --- TRENDS VIEW ---
  if (viewMode === 'trends') {
    return (
      <div className="analytics-dashboard">
        <div className="section-header">
          <h3 className="section-title">📈 Trend Monitor & Virality</h3>
          <span className="section-subtitle">Content efficiency, views growth, and virality scores</span>
        </div>

        {/* Content Efficiency Card */}
        <div className="efficiency-card">
          <div className="efficiency-header">
            <span className="efficiency-icon">⚡</span>
            <span className="efficiency-title">Content Efficiency</span>
          </div>
          <div className="efficiency-grid">
            <div className="efficiency-item">
              <span className="efficiency-label">Video A — Views per Second</span>
              <span className="efficiency-value">{fmt(durationData.viewsPerSecondA)}</span>
            </div>
            <div className="efficiency-item">
              <span className="efficiency-label">Video B — Views per Second</span>
              <span className="efficiency-value">{fmt(durationData.viewsPerSecondB)}</span>
            </div>
            <div className="efficiency-item highlight">
              <span className="efficiency-label">Efficiency Winner</span>
              <span className="efficiency-value">Video {durationData.efficiencyWinner} ({durationData.efficiencyMultiplier}x more efficient)</span>
            </div>
          </div>
        </div>

        {/* Charts Row: Radar + Line Chart */}
        <div className="charts-row">
          <div className="chart-card">
            <span className="chart-card-title">Virality Radar</span>
            <p className="chart-card-desc">Multi-dimensional virality score comparison</p>
            <div style={{ height: '280px', position: 'relative' }}>
              <Radar data={radarData} options={createRadarOptions()} />
            </div>
          </div>
          <div className="chart-card">
            <span className="chart-card-title">Views Accumulation Trend</span>
            <p className="chart-card-desc">Estimated cumulative view velocity over 7 days</p>
            <div style={{ height: '280px', position: 'relative' }}>
              <Line data={trendData} options={lineOptions} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
