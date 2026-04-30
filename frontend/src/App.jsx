import { useState } from 'react';
import axios from 'axios';
import { Youtube, Search, Loader2, ArrowRight } from 'lucide-react';
import ChatInterface from './components/ChatInterface';

// Use environment variable or default to localhost for backend URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

function App() {
  const [url, setUrl] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [videoData, setVideoData] = useState(null);
  const [error, setError] = useState('');

  const handleProcessVideo = async (e) => {
    e.preventDefault();
    if (!url) return;

    setIsProcessing(true);
    setError('');
    
    try {
      // 1. Call backend to process video (extract transcript, generate embeddings)
      const response = await axios.post(`${API_URL}/api/process`, { url });
      
      // 2. Save processed video info to state
      setVideoData(response.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'Failed to process video. Make sure it has closed captions enabled.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    setVideoData(null);
    setUrl('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-dark-900 text-dark-50">
      {/* Header */}
      <header className="border-b border-dark-800 bg-dark-950/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-accent-500/10 p-2 rounded-xl">
              <Youtube className="text-accent-500 w-6 h-6" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">VidChat AI</h1>
          </div>
          {videoData && (
            <button 
              onClick={handleReset}
              className="text-sm font-medium text-dark-300 hover:text-white transition-colors"
            >
              New Video
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col max-w-5xl mx-auto w-full px-4 py-8">
        
        {/* Step 1: URL Input (Shows if no video is processed) */}
        {!videoData && (
          <div className="flex-1 flex flex-col items-center justify-center max-w-2xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            
            <div className="text-center mb-8">
              <h2 className="text-4xl font-extrabold mb-4 bg-gradient-to-r from-accent-400 to-accent-600 bg-clip-text text-transparent">
                Chat with any YouTube Video
              </h2>
              <p className="text-dark-300 text-lg">
                Paste a link below. We'll extract the transcript and let you ask questions about the content using AI.
              </p>
            </div>

            <form onSubmit={handleProcessVideo} className="w-full relative">
              <div className="relative flex items-center">
                <Search className="absolute left-4 text-dark-400 w-5 h-5" />
                <input
                  type="url"
                  required
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={isProcessing}
                  className="w-full bg-dark-800 border border-dark-700 rounded-2xl py-4 pl-12 pr-32 focus:outline-none focus:ring-2 focus:ring-accent-500/50 focus:border-accent-500 transition-all text-white placeholder-dark-400 shadow-xl"
                />
                <button
                  type="submit"
                  disabled={isProcessing || !url}
                  className="absolute right-2 bg-accent-600 hover:bg-accent-500 text-white px-4 py-2 rounded-xl font-medium transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing
                    </>
                  ) : (
                    <>
                      Start <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
              
              {error && (
                <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm text-center">
                  {error}
                </div>
              )}
            </form>
            
            <div className="mt-8 flex gap-4 text-sm text-dark-400">
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div> Requires CC
              </div>
              <div className="flex items-center gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-accent-500"></div> Free to use
              </div>
            </div>
          </div>
        )}

        {/* Step 2: Chat Interface (Shows after video is processed) */}
        {videoData && (
          <div className="flex-1 flex flex-col md:flex-row gap-6 animate-in fade-in duration-500 h-full overflow-hidden">
            {/* Left: Video Info Panel */}
            <div className="md:w-1/3 flex flex-col gap-4">
              <div className="bg-dark-800/50 border border-dark-700 rounded-2xl p-4 overflow-hidden">
                <div className="aspect-video bg-dark-900 rounded-xl overflow-hidden mb-4 relative group">
                  <img 
                    src={videoData.thumbnail} 
                    alt="Thumbnail" 
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-transparent to-transparent opacity-60"></div>
                  <div className="absolute bottom-2 left-2 right-2 flex justify-between items-end">
                    <span className="bg-black/60 backdrop-blur-sm text-xs px-2 py-1 rounded text-white font-medium truncate">
                      {videoData.author}
                    </span>
                  </div>
                </div>
                
                <h3 className="font-semibold text-lg leading-tight mb-2 line-clamp-2">
                  {videoData.title}
                </h3>
                
                <div className="flex items-center justify-between text-xs text-dark-300 border-t border-dark-700/50 pt-3 mt-3">
                  <span>Chunks Processed</span>
                  <span className="bg-dark-700 px-2 py-1 rounded-md text-dark-100 font-medium">
                    {videoData.chunk_count}
                  </span>
                </div>
              </div>
              
              <div className="bg-accent-500/5 border border-accent-500/20 rounded-2xl p-4 flex flex-col gap-2">
                <h4 className="text-sm font-semibold text-accent-400 flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-accent-500"></span>
                  </span>
                  Ready to Answer
                </h4>
                <p className="text-xs text-dark-300 leading-relaxed">
                  The AI has read the transcript and is ready to answer questions. 
                  Answers are generated <strong className="text-dark-100">strictly</strong> from the video content.
                </p>
              </div>
            </div>

            {/* Right: Chat Component */}
            <div className="md:w-2/3 bg-dark-800/50 border border-dark-700 rounded-2xl overflow-hidden flex flex-col shadow-2xl">
               <ChatInterface videoId={videoData.video_id} apiUrl={API_URL} />
            </div>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;
