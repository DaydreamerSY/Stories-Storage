import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { EDGE_STYLES, EDGE_DASH, getDefaultFocusCharacter } from '../../utils/graphLayout';

/**
 * Floating Graph Toolbar & Interactive Relationship Legend:
 * - 5 chart modes: Cluster (Force), Radial (2-Ring), Focus (Ego), Arc Diagram, Matrix
 * - Smart edge labels toggle (Force, Radial, Arc)
 * - Clickable relationship-type filter pills (All, Family, Ally, Enemy, Romantic, Professional)
 */
export default function Legend() {
  const { t } = useTranslation();
  const graphMode = useStore((s) => s.graphMode);
  const setGraphMode = useStore((s) => s.setGraphMode);
  const enterFocusMode = useStore((s) => s.enterFocusMode);
  const selectedNode = useStore((s) => s.selectedNode);
  const storyData = useStore((s) => s.storyData);
  const focusCharacterId = useStore((s) => s.focusCharacterId);
  const relationshipFilter = useStore((s) => s.relationshipFilter);
  const setRelationshipFilter = useStore((s) => s.setRelationshipFilter);
  const showAllLabels = useStore((s) => s.showAllLabels);
  const toggleShowAllLabels = useStore((s) => s.toggleShowAllLabels);

  const items = [
    { type: 'family', label: t('relationship.family') },
    { type: 'ally', label: t('relationship.ally') },
    { type: 'enemy', label: t('relationship.enemy') },
    { type: 'romantic', label: t('relationship.romantic') },
    { type: 'professional', label: t('relationship.professional') },
  ];

  const handleSelectFocus = () => {
    const target =
      selectedNode ||
      storyData?.characters?.find((c) => c.id === focusCharacterId) ||
      getDefaultFocusCharacter(storyData?.characters, storyData?.relationships);
    if (target) {
      enterFocusMode(target);
    } else {
      setGraphMode('focus');
    }
  };

  const toggleRelFilter = (type) => {
    setRelationshipFilter(relationshipFilter === type ? 'all' : type);
  };

  const focusedChar =
    graphMode === 'focus'
      ? storyData?.characters?.find((c) => c.id === focusCharacterId) || selectedNode
      : null;

  const modes = [
    { id: 'force',  icon: '🧲', label: t('graph.cluster') },
    { id: 'radial', icon: '⭕', label: t('graph.radial') },
    { id: 'focus',  icon: '🎯', label: t('graph.focus'), onClick: handleSelectFocus },
    { id: 'arc',    icon: '🌈', label: t('graph.arc') },
    { id: 'matrix', icon: '▦',  label: t('graph.matrix') },
  ];

  const canToggleLabels = graphMode === 'force' || graphMode === 'radial' || graphMode === 'arc';

  return (
    <div className="graph-toolbar">
      {/* Row 1: 5 Chart Mode Switcher + Labels toggle */}
      <div className="graph-mode-bar">
        <div className="graph-mode-seg" role="group" aria-label="Graph layout mode">
          {modes.map((m) => (
            <button
              key={m.id}
              className={`mode-btn ${graphMode === m.id ? 'active' : ''}`}
              onClick={m.onClick || (() => setGraphMode(m.id))}
            >
              {m.icon} {m.label}
            </button>
          ))}
        </div>

        {canToggleLabels && (
          <button
            className={`labels-toggle-btn ${showAllLabels ? 'active' : ''}`}
            onClick={toggleShowAllLabels}
            title={t('graph.labels')}
          >
            🏷 {t('graph.labels')}
          </button>
        )}

        {graphMode === 'focus' && focusedChar && (
          <span className="focus-target-pill" style={{ borderColor: focusedChar.color }}>
            <span className="focus-dot" style={{ backgroundColor: focusedChar.color }} />
            {focusedChar.name}
          </span>
        )}
      </div>

      {/* Row 2: Interactive Relationship Type Filter */}
      <div className="graph-legend" role="group" aria-label="Filter relationships">
        <button
          className={`legend-item-btn ${relationshipFilter === 'all' ? 'active' : ''}`}
          onClick={() => setRelationshipFilter('all')}
        >
          <span>{t('graph.allTypes')}</span>
        </button>

        {items.map((item) => {
          const style = EDGE_STYLES[item.type];
          const dash = EDGE_DASH[item.type];
          const isActive = relationshipFilter === item.type;
          const isDimmed = relationshipFilter !== 'all' && !isActive;

          return (
            <button
              key={item.type}
              className={`legend-item-btn ${isActive ? 'active' : ''} ${isDimmed ? 'dimmed' : ''}`}
              onClick={() => toggleRelFilter(item.type)}
            >
              <svg width="24" height="10" aria-hidden="true">
                <line
                  x1="0"
                  y1="5"
                  x2="24"
                  y2="5"
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  strokeDasharray={dash || 'none'}
                />
              </svg>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
