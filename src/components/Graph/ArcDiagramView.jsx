import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useStore from '../../store/useStore';
import { EDGE_STYLES, EDGE_DASH } from '../../utils/graphLayout';
import { t as tl } from '../../utils/textHelpers';

const POSITIVE_TYPES = new Set(['family', 'ally', 'romantic']);

/**
 * Interactive Arc Diagram:
 * - Characters arranged on a single horizontal axis grouped by Heroes → Neutral → Villains.
 * - Positive bonds (Family, Ally, Romantic) arc cleanly ABOVE the axis;
 *   Adversarial / Professional bonds (Enemy, Professional) arc cleanly BELOW.
 * - Hovering or selecting a character spotlights its connected arcs and shows relationship labels.
 */
export default function ArcDiagramView() {
  const { i18n, t } = useTranslation();
  const lang = i18n.language;

  const storyData = useStore((s) => s.storyData);
  const eraFilter = useStore((s) => s.eraFilter);
  const groupFilter = useStore((s) => s.groupFilter);
  const relationshipFilter = useStore((s) => s.relationshipFilter);
  const selectedNode = useStore((s) => s.selectedNode);
  const setSelectedNode = useStore((s) => s.setSelectedNode);
  const panelOpen = useStore((s) => s.panelOpen);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const showAllLabels = useStore((s) => s.showAllLabels);

  const [hoveredId, setHoveredId] = useState(null);
  const [hoveredArc, setHoveredArc] = useState(null);

  const { orderedChars, rels, indexMap } = useMemo(() => {
    let chars = storyData?.characters || [];
    if (eraFilter !== 'all') chars = chars.filter((c) => c.era === eraFilter);
    if (groupFilter !== 'all') chars = chars.filter((c) => c.group === groupFilter);

    const groupOrder = { heroes: 0, neutral: 1, villains: 2 };
    const sorted = [...chars].sort(
      (a, b) => (groupOrder[a.group] ?? 1) - (groupOrder[b.group] ?? 1)
    );

    const idSet = new Set(sorted.map((c) => c.id));
    let filteredRels = (storyData?.relationships || []).filter(
      (r) => idSet.has(r.source) && idSet.has(r.target)
    );
    if (relationshipFilter !== 'all') {
      filteredRels = filteredRels.filter((r) => r.type === relationshipFilter);
    }

    const idxMap = new Map(sorted.map((c, idx) => [c.id, idx]));
    return { orderedChars: sorted, rels: filteredRels, indexMap: idxMap };
  }, [storyData, eraFilter, groupFilter, relationshipFilter]);

  const activeId = hoveredId || selectedNode?.id || null;

  const connectedSet = useMemo(() => {
    if (!activeId) return null;
    const set = new Set([activeId]);
    rels.forEach((r) => {
      if (r.source === activeId || r.target === activeId) {
        set.add(r.source);
        set.add(r.target);
      }
    });
    return set;
  }, [activeId, rels]);

  const colSpacing = orderedChars.length > 20 ? 64 : orderedChars.length > 12 ? 78 : 96;
  const padX = 72;
  const svgWidth = Math.max(760, padX * 2 + Math.max(orderedChars.length - 1, 1) * colSpacing);
  const maxSpan = Math.max(
    1,
    ...rels.map((r) => Math.abs((indexMap.get(r.target) ?? 0) - (indexMap.get(r.source) ?? 0)))
  );
  const maxArcH = Math.min(240, Math.max(110, maxSpan * colSpacing * 0.24));
  const baselineY = maxArcH + 72;
  const svgHeight = baselineY + maxArcH + 92;

  const xOf = (idx) => padX + idx * colSpacing;

  const handleSelectChar = (char) => {
    if (selectedNode?.id === char.id) {
      setSelectedNode(null);
      setPanelOpen(false);
    } else {
      setSelectedNode(char);
      setPanelOpen(true);
    }
  };

  // Compute group bracket ranges for top faction indicators
  const groupBrackets = useMemo(() => {
    const brackets = [];
    let current = null;
    orderedChars.forEach((c, i) => {
      const g = c.group || 'neutral';
      if (!current || current.group !== g) {
        current = { group: g, start: i, end: i };
        brackets.push(current);
      } else {
        current.end = i;
      }
    });
    return brackets;
  }, [orderedChars]);

  const groupColors = { heroes: '#3B82F6', neutral: '#A855F7', villains: '#EF4444' };
  const groupNames = {
    heroes: t('filters.heroes'),
    neutral: t('filters.neutral'),
    villains: t('filters.villains'),
  };

  return (
    <div
      className={`alt-graph-view arc-diagram-view ${panelOpen ? 'has-panel' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setSelectedNode(null);
          setPanelOpen(false);
        }
      }}
    >
      <div className="arc-axis-hints">
        <span className="arc-hint arc-hint--pos">▲ {t('relationship.ally')} / {t('relationship.family')} / {t('relationship.romantic')}</span>
        <span className="arc-hint arc-hint--neg">▼ {t('relationship.enemy')} / {t('relationship.professional')}</span>
      </div>

      <div className="arc-scroll-wrap">
        <svg width={svgWidth} height={svgHeight} className="arc-svg">
          {/* Baseline */}
          <line
            x1={padX - 24}
            y1={baselineY}
            x2={svgWidth - padX + 24}
            y2={baselineY}
            className="arc-baseline"
          />

          {/* Group span bars */}
          {groupBrackets.map((b) => {
            const x1 = xOf(b.start) - 18;
            const x2 = xOf(b.end) + 18;
            const color = groupColors[b.group] || '#64748B';
            return (
              <g key={`${b.group}-${b.start}`}>
                <line x1={x1} y1={baselineY + 26} x2={x2} y2={baselineY + 26} stroke={color} strokeWidth={3} opacity={0.55} />
                <text x={(x1 + x2) / 2} y={baselineY + 42} textAnchor="middle" fill={color} className="arc-group-label">
                  {groupNames[b.group]}
                </text>
              </g>
            );
          })}

          {/* Relationship arcs */}
          {rels.map((r, i) => {
            const i1 = indexMap.get(r.source);
            const i2 = indexMap.get(r.target);
            if (i1 === undefined || i2 === undefined) return null;

            const x1 = xOf(Math.min(i1, i2));
            const x2 = xOf(Math.max(i1, i2));
            const spanPx = x2 - x1;
            const isAbove = POSITIVE_TYPES.has(r.type);
            const arcHeight = Math.min(maxArcH, Math.max(36, spanPx * 0.36));
            const midX = (x1 + x2) / 2;
            const ctrlY = isAbove ? baselineY - arcHeight * 1.45 : baselineY + arcHeight * 1.45;
            const apexY = isAbove ? baselineY - arcHeight * 0.725 : baselineY + arcHeight * 0.725;

            const style = EDGE_STYLES[r.type] || EDGE_STYLES.professional;
            const dash = EDGE_DASH[r.type] || '';
            const arcKey = `${r.source}-${r.target}-${i}`;
            const isArcHighlighted =
              hoveredArc === arcKey ||
              (activeId && (r.source === activeId || r.target === activeId));
            const isDimmed =
              (Boolean(hoveredArc) && hoveredArc !== arcKey) ||
              (Boolean(activeId) && !isArcHighlighted);

            const pathD = `M ${x1} ${baselineY} Q ${midX} ${ctrlY} ${x2} ${baselineY}`;

            return (
              <g
                key={arcKey}
                className="arc-edge-group"
                onMouseEnter={() => setHoveredArc(arcKey)}
                onMouseLeave={() => setHoveredArc(null)}
              >
                <path d={pathD} fill="none" stroke="transparent" strokeWidth={14} />
                <path
                  d={pathD}
                  fill="none"
                  stroke={style.stroke}
                  strokeWidth={isArcHighlighted ? style.strokeWidth + 1.5 : style.strokeWidth}
                  strokeDasharray={dash || undefined}
                  opacity={isDimmed ? 0.08 : isArcHighlighted ? 1 : 0.52}
                  style={{ transition: 'opacity 0.18s ease, stroke-width 0.18s ease' }}
                />
                {(isArcHighlighted || showAllLabels) && !isDimmed && (
                  <g transform={`translate(${midX}, ${apexY})`}>
                    <rect
                      x={-72}
                      y={-11}
                      width={144}
                      height={22}
                      rx={6}
                      className="arc-label-bg"
                      stroke={style.stroke}
                    />
                    <text
                      x={0}
                      y={3.5}
                      textAnchor="middle"
                      className="arc-label-text"
                    >
                      {(tl(r.label, lang) || '').slice(0, 22)}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Character nodes along baseline */}
          {orderedChars.map((c, idx) => {
            const x = xOf(idx);
            const isActive = c.id === activeId;
            const isDimmed = Boolean(connectedSet) && !connectedSet.has(c.id);

            return (
              <g
                key={c.id}
                transform={`translate(${x}, ${baselineY})`}
                className={`arc-node ${isDimmed ? 'is-dimmed' : ''}`}
                onMouseEnter={() => setHoveredId(c.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectChar(c);
                }}
              >
                <circle
                  r={isActive ? 18 : 14}
                  fill={c.color || '#6B7280'}
                  stroke="var(--bg-primary)"
                  strokeWidth={isActive ? 3.5 : 2.5}
                />
                <text y={4} textAnchor="middle" fill="#fff" className="arc-node-initial">
                  {c.name.charAt(0)}
                </text>
                <text
                  transform="translate(0, 62) rotate(-32)"
                  textAnchor="end"
                  className={`arc-node-name ${isActive ? 'is-active' : ''}`}
                >
                  {c.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
