'use client';

import React, { useState } from 'react';
import { UploadCloud, FileText, CheckCircle, Loader2, Bot, ShieldCheck } from 'lucide-react';
import { uploadDocument } from '@/lib/apiClient';

export default function Sidebar() {
  // State management for file upload lifecycle
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Strict validation enforcing PDF only as per client requirements
    if (file.type !== 'application/pdf') {
      setError('Invalid format. Please upload the official PDF rulebook.');
      return;
    }

    try {
      setIsUploading(true);
      setError('');
      setUploadSuccess(false);
      
      // Trigger API call to FastAPI backend for LlamaParse/PyMuPDF processing
      await uploadDocument(file);
      
      setUploadSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to process and vectorize the document.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="w-80 bg-slate-900 text-white h-full flex flex-col border-r border-slate-800 shrink-0 shadow-xl z-10">
      {/* App Branding */}
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Bot className="w-5 h-5 text-white" />
          </div>
          FIFA Agent AI
        </h1>
        <p className="text-xs text-slate-400 mt-3 font-medium">Enterprise Exam Simulator</p>
      </div>

      {/* Upload & Knowledge Base Section */}
      <div className="p-6 flex-1">
        <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Knowledge Base</h2>
        
        <div className="relative border-2 border-dashed border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center text-center bg-slate-800/30 transition-all hover:bg-slate-800/60 hover:border-slate-500 group">
          <input 
            type="file" 
            accept=".pdf" 
            onChange={handleFileUpload} 
            disabled={isUploading || uploadSuccess}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed z-10"
            title="Upload FIFA Rulebook"
          />
          
          {isUploading ? (
            <>
              <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-4" />
              <p className="text-sm font-semibold text-white">Vectorizing PDF...</p>
              <p className="text-xs text-slate-400 mt-2">Extracting exact rules & exceptions</p>
            </>
          ) : uploadSuccess ? (
            <>
              <CheckCircle className="w-10 h-10 text-emerald-500 mb-4" />
              <p className="text-sm font-semibold text-emerald-400">Database Ready</p>
              <p className="text-xs text-slate-400 mt-2">Agent is ready for queries</p>
            </>
          ) : (
            <>
              <UploadCloud className="w-10 h-10 text-slate-400 mb-4 group-hover:text-blue-400 transition-colors" />
              <p className="text-sm font-semibold text-white">Upload Rulebook</p>
              <p className="text-xs text-slate-400 mt-2">PDF format (~84MB supported)</p>
            </>
          )}
        </div>

        {/* Error State Presentation */}
        {error && (
          <div className="mt-4 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
            <p className="text-xs text-red-400 leading-relaxed font-medium">{error}</p>
          </div>
        )}
      </div>

      {/* System Status Footer */}
      <div className="p-6 border-t border-slate-800 bg-slate-950/50">
        <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span>Strict CRAG Verification Active</span>
        </div>
        <p className="text-[10px] text-slate-500">Powered by LangGraph & Qdrant</p>
      </div>
    </div>
  );
}