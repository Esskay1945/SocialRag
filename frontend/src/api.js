// api.js — All backend API calls in one place.
// Single responsibility: network communication with the Express backend.
// No business logic here — just fetch, parse, deliver.
// Now platform-agnostic: accepts any two video URLs.

const API_BASE = '/api';

/**
 * Sends two video URLs (any platform) to the backend for ingestion.
 * Returns structured metadata + engagement rates + chunk counts + analytics for both videos.
 * Throws with a descriptive message on failure.
 */
export async function analyzeVideos(videoUrlA, videoUrlB) {
  try {
    const ingestResponse = await fetch(`${API_BASE}/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoUrlA, videoUrlB }),
    });

    if (!ingestResponse.ok) {
      const errorBody = await ingestResponse.json().catch(() => ({}));
      throw new Error(errorBody.error || `Ingest failed with status ${ingestResponse.status}`);
    }

    return await ingestResponse.json();
  } catch (analyzeError) {
    throw new Error(`analyzeVideos: ${analyzeError.message}`);
  }
}

/**
 * Sends a chat message and processes the SSE stream.
 * Calls onToken for each streamed token, onSources when citations arrive, onDone when complete.
 * This is where the streaming magic happens — tokens render one-by-one in the UI.
 */
export async function streamChatMessage(userMessage, sessionId, { onToken, onSources, onDone, onError }) {
  let doneEmitted = false;
  try {
    const chatResponse = await fetch(`${API_BASE}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage, sessionId }),
    });

    if (!chatResponse.ok) {
      throw new Error(`Chat request failed with status ${chatResponse.status}`);
    }

    const streamReader = chatResponse.body.getReader();
    const textDecoder = new TextDecoder();

    while (true) {
      const { done: streamFinished, value: streamBytes } = await streamReader.read();
      if (streamFinished) break;

      const decodedChunk = textDecoder.decode(streamBytes);
      // SSE format: each event is "data: {...}\n\n"
      const sseEvents = decodedChunk.split('\n\n').filter(Boolean);

      for (const sseEvent of sseEvents) {
        const jsonPayload = sseEvent.replace(/^data:\s*/, '');
        try {
          const parsedEvent = JSON.parse(jsonPayload);

          if (parsedEvent.token) {
            onToken(parsedEvent.token);
          }
          if (parsedEvent.sources) {
            onSources(parsedEvent.sources);
          }
          if (parsedEvent.done && !doneEmitted) {
            doneEmitted = true;
            onDone();
          }
          if (parsedEvent.error) {
            onError(parsedEvent.error);
          }
        } catch (parseError) {
          // partial JSON from chunked transfer — skip and wait for next chunk
        }
      }
    }

    // stream ended without explicit done event — call onDone as safety net
    if (!doneEmitted) {
      onDone();
    }
  } catch (streamError) {
    onError(`streamChatMessage: ${streamError.message}`);
  }
}

/**
 * Clears the session memory on the backend.
 * Called when user re-ingests with new URLs.
 */
export async function clearSession(sessionId) {
  try {
    await fetch(`${API_BASE}/clear-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
  } catch (clearError) {
    // non-critical — session clear failure shouldn't block the user
  }
}

/**
 * Detects the platform from a URL — used for live UI feedback as the user types.
 * Returns: { platformId, label, color, isSupported }
 */
export async function detectPlatformFromUrl(videoUrl) {
  try {
    const detectionResponse = await fetch(`${API_BASE}/detect-platform`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: videoUrl }),
    });

    if (!detectionResponse.ok) return null;
    return await detectionResponse.json();
  } catch (detectionError) {
    // non-critical — platform detection failure shouldn't block the user
    return null;
  }
}

/**
 * Sends updated metrics for both videos to the backend.
 * Recomputes RAG embeddings and returns the updated metrics + dashboard analytics.
 */
export async function updateVideoMetrics(videoAData, videoBData) {
  try {
    const response = await fetch(`${API_BASE}/update-metrics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoAData, videoBData }),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.error || `Metrics update failed with status ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    throw new Error(`updateVideoMetrics: ${error.message}`);
  }
}
