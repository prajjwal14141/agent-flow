import React from 'react';
import { FileText, Globe, Mail, Terminal, GripVertical } from 'lucide-react';

export default function Sidebar() {
  
  // This function tells the browser "I am dragging this specific tool"
  const onDragStart = (event: React.DragEvent, nodeType: string, defaultPrompt: string) => {
    event.dataTransfer.setData('application/reactflow/type', 'aiNode');
    event.dataTransfer.setData('application/reactflow/prompt', defaultPrompt);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="sidebar-shell w-64 h-full bg-[#fff0f7]
  border-r border-[#f3dce9]
  p-4 flex flex-col gap-4 shadow-xl z-20">
      
      <div className="text-xs font-bold text-[#b4779b] uppercase tracking-wider mb-2">
        Available Agents
      </div>

      {/* TOOL 1: SUMMARIZER */}
      <div 
        className="bg-white p-3 rounded-xl
border border-[#f3dce9]
cursor-grab hover:border-[#ec8fbd]
hover:bg-[#fff7fb] transition-all
flex items-center gap-3 shadow-sm"
        draggable
        onDragStart={(e) => onDragStart(e, 'aiNode', 'Summarize this text concisely.')}
      >
        <FileText size={20} className="text-blue-400" />
        <div className="text-[#70445f] font-semibold">Summarizer</div>
        <GripVertical size={16} className="text-slate-600 ml-auto" />
      </div>

      {/* TOOL 2: TRANSLATOR */}
      <div 
       className="bg-white p-3 rounded-xl
border border-[#f3dce9]
cursor-grab hover:border-[#ec8fbd]
hover:bg-[#fff7fb] transition-all
flex items-center gap-3 shadow-sm"
        draggable
        onDragStart={(e) => onDragStart(e, 'aiNode', 'Translate this text to Spanish.')}
        
      >
        <Globe size={20} className="text-green-400" />
        <div className="text-[#70445f] font-semibold">Translator</div>
        <GripVertical size={16} className="text-slate-600 ml-auto" />
      </div>

      {/* TOOL 3: EMAIL WRITER */}
      <div 
        className="bg-white p-3 rounded-xl
border border-[#f3dce9]
cursor-grab hover:border-[#ec8fbd]
hover:bg-[#fff7fb] transition-all
flex items-center gap-3 shadow-sm"
        draggable
        onDragStart={(e) => onDragStart(e, 'aiNode', 'Write a professional cold email about this topic.')}
      >
        <Mail size={20} className="text-purple-400" />
        <div className="text-[#70445f] font-semibold">Email Writer</div>
        <GripVertical size={16} className="text-slate-600 ml-auto" />
      </div>

      {/* TOOL 4: PYTHON CODER */}
      <div 
        className="bg-white p-3 rounded-xl
border border-[#f3dce9]
cursor-grab hover:border-[#ec8fbd]
hover:bg-[#fff7fb] transition-all
flex items-center gap-3 shadow-sm"
        draggable
        onDragStart={(e) => onDragStart(e, 'aiNode', 'Fix the bugs in this Python code.')}
      >
        <Terminal size={20} className="text-orange-400" />
        <div className="text-[#70445f] font-semibold">Py Debugger</div>
        <GripVertical size={16} className="text-slate-600 ml-auto" />
      </div>

      <div className="mt-auto p-3 bg-[#fce7f3] border border-[#f5c5df] rounded-xl text-xs text-[#a45d87]">
          ✨ Drag these blocks onto the canvas to build your pipeline.
      </div>
    </div>
  );
}