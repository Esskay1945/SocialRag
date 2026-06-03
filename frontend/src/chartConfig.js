// chartConfig.js — Shared Chart.js dark theme configuration.
// Ensures every chart in the analytics dashboard uses consistent colors,
// fonts, grid styles, and animations. No inline chart options scattered across components.

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';

// --- Register all required Chart.js components globally ---
ChartJS.register(
  CategoryScale,
  LinearScale,
  RadialLinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

// --- Color Palette ---
// Video A always uses the accent indigo; Video B uses sky blue/teal.
// This creates instant visual association across all charts.
export const VIDEO_A_COLOR = '#6366f1';
export const VIDEO_A_COLOR_TRANSPARENT = 'rgba(99, 102, 241, 0.2)';
export const VIDEO_B_COLOR = '#0ea5e9';
export const VIDEO_B_COLOR_TRANSPARENT = 'rgba(14, 165, 233, 0.2)';

export const POSITIVE_COLOR = '#10b981';
export const NEGATIVE_COLOR = '#ef4444';
export const CHART_GRID_COLOR = 'rgba(0, 0, 0, 0.06)';
export const CHART_TEXT_COLOR = '#475569';
export const CHART_MUTED_COLOR = '#94a3b8';

// --- Doughnut slice colors for engagement breakdown ---
export const DOUGHNUT_COLORS = {
  likes: '#6366f1',
  comments: '#0ea5e9',
  passiveViews: 'rgba(0, 0, 0, 0.05)',
};

// --- Shared Chart.js defaults for light theme ---
ChartJS.defaults.color = CHART_TEXT_COLOR;
ChartJS.defaults.font.family = "'Inter', sans-serif";
ChartJS.defaults.font.size = 11;

/**
 * Factory: creates options for horizontal bar charts (comparison view).
 * Horizontal bars are better for labeled comparisons than vertical.
 */
export function createComparisonBarOptions(chartTitle) {
  return {
    indexAxis: 'y',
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
          padding: 16,
        },
      },
      tooltip: {
        backgroundColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        titleColor: '#0f172a',
        bodyColor: '#475569',
        titleFont: { family: "'Inter', sans-serif" },
        bodyFont: { family: "'Inter', sans-serif" },
        cornerRadius: 4,
      },
    },
    scales: {
      x: {
        grid: { color: CHART_GRID_COLOR },
        ticks: { color: CHART_MUTED_COLOR },
        max: 100,
      },
      y: {
        grid: { display: false },
        ticks: { color: CHART_TEXT_COLOR },
      },
    },
    animation: {
      duration: 800,
      easing: 'easeOutQuart',
    },
  };
}

/**
 * Factory: creates options for doughnut charts (engagement breakdown).
 * Cutout percentage creates the "donut hole" for a cleaner look.
 */
export function createDoughnutOptions(chartTitle) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '65%',
    plugins: {
      legend: {
        display: true,
        position: 'bottom',
        labels: {
          color: CHART_TEXT_COLOR,
          font: { family: "'Inter', sans-serif", size: 11 },
          boxWidth: 10,
          padding: 12,
        },
      },
      tooltip: {
        backgroundColor: '#ffffff',
        borderColor: '#cbd5e1',
        borderWidth: 1,
        titleColor: '#0f172a',
        bodyColor: '#475569',
        titleFont: { family: "'Inter', sans-serif" },
        bodyFont: { family: "'Inter', sans-serif" },
        cornerRadius: 4,
      },
    },
    animation: {
      animateRotate: true,
      duration: 1000,
      easing: 'easeOutQuart',
    },
  };
}

/**
 * Factory: creates options for radar/spider charts (performance overlay).
 * Both videos overlaid on the same axes — instant visual comparison.
 */
export function createRadarOptions() {
  return {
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
          padding: 16,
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
      r: {
        angleLines: { color: CHART_GRID_COLOR },
        grid: { color: CHART_GRID_COLOR },
        pointLabels: {
          color: CHART_TEXT_COLOR,
          font: { family: "'Inter', sans-serif", size: 11 },
        },
        ticks: {
          display: false,
          beginAtZero: true,
          max: 100,
        },
        suggestedMin: 0,
        suggestedMax: 100,
      },
    },
    animation: {
      duration: 1000,
      easing: 'easeOutQuart',
    },
  };
}

/**
 * Factory: creates a dataset object for Video A in any chart type.
 */
export function createVideoADataset(label, data) {
  return {
    label: label || 'Video A',
    data,
    backgroundColor: VIDEO_A_COLOR_TRANSPARENT,
    borderColor: VIDEO_A_COLOR,
    borderWidth: 2,
    pointBackgroundColor: VIDEO_A_COLOR,
    pointBorderColor: VIDEO_A_COLOR,
    pointHoverRadius: 5,
  };
}

/**
 * Factory: creates a dataset object for Video B in any chart type.
 */
export function createVideoBDataset(label, data) {
  return {
    label: label || 'Video B',
    data,
    backgroundColor: VIDEO_B_COLOR_TRANSPARENT,
    borderColor: VIDEO_B_COLOR,
    borderWidth: 2,
    pointBackgroundColor: VIDEO_B_COLOR,
    pointBorderColor: VIDEO_B_COLOR,
    pointHoverRadius: 5,
  };
}
