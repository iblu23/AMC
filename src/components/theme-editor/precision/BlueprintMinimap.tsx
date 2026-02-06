import { useEffect, useState, useRef } from 'react';
import { useThemeEditorStore } from '@/store/themeEditorStore';
import { Map, ZoomIn, ZoomOut, Crosshair } from 'lucide-react';

interface BlueprintNode {
  id: string;
  label: string;
  type: 'section' | 'component' | 'control';
  position: { x: number; y: number };
  connections: string[];
  isActive?: boolean;
}

export default function BlueprintMinimap() {
  const { showBlueprint, blueprintHighlight, setBlueprintHighlight, hoveredElement, selectedElement } = useThemeEditorStore();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [nodes, setNodes] = useState<BlueprintNode[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  
  // Generate blueprint nodes from current editor state
  useEffect(() => {
    const generateNodes = () => {
      const editorSections = [
        { id: 'palette', label: 'Palette', type: 'section' as const, x: 50, y: 50 },
        { id: 'colors', label: 'Colors', type: 'section' as const, x: 150, y: 50 },
        { id: 'surfaces', label: 'Surfaces', type: 'section' as const, x: 250, y: 50 },
        { id: 'typography', label: 'Typography', type: 'section' as const, x: 350, y: 50 },
        { id: 'effects', label: 'Effects', type: 'section' as const, x: 150, y: 150 },
        { id: 'shadows', label: 'Shadows', type: 'section' as const, x: 250, y: 150 },
        { id: 'glassmorphism', label: 'Glass', type: 'section' as const, x: 350, y: 150 },
      ];
      
      const componentNodes = [
        { id: 'preview', label: 'Preview', type: 'component' as const, x: 200, y: 250 },
        { id: 'controls', label: 'Controls', type: 'component' as const, x: 100, y: 250 },
        { id: 'export', label: 'Export', type: 'component' as const, x: 300, y: 250 },
      ];
      
      const allNodes: BlueprintNode[] = [
        ...editorSections.map(s => ({
          ...s,
          position: { x: s.x, y: s.y },
          connections: s.id === 'palette' ? ['colors', 'effects'] : 
                      s.id === 'colors' ? ['surfaces', 'typography'] :
                      s.id === 'effects' ? ['shadows', 'glassmorphism'] : [],
          isActive: selectedElement === s.id || hoveredElement === s.id
        })),
        ...componentNodes.map(c => ({
          ...c,
          position: { x: c.x, y: c.y },
          connections: c.id === 'controls' ? ['preview'] : 
                      c.id === 'preview' ? ['export'] : [],
          isActive: selectedElement === c.id || hoveredElement === c.id
        }))
      ];
      
      setNodes(allNodes);
    };
    
    generateNodes();
  }, [hoveredElement, selectedElement]);
  
  // Draw blueprint on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !showBlueprint) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Apply transformations
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);
    
    // Draw grid
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.1)';
    ctx.lineWidth = 0.5;
    for (let x = 0; x < canvas.width / zoom; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height / zoom);
      ctx.stroke();
    }
    for (let y = 0; y < canvas.height / zoom; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width / zoom, y);
      ctx.stroke();
    }
    
    // Draw connections
    ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
    ctx.lineWidth = 1;
    nodes.forEach(node => {
      node.connections.forEach(targetId => {
        const target = nodes.find(n => n.id === targetId);
        if (target) {
          ctx.beginPath();
          ctx.moveTo(node.position.x, node.position.y);
          
          // Bezier curve for smooth connections
          const cp1x = node.position.x + (target.position.x - node.position.x) / 3;
          const cp1y = node.position.y;
          const cp2x = node.position.x + (target.position.x - node.position.x) * 2 / 3;
          const cp2y = target.position.y;
          
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, target.position.x, target.position.y);
          ctx.stroke();
        }
      });
    });
    
    // Draw nodes
    nodes.forEach(node => {
      const isHighlighted = node.id === blueprintHighlight || node.isActive;
      
      // Node glow effect
      if (isHighlighted) {
        ctx.shadowColor = node.type === 'section' ? 'rgba(59, 130, 246, 0.8)' : 'rgba(168, 85, 247, 0.8)';
        ctx.shadowBlur = 15;
      }
      
      // Node shape
      ctx.fillStyle = isHighlighted 
        ? (node.type === 'section' ? 'rgba(59, 130, 246, 0.3)' : 
           node.type === 'component' ? 'rgba(168, 85, 247, 0.3)' : 
           'rgba(236, 72, 153, 0.3)')
        : 'rgba(31, 41, 55, 0.8)';
      
      if (node.type === 'section') {
        ctx.fillRect(node.position.x - 25, node.position.y - 15, 50, 30);
        ctx.strokeStyle = isHighlighted ? 'rgba(59, 130, 246, 0.8)' : 'rgba(107, 114, 128, 0.5)';
        ctx.strokeRect(node.position.x - 25, node.position.y - 15, 50, 30);
      } else if (node.type === 'component') {
        ctx.beginPath();
        ctx.arc(node.position.x, node.position.y, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isHighlighted ? 'rgba(168, 85, 247, 0.8)' : 'rgba(107, 114, 128, 0.5)';
        ctx.stroke();
      } else {
        // Diamond for controls
        ctx.beginPath();
        ctx.moveTo(node.position.x, node.position.y - 20);
        ctx.lineTo(node.position.x + 20, node.position.y);
        ctx.lineTo(node.position.x, node.position.y + 20);
        ctx.lineTo(node.position.x - 20, node.position.y);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = isHighlighted ? 'rgba(236, 72, 153, 0.8)' : 'rgba(107, 114, 128, 0.5)';
        ctx.stroke();
      }
      
      ctx.shadowBlur = 0;
      
      // Node label
      ctx.font = '10px Inter, system-ui, sans-serif';
      ctx.fillStyle = isHighlighted ? 'rgba(255, 255, 255, 0.9)' : 'rgba(209, 213, 219, 0.8)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.label, node.position.x, node.position.y);
    });
    
    ctx.restore();
  }, [nodes, zoom, pan, showBlueprint, blueprintHighlight]);
  
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
  };
  
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDragging) {
      setPan({
        x: dragStartRef.current.panX + (e.clientX - dragStartRef.current.x),
        y: dragStartRef.current.panY + (e.clientY - dragStartRef.current.y)
      });
    } else {
      // Check if hovering over a node
      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;
      
      const hoveredNode = nodes.find(node => {
        const dx = Math.abs(x - node.position.x);
        const dy = Math.abs(y - node.position.y);
        return dx < 30 && dy < 20;
      });
      
      setBlueprintHighlight(hoveredNode?.id || null);
      canvas.style.cursor = hoveredNode ? 'pointer' : isDragging ? 'grabbing' : 'grab';
    }
  };
  
  const handleMouseUp = () => {
    setIsDragging(false);
  };
  
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => Math.max(0.5, Math.min(2, prev * delta)));
  };
  
  if (!showBlueprint) return null;
  
  return (
    <div className="fixed bottom-4 right-4 z-[1000] bg-gray-900/95 backdrop-blur-lg border border-blue-500/30 rounded-lg shadow-2xl shadow-blue-500/10 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-blue-600/10 to-purple-600/10 border-b border-gray-700/50">
        <div className="flex items-center gap-2">
          <Map className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-bold text-gray-200">BLUEPRINT</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setZoom(prev => Math.min(2, prev * 1.2))}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5 text-gray-400" />
          </button>
          <button
            onClick={() => setZoom(prev => Math.max(0.5, prev * 0.8))}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5 text-gray-400" />
          </button>
          <button
            onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }}
            className="p-1 hover:bg-white/10 rounded transition-colors"
            title="Reset View"
          >
            <Crosshair className="w-3.5 h-3.5 text-gray-400" />
          </button>
        </div>
      </div>
      
      {/* Canvas */}
      <canvas
        ref={canvasRef}
        width={400}
        height={300}
        className="cursor-grab"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
      
      {/* Legend */}
      <div className="px-3 py-2 bg-gray-800/50 border-t border-gray-700/50">
        <div className="flex items-center justify-between text-[9px] text-gray-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-blue-500/30 rounded-sm" />
              Section
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-purple-500/30 rounded-full" />
              Component
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 bg-pink-500/30 rotate-45 transform" />
              Control
            </span>
          </div>
          <span className="font-mono">Zoom: {(zoom * 100).toFixed(0)}%</span>
        </div>
      </div>
    </div>
  );
}
