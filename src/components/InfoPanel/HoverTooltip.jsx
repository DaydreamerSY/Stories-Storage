import { useEffect, useState } from 'react';
import { t, getStatusColor } from '../../utils/textHelpers';

/**
 * Floating tooltip that appears when hovering over a character node
 * Shows brief bio, status, and key traits
 * Follows mouse position
 */
export default function HoverTooltip({ character, lang }) {
  const [pos, setPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMove = (e) => {
      setPos({ x: e.clientX + 16, y: e.clientY + 16 });
    };
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  if (!character) return null;

  const statusColor = getStatusColor(character.stats?.status);
  const bio = t(character.bio, lang);
  // Show first 2 sentences of bio
  const shortBio = bio.split('. ').slice(0, 2).join('. ') + '.';

  return (
    <div
      className="hover-tooltip"
      style={{
        left: pos.x,
        top: pos.y,
        borderLeftColor: character.color || '#6B7280',
      }}
    >
      {/* Header */}
      <div className="tooltip-header">
        <div
          className="tooltip-avatar"
          style={{ backgroundColor: character.color || '#6B7280' }}
        >
          {character.name.charAt(0)}
        </div>
        <div className="tooltip-title">
          <h4>{character.name}</h4>
          <span className="tooltip-role">{character.role}</span>
        </div>
        <div
          className="tooltip-status-dot"
          style={{ backgroundColor: statusColor }}
          title={t(character.stats?.status, lang)}
        />
      </div>

      {/* Bio snippet */}
      <p className="tooltip-bio">{shortBio}</p>

      {/* Quick stats */}
      <div className="tooltip-stats">
        {character.stats?.firstAppearance && (
          <div className="tooltip-stat">
            <span className="stat-label">🎮</span>
            <span>{t(character.stats.firstAppearance, lang)}</span>
          </div>
        )}
        {character.stats?.affiliation && (
          <div className="tooltip-stat">
            <span className="stat-label">🏢</span>
            <span>{t(character.stats.affiliation, lang)}</span>
          </div>
        )}
        {character.stats?.keyTraits && (
          <div className="tooltip-stat">
            <span className="stat-label">⚡</span>
            <span>{t(character.stats.keyTraits, lang)}</span>
          </div>
        )}
      </div>

      <div className="tooltip-hint">Click for full details</div>
    </div>
  );
}
