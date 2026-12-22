import React, { memo } from 'react';
import { Handle, Position } from 'reactflow';
import { Sparkles, Trash2 } from 'lucide-react';

interface PromptNodeData {
  prompt?: string;
  onChange?: (value: string) => void;
  onDelete?: (id: string) => void;
}

interface PromptNodeProps {
  id: string;
  data: PromptNodeData;
  isConnectable: boolean;
}

function PromptNode({ id, data, isConnectable }: PromptNodeProps) {
  return (
    <div className="prompt-node">
      <div className="prompt-node-header">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-indigo-500" />
          <span className="text-[10px] font-bold tracking-widest text-slate-500 uppercase">AI Agent</span>
        </div>
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            data.onDelete?.(id);
          }}
          className="nodrag rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
          title="Delete node"
          aria-label="Delete node"
        >
          <Trash2 size={14} />
        </button>
      </div>
      <div className="prompt-node-body">
        <textarea
          className="nodrag"
          placeholder="Describe what this agent should do..."
          value={data.prompt ?? ''}
          onChange={(event) => data.onChange?.(event.target.value)}
        />
      </div>
      <Handle type="target" position={Position.Top} isConnectable={isConnectable} />
      <Handle type="source" position={Position.Bottom} isConnectable={isConnectable} />
    </div>
  );
}

export default memo(PromptNode);