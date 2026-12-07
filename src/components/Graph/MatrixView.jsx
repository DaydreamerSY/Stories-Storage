import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { EDGE_STYLES } from '../../utils/graphLayout';
import { t as tl } from '../../utils/textHelpers';

const TYPE_ICONS = {
  family: '★',
  ally: '●',
  enemy: '✕',
  romantic: '♥',
  professional: '◆',
};

/**
 * Interactive Adjacency Matrix:
 * - Zero line crossings at any character count.
 * - Rows & columns list characters grouped by Heroes → Neutral → Villains.
 * - Colored cells represent relationship types; hovering a cell highlights row/col
 *   and displays a rich relationship card (type, label, description, evolution).
 */
export default function MatrixView() {
  const { i18n, t } = useTranslation();
  const lang = i18n.language;

  const storyData = useStore((s) => s.storyData);
  const eraFilter = useStore((s) => s.eraFilter);
  const groupFilter = useStore((s) => s.groupFilter);
  const relationshipFilter = useStore((s) => s.relationshipFilter);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const panelOpen = useStore((s) => s.panelOpen);
  const setPanelOpen = useStore((s) => s.setPanelOpen);

  const [hoveredCell, setHoveredCell] = useState(null); // { rowChar, colChar, rel, x, y }

  const { orderedChars, relMatrix } = useMemo(() => {
    let chars = storyData?.characters || [];
    if (eraFilter !== 'all') chars = chars.filter((c) => c.era === eraFilter);
    if (groupFilter !== 'all') chars = chars.filter((c) => c.group === groupFilter);

    const groupOrder = { heroes: 0, neutral: 1, villains: 2 };
    const sorted = [...chars].sort(
      (a, b) => (groupOrder[a.group] ?? 1) - (groupOrder[b.group] ?? 1)
    );

    const map = new Map();
    const rels = storyData?.relationships || [];
    rels.forEach((r) => {
      if (relationshipFilter !== 'all' && r.type !== relationshipFilter) return;
      map.set(`${r.source}|${r.target}`, r);
      map.set(`${r.target}|${r.source}`, r);
    });

    return { orderedChars: sorted, relMatrix: map };
  }, [storyData, eraFilter, groupFilter, relationshipFilter]);

  const handleSelectChar = (char) => {
    setSelectedNode(char);
    setPanelOpen(true);
  };

  return (
    <div className={`alt-graph-view matrix-view ${panelOpen ? 'has-panel' : ''}`}>
      <div className="matrix-scroll-wrap">
        <table className="matrix-table">
          <thead>
            <tr>
              <th className="matrix-corner" />
              {orderedChars.map((colChar) => {
                const isColHot = hoveredCell?.colChar?.id === colChar.id;
                return (
                  <th
                    key={colChar.id}
                    className={`matrix-col-header ${isColHot ? 'is-hot' : ''}`}
                    onClick={() => handleSelectChar(colChar)}
                    title={colChar.name}
                  >
                    <div className="matrix-col-label">
                      <span
                        className="matrix-mini-dot"
                        style={{ backgroundColor: colChar.color }}
                      />
                      <span>{colChar.name}</span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {orderedChars.map((rowChar) => {
              const isRowHot = hoveredCell?.rowChar?.id === rowChar.id;
              return (
                <tr key={rowChar.id} className={isRowHot ? 'is-row-hot' : ''}>
                  <th
                    className={`matrix-row-header ${isRowHot ? 'is-hot' : ''}`}
                    onClick={() => handleSelectChar(rowChar)}
                  >
                    <span
                      className="matrix-mini-dot"
                      style={{ backgroundColor: rowChar.color }}
                    />
                    <span className="matrix-row-name">{rowChar.name}</span>
                  </th>

                  {orderedChars.map((colChar) => {
                    const isSelf = rowChar.id === colChar.id;
                    const rel = !isSelf ? relMatrix.get(`${rowChar.id}|${colChar.id}`) : null;
                    const isColHot = hoveredCell?.colChar?.id === colChar.id;
                    const style = rel ? EDGE_STYLES[rel.type] || EDGE_STYLES.professional : null;

                    return (
                      <td
                        key={colChar.id}
                        className={[
                          'matrix-cell',
                          isSelf ? 'is-self' : '',
                          rel ? 'has-rel' : '',
                          isRowHot || isColHot ? 'is-crosshair' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onMouseEnter={(e) => {
                          if (!rel) {
                            setHoveredCell({ rowChar, colChar, rel: null, x: 0, y: 0 });
                            return;
                          }
                          const rect = e.currentTarget.getBoundingClientRect();
                          setHoveredCell({
                            rowChar,
                            colChar,
                            rel,
                            x: Math.min(rect.right + 12, window.innerWidth - 360),
                            y: Math.min(rect.top, window.innerHeight - 220),
                          });
                        }}
                        onMouseLeave={() => setHoveredCell(null)}
                        onClick={() => rel && handleSelectChar(rowChar)}
                      >
                        {rel && (
                          <span
                            className="matrix-rel-badge"
                            style={{ backgroundColor: style.stroke }}
                          >
                            {TYPE_ICONS[rel.type] || '●'}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Rich relationship detail tooltip on cell hover */}
      {hoveredCell?.rel && (
        <div
          className="matrix-tooltip"
          style={{
            left: hoveredCell.x,
            top: Math.max(68, hoveredCell.y),
            borderLeftColor: EDGE_STYLES[hoveredCell.rel.type]?.stroke || '#6B7280',
          }}
        >
          <div className="matrix-tooltip-pair">
            <strong style={{ color: hoveredCell.rowChar.color }}>{hoveredCell.rowChar.name}</strong>
            <span>↔</span>
            <strong style={{ color: hoveredCell.colChar.color }}>{hoveredCell.colChar.name}</strong>
          </div>
          <div
            className="matrix-tooltip-type"
            style={{ color: EDGE_STYLES[hoveredCell.rel.type]?.stroke }}
          >
            {t(`relationship.${hoveredCell.rel.type}`)} — {tl(hoveredCell.rel.label, lang)}
          </div>
          {hoveredCell.rel.description && (
            <p className="matrix-tooltip-desc">{tl(hoveredCell.rel.description, lang)}</p>
          )}
        </div>
      )}
    </div>
  );
}
