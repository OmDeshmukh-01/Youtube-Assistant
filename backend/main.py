"""
main.py — FastAPI Server for VidChat AI
========================================
Two simple endpoints:
  POST /api/process  → Process a YouTube video (extract transcript, create embeddings)
  POST /api/chat     → Ask a question about a processed video
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

import rag

# Load environment variables from .env file
load_dotenv()

# ──────────────────────────────────────────────
# Create FastAPI App
# ──────────────────────────────────────────────
app = FastAPI(
    title="VidChat AI",
    description="Chat with any YouTube video using AI",
    version="1.0.0",
)

# Allow frontend to call our API (CORS)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ──────────────────────────────────────────────
# Request/Response Schemas
# ──────────────────────────────────────────────
class ProcessRequest(BaseModel):
    """Request body for processing a YouTube video."""
    url: str


class ChatRequest(BaseModel):
    """Request body for asking a question."""
    video_id: str
    question: str


# ──────────────────────────────────────────────
# In-memory store for processed videos (simple MVP)
# ──────────────────────────────────────────────
processed_videos: dict = {}


# ──────────────────────────────────────────────
# API Endpoints
# ──────────────────────────────────────────────

@app.get("/api/health")
def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "VidChat AI"}


@app.post("/api/process")
async def process_video(request: ProcessRequest):
    """
    Process a YouTube video:
    1. Validate URL
    2. Extract transcript
    3. Chunk transcript
    4. Generate embeddings
    5. Store in ChromaDB
    """
    try:
        result = rag.process_video(request.url)

        # Store video info in memory
        processed_videos[result["video_id"]] = result

        return {
            "success": True,
            "video_id": result["video_id"],
            "title": result["title"],
            "author": result["author"],
            "thumbnail": result["thumbnail"],
            "chunk_count": result["chunk_count"],
            "message": f"Video processed! {result['chunk_count']} chunks created.",
        }

    except ValueError as e:
        # Bad URL or no transcript available
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Processing failed: {str(e)}")


@app.post("/api/chat")
async def chat(request: ChatRequest):
    """
    Ask a question about a processed video.
    Uses RAG to retrieve relevant transcript chunks and answer.
    """
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = rag.ask_question(request.video_id, request.question)
        return {
            "success": True,
            "answer": result["answer"],
            "sources": result["sources"],
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat error: {str(e)}")


# ──────────────────────────────────────────────
# Run the server
# ──────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
