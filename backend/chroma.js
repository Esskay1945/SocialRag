// chroma.js — ChromaDB client setup + collection management.
// Handles connection lifecycle and collection clearing for re-ingest.

const { ChromaClient } = require('chromadb');
const { CHROMA_URL, COLLECTION_NAME } = require('./constants');
const logger = require('./logger');

let chromaClientInstance = null;

/**
 * Returns a singleton ChromaDB client connected to the configured URL.
 * Reuses the same instance across the entire server lifecycle.
 */
function getChromaClient() {
  if (!chromaClientInstance) {
    chromaClientInstance = new ChromaClient({ path: CHROMA_URL });
    logger.info('chroma.getChromaClient', `Connected to ChromaDB at ${CHROMA_URL}`);
  }
  return chromaClientInstance;
}

/**
 * Deletes the existing collection to prevent stale vectors across sessions.
 * Called before every ingest — ensures a clean slate for new video data.
 */
async function clearCollection() {
  try {
    const chromaClient = getChromaClient();
    const existingCollections = await chromaClient.listCollections();
    const collectionExists = existingCollections.some(
      (collection) => collection === COLLECTION_NAME || collection.name === COLLECTION_NAME
    );

    if (collectionExists) {
      await chromaClient.deleteCollection({ name: COLLECTION_NAME });
      logger.info('chroma.clearCollection', `Deleted existing collection: ${COLLECTION_NAME}`);
    }
  } catch (clearError) {
    // collection may not exist yet on first run — that is fine
    logger.warn('chroma.clearCollection', `Collection clear skipped: ${clearError.message}`);
  }
}

module.exports = {
  getChromaClient,
  clearCollection,
};
