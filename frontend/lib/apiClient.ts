import { ChatResponse } from '@/types';

// Base URL for the local FastAPI backend. 
// In production, this can be moved to a .env.local file (e.g., process.env.NEXT_PUBLIC_API_URL)
const API_BASE_URL = 'http://127.0.0.1:8001/api';

/**
 * Uploads the FIFA rulebook PDF to the backend for PyMuPDF processing and Qdrant vectorization.
 * @param file The PDF file to upload.
 * @returns A success message string from the backend.
 */
export const uploadDocument = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    // Gracefully handle backend HTTP exceptions
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to upload and process the document.');
  }

  const data = await response.json();
  return data.message;
};

/**
 * Sends a user query to the LangGraph CRAG agent and retrieves the verified response.
 * @param message The exam question from the user.
 * @param threadId Unique identifier for the user's session.
 * @returns The generated answer and source metadata.
 */
export const sendChatMessage = async (message: string, threadId: string): Promise<ChatResponse> => {
  const response = await fetch(`${API_BASE_URL}/chat/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message, thread_id: threadId }),
  });

  if (!response.ok) {
    // Gracefully handle backend HTTP exceptions
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || 'Failed to fetch the response from the AI Agent.');
  }

  return response.json();
};