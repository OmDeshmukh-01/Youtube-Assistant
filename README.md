# VidChat AI — YouTube Video Chatbot

Chat with any YouTube video using RAG (Retrieval-Augmented Generation).
Built with **FastAPI**, **React + Vite**, **ChromaDB**, **Groq (Llama 3.3)**, and **HuggingFace Embeddings**.

## How It Works

```
INGESTION (one-time per video):
YouTube URL → Video ID → Transcript → Chunked Text → Embeddings → ChromaDB

QUERY (each question):
User Question → Similarity Search → Top 4 Chunks → LLM (Groq) → Answer
```

1. User pastes a **YouTube URL** in the React frontend.
2. Backend extracts the **transcript** using `youtube-transcript-api`.
3. Transcript is **chunked** into overlapping segments (1000 chars, 200 overlap).
4. Chunks are **embedded** locally using HuggingFace `all-MiniLM-L6-v2`.
5. Embeddings are **stored in ChromaDB** (one collection per video).
6. When user asks a question, ChromaDB finds the **top 4 relevant chunks**.
7. **Groq Llama 3.3** answers using *only* the retrieved transcript context.

## Folder Structure

```
Youtube_Chatbot/
├── backend/
│   ├── main.py              # FastAPI server (3 endpoints)
│   ├── rag.py               # RAG pipeline (ingestion + query)
│   └── requirements.txt     # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main UI (URL input + video panel)
│   │   ├── main.jsx         # React entry point
│   │   ├── index.css        # Tailwind + dark theme
│   │   └── components/
│   │       └── ChatInterface.jsx  # Chat window component
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js       # Dev proxy to backend
├── .env                     # API keys (not committed)
├── .env.example             # Template for .env
└── README.md
```

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```

### 3. Environment
Copy `.env.example` → `.env` and add your Groq API key:
```
GROQ_API_KEY=gsk_your_key_here
```

- Backend: http://localhost:8000
- Frontend: http://localhost:5173

## Tech Stack

| Layer       | Technology                           |
|-------------|--------------------------------------|
| Frontend    | React 18 + Vite + Tailwind CSS      |
| Backend     | FastAPI + Uvicorn                    |
| Embeddings  | HuggingFace `all-MiniLM-L6-v2` (local) |
| Vector DB   | ChromaDB (local, on-disk)            |
| LLM         | Groq — Llama 3.3 70B                |
| Transcript  | `youtube-transcript-api`             |
