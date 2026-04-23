import { useCallback, useMemo, useEffect } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import CharacterNode from './CharacterNode';
import HoverTooltip from '../InfoPanel/HoverTooltip';
import { buildGraph } from '../../utils/graphLayout';

/**
 * Main graph canvas component
 * Renders React Flow with character nodes and relationship edges
 */
const nodeTypes = { characterNode: CharacterNode };

export default function GraphCanvas() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const storyData = useStore((s) => s.storyData);
  const eraFilter = useStore((s) => s.eraFilter);
  const groupFilter = useStore((s) => s.groupFilter);
  const hoveredNode = useStore((s) => s.hoveredNode);

  // Build graph from data + filters
  const { nodes: initialNodes, edges: initialEdges } = useMemo(
    () => buildGraph(storyData, lang, eraFilter, groupFilter),
    [storyData, lang, eraFilter, groupFilter]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Update nodes/edges when data changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(
      initialEdges.map((e) => ({
        ...e,
        markerEnd: { type: MarkerType.ArrowClosed, width: 15, height: 15 },
      }))
    );
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const onNodeDragStop = useCallback(() => {
    // Nodes are draggable by default — positions persist in state
  }, []);

  return (
    <div className="graph-canvas-wrapper">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={onNodeDragStop}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.3}
        maxZoom={2}
        attributionPosition="bottom-left"
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#e2e8f0" gap={20} />
        <Controls showInteractive={false} />
        <MiniMap
          nodeColor={(node) => node.data?.character?.color || '#6B7280'}
          maskColor="rgba(0,0,0,0.08)"
          style={{ borderRadius: 8 }}
        />
      </ReactFlow>

      {/* Hover tooltip overlay */}
      {hoveredNode && <HoverTooltip character={hoveredNode} lang={lang} />}
    </div>
  );
}
