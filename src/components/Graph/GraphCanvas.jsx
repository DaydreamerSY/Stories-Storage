import { useCallback, useMemo, useEffect, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  MarkerType,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import CharacterNode from './CharacterNode';
import CurvedEdge from './CurvedEdge';
import HoverTooltip from '../InfoPanel/HoverTooltip';
import { buildGraph } from '../../utils/graphLayout';

const nodeTypes = { characterNode: CharacterNode };
const edgeTypes = { curvedEdge: CurvedEdge };

/**
 * Main graph canvas component.
 * Renders React Flow with Radial Grouped Overview & Ego-Centric Focus View,
 * Spotlight 1-hop highlighting, edge hover inspection, and smooth auto-fitView.
 */
export default function GraphCanvas() {
  const { i18n } = useTranslation();
  const lang = i18n.language;
  const { fitView } = useReactFlow();

  const storyData = useStore((s) => s.storyData);
  const eraFilter = useStore((s) => s.eraFilter);
  const groupFilter = useStore((s) => s.groupFilter);
  const relationshipFilter = useStore((s) => s.relationshipFilter);
  const graphMode = useStore((s) => s.graphMode);
  const focusCharacterId = useStore((s) => s.focusCharacterId);
  const showAllLabels = useStore((s) => s.showAllLabels);
  const hoveredNode = useStore((s) => s.hoveredNode);
  const selectedNode = useStore((s) => s.selectedNode);
  const panelOpen = useStore((s) => s.panelOpen);
  const hoveredEdgeId = useStore((s) => s.hoveredEdgeId);
  const setHoveredEdgeId = useStore((s) => s.setHoveredEdgeId);
  const setHoveredNode = useStore((s) => s.setHoveredNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const setPanelOpen = useStore((s) => s.setPanelOpen);

  const { nodes: computedNodes, edges: computedEdges, resolvedFocusId } = useMemo(
    () =>
      buildGraph(storyData, {
        lang,
        eraFilter,
        groupFilter,
        relationshipFilter,
        graphMode,
        focusCharacterId,
        selectedNodeId: selectedNode?.id || null,
        hoveredNodeId: hoveredNode?.id || null,
        hoveredEdgeId,
        showAllLabels,
      }),
    [
      storyData,
      lang,
      eraFilter,
      groupFilter,
      relationshipFilter,
      graphMode,
      focusCharacterId,
      selectedNode?.id,
      hoveredNode?.id,
      hoveredEdgeId,
      showAllLabels,
    ]
  );

  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const layoutKey = `${storyData?.id || ''}|${graphMode}|${resolvedFocusId || ''}|${eraFilter}|${groupFilter}`;
  const prevLayoutKeyRef = useRef('');

  // Sync nodes & edges; preserve user-dragged positions while layout key is unchanged
  useEffect(() => {
    const layoutChanged = prevLayoutKeyRef.current !== layoutKey;
    prevLayoutKeyRef.current = layoutKey;

    if (layoutChanged) {
      setNodes(computedNodes);
    } else {
      setNodes((prev) => {
        const posMap = new Map(prev.map((n) => [n.id, n.position]));
        return computedNodes.map((n) => ({
          ...n,
          position: posMap.get(n.id) || n.position,
        }));
      });
    }

    setEdges(
      computedEdges.map((e) => ({
        ...e,
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 14,
          height: 14,
          color: e.style?.stroke,
        },
      }))
    );
  }, [computedNodes, computedEdges, layoutKey, setNodes, setEdges]);

  // Smoothly refit camera after nodes measure on layout change, story switch, or panel toggle
  useEffect(() => {
    if (computedNodes.length === 0) return;
    const timer = window.setTimeout(() => {
      fitView({ padding: 0.22, duration: 350 });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [layoutKey, panelOpen, computedNodes.length, fitView]);

  const clearSelection = useCallback(() => {
    setSelectedNode(null);
    setPanelOpen(false);
    setHoveredNode(null);
    setHoveredEdgeId(null);
  }, [setSelectedNode, setPanelOpen, setHoveredNode, setHoveredEdgeId]);

  // Allow pressing Escape to unselect character & exit Spotlight
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && graphMode !== 'focus') {
        clearSelection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [graphMode, clearSelection]);

  const onPaneClick = useCallback(() => {
    if (graphMode !== 'focus') {
      clearSelection();
    }
  }, [graphMode, clearSelection]);

  const onEdgeClick = useCallback(() => {
    if (graphMode !== 'focus' && selectedNode) {
      clearSelection();
    }
  }, [graphMode, selectedNode, clearSelection]);

  const onEdgeMouseEnter = useCallback(
    (_, edge) => {
      setHoveredEdgeId(edge.id);
    },
    [setHoveredEdgeId]
  );

  const onEdgeMouseLeave = useCallback(() => {
    setHoveredEdgeId(null);
  }, [setHoveredEdgeId]);

  const showTooltip = hoveredNode && !(panelOpen && selectedNode?.id === hoveredNode.id);

  return (
    <div className={`graph-canvas-wrapper ${panelOpen ? 'has-panel' : ''}`}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onPaneClick={onPaneClick}
        onEdgeClick={onEdgeClick}
        onEdgeMouseEnter={onEdgeMouseEnter}
        onEdgeMouseLeave={onEdgeMouseLeave}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.22 }}
        minZoom={0.15}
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
      {showTooltip && <HoverTooltip character={hoveredNode} lang={lang} />}
    </div>
  );
}
