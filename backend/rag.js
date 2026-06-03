// rag.js — LangChain LCEL retrieval + streaming chat.
// Uses modern createStuffDocumentsChain (not deprecated ConversationalRetrievalQAChain).
// Per-session memory via InMemoryChatMessageHistory, SSE streaming token-by-token.

const { ChatMistralAI, MistralAIEmbeddings } = require('@langchain/mistralai');
const { Chroma } = require('@langchain/community/vectorstores/chroma');
const { ChatPromptTemplate, MessagesPlaceholder } = require('@langchain/core/prompts');
const { createStuffDocumentsChain } = require('langchain/chains/combine_documents');
const { HumanMessage, AIMessage } = require('@langchain/core/messages');
const logger = require('./logger');
const {
  TOP_K_RESULTS,
  COLLECTION_NAME,
  CHROMA_URL,
  MISTRAL_MODEL,
  SSE_HEADERS,
} = require('./constants');

// per-session message history — keyed by sessionId
// isolates memory between different users/sessions
const sessionMessageHistories = new Map();

/**
 * Formats retrieved documents into a context string with chunk citations.
 * Each chunk is labeled [Video A — Chunk 1] so the LLM can cite sources.
 */
function formatRetrievedContext(retrievedDocuments) {
  return retrievedDocuments.map((document, chunkIndex) => {
    const videoId = document.metadata?.video_id || '?';
    const sourceLabel = `Video ${videoId} — Chunk ${chunkIndex + 1}`;
    return `[${sourceLabel}]\n${document.pageContent}`;
  }).join('\n\n');
}

/**
 * Extracts source citation metadata from retrieved documents.
 * Returns an array of { source, videoId, chunkIndex } for the frontend.
 */
function extractSourceCitations(retrievedDocuments) {
  return retrievedDocuments.map((document, chunkIndex) => {
    const videoId = document.metadata?.video_id || '?';
    return {
      source: `Video ${videoId} — Chunk ${chunkIndex + 1}`,
      videoId,
      chunkIndex: chunkIndex + 1,
      preview: document.pageContent.substring(0, 100) + '...',
    };
  });
}

/**
 * Gets or creates the message history array for a given session.
 * Memory persists across turns within the same session.
 */
function getSessionHistory(sessionId) {
  if (!sessionMessageHistories.has(sessionId)) {
    sessionMessageHistories.set(sessionId, []);
  }
  return sessionMessageHistories.get(sessionId);
}

/**
 * Clears session memory — called when new URLs are ingested.
 * Prevents stale conversation context from previous video analysis.
 */
function clearSessionMemory(sessionId) {
  if (sessionMessageHistories.has(sessionId)) {
    sessionMessageHistories.delete(sessionId);
    logger.info('rag.clearSessionMemory', `Cleared memory for session: ${sessionId}`);
  }
}

/**
 * Main export — handles a single chat turn with streaming SSE response.
 *
 * Pipeline:
 * 1. Retrieve top-K relevant chunks from ChromaDB
 * 2. Format context with source citations
 * 3. Build prompt with system instructions + chat history + context + question
 * 4. Stream LLM response token-by-token via SSE
 * 5. After stream completes, send source citations as final SSE event
 * 6. Save human + AI messages to session history
 */
async function streamChat(userMessage, sessionId, expressResponse) {
  logger.info('rag.streamChat', `Session ${sessionId}: "${userMessage.substring(0, 80)}..."`);

  // set SSE headers for streaming
  Object.entries(SSE_HEADERS).forEach(([headerKey, headerValue]) => {
    expressResponse.setHeader(headerKey, headerValue);
  });

  try {
    // step 1: connect to existing ChromaDB collection
    const mistralEmbeddings = new MistralAIEmbeddings({
      apiKey: process.env.MISTRAL_API_KEY,
    });

    const vectorStore = await Chroma.fromExistingCollection(mistralEmbeddings, {
      collectionName: COLLECTION_NAME,
      url: CHROMA_URL,
    });

    // step 2: retrieve most relevant chunks
    const chromaRetriever = vectorStore.asRetriever(TOP_K_RESULTS);
    const retrievedDocuments = await chromaRetriever.invoke(userMessage);

    if (retrievedDocuments.length === 0) {
      expressResponse.write(`data: ${JSON.stringify({ token: 'No relevant information found. Please make sure videos have been analyzed first.' })}\n\n`);
      expressResponse.write(`data: ${JSON.stringify({ done: true, sources: [] })}\n\n`);
      return;
    }

    // step 3: format context with citation labels
    const formattedContext = formatRetrievedContext(retrievedDocuments);
    const sourceCitations = extractSourceCitations(retrievedDocuments);

    // step 4: build the prompt with system instructions for citation behavior
    const chatPrompt = ChatPromptTemplate.fromMessages([
      ['system', `You are a video content analysis assistant. You help creators understand and compare their social media videos across any platform (YouTube, Instagram, TikTok, Twitter, Facebook, etc.).

RULES:
- Always cite your sources using [Video A — Chunk N] or [Video B — Chunk N] format.
- When comparing videos, reference specific data from the chunks including platform-specific context.
- Be specific with numbers (engagement rates, view counts, follower counts, etc).
- When videos are from different platforms, factor in platform differences (e.g., TikTok's shorter format, YouTube's longer watch time).
- If the context does not contain the answer, say so honestly.

CONTEXT:
{context}`],
      new MessagesPlaceholder('chat_history'),
      ['human', '{input}'],
    ]);

    // step 5: create the chain (modern LCEL pattern, not deprecated ConversationalRetrievalQAChain)
    const mistralLlm = new ChatMistralAI({
      apiKey: process.env.MISTRAL_API_KEY,
      model: MISTRAL_MODEL,
      streaming: true,
    });

    const documentChain = await createStuffDocumentsChain({
      llm: mistralLlm,
      prompt: chatPrompt,
    });

    // step 6: get session history for multi-turn context
    const chatHistoryMessages = getSessionHistory(sessionId);

    // step 7: stream the response token-by-token
    let fullAssistantResponse = '';

    const streamedResponse = await documentChain.stream({
      input: userMessage,
      context: retrievedDocuments,
      chat_history: chatHistoryMessages,
    });

    for await (const streamChunk of streamedResponse) {
      if (streamChunk) {
        const tokenText = typeof streamChunk === 'string' ? streamChunk : streamChunk.toString();
        fullAssistantResponse += tokenText;
        expressResponse.write(`data: ${JSON.stringify({ token: tokenText })}\n\n`);
      }
    }

    // step 8: send source citations as the final event
    expressResponse.write(`data: ${JSON.stringify({ done: true, sources: sourceCitations })}\n\n`);

    // step 9: save this turn to session memory for future context
    chatHistoryMessages.push(new HumanMessage(userMessage));
    chatHistoryMessages.push(new AIMessage(fullAssistantResponse));

    logger.info('rag.streamChat', `Session ${sessionId}: Streamed ${fullAssistantResponse.length} chars with ${sourceCitations.length} sources`);
  } catch (streamError) {
    logger.error('rag.streamChat', `Streaming failed for session ${sessionId}`, streamError);
    expressResponse.write(`data: ${JSON.stringify({ error: 'An error occurred while generating the response.' })}\n\n`);
  }
}

module.exports = { streamChat, clearSessionMemory };
