import React from 'react';
import Sidebar from '@/components/Sidebar';
import ChatWindow from '@/components/ChatWindow';

export default function Home() {
  return (
    // Main container forces a strict left-to-right flex layout
    // taking up the entire screen without native browser scrolling
    <main className="flex h-screen w-full overflow-hidden bg-white">
      
      {/* Sidebar handles document uploads, knowledge base status, 
        and persistent system navigation.
      */}
      <Sidebar />
      
      {/* ChatWindow is the primary interactive area handling API calls, 
        message rendering, and the conversational UI.
      */}
      <ChatWindow />
      
    </main>
  );
}