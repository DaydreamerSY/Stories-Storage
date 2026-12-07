import { memo, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import useStore from '../../store/useStore';
import { t, getStatusColor } from '../../utils/textHelpers';

/**
 * Custom React Flow node for characters
 * Shows avatar circle with name, role badge, and status indicator
 * Handles hover → tooltip and click → detail panel
 */
const CharacterNode = memo(({ data }) => {
  const { character, lang } = data;
  const setHoveredNode = useStore((s) => s.setHoveredNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const selectedNode = useStore((s) => s.selectedNode);

  const isSelected = selectedNode?.id === character.id;

  const handleMouseEnter = useCallback(() => {
    setHoveredNode(character);
  }, [character, setHoveredNode]);

  const handleMouseLeave = useCallback(() => {
    setHoveredNode(null);
  }, [setHoveredNode]);

  const handleClick = useCallback(() => {
    setHoveredNode(null);
    setSelectedNode(character);
    setPanelOpen(true);
  }, [character, setHoveredNode, setSelectedNode, setPanelOpen]);

  // Role badge colors
  const roleBadgeColor = {
    protagonist: '#2563EB',
    antagonist: '#DC2626',
    'anti-hero': '#D97706',
    supporting: '#6B7280',
  };

  const statusColor = getStatusColor(character.stats?.status);
  const borderColor = character.color || '#6B7280';

  return (
    <div
      className="character-node"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      style={{
        border: `3px solid ${borderColor}`,
        boxShadow: isSelected
          ? `0 0 0 3px ${borderColor}44, 0 4px 20px rgba(0,0,0,0.15)`
          : '0 2px 8px rgba(0,0,0,0.1)',
        transform: isSelected ? 'scale(1.08)' : 'scale(1)',
      }}
    >
      {/* Connection handles */}
      <Handle type="target" position={Position.Top} className="node-handle" />
      <Handle type="source" position={Position.Bottom} className="node-handle" />
      <Handle type="target" position={Position.Left} className="node-handle" />
      <Handle type="source" position={Position.Right} className="node-handle" />

      {/* Avatar circle with initial */}
      <div
        className="node-avatar"
        style={{ backgroundColor: borderColor }}
      >
        <span>{character.name.charAt(0)}</span>
      </div>

      {/* Name */}
      <div className="node-name">{character.name}</div>

      {/* Role badge */}
      <div
        className="node-role-badge"
        style={{ backgroundColor: roleBadgeColor[character.role] || '#6B7280' }}
      >
        {character.role}
      </div>

      {/* Status dot */}
      <div
        className="node-status-dot"
        style={{ backgroundColor: statusColor }}
        title={t(character.stats?.status, lang)}
      />
    </div>
  );
});

CharacterNode.displayName = 'CharacterNode';
export default CharacterNode;
