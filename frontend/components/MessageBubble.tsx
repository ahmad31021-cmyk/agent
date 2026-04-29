import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, User } from 'lucide-react';
import { Message } from '@/types';

interface MessageBubbleProps {
  message: Message;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';

  return (
    <div className={`flex w-full mb-6 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[85%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        
        {/* Avatar Section */}
        <div className={`flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center shadow-sm ${
            isUser ? 'bg-blue-600 ml-4' : 'bg-emerald-600 mr-4'
          }`}
        >
          {isUser ? <User className="text-white h-5 w-5" /> : <Bot className="text-white h-5 w-5" />}
        </div>

        {/* Message Content Section */}
        <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
          <div className={`px-5 py-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
              isUser 
                ? 'bg-blue-600 text-white rounded-tr-none' 
                : 'bg-white border border-gray-200 text-gray-800 rounded-tl-none'
            }`}
          >
            {message.isThinking ? (
              // Animated loading state mimicking AI typing
              <div className="flex space-x-2 items-center h-5 px-2">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            ) : (
              // Render standard markdown for bold, lists, and formatting
              <ReactMarkdown className="prose prose-sm max-w-none break-words">
                {message.content}
              </ReactMarkdown>
            )}
          </div>

          {/* Sources Badge Section (Only visible for AI messages with retrieved contexts) */}
          {!isUser && message.sources && message.sources.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 items-center">
              <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider">Sources:</span>
              {message.sources.map((source, idx) => (
                <div 
                  key={idx} 
                  className="text-[11px] bg-gray-100 border border-gray-200 text-gray-600 px-2 py-1 rounded cursor-help hover:bg-gray-200 transition-colors"
                  title={source.content_snippet} // Tooltip showing exact extracted text on hover
                >
                  Page {source.page_number || 'N/A'}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}