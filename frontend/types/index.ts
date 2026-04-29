// Source metadata structure returned by the FastAPI backend
export interface SourceMetadata {
  page_number: number | null;
  content_snippet: string;
}

// Expected response format from the /api/chat/ endpoint
export interface ChatResponse {
  answer: string;
  sources: SourceMetadata[];
}

// Core message interface used in the ChatWindow and MessageBubble components
export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceMetadata[];
  isThinking?: boolean; // UI-specific flag to show the animated loading state
}