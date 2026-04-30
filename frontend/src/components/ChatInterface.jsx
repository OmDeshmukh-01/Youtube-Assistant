import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Send, User, Bot, Loader2, Info } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

export default function ChatInterface({ videoId, apiUrl }) {
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! I've read the transcript. What would you like to know about this video?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    
    // Add user message to UI immediately
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsLoading(true);

    try {
      // Call backend chat API
      const response = await axios.post(`${apiUrl}/api/chat`, {
        video_id: videoId,
        question: userMsg
      });
      
      // Add AI response to UI
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: response.data.answer,
        sources: response.data.sources
      }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Sorry, I encountered an error trying to answer that. Please try again.",
        isError: true
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[600px] max-h-[70vh]">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {messages.map((msg, index) => (
          <div 
            key={index} 
            className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
          >
            {/* Avatar */}
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
              msg.role === 'user' ? 'bg-accent-600' : 'bg-dark-600 border border-dark-500'
            }`}>
              {msg.role === 'user' ? <User className="w-4 h-4 text-white" /> : <Bot className="w-4 h-4 text-accent-400" />}
            </div>
            
            {/* Message Bubble */}
            <div className={`flex flex-col gap-1 min-w-0 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`px-4 py-3 rounded-2xl ${
                msg.role === 'user' 
                  ? 'bg-accent-600 text-white rounded-tr-none' 
                  : msg.isError
                    ? 'bg-red-500/10 border border-red-500/20 text-red-200 rounded-tl-none'
                    : 'bg-dark-700 text-dark-50 rounded-tl-none prose prose-invert max-w-none prose-p:leading-relaxed prose-pre:bg-dark-900 prose-pre:border prose-pre:border-dark-600'
              }`}>
                {msg.role === 'user' ? (
                  <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                ) : (
                  <ReactMarkdown className="text-sm break-words">
                    {msg.content}
                  </ReactMarkdown>
                )}
              </div>
              
              {/* Optional Sources Citation (MVP style) */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="group relative inline-block mt-1">
                  <div className="flex items-center gap-1 text-[10px] text-dark-400 hover:text-dark-200 cursor-help transition-colors">
                    <Info className="w-3 h-3" />
                    <span>Based on {msg.sources.length} transcript chunks</span>
                  </div>
                  
                  {/* Tooltip on hover */}
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-0 mb-2 w-64 bg-dark-900 border border-dark-700 rounded-lg p-2 shadow-xl pointer-events-none z-10 text-xs">
                    <p className="font-semibold text-dark-200 mb-1 border-b border-dark-700 pb-1">Sources retrieved:</p>
                    <ul className="list-disc pl-4 space-y-1 text-dark-300">
                      {msg.sources.slice(0, 2).map((s, i) => (
                        <li key={i} className="line-clamp-2">"{s.preview}"</li>
                      ))}
                      {msg.sources.length > 2 && (
                        <li className="text-accent-400/70 italic list-none ml-[-12px]">+ {msg.sources.length - 2} more</li>
                      )}
                    </ul>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex gap-3 max-w-[85%]">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-dark-600 border border-dark-500 flex items-center justify-center">
              <Bot className="w-4 h-4 text-accent-400" />
            </div>
            <div className="bg-dark-700 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-dark-400 rounded-full animate-bounce-dot" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-dark-400 rounded-full animate-bounce-dot" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-dark-400 rounded-full animate-bounce-dot" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 bg-dark-900/50 border-t border-dark-700/50">
        <form 
          onSubmit={handleSendMessage}
          className="relative flex items-center"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about the video..."
            disabled={isLoading}
            className="w-full bg-dark-800 border border-dark-600 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-1 focus:ring-accent-500 focus:border-accent-500 transition-all text-white placeholder-dark-400 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 p-1.5 bg-accent-600 hover:bg-accent-500 text-white rounded-lg transition-colors disabled:opacity-50 disabled:bg-dark-600 disabled:text-dark-400"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
        <p className="text-center text-[10px] text-dark-400 mt-2">
          AI can make mistakes. It only uses information from the video transcript.
        </p>
      </div>
    </div>
  );
}
