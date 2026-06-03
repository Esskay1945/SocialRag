// platformDetector.js — Auto-detect social media platform from a URL.
// Single responsibility: URL in → platform identity out.
// No network calls — pure regex matching for instant detection.

const logger = require('./logger');

/**
 * Platform registry — regex patterns + display metadata for each supported platform.
 * Order matters: more specific patterns should come first to avoid false matches.
 * Each entry: { patterns: RegExp[], label: string, color: string }
 */
const PLATFORM_REGISTRY = [
  {
    platformId: 'youtube',
    label: 'YouTube',
    color: '#FF0000',
    patterns: [
      /(?:youtube\.com|youtu\.be)/i,
      /youtube\.com\/shorts/i,
    ],
  },
  {
    platformId: 'instagram',
    label: 'Instagram',
    color: '#E1306C',
    patterns: [
      /instagram\.com/i,
      /instagr\.am/i,
    ],
  },
  {
    platformId: 'tiktok',
    label: 'TikTok',
    color: '#00F2EA',
    patterns: [
      /tiktok\.com/i,
      /vm\.tiktok\.com/i,
    ],
  },
  {
    platformId: 'twitter',
    label: 'Twitter / X',
    color: '#1DA1F2',
    patterns: [
      /twitter\.com/i,
      /x\.com/i,
    ],
  },
  {
    platformId: 'facebook',
    label: 'Facebook',
    color: '#1877F2',
    patterns: [
      /facebook\.com/i,
      /fb\.watch/i,
      /fb\.com/i,
    ],
  },
];

/**
 * Detects the social media platform from a given URL.
 * Returns a structured identity object for both backend routing and frontend display.
 * Falls back to 'generic' for unrecognized URLs — yt-dlp supports 1000+ sites.
 */
function detectPlatform(videoUrl) {
  if (!videoUrl || typeof videoUrl !== 'string') {
    return {
      platformId: 'unknown',
      label: 'Unknown',
      color: '#71717a',
      isSupported: false,
    };
  }

  const normalizedUrl = videoUrl.trim().toLowerCase();

  for (const platformEntry of PLATFORM_REGISTRY) {
    const matchesAnyPattern = platformEntry.patterns.some(
      (pattern) => pattern.test(normalizedUrl)
    );

    if (matchesAnyPattern) {
      logger.info('platformDetector.detectPlatform', `Detected platform: ${platformEntry.label} from URL: ${videoUrl.substring(0, 60)}...`);
      return {
        platformId: platformEntry.platformId,
        label: platformEntry.label,
        color: platformEntry.color,
        isSupported: true,
      };
    }
  }

  // yt-dlp supports many more platforms — treat unrecognized URLs as generic
  logger.info('platformDetector.detectPlatform', `No specific platform match for: ${videoUrl.substring(0, 60)}... — using generic fetcher`);
  return {
    platformId: 'generic',
    label: 'Video',
    color: '#71717a',
    isSupported: true,
  };
}

/**
 * Returns the full list of explicitly supported platforms for the frontend dropdown/display.
 */
function getSupportedPlatforms() {
  return PLATFORM_REGISTRY.map(({ platformId, label, color }) => ({
    platformId,
    label,
    color,
  }));
}

module.exports = { detectPlatform, getSupportedPlatforms };
