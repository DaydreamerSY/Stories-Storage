import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { t, getStatusColor } from '../../utils/textHelpers';

/**
 * Side panel showing full character/event details
 * Opens when clicking a node on the graph
 */
export default function DetailPanel() {
  const { t: tr, i18n } = useTranslation();
  const lang = i18n.language;
  const selectedNode = useStore((s) => s.selectedNode);
  const panelOpen = useStore((s) => s.panelOpen);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const storyData = useStore((s) => s.storyData);

  if (!panelOpen || !selectedNode) return null;

  const character = selectedNode;
  const statusColor = getStatusColor(character.stats?.status);

  // Find relationships involving this character
  const relationships = (storyData?.relationships || []).filter(
    (r) => r.source === character.id || r.target === character.id
  );

  // Find related characters
  const getCharName = (id) =>
    storyData?.characters?.find((c) => c.id === id)?.name || id;

  const handleClose = () => {
    setPanelOpen(false);
    setSelectedNode(null);
  };

  return (
    <div className="detail-panel">
      {/* Close button */}
      <button className="panel-close-btn" onClick={handleClose}>
        ✕
      </button>

      {/* Character header */}
      <div className="panel-header">
        <div
          className="panel-avatar"
          style={{ backgroundColor: character.color || '#6B7280' }}
        >
          <span>{character.name.charAt(0)}</span>
        </div>
        <div className="panel-title-group">
          <h2>{character.name}</h2>
          <div className="panel-badges">
            <span
              className="panel-role-badge"
              style={{
                backgroundColor:
                  character.role === 'protagonist'
                    ? '#2563EB'
                    : character.role === 'antagonist'
                    ? '#DC2626'
                    : '#6B7280',
              }}
            >
              {character.role}
            </span>
            <span
              className="panel-status-badge"
              style={{ color: statusColor, borderColor: statusColor }}
            >
              ● {t(character.stats?.status, lang)}
            </span>
          </div>
        </div>
      </div>

      {/* Biography */}
      <section className="panel-section">
        <h3>{tr('panel.biography')}</h3>
        <p>{t(character.bio, lang)}</p>
      </section>

      {/* Stats */}
      <section className="panel-section">
        <h3>{tr('panel.stats')}</h3>
        <div className="panel-stats-grid">
          {character.stats?.firstAppearance && (
            <div className="panel-stat-item">
              <span className="stat-key">{tr('panel.firstAppearance')}</span>
              <span className="stat-value">
                {t(character.stats.firstAppearance, lang)}
              </span>
            </div>
          )}
          {character.stats?.affiliation && (
            <div className="panel-stat-item">
              <span className="stat-key">{tr('panel.affiliation')}</span>
              <span className="stat-value">
                {t(character.stats.affiliation, lang)}
              </span>
            </div>
          )}
          {character.stats?.status && (
            <div className="panel-stat-item">
              <span className="stat-key">{tr('panel.status')}</span>
              <span className="stat-value" style={{ color: statusColor }}>
                {t(character.stats.status, lang)}
              </span>
            </div>
          )}
          {character.stats?.keyTraits && (
            <div className="panel-stat-item">
              <span className="stat-key">{tr('panel.keyTraits')}</span>
              <span className="stat-value">
                {t(character.stats.keyTraits, lang)}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Relationships */}
      {relationships.length > 0 && (
        <section className="panel-section">
          <h3>{tr('panel.relationships')}</h3>
          <div className="panel-relationships">
            {relationships.map((rel, i) => {
              const otherId =
                rel.source === character.id ? rel.target : rel.source;
              const otherName = getCharName(otherId);
              const relColor = {
                family: '#F59E0B',
                ally: '#22C55E',
                enemy: '#EF4444',
                romantic: '#EC4899',
                professional: '#8B5CF6',
              };
              return (
                <div
                  key={i}
                  className="panel-rel-item"
                  style={{ borderLeftColor: relColor[rel.type] || '#6B7280' }}
                >
                  <div className="rel-type" style={{ color: relColor[rel.type] }}>
                    {tr(`relationship.${rel.type}`, rel.type)}
                  </div>
                  <div className="rel-target">{otherName}</div>
                  <div className="rel-desc">{t(rel.label, lang)}</div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Appearances */}
      {character.appearances?.length > 0 && (
        <section className="panel-section">
          <h3>{tr('panel.appearances')}</h3>
          <div className="panel-appearances">
            {character.appearances.map((a) => (
              <span key={a} className="appearance-tag">
                {a.toUpperCase()}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
