"use client";
import React, { useState, useCallback, useEffect, useRef } from 'react';
import ReactFlow, { 
  Background, 
  Controls, 
  addEdge, 
  applyEdgeChanges, 
  applyNodeChanges, 
  Connection, 
  Edge, 
  NodeChange, 
  EdgeChange,
  Node,
  MiniMap,
  BackgroundVariant,
  ReactFlowProvider
} from 'reactflow';
import 'reactflow/dist/style.css';

import PromptNode from './nodes/promptnode';
import OutputNode from './nodes/outputnode';
import ControlPanel from './components/ControlPanel';
import Sidebar from './components/sidebar'; 

const nodeTypes = { aiNode: PromptNode, output: OutputNode };

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: '✨ Source Data' },
    position: { x: 420, y: 40 },
    style: {
      background: '#ffffff',
      color: '#24324a',
      border: '1px solid #dbe3ef',
      borderRadius: '16px',
      padding: '12px 24px',
      width: 'auto',
      fontSize: '13px',
      fontWeight: '700',
      boxShadow: '0 8px 24px rgba(31, 48, 78, 0.08)',
    },
  },
  {
    id: '3',
    type: 'output',
    data: { label: '' },
    position: { x: 420, y: 560 },
    style: { background: 'transparent', border: 'none', padding: 0, width: 560, boxShadow: 'none' },
  },
];

const initialEdges: Edge[] = [];

export default function Home() {
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3002";
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [pendingEdgeId, setPendingEdgeId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [userContext, setUserContext] = useState("SpaceX plans to launch 50 rockets this year.");
  const [reactFlowInstance, setReactFlowInstance] = useState<any>(null);
  
  const onNodesChange = useCallback((changes: NodeChange[]) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes: EdgeChange[]) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);
  const onConnect = useCallback((params: Connection) => setEdges((eds) => addEdge(params, eds)), []);
  const onEdgeClick = useCallback((_event: React.MouseEvent, edge: Edge) => {
    // First click selects/highlights the edge; clicking that same edge again deletes it.
    if (pendingEdgeId === edge.id) {
      setEdges((current) => current.filter((item) => item.id !== edge.id));
      setPendingEdgeId(null);
      return;
    }
    setPendingEdgeId(edge.id);
  }, [pendingEdgeId]);

  const onPromptChange = useCallback((nodeId: string, newPrompt: string) => {
    setNodes((nds) => nds.map((node) => node.id === nodeId ? { ...node, data: { ...node.data, prompt: newPrompt } } : node));
  }, []);

  // Inside your Home component
const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0];
  if (!file) return;

  const formData = new FormData();
  formData.append('file', file);

  setLoading(true);
  try {
    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      body: formData, // Send the actual file to the backend
    });
    const data = await response.json();
    if (data.success) {
      setUserContext(data.text); // Put the extracted text into the system
    }
  } catch (error) {
    console.error("Upload failed", error);
  } finally {
    setLoading(false);
  }
};

  const onDeleteNode = useCallback((idToDelete: string) => {
    setNodes((nds) => nds.filter((node) => node.id !== idToDelete));
    setEdges((eds) => eds.filter((edge) => edge.source !== idToDelete && edge.target !== idToDelete));
  }, []);

  useEffect(() => {
    setNodes((nds) => nds.map((node) => {
      if (node.type === 'aiNode') 
        return { ...node, data: { ...node.data, onChange: (val: string) => onPromptChange(node.id, val), onDelete: (id: string) => onDeleteNode(id) } };
      return node;
    }));
  }, [onPromptChange, onDeleteNode]);

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const type = event.dataTransfer.getData('application/reactflow/type');
      const prompt = event.dataTransfer.getData('application/reactflow/prompt');
      if (typeof type === 'undefined' || !type || !reactFlowInstance) return;
      const position = reactFlowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY });
      const newNodeId = `node_${Date.now()}`;
      const newNode: Node = {
        id: newNodeId,
        type,
        position,
        data: { 
            prompt: prompt, 
            onChange: (val: string) => onPromptChange(newNodeId, val),
            onDelete: (id: string) => onDeleteNode(id)
        },
      };
      setNodes((nds) => nds.concat(newNode));
    },
    [reactFlowInstance, nodes, onPromptChange, onDeleteNode]
  );

  
  const addNode = () => {
    const newId = `node_${Date.now()}`;
    const newNode: Node = {
      id: newId,
      type: 'aiNode',
      data: { 
          prompt: 'New Step...', 
          onChange: (val: string) => onPromptChange(newId, val),
          onDelete: (id: string) => onDeleteNode(id)
      },
      position: { x: 250, y: (nodes.length) * 150 }, 
    };
    setNodes((nds) => [...nds, newNode]);
  };

  const runAgent = async () => {
    setNodes((nds) => nds.map((node) => node.type === 'output' ? { ...node, data: { ...node.data, label: '' } } : node));
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/run-dynamic-agent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges, initialInput: userContext }),
      });
      const data = await response.json();
      if (data.success) {
        setNodes((nds) => nds.map((node) => node.type === 'output' ? { ...node, data: { ...node.data, label: data.finalOutput } } : node));
      }
    } catch (error) {
      alert("Backend Error. Is server running?");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen w-full bg-[#fff7fb] flex overflow-hidden relative text-[#70445f]">
      
      {/* TOGGLE BUTTON */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-[100] p-2 bg-white border border-slate-200 text-slate-600 rounded-full hover:bg-slate-50 transition-all shadow-lg"
      >
        {isSidebarOpen ? "⇠" : "⇢"} 
      </button>

      {/* SLIDING SIDEBAR */}
      <div className={`transition-all duration-300 ease-in-out h-full border-r border-[#f3dce9] bg-[#fff0f7] z-50 ${isSidebarOpen ? 'w-64' : 'w-0'} overflow-hidden`}>
        <div className="w-64">
          <Sidebar />
        </div>
      </div>

      {/* CANVAS AREA */}
      <div className="flex-1 h-full relative overflow-hidden" ref={reactFlowWrapper}>
        
        {/* Ambient AI Glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-300/20 rounded-full blur-[150px] pointer-events-none" />

        {/* Floating Control Panel */}
        <ControlPanel 
          userContext={userContext} 
          setUserContext={setUserContext} 
          runAgent={runAgent} 
          loading={loading}
          addNode={addNode} 
          onFileUpload={handleFileUpload}
        />
        
        <ReactFlowProvider>
          <ReactFlow 
            nodes={nodes} 
            edges={edges} 
            nodeTypes={nodeTypes} 
            onNodesChange={onNodesChange} 
            onEdgesChange={onEdgesChange} 
            onConnect={onConnect} 
            onEdgeClick={onEdgeClick} 
            onPaneClick={() => setPendingEdgeId(null)}
            deleteKeyCode={['Backspace', 'Delete']} 
            onInit={setReactFlowInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            fitView
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} color="#e8b8d2" gap={24} size={1.2}/>
            <Controls className="bg-white border border-slate-200 fill-slate-600 rounded-xl shadow-lg" />
            <MiniMap 
              className="bg-white border border-slate-200 rounded-xl shadow-lg" 
              nodeColor={(node) => {
                if (node.type === 'input') return '#22c55e';
                if (node.type === 'output') return '#a855f7';
                return '#6366f1';
              }} 
              maskColor="rgba(226, 232, 240, 0.65)" 
            />
          </ReactFlow>
        </ReactFlowProvider>
      </div>
    </div>
  );
}