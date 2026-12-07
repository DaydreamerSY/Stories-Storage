import { useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import CharacterAvatar from './CharacterAvatar';
import { t as tl } from '../../utils/textHelpers';

/**
 * Character tag pill with mini circular avatar + hover info popup (for Timeline & Story).
 */
export default function CharacterTag({ character, lang = 'en', className = '' }) {
  const [tooltip, setTooltip] = useState(null);

  const handleMouseEnter = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 320;
    const estHeight = 220;
    const placeAbove = rect.bottom + estHeight > window.innerHeight && rect.top > estHeight;
    setTooltip({
      x: Math.max(12, Math.min(rect.left, window.innerWidth - tooltipWidth - 16)),
      y: placeAbove ? Math.max(12, rect.top - 8) : rect.bottom + 8,
      placeAbove,
    });
  }, []);

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  if (!character) return null;

  return (
    <>
      <span
        className={`char-tag-pill ${className}`}
        style={{
          '--tag-color': character.color,
          borderColor: character.color,
          color: character.color,
        }}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <CharacterAvatar character={character} className="char-tag-avatar" />
        <span>{character.name}</span>
      </span>

      {tooltip &&
        createPortal(
          <div
            className="entity-tooltip"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: tooltip.placeAbove ? 'translateY(-100%)' : undefined,
            }}
          >
            <div className="entity-tooltip-header">
              <CharacterAvatar character={character} className="entity-tooltip-avatar" />
              <div className="entity-tooltip-title-group">
                <strong className="entity-tooltip-name">{character.name}</strong>
                <span className="entity-tooltip-label">{character.role}</span>
              </div>
            </div>
            <p className="entity-tooltip-desc">{tl(character.bio, lang)}</p>
          </div>,
          document.body
        )}
    </>
  );
}
