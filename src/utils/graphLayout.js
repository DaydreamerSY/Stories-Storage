/**
 * Convert story data into React Flow nodes and edges
 * Layout: 3-column grid — heroes (left), neutral (center), villains (right)
 * Enough vertical spacing so edges don't overlap nodes
 */

// Relationship type → edge style mapping
const EDGE_STYLES = {
  family:       { stroke: '#F59E0B', strokeWidth: 2.5, animated: false },
  ally:         { stroke: '#22C55E', strokeWidth: 2,   animated: false },
  enemy:        { stroke: '#EF4444', strokeWidth: 2.5, animated: true  },
  romantic:     { stroke: '#EC4899', strokeWidth: 2,   animated: false },
  professional: { stroke: '#8B5CF6', strokeWidth: 1.5, animated: false },
};

const EDGE_DASH = {
  family:       '',
  ally:         '',
  enemy:        '6,4',
  romantic:     '8,4',
  professional: '3,3',
};

// Role → node border style
const ROLE_STYLES = {
  protagonist:  { borderWidth: 3, borderStyle: 'solid'  },
  antagonist:   { borderWidth: 3, borderStyle: 'double' },
  'anti-hero':  { borderWidth: 2, borderStyle: 'dashed' },
  supporting:   { borderWidth: 2, borderStyle: 'solid'  },
};

/**
 * 3-column layout with comfortable spacing.
 * Heroes left (x≈160), neutral center (x≈580), villains right (x≈1000).
 * Each node gets NODE_H vertical space — no overlapping.
 */
const NODE_H   = 160;   // vertical slot per node (px)
const COL_X    = { heroes: 140, neutral: 560, villains: 980 };
const TOP_PAD  = 80;    // y offset for first node in each column

function calculatePositions(characters) {
  const cols = { heroes: [], neutral: [], villains: [] };

  characters.forEach((c) => {
    const g = c.group || 'neutral';
    (cols[g] || cols.neutral).push(c);
  });

  const positions = {};

  Object.entries(cols).forEach(([group, chars]) => {
    if (!chars.length) return;
    const x = COL_X[group] ?? COL_X.neutral;

    // Center the column's block vertically relative to the tallest column
    chars.forEach((c, i) => {
      positions[c.id] = {
        x,
        y: TOP_PAD + i * NODE_H,
      };
    });
  });

  return positions;
}

/**
 * Convert story data to React Flow format
 */
export function buildGraph(storyData, lang = 'en', eraFilter = 'all', groupFilter = 'all') {
  if (!storyData) return { nodes: [], edges: [] };

  let characters    = storyData.characters    || [];
  let relationships = storyData.relationships || [];

  // Apply filters
  if (eraFilter !== 'all') {
    characters = characters.filter((c) => c.era === eraFilter);
  }
  if (groupFilter !== 'all') {
    characters = characters.filter((c) => c.group === groupFilter);
  }

  const charIds = new Set(characters.map((c) => c.id));
  relationships = relationships.filter(
    (r) => charIds.has(r.source) && charIds.has(r.target)
  );

  const positions = calculatePositions(characters);

  // Build nodes
  const nodes = characters.map((c) => ({
    id:       c.id,
    type:     'characterNode',
    position: positions[c.id] || { x: 0, y: 0 },
    data:     { character: c, label: c.name, lang },
  }));

  // Build edges
  const edges = relationships.map((r, i) => {
    const style = EDGE_STYLES[r.type] || EDGE_STYLES.professional;
    const dash  = EDGE_DASH[r.type]  || '';
    return {
      id:       `e-${r.source}-${r.target}-${i}`,
      source:   r.source,
      target:   r.target,
      type:     'smoothstep',
      animated: style.animated,
      style: {
        stroke:           style.stroke,
        strokeWidth:      style.strokeWidth,
        strokeDasharray:  dash || undefined,
      },
      label: r.label?.[lang] || r.label?.en || '',
      labelStyle: {
        fontSize:   11,
        fontWeight: 500,
        fill:       'var(--edge-label-color, #374151)',
      },
      labelBgStyle: {
        fill: 'var(--edge-label-bg, rgba(255,255,255,0.9))',
        rx:   4,
      },
      labelBgPadding: [6, 4],
      data: { relationship: r, lang },
    };
  });

  return { nodes, edges };
}

export { EDGE_STYLES, ROLE_STYLES };
