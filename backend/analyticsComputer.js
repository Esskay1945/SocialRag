// analyticsComputer.js — Computes Instagram Professional Dashboard-style analytics.
// Takes raw video data for two videos and produces structured metrics for charting.
// No network calls — pure computation from already-fetched data.

const logger = require('./logger');
const {
  PLATFORM_REACH_MULTIPLIERS,
  ANALYTICS_RADAR_AXES,
} = require('./constants');

/**
 * Computes engagement rate: (likes + comments) / views * 100.
 * Returns "0.00" if views is zero — prevents division-by-zero.
 */
function computeEngagementRate(videoData) {
  if (!videoData.views || videoData.views === 0) return 0;
  return ((videoData.likes + videoData.comments) / videoData.views) * 100;
}

/**
 * Like-to-view ratio — how many viewers bothered to like.
 * Higher = more compelling content. Benchmark: YouTube ~4%, TikTok ~8%, Instagram ~6%.
 */
function computeLikeToViewRatio(videoData) {
  if (!videoData.views || videoData.views === 0) return 0;
  return (videoData.likes / videoData.views) * 100;
}

/**
 * Comment-to-view ratio — measures how discussion-worthy the content is.
 * Higher = stronger community engagement. Benchmark: ~0.05% YouTube, ~0.1% TikTok.
 */
function computeCommentToViewRatio(videoData) {
  if (!videoData.views || videoData.views === 0) return 0;
  return (videoData.comments / videoData.views) * 100;
}

/**
 * Estimated reach — views × platform-specific multiplier.
 * Instagram and TikTok show content to non-followers via Explore/FYP,
 * so actual reach is typically higher than raw view count.
 */
function computeEstimatedReach(videoData) {
  const platformId = videoData.platformInfo?.platformId || 'generic';
  const reachMultiplier = PLATFORM_REACH_MULTIPLIERS[platformId] || 1.0;
  return Math.round(videoData.views * reachMultiplier);
}

/**
 * Views-per-second — content efficiency metric.
 * Higher = the content earns more views relative to its length.
 * A 15-second TikTok with 1M views = 66,666 views/sec — extremely efficient.
 */
function computeViewsPerSecond(videoData) {
  if (!videoData.duration || videoData.duration === 0) return 0;
  return Math.round(videoData.views / videoData.duration);
}

/**
 * Virality index — composite score (0-100) based on engagement + reach.
 * Weighted formula: 40% engagement rate (capped at 20%), 30% like ratio, 30% comment ratio.
 * Normalized to 100-point scale for radar chart display.
 */
function computeViralityIndex(videoData) {
  const engagementRate = computeEngagementRate(videoData);
  const likeRatio = computeLikeToViewRatio(videoData);
  const commentRatio = computeCommentToViewRatio(videoData);

  // cap engagement at 20% to avoid skewing the index
  const cappedEngagement = Math.min(engagementRate, 20);
  // normalize each component to 0-100
  const engagementScore = (cappedEngagement / 20) * 100;
  const likeScore = Math.min((likeRatio / 10) * 100, 100);
  const commentScore = Math.min((commentRatio / 1) * 100, 100);

  return Math.round(engagementScore * 0.4 + likeScore * 0.3 + commentScore * 0.3);
}

/**
 * Computes the percentage difference between two values.
 * Positive = videoA is higher; negative = videoB is higher.
 */
function computeDeltaPercentage(valueA, valueB) {
  if (valueB === 0 && valueA === 0) return 0;
  if (valueB === 0) return 100;
  return ((valueA - valueB) / valueB) * 100;
}

/**
 * Normalizes a raw value to a 0-100 scale relative to the max of both videos.
 * Used for radar chart axes where different metrics have wildly different magnitudes.
 */
function normalizeToScale(value, maxValue) {
  if (maxValue === 0) return 0;
  return Math.round((value / maxValue) * 100);
}

/**
 * Finds hashtags that appear in both videos.
 * Case-insensitive comparison since #FYOP and #fyp are the same hashtag.
 */
function computeHashtagOverlap(hashtagsA, hashtagsB) {
  const normalizedA = (hashtagsA || []).map((tag) => tag.toLowerCase());
  const normalizedB = (hashtagsB || []).map((tag) => tag.toLowerCase());

  const sharedHashtags = normalizedA.filter((tag) => normalizedB.includes(tag));
  const uniqueToA = normalizedA.filter((tag) => !normalizedB.includes(tag));
  const uniqueToB = normalizedB.filter((tag) => !normalizedA.includes(tag));

  return {
    shared: sharedHashtags,
    uniqueToA,
    uniqueToB,
    overlapPercentage: normalizedA.length + normalizedB.length > 0
      ? Math.round((sharedHashtags.length * 2) / (normalizedA.length + normalizedB.length) * 100)
      : 0,
  };
}

/**
 * Main export — computes the full analytics dashboard from two videos' raw data.
 * Returns structured sections matching the frontend AnalyticsDashboard component.
 *
 * Sections:
 * 1. overviewMetrics — 6 summary cards with deltas
 * 2. engagementBreakdown — doughnut chart data for each video
 * 3. comparisonBars — normalized bar chart data
 * 4. radarScores — 6-axis spider chart data
 * 5. hashtagAnalysis — overlap + unique sets
 * 6. durationAnalysis — views-per-second + duration comparison
 */
function computeFullAnalytics(videoAData, videoBData) {
  logger.info('analyticsComputer.computeFullAnalytics', 'Computing dashboard analytics for video pair');

  // --- per-video metrics ---
  const engagementA = computeEngagementRate(videoAData);
  const engagementB = computeEngagementRate(videoBData);
  const likeRatioA = computeLikeToViewRatio(videoAData);
  const likeRatioB = computeLikeToViewRatio(videoBData);
  const commentRatioA = computeCommentToViewRatio(videoAData);
  const commentRatioB = computeCommentToViewRatio(videoBData);
  const reachA = computeEstimatedReach(videoAData);
  const reachB = computeEstimatedReach(videoBData);
  const viewsPerSecondA = computeViewsPerSecond(videoAData);
  const viewsPerSecondB = computeViewsPerSecond(videoBData);
  const viralityA = computeViralityIndex(videoAData);
  const viralityB = computeViralityIndex(videoBData);

  // --- Section 1: Overview Metric Cards ---
  const overviewMetrics = [
    {
      metricLabel: 'Total Views',
      valueA: videoAData.views,
      valueB: videoBData.views,
      deltaPercent: computeDeltaPercentage(videoAData.views, videoBData.views).toFixed(1),
      format: 'number',
    },
    {
      metricLabel: 'Total Likes',
      valueA: videoAData.likes,
      valueB: videoBData.likes,
      deltaPercent: computeDeltaPercentage(videoAData.likes, videoBData.likes).toFixed(1),
      format: 'number',
    },
    {
      metricLabel: 'Total Comments',
      valueA: videoAData.comments,
      valueB: videoBData.comments,
      deltaPercent: computeDeltaPercentage(videoAData.comments, videoBData.comments).toFixed(1),
      format: 'number',
    },
    {
      metricLabel: 'Engagement Rate',
      valueA: engagementA.toFixed(2),
      valueB: engagementB.toFixed(2),
      deltaPercent: computeDeltaPercentage(engagementA, engagementB).toFixed(1),
      format: 'percent',
    },
    {
      metricLabel: 'Estimated Reach',
      valueA: reachA,
      valueB: reachB,
      deltaPercent: computeDeltaPercentage(reachA, reachB).toFixed(1),
      format: 'number',
    },
    {
      metricLabel: 'Duration',
      valueA: videoAData.duration,
      valueB: videoBData.duration,
      deltaPercent: computeDeltaPercentage(videoAData.duration, videoBData.duration).toFixed(1),
      format: 'duration',
    },
  ];

  // --- Section 2: Engagement Breakdown (doughnut data) ---
  const engagementBreakdown = {
    videoA: {
      likes: videoAData.likes,
      comments: videoAData.comments,
      passiveViews: Math.max(0, videoAData.views - videoAData.likes - videoAData.comments),
    },
    videoB: {
      likes: videoBData.likes,
      comments: videoBData.comments,
      passiveViews: Math.max(0, videoBData.views - videoBData.likes - videoBData.comments),
    },
  };

  // --- Section 3: Comparison Bars (normalized to percentage of max) ---
  const comparisonBars = [
    { metric: 'Views', valueA: videoAData.views, valueB: videoBData.views },
    { metric: 'Likes', valueA: videoAData.likes, valueB: videoBData.likes },
    { metric: 'Comments', valueA: videoAData.comments, valueB: videoBData.comments },
    { metric: 'Engagement', valueA: parseFloat(engagementA.toFixed(2)), valueB: parseFloat(engagementB.toFixed(2)) },
    { metric: 'Followers', valueA: videoAData.followers, valueB: videoBData.followers },
    { metric: 'Reach', valueA: reachA, valueB: reachB },
  ].map((bar) => {
    const maxBarValue = Math.max(bar.valueA, bar.valueB, 1);
    return {
      ...bar,
      normalizedA: normalizeToScale(bar.valueA, maxBarValue),
      normalizedB: normalizeToScale(bar.valueB, maxBarValue),
    };
  });

  // --- Section 4: Radar Chart Scores (normalized to 0-100) ---
  const radarScores = {
    labels: ANALYTICS_RADAR_AXES,
    videoA: [
      normalizeToScale(engagementA, Math.max(engagementA, engagementB, 1)),
      normalizeToScale(likeRatioA, Math.max(likeRatioA, likeRatioB, 1)),
      normalizeToScale(commentRatioA, Math.max(commentRatioA, commentRatioB, 1)),
      normalizeToScale(videoAData.duration, Math.max(videoAData.duration, videoBData.duration, 1)),
      normalizeToScale(reachA, Math.max(reachA, reachB, 1)),
      normalizeToScale(viralityA, Math.max(viralityA, viralityB, 1)),
    ],
    videoB: [
      normalizeToScale(engagementB, Math.max(engagementA, engagementB, 1)),
      normalizeToScale(likeRatioB, Math.max(likeRatioA, likeRatioB, 1)),
      normalizeToScale(commentRatioB, Math.max(commentRatioA, commentRatioB, 1)),
      normalizeToScale(videoBData.duration, Math.max(videoAData.duration, videoBData.duration, 1)),
      normalizeToScale(reachB, Math.max(reachA, reachB, 1)),
      normalizeToScale(viralityB, Math.max(viralityA, viralityB, 1)),
    ],
  };

  // --- Section 5: Hashtag Analysis ---
  const hashtagAnalysis = computeHashtagOverlap(videoAData.hashtags, videoBData.hashtags);

  // --- Section 6: Duration Analysis ---
  const durationAnalysis = {
    viewsPerSecondA,
    viewsPerSecondB,
    durationA: videoAData.duration,
    durationB: videoBData.duration,
    efficiencyWinner: viewsPerSecondA >= viewsPerSecondB ? 'A' : 'B',
    efficiencyMultiplier: viewsPerSecondB > 0
      ? (viewsPerSecondA / viewsPerSecondB).toFixed(1)
      : viewsPerSecondA > 0 ? '∞' : '1.0',
  };

  return {
    overviewMetrics,
    engagementBreakdown,
    comparisonBars,
    radarScores,
    hashtagAnalysis,
    durationAnalysis,
  };
}

module.exports = { computeFullAnalytics, computeEngagementRate };
