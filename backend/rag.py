"""
rag.py — RAG Pipeline for VidChat AI
=====================================

Two main functions:
  process_video(url)           → Extracts transcript, chunks it, stores embeddings
  ask_question(video_id, q)    → Retrieves relevant chunks, asks LLM to answer

Pipeline flow:
  YouTube URL → Video ID → Transcript → Chunks → Embeddings → ChromaDB
  User Question → Similarity Search → Top Chunks → LLM → Answer
"""

import os
import re
import httpx
from youtube_transcript_api import YouTubeTranscriptApi
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_groq import ChatGroq
from langchain_chroma import Chroma
from langchain_core.messages import HumanMessage, SystemMessage

# ChromaDB storage path (local on disk)
CHROMA_DIR = os.getenv("CHROMA_PERSIST_DIR", "./chroma_db")


# ─── Shared helpers ──────────────────────────────────────

def _get_embeddings():
    """Local embedding model — runs on your machine, no API key needed."""
    return HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")


def _get_llm():
    """Groq-hosted Llama 3.3 — fast cloud inference."""
    return ChatGroq(
        model="llama-3.3-70b-versatile",
        groq_api_key=os.getenv("GROQ_API_KEY"),
        temperature=0.3,
    )


# ─── INGESTION PIPELINE (called once per video) ─────────

def extract_video_id(url: str) -> str:
    """Pull the 11-char video ID from any YouTube URL format."""
    patterns = [
        r"(?:youtube\.com\/watch\?v=)([0-9A-Za-z_-]{11})",
        r"(?:youtu\.be\/)([0-9A-Za-z_-]{11})",
        r"(?:youtube\.com\/embed\/)([0-9A-Za-z_-]{11})",
        r"(?:youtube\.com\/shorts\/)([0-9A-Za-z_-]{11})",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError("Invalid YouTube URL.")


def fetch_video_metadata(video_id: str) -> dict:
    """Get title & author via YouTube oEmbed (no API key needed)."""
    try:
        url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        resp = httpx.get(url, timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            return {
                "title": data.get("title", "Unknown Video"),
                "author": data.get("author_name", "Unknown"),
                "thumbnail": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
            }
    except Exception:
        pass
    return {
        "title": "YouTube Video",
        "author": "Unknown",
        "thumbnail": f"https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
    }


def get_transcript(video_id: str):
    """Fetch captions using youtube-transcript-api v1.x."""
    try:
        return YouTubeTranscriptApi().fetch(video_id)
    except Exception as e:
        raise ValueError(f"Could not fetch transcript. Captions may be disabled. ({e})")


def format_transcript(transcript) -> str:
    """Convert transcript snippets into timestamped text.
    Example line: [02:30] The speaker says hello
    """
    lines = []
    for s in transcript:
        mins, secs = divmod(int(s.start), 60)
        text = s.text.strip()
        if text:
            lines.append(f"[{mins:02d}:{secs:02d}] {text}")
    return "\n".join(lines)


def chunk_text(text: str) -> list[str]:
    """Split text into overlapping chunks (~1000 chars, 200 overlap)."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", ". ", " "],
    )
    return splitter.split_text(text)


def store_in_chromadb(video_id: str, chunks: list[str]):
    """Embed chunks and store them in a per-video ChromaDB collection."""
    metadatas = [{"chunk_index": i, "video_id": video_id} for i in range(len(chunks))]
    Chroma.from_texts(
        texts=chunks,
        embedding=_get_embeddings(),
        metadatas=metadatas,
        collection_name=f"video_{video_id}",
        persist_directory=CHROMA_DIR,
    )


def process_video(url: str) -> dict:
    """
    Full ingestion pipeline — called when user submits a YouTube URL.

    URL → video_id → transcript → formatted text → chunks → ChromaDB
    """
    video_id = extract_video_id(url)
    metadata = fetch_video_metadata(video_id)
    transcript = get_transcript(video_id)
    text = format_transcript(transcript)
    chunks = chunk_text(text)
    store_in_chromadb(video_id, chunks)

    return {
        "video_id": video_id,
        "title": metadata["title"],
        "author": metadata["author"],
        "thumbnail": metadata["thumbnail"],
        "chunk_count": len(chunks),
        "transcript_length": len(text),
    }


# ─── QUERY PIPELINE (called per question) ───────────────

SYSTEM_PROMPT = """You are a helpful assistant that answers questions based ONLY on the provided video transcript.

RULES:
1. ONLY use information from the TRANSCRIPT CONTEXT below.
2. If the answer is NOT in the context, say: "I don't have knowledge from this video about that topic."
3. Be concise and accurate.
4. Reference timestamps when relevant (e.g., "At [02:30], the speaker mentions...").
5. Do NOT make up information or use external knowledge.

TRANSCRIPT CONTEXT:
{context}"""


def ask_question(video_id: str, question: str) -> dict:
    """
    RAG query pipeline — called when user asks a question.

    Question → similarity search → top 4 chunks → LLM → answer
    """
    # 1. Load vector store and retrieve relevant chunks
    vectorstore = Chroma(
        collection_name=f"video_{video_id}",
        embedding_function=_get_embeddings(),
        persist_directory=CHROMA_DIR,
    )
    docs = vectorstore.as_retriever(search_kwargs={"k": 4}).invoke(question)

    # 2. Build context string from retrieved chunks
    context = "\n\n---\n\n".join([doc.page_content for doc in docs])

    # 3. Ask LLM with context-only prompt
    response = _get_llm().invoke([
        SystemMessage(content=SYSTEM_PROMPT.format(context=context)),
        HumanMessage(content=question),
    ])

    # 4. Return answer + source previews
    return {
        "answer": response.content,
        "sources": [
            {
                "chunk_index": doc.metadata.get("chunk_index", 0),
                "preview": doc.page_content[:150] + "...",
            }
            for doc in docs
        ],
    }
