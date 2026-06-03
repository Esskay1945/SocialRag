// ingest.js — The orchestration brain.
// Single responsibility: coordinate the full pipeline from URL to stored vectors.
// Now platform-agnostic — accepts any two video URLs from any supported platform.
// Fetches transcripts + metadata → computes engagement + analytics → chunks → embeds → stores.

const { RecursiveCharacterTextSplitter } = require('langchain/text_splitter');
const { MistralAIEmbeddings } = require('@langchain/mistralai');
const { Chroma } = require('@langchain/community/vectorstores/chroma');
const { fetchVideoData } = require('./universalFetcher');
const { computeFullAnalytics, computeEngagementRate } = require('./analyticsComputer');
const { clearCollection } = require('./chroma');
const logger = require('./logger');
const {
  CHUNK_SIZE,
  CHUNK_OVERLAP,
  COLLECTION_NAME,
  CHROMA_URL,
  VIDEO_A_ID,
  VIDEO_B_ID,
} = require('./constants');

/**
 * Merges metadata + transcript into a single searchable text document.
 * This is critical — when a user asks "Who is the creator of Video B?",
 * the creator name must be embedded in the text that gets retrieved.
 * Now includes platform info for cross-platform queries.
 */
function buildVideoDocument(videoData, videoLabel, engagementRate) {
  return [
    `VIDEO ${videoLabel} METADATA`,
    `Platform: ${videoData.platform}`,
    `Creator: ${videoData.creator}`,
    `Title: ${videoData.title}`,
    `Follower Count: ${videoData.followers.toLocaleString()}`,
    `Views: ${videoData.views.toLocaleString()} | Likes: ${videoData.likes.toLocaleString()} | Comments: ${videoData.comments.toLocaleString()}`,
    `Engagement Rate: ${engagementRate}%`,
    `Upload Date: ${videoData.uploadDate} | Duration: ${videoData.duration}s`,
    `Hashtags: ${videoData.hashtags.join(', ') || 'None'}`,
    '---TRANSCRIPT---',
    videoData.transcript,
  ].join('\n');
}

/**
 * Splits a document string into tagged chunks using LangChain's splitter.
 * Each chunk gets metadata: { video_id, source, platform } for citation tracking.
 */
async function chunkDocument(documentText, videoLabel, videoTitle, platformLabel) {
  const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: CHUNK_SIZE,
    chunkOverlap: CHUNK_OVERLAP,
  });

  const taggedChunks = await textSplitter.createDocuments(
    [documentText],
    [{
      video_id: videoLabel,
      source: `Video ${videoLabel} — ${videoTitle}`,
      platform: platformLabel,
    }]
  );

  return taggedChunks;
}

/**
 * Embeds all chunks and stores them in ChromaDB.
 * Uses Mistral's free embedding model — 1024-dim vectors.
 */
async function embedAndStore(allChunks) {
  const mistralEmbeddings = new MistralAIEmbeddings({
    apiKey: process.env.MISTRAL_API_KEY,
  });

  await Chroma.fromDocuments(allChunks, mistralEmbeddings, {
    collectionName: COLLECTION_NAME,
    url: CHROMA_URL,
  });

  logger.info('ingest.embedAndStore', `Stored ${allChunks.length} chunks in collection: ${COLLECTION_NAME}`);
}

/**
 * Main export — the full ingest pipeline.
 * Now accepts ANY two video URLs (not hardcoded YouTube + Instagram).
 * 1. Fetches both videos in parallel via universalFetcher (auto-detects platform)
 * 2. Computes engagement rates + full analytics dashboard
 * 3. Builds rich documents (metadata + transcript merged)
 * 4. Chunks both documents
 * 5. Clears old collection (prevents stale vectors)
 * 6. Embeds + stores all chunks
 * 7. Returns metadata + engagement + chunk counts + analytics for frontend
 */
async function ingestVideos(videoUrlA, videoUrlB) {
  logger.info('ingest.ingestVideos', `Starting ingest: VideoA=${videoUrlA}, VideoB=${videoUrlB}`);

  try {
    // step 1: fetch both videos AND clear old collection IN PARALLEL for speed
    const [videoAData, videoBData] = await Promise.all([
      fetchVideoData(videoUrlA),
      fetchVideoData(videoUrlB),
      clearCollection().catch((e) => logger.warn('ingest', `Collection clear failed (may not exist yet): ${e.message}`)),
    ]);

    // step 2: compute engagement rates
    const engagementRateA = computeEngagementRate(videoAData).toFixed(2);
    const engagementRateB = computeEngagementRate(videoBData).toFixed(2);

    // step 3: compute full analytics dashboard data
    const analyticsData = computeFullAnalytics(videoAData, videoBData);

    // step 4: build rich documents with metadata baked into the text
    const documentA = buildVideoDocument(videoAData, VIDEO_A_ID, engagementRateA);
    const documentB = buildVideoDocument(videoBData, VIDEO_B_ID, engagementRateB);

    // step 5: chunk both documents — include platform label for citation context
    const [chunksA, chunksB] = await Promise.all([
      chunkDocument(documentA, VIDEO_A_ID, videoAData.title, videoAData.platform),
      chunkDocument(documentB, VIDEO_B_ID, videoBData.title, videoBData.platform),
    ]);

    const allEmbeddedChunks = [...chunksA, ...chunksB];

    // step 6: embed + store (collection already cleared in step 1)
    await embedAndStore(allEmbeddedChunks);

    logger.info('ingest.ingestVideos', `Ingest complete. ${chunksA.length} + ${chunksB.length} chunks stored.`);

    // step 8: return structured response for frontend cards + analytics dashboard
    return {
      videoA: {
        ...videoAData,
        engagement: engagementRateA,
        chunkCount: chunksA.length,
        label: VIDEO_A_ID,
      },
      videoB: {
        ...videoBData,
        engagement: engagementRateB,
        chunkCount: chunksB.length,
        label: VIDEO_B_ID,
      },
      analytics: analyticsData,
    };
  } catch (ingestError) {
    logger.error('ingest.ingestVideos', 'Ingest pipeline failed', ingestError);
    throw ingestError;
  }
}

/**
 * Re-ingests video data with manually overridden metrics.
 * Clears old vectors, recompute stats, updates the text documents, and re-embeds in ChromaDB.
 */
async function reingestWithMetrics(videoAData, videoBData) {
  logger.info('ingest.reingestWithMetrics', `Re-ingesting with custom metrics: A="${videoAData.title}", B="${videoBData.title}"`);

  try {
    // step 1: clear old collection
    await clearCollection().catch((e) => logger.warn('ingest.reingestWithMetrics', `Collection clear failed: ${e.message}`));

    // step 2: compute engagement rates
    const engagementRateA = computeEngagementRate(videoAData).toFixed(2);
    const engagementRateB = computeEngagementRate(videoBData).toFixed(2);

    // step 3: compute full analytics dashboard data
    const analyticsData = computeFullAnalytics(videoAData, videoBData);

    // step 4: build rich documents with metadata baked into the text
    const documentA = buildVideoDocument(videoAData, VIDEO_A_ID, engagementRateA);
    const documentB = buildVideoDocument(videoBData, VIDEO_B_ID, engagementRateB);

    // step 5: chunk both documents
    const [chunksA, chunksB] = await Promise.all([
      chunkDocument(documentA, VIDEO_A_ID, videoAData.title, videoAData.platform),
      chunkDocument(documentB, VIDEO_B_ID, videoBData.title, videoBData.platform),
    ]);

    const allEmbeddedChunks = [...chunksA, ...chunksB];

    // step 6: embed + store
    await embedAndStore(allEmbeddedChunks);

    logger.info('ingest.reingestWithMetrics', `Re-ingest complete. ${chunksA.length} + ${chunksB.length} chunks stored.`);

    return {
      videoA: {
        ...videoAData,
        engagement: engagementRateA,
        chunkCount: chunksA.length,
        label: VIDEO_A_ID,
      },
      videoB: {
        ...videoBData,
        engagement: engagementRateB,
        chunkCount: chunksB.length,
        label: VIDEO_B_ID,
      },
      analytics: analyticsData,
    };
  } catch (err) {
    logger.error('ingest.reingestWithMetrics', 'Re-ingest pipeline failed', err);
    throw err;
  }
}

module.exports = { ingestVideos, reingestWithMetrics };
