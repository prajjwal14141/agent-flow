import React from 'react';
import { Play, Loader2, Plus, File } from 'lucide-react';

interface ControlPanelProps {
  userContext: string;
  setUserContext: (val: string) => void;
  runAgent: () => void;
  loading: boolean;
  addNode: () => void;
  onFileUpload: (event: React.ChangeEvent<HTMLInputElement>) => void; // 🔵 Added this
}

export default function ControlPanel({ 
  userContext, 
  setUserContext, 
  runAgent, 
  loading, 
  addNode, 
  onFileUpload 
}: ControlPanelProps) {
  return (
    <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 p-2 bg-white/95 backdrop-blur-xl border border-[#f3dce9] rounded-2xl shadow-[0_8px_30px_rgba(217,107,165,0.12)]">
      
      {/*SOURCE MATERIAL SECTION */}
      <div className="flex items-center gap-3 pl-4 pr-2 py-1
bg-[#fff7fb] rounded-xl border border-[#f3dce9]
focus-within:border-[#ec8fbd] transition-all group">
        <div className="flex flex-col">
          <span className="flex items-center gap-3 pl-4 pr-2 py-1
bg-[#fff7fb] rounded-xl border border-[#f3dce9]
focus-within:border-[#ec8fbd] transition-all group">Source Context</span>
          <input 
            type="text"
            value={userContext}
            onChange={(e) => setUserContext(e.target.value)}
            className="bg-transparent border-none text-slate-800 text-sm placeholder-slate-400 focus:ring-0 w-64 outline-none pb-1"
            placeholder="Type context or upload a file..."
          />
        </div>

        {/* Hidden File Input Triggered by Icon */}
        <label className="cursor-pointer p-2 hover:bg-indigo-50 rounded-lg transition-all border border-transparent hover:border-indigo-100">
          <File size={18} className="text-indigo-500" />
          <input 
            type="file" 
            className="hidden" 
            accept=".pdf,.docx,.txt" 
            onChange={onFileUpload} 
          />
        </label>
      </div>

      {/* ACTION BUTTONS */}
      <div className="flex items-center gap-1">
        <button 
          onClick={addNode} 
          title="Add AI Node"
          className="p-3 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
        >
          <Plus size={18} />
        </button>

        <button 
          onClick={runAgent} 
          disabled={loading} 
          className="flex items-center gap-2 px-6 py-2.5
bg-gradient-to-r from-[#ec8fbd] to-[#c084fc]
hover:from-[#df7eaf] hover:to-[#aa70e8]
disabled:opacity-50 text-white rounded-xl
font-bold text-sm transition-all
shadow-[0_5px_20px_rgba(217,107,165,0.25)]"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={16} />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          <span>{loading ? "Analyzing..." : "Deploy Agent"}</span>
        </button>
      </div>
    </div>
  );
}