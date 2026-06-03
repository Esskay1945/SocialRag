// server.js — Express entry point.
// Defines all API routes. Every route is dynamic — no hardcoded values.
// Now platform-agnostic: accepts any two video URLs for comparison.
// Endpoints: /api/ingest, /api/chat, /api/clear-session, /api/detect-platform, /api/supported-platforms.

const express = require('express');
const cors = require('cors');
const { ingestVideos, reingestWithMetrics } = require('./ingest');
const { streamChat, clearSessionMemory } = require('./rag');
const { detectPlatform, getSupportedPlatforms } = require('./platformDetector');
const logger = require('./logger');
const { SERVER_PORT } = require('./constants');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

/**
 * POST /api/ingest
 * Accepts: { videoUrlA, videoUrlB }
 * Platform-agnostic — auto-detects platform from each URL.
 * Returns: metadata + engagement rates + chunk counts + full analytics dashboard.
 * Clears previous ChromaDB collection before re-embedding.
 */
app.post('/api/ingest', async (req, res) => {
  const { videoUrlA, videoUrlB } = req.body;

  if (!videoUrlA || !videoUrlB) {
    res.status(400).json({ error: 'Both videoUrlA and videoUrlB are required.' });
    return;
  }

  try {
    logger.info('server./api/ingest', `Ingest request: A=${videoUrlA}, B=${videoUrlB}`);
    const ingestResult = await ingestVideos(videoUrlA, videoUrlB);
    res.json(ingestResult);
  } catch (ingestError) {
    logger.error('server./api/ingest', 'Ingest endpoint failed', ingestError);
    res.status(500).json({ error: `Ingest failed: ${ingestError.message}` });
  }
});

/**
 * POST /api/update-metrics
 * Accepts: { videoAData, videoBData }
 * Re-runs RAG document chunking and database ingestion using the manually entered metrics.
 * Returns: updated metadata + analytics comparison.
 */
app.post('/api/update-metrics', async (req, res) => {
  const { videoAData, videoBData } = req.body;

  if (!videoAData || !videoBData) {
    res.status(400).json({ error: 'Both videoAData and videoBData are required.' });
    return;
  }

  try {
    logger.info('server./api/update-metrics', 'Received metrics update request');
    const updateResult = await reingestWithMetrics(videoAData, videoBData);
    res.json(updateResult);
  } catch (updateError) {
    logger.error('server./api/update-metrics', 'Update endpoint failed', updateError);
    res.status(500).json({ error: `Metrics update failed: ${updateError.message}` });
  }
});

/**
 * POST /api/chat
 * Accepts: { message, sessionId }
 * Streams SSE response with token-by-token output + source citations.
 * Memory is maintained per sessionId across conversation turns.
 */
app.post('/api/chat', async (req, res) => {
  const { message, sessionId } = req.body;

  if (!message || !sessionId) {
    res.status(400).json({ error: 'Both message and sessionId are required.' });
    return;
  }

  try {
    logger.info('server./api/chat', `Chat request from session ${sessionId}: "${message.substring(0, 50)}..."`);
    await streamChat(message, sessionId, res);
    res.end();
  } catch (chatError) {
    logger.error('server./api/chat', 'Chat endpoint failed', chatError);
    // SSE headers may already be set — send error as SSE event
    res.write(`data: ${JSON.stringify({ error: chatError.message })}\n\n`);
    res.end();
  }
});

/**
 * POST /api/clear-session
 * Accepts: { sessionId }
 * Clears the conversation memory for a specific session.
 * Called by the frontend when user re-ingests with different URLs.
 */
app.post('/api/clear-session', async (req, res) => {
  const { sessionId } = req.body;

  if (!sessionId) {
    res.status(400).json({ error: 'sessionId is required.' });
    return;
  }

  try {
    clearSessionMemory(sessionId);
    res.json({ cleared: true });
  } catch (clearError) {
    logger.error('server./api/clear-session', 'Session clear failed', clearError);
    res.status(500).json({ error: clearError.message });
  }
});

/**
 * POST /api/detect-platform
 * Accepts: { url }
 * Returns: { platformId, label, color, isSupported }
 * Used for live UI feedback as the user types a URL.
 * Instant response — no network calls, pure regex matching.
 */
app.post('/api/detect-platform', (req, res) => {
  const { url } = req.body;

  if (!url) {
    res.status(400).json({ error: 'url is required.' });
    return;
  }

  const platformInfo = detectPlatform(url);
  res.json(platformInfo);
});

/**
 * GET /api/supported-platforms
 * Returns the list of explicitly supported platforms with display metadata.
 * Used by the frontend to show platform options in the comparison mode selector.
 */
app.get('/api/supported-platforms', (req, res) => {
  res.json(getSupportedPlatforms());
});

app.listen(SERVER_PORT, () => {
  logger.info('server', `Backend running on :${SERVER_PORT}`);
});
