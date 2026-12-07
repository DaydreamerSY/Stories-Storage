import { useMemo, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { buildEntityMap, buildEntityPattern } from '../../utils/entityIndex';
import CharacterAvatar from '../Common/CharacterAvatar';

/**
 * RichText — parses a plain text string and highlights named entities inline.
 * Hover over a highlighted entity to see an info tooltip (rendered via portal).
 *
 * Props:
 *   text       (string)   — the raw text to render
 *   lang       (string)   — 'en' | 'vi'
 *   storyData  (object)   — full storyData from store (for dynamic characters)
 */
export default function RichText({ text, lang = 'en', storyData }) {
  const [tooltip, setTooltip] = useState(null); // { entity, x, y } | null

  // Build entity map + regex pattern (memoized — rebuilds only if storyData changes)
  const { entityMap, pattern } = useMemo(() => {
    if (!storyData) return { entityMap: new Map(), pattern: null };
    const em = buildEntityMap(storyData);
    const { pattern } = buildEntityPattern(em);
    return { entityMap: em, pattern };
  }, [storyData]);

  // Split text into tokens: plain strings and entity matches
  const tokens = useMemo(() => {
    if (!text) return [];
    if (!pattern) return [{ type: 'text', value: text }];

    const parts = [];
    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
      // Capture plain text before this match
      if (match.index > lastIndex) {
        parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }

      const matchedName = match[1];
      const entity = entityMap.get(matchedName);

      if (entity) {
        parts.push({ type: 'entity', value: matchedName, entity });
      } else {
        // Matched by regex but not in map — treat as plain text
        parts.push({ type: 'text', value: matchedName });
      }

      lastIndex = match.index + match[0].length;
    }

    // Remaining plain text after last match
    if (lastIndex < text.length) {
      parts.push({ type: 'text', value: text.slice(lastIndex) });
    }

    return parts;
  }, [text, entityMap, pattern]);

  // Show tooltip positioned below (or above if near bottom edge) the hovered span
  const handleMouseEnter = useCallback((e, entity) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 320;
    const estHeight = 220;
    const placeAbove = rect.bottom + estHeight > window.innerHeight && rect.top > estHeight;
    setTooltip({
      entity,
      x: Math.max(12, Math.min(rect.left, window.innerWidth - tooltipWidth - 16)),
      y: placeAbove ? Math.max(12, rect.top - 8) : rect.bottom + 8,
      placeAbove,
    });
  }, []);

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  if (!text) return null;

  return (
    <>
      {tokens.map((token, i) => {
        if (token.type === 'text') {
          return <span key={i}>{token.value}</span>;
        }

        const { entity } = token;
        return (
          <span
            key={i}
            className={`entity-highlight entity-${entity.type}`}
            style={entity.color ? { '--entity-color': entity.color } : undefined}
            onMouseEnter={(e) => handleMouseEnter(e, entity)}
            onMouseLeave={handleMouseLeave}
          >
            {token.value}
          </span>
        );
      })}

      {/* Tooltip rendered via portal to escape any overflow/z-index constraints */}
      {tooltip &&
        createPortal(
          <div
            className="entity-tooltip"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: tooltip.placeAbove ? 'translateY(-100%)' : undefined,
            }}
            // Keep tooltip alive while mouse moves over it
            onMouseEnter={() => setTooltip((t) => t)}
          >
            <div className="entity-tooltip-header">
              {tooltip.entity.character ? (
                <CharacterAvatar
                  character={tooltip.entity.character}
                  className="entity-tooltip-avatar"
                />
              ) : (
                <span className="entity-tooltip-icon">{tooltip.entity.icon}</span>
              )}
              <div className="entity-tooltip-title-group">
                <strong className="entity-tooltip-name">{tooltip.entity.name}</strong>
                <span className="entity-tooltip-label">
                  {tooltip.entity.label?.[lang] || tooltip.entity.label?.en}
                </span>
              </div>
            </div>
            <p className="entity-tooltip-desc">
              {/* desc can be a string or a { en, vi } object */}
              {typeof tooltip.entity.desc === 'string'
                ? tooltip.entity.desc
                : tooltip.entity.desc?.[lang] || tooltip.entity.desc?.en}
            </p>
          </div>,
          document.body
        )}
    </>
  );
}
