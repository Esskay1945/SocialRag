<<<<<<< HEAD
# RAG Video Analyzer

A full-stack RAG chatbot that compares two social media videos (YouTube + Instagram Reel) and lets creators chat with an AI that understands engagement, hooks, transcripts, and metadata — with source citations on every answer.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React + Vite)                  │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────────────────┐ │
│  │ VideoCard│  │ VideoCard│  │         ChatPanel              │ │
│  │    A     │  │    B     │  │  ┌─────────────────────────┐   │ │
│  │ yt data  │  │ ig data  │  │  │ streaming SSE messages  │   │ │
│  │ engage%  │  │ engage%  │  │  │ + source citations      │   │ │
│  └──────────┘  └──────────┘  │  └─────────────────────────┘   │ │
│                               └────────────────────────────────┘ │
└───────────────────────────────┬──────────────────────────────────┘
                                │ POST /api/ingest
                                │ POST /api/chat (SSE stream)
┌───────────────────────────────▼──────────────────────────────────┐
│                      BACKEND (Node + Express)                     │
│                                                                   │
│  ┌──────────┐  ┌─────────────┐  ┌──────────────────────────┐    │
│  │youtube.js│  │instagram.js │  │        rag.js             │    │
│  │ YT API   │  │ yt-dlp      │  │ LangChain LCEL           │    │
│  │ transcript│  │ Whisper     │  │ Mistral LLM (streaming)  │    │
│  └────┬─────┘  └──────┬──────┘  │ per-session memory       │    │
│       │                │         └────────────┬─────────────┘    │
│       └────────┬───────┘                      │                   │
│           ┌────▼─────┐                   ┌────▼─────┐            │
│           │ ingest.js│                   │ ChromaDB │            │
│           │ chunk    │──── embed ────────▶│ (local)  │            │
│           │ tag      │                   │ vectors  │            │
│           └──────────┘                   └──────────┘            │
└──────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer        | Tool                  | Why                                         |
|--------------|-----------------------|---------------------------------------------|
| Frontend     | React (Vite)          | Fast HMR, no SSR overhead for this scope    |
| Backend      | Node.js + Express     | Unified JS stack, fast I/O                  |
| LLM          | Mistral (small)       | Free tier, comparable to GPT-3.5            |
| Embeddings   | Mistral Embed         | Free, same API key, 1024-dim vectors        |
| Vector DB    | ChromaDB              | Fully local, free forever, no account needed|
| Orchestration| LangChain (JS)        | Chunking, embedding, retrieval, streaming   |
| YT Transcript| youtube-transcript-api| Free Python lib, no API key                 |
| IG Audio     | yt-dlp + Whisper      | Free download + offline transcription       |

## Prerequisites

```bash
# Node.js v18+
node --version

# Python 3.9+
python --version

# Install Python dependencies
pip install youtube-transcript-api yt-dlp openai-whisper

# ffmpeg (required by Whisper)
# Windows: choco install ffmpeg
# Mac: brew install ffmpeg
# Linux: sudo apt install ffmpeg

# ChromaDB
pip install chromadb
```

## Setup

```bash
# 1. Clone and enter project
cd rag-chatbot

# 2. Copy environment template and fill in your keys
cp .env.example backend/.env
# Edit backend/.env with your MISTRAL_API_KEY and YT_API_KEY

# 3. Install backend dependencies
cd backend && npm install && cd ..

# 4. Install frontend dependencies
cd frontend && npm install && cd ..

# 5. Start ChromaDB (separate terminal)
chroma run --path ./chroma_data

# 6. Start backend (separate terminal)
cd backend && node server.js

# 7. Start frontend (separate terminal)
cd frontend && npm run dev

# App is now live at http://localhost:5173
```

## API Keys (All Free Tier)

| Key              | Where to get it                        | Free tier limit         |
|------------------|----------------------------------------|-------------------------|
| MISTRAL_API_KEY  | console.mistral.ai                     | 1B tokens/month         |
| YT_API_KEY       | console.cloud.google.com (YT Data v3)  | 10,000 units/day        |

## Cost Analysis — Per Creator Session

| Operation              | This Stack    | GPT-4o Stack   | Savings  |
|------------------------|---------------|----------------|----------|
| Embedding (2 videos)   | ~$0.0001      | ~$0.002        | 20x      |
| LLM (5 turns/session)  | ~$0.002       | ~$0.40         | 200x     |
| YouTube API            | $0            | $0             | —        |
| Whisper transcription  | $0 (local)    | $0.006/min     | Free     |
| Vector DB              | $0 (ChromaDB) | $70+/mo        | Free     |
| **Total/creator**      | **~$0.002**   | **~$0.41**     | **200x** |

### At 1000 Creators/Day

| This Stack         | GPT-4o Stack          |
|--------------------|-----------------------|
| ~$2/day · $60/mo   | ~$410/day · $12,300/mo|

## Scaling Notes

- **Vector DB**: ChromaDB local for demo. At scale, migrate to Qdrant Cloud (free 1GB) or self-hosted Qdrant on $5/mo VPS.
- **Whisper**: `tiny` model runs in ~3s on CPU for 60s reels. For higher accuracy, upgrade to `base` (~5s). GPU spot instances on RunPod ($0.20/hr) for throughput.
- **Job queue**: Add BullMQ + Redis for async ingestion at scale. Return jobId, poll for completion.
- **Memory**: Move from in-memory Map to Redis for multi-instance deployments.
- **Higher quality**: Swap Mistral Small for Claude Haiku ($0.004/session) — 15-20% quality increase at 2x cost, still 100x cheaper than GPT-4o.

---

Built with Mistral, LangChain, ChromaDB, and Whisper. No paid APIs except Mistral's free tier.
=======
# SocialRag
>>>>>>> 14cefa6d67df4cf0f832ebd1aafe586bb1134b44
