import { memo, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import useStore from '../../store/useStore';
import { t, getStatusColor } from '../../utils/textHelpers';
import CharacterAvatar from '../Common/CharacterAvatar';

/**
 * Custom React Flow node for characters.
 * - Uses centered invisible handles so radial curved chords & focus spokes
 *   connect seamlessly to the exact perimeter of each card.
 * - Supports Spotlight dimming, active highlighting, and Focus center styling.
 */
const CharacterNode = memo(({ data }) => {
  const {
    character,
    lang,
    degree = 0,
    isFocusCenter = false,
    isHighlighted = false,
    isDimmed = false,
  } = data;

  const setHoveredNode = useStore((s) => s.setHoveredNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const selectedNode = useStore((s) => s.selectedNode);
  const graphMode = useStore((s) => s.graphMode);
  const enterFocusMode = useStore((s) => s.enterFocusMode);

  const isSelected = selectedNode?.id === character.id;

  const handleMouseEnter = useCallback(() => {
    setHoveredNode(character);
  }, [character, setHoveredNode]);

  const handleMouseLeave = useCallback(() => {
    setHoveredNode(null);
  }, [setHoveredNode]);

  const handleClick = useCallback(
    (e) => {
      e.stopPropagation();
      setHoveredNode(null);
      if (graphMode === 'focus') {
        enterFocusMode(character);
      } else if (selectedNode?.id === character.id) {
        setSelectedNode(null);
        setPanelOpen(false);
      } else {
        setSelectedNode(character);
        setPanelOpen(true);
      }
    },
    [
      character,
      graphMode,
      selectedNode?.id,
      enterFocusMode,
      setHoveredNode,
      setSelectedNode,
      setPanelOpen,
    ]
  );

  const handleDoubleClick = useCallback(
    (e) => {
      e.stopPropagation();
      enterFocusMode(character);
    },
    [character, enterFocusMode]
  );

  // Role badge colors
  const roleBadgeColor = {
    protagonist: '#2563EB',
    antagonist: '#DC2626',
    'anti-hero': '#D97706',
    supporting: '#6B7280',
  };

  const statusColor = getStatusColor(character.stats?.status);
  const borderColor = character.color || '#6B7280';

  const cls = [
    'character-node',
    isDimmed ? 'is-dimmed' : '',
    isHighlighted ? 'is-highlighted' : '',
    isFocusCenter ? 'is-focus-center' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      className={cls}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      style={{
        border: `${isFocusCenter ? 4 : 3}px solid ${borderColor}`,
        boxShadow: isFocusCenter
          ? `0 0 0 6px ${borderColor}33, 0 8px 28px rgba(0,0,0,0.32)`
          : isSelected || isHighlighted
          ? `0 0 0 4px ${borderColor}44, 0 6px 20px rgba(0,0,0,0.22)`
          : '0 2px 10px rgba(0,0,0,0.14)',
        transform: isFocusCenter ? 'scale(1.12)' : isSelected ? 'scale(1.06)' : 'scale(1)',
      }}
    >
      {/* Centered invisible handles for clean radial/ego Bezier geometry */}
      <Handle type="target" position={Position.Top} className="node-handle-center" />
      <Handle type="source" position={Position.Bottom} className="node-handle-center" />

      {/* Connection count badge */}
      {degree > 0 && (
        <span className="node-degree-badge" title={`${degree} links`}>
          {degree}
        </span>
      )}

      {/* Avatar circle with portrait / initial fallback */}
      <CharacterAvatar character={character} className="node-avatar" />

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
