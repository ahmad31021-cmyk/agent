'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertTriangle, Info } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { Message } from '@/types';
import { sendChatMessage } from '@/lib/apiClient';

export default function ChatWindow() {
  // Initialize chat with a system greeting
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'system-init',
      role: 'assistant',
      content: '**Welcome to the FIFA Exam Assistant.**\n\nPlease ensure you have uploaded the official study materials via the sidebar. Paste any multiple-choice question here, and I will evaluate each option individually to eliminate trick scenarios.'
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Reference for auto-scrolling to the latest message
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input.trim(),
    };

    // Optimistically add user message to UI
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setError('');

    // Inject a temporary thinking bubble
    const tempThinkingId = `thinking-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempThinkingId, role: 'assistant', content: '', isThinking: true }
    ]);

    try {
      // Execute enterprise CRAG API call. 
      // Thread ID is static for current session, but can be dynamic for multi-user SaaS.
      const response = await sendChatMessage(userMessage.content, 'session_enterprise_001');

      // Replace the thinking bubble with the actual AI response and sources
      setMessages((prev) => 
        prev.map((msg) => 
          msg.id === tempThinkingId 
            ? { 
                id: `ai-${Date.now()}`, 
                role: 'assistant', 
                content: response.answer, 
                sources: response.sources, 
                isThinking: false 
              } 
            : msg
        )
      );
    } catch (err: any) {
      setError(err.message || 'Connection lost. Please ensure the backend server is running.');
      // Remove thinking bubble on failure to maintain clean UI state
      setMessages((prev) => prev.filter((msg) => msg.id !== tempThinkingId));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-white relative">
      {/* Top Navigation Bar */}
      <header className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center shrink-0 z-10">
        <h2 className="text-lg font-bold text-gray-800">Exam Simulator</h2>
        <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-200 font-semibold shadow-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> 
          Agent Online
        </div>
      </header>

      {/* Main Conversation Area */}
      <div className="flex-1 overflow-y-auto p-8 custom-scrollbar bg-slate-50">
        <div className="max-w-4xl mx-auto pb-4">
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={messagesEndRef} className="h-px" />
        </div>
      </div>

      {/* Error Notification Toast */}
      {error && (
        <div className="absolute bottom-28 left-0 right-0 flex justify-center z-20 pointer-events-none">
          <div className="bg-red-50 text-red-700 px-5 py-3 rounded-xl text-sm flex items-center gap-3 border border-red-200 shadow-lg pointer-events-auto max-w-2xl">
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <p className="font-medium">{error}</p>
          </div>
        </div>
      )}

      {/* User Input Section */}
      <div className="bg-white border-t border-gray-200 p-6 shrink-0 z-10">
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSendMessage} className="flex gap-4 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Paste a multiple-choice question from the exam here..."
              disabled={isLoading}
              className="flex-1 bg-slate-100 text-gray-800 placeholder-slate-400 border border-slate-200 rounded-2xl px-6 py-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all disabled:opacity-60 shadow-inner text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="bg-blue-600 text-white rounded-2xl px-6 py-4 font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md flex items-center justify-center gap-2"
            >
              <Send className="w-5 h-5" />
              <span className="hidden sm:inline">Analyze</span>
            </button>
          </form>
          
          <div className="flex items-center justify-center gap-2 text-center text-xs text-slate-400 mt-4 font-medium">
            <Info className="w-4 h-4" />
            <p>Responses strictly follow Corrective-RAG verification to eliminate trick scenarios.</p>
          </div>
        </div>
      </div>
    </div>
  );
}