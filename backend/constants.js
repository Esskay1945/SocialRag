// constants.js — All named constants in one place.
// Every tunable value lives here. Nothing buried inline.

require('dotenv').config();

// --- Chunking Configuration ---
// chunk size 500 balances retrieval precision vs context window usage
const CHUNK_SIZE = 500;
// 50-char overlap prevents losing context at chunk boundaries
const CHUNK_OVERLAP = 50;

// --- Retrieval Configuration ---
// top-4 retrieval gives enough context without overwhelming the prompt
const TOP_K_RESULTS = 4;

// --- ChromaDB Configuration ---
const COLLECTION_NAME = 'rag_videos';
const CHROMA_URL = process.env.CHROMA_URL || 'http://localhost:8000';

// --- Mistral Configuration ---
const MISTRAL_MODEL = 'mistral-small-latest';
const MISTRAL_EMBED_MODEL = 'mistral-embed';

// --- Server Configuration ---
const SERVER_PORT = parseInt(process.env.PORT, 10) || 3001;

// --- Video Identifiers ---
const VIDEO_A_ID = 'A';
const VIDEO_B_ID = 'B';

// --- SSE Configuration ---
const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  'Connection': 'keep-alive',
};

// --- Platform Reach Multipliers ---
// Estimated reach relative to raw view count.
// Instagram/TikTok show content to non-followers via Explore/FYP,
// so actual impressions typically exceed view count.
const PLATFORM_REACH_MULTIPLIERS = {
  youtube: 1.2,
  instagram: 1.5,
  tiktok: 2.0,
  twitter: 1.3,
  facebook: 1.4,
  generic: 1.0,
};

// --- Analytics Radar Chart Axes ---
// Labels for the 6-axis spider chart used in the dashboard.
const ANALYTICS_RADAR_AXES = [
  'Engagement',
  'Like Ratio',
  'Comment Ratio',
  'Duration',
  'Reach',
  'Virality',
];

// --- Analytics Filter Categories ---
// Named categories for the dashboard filter dropdown.
const ANALYTICS_FILTER_CATEGORIES = {
  ALL: 'all',
  ENGAGEMENT: 'engagement',
  REACH: 'reach',
  CONTENT: 'content',
};

module.exports = {
  CHUNK_SIZE,
  CHUNK_OVERLAP,
  TOP_K_RESULTS,
  COLLECTION_NAME,
  CHROMA_URL,
  MISTRAL_MODEL,
  MISTRAL_EMBED_MODEL,
  SERVER_PORT,
  VIDEO_A_ID,
  VIDEO_B_ID,
  SSE_HEADERS,
  PLATFORM_REACH_MULTIPLIERS,
  ANALYTICS_RADAR_AXES,
  ANALYTICS_FILTER_CATEGORIES,
};
