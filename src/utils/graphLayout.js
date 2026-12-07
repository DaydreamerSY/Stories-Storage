/**
 * Convert story data into React Flow nodes and edges.
 * Supports two clean, non-overlapping layouts:
 *  1. 'radial' — Radial Grouped Graph (Heroes / Neutral / Villains arranged in 3 arcs with curved Bezier chords)
 *  2. 'focus'  — Ego-Centric Radial View (selected character centered, 1-hop neighbors arrayed evenly around it)
 *
 * Includes Spotlight dimming, smart label visibility, and relationship-type filtering.
 */

// Relationship type → edge style mapping
const EDGE_STYLES = {
  family:       { stroke: '#F59E0B', strokeWidth: 2.5, animated: false },
  ally:         { stroke: '#22C55E', strokeWidth: 2,   animated: false },
  enemy:        { stroke: '#EF4444', strokeWidth: 2.5, animated: true  },
  romantic:     { stroke: '#EC4899', strokeWidth: 2.2, animated: false },
  professional: { stroke: '#8B5CF6', strokeWidth: 1.8, animated: false },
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

const CARD_W = 152;
const CARD_H = 114;

/**
 * Count degree (number of relationships) per character for sorting & default focus selection
 */
function computeDegrees(characters, relationships) {
  const degrees = {};
  characters.forEach((c) => { degrees[c.id] = 0; });
  relationships.forEach((r) => {
    if (degrees[r.source] !== undefined) degrees[r.source] += 1;
    if (degrees[r.target] !== undefined) degrees[r.target] += 1;
  });
  return degrees;
}

/**
 * Radial grouped layout:
 * Places Heroes, Neutral, and Villains along three cleanly separated arcs of a circle
 * centered at (0, 0). Returns top-left node positions (offset by half card size).
 */
function calculateRadialPositions(characters, degrees) {
  const positions = {};
  const total = characters.length;
  if (total === 0) return { positions, radius: 0 };
  if (total === 1) {
    positions[characters[0].id] = { x: -CARD_W / 2, y: -CARD_H / 2 };
    return { positions, radius: 0 };
  }

  // Group in visual order: Neutral (top), Villains (right), Heroes (left)
  const orderedGroups = ['neutral', 'villains', 'heroes']
    .map((key) => ({
      key,
      chars: characters
        .filter((c) => (c.group || 'neutral') === key)
        .sort((a, b) => (degrees[b.id] || 0) - (degrees[a.id] || 0)),
    }))
    .filter((g) => g.chars.length > 0);

  const numGroups = orderedGroups.length;
  const gapAngle = numGroups > 1 ? 0.24 : 0; // ~14 deg visual separation between faction arcs
  const usableAngle = Math.PI * 2 - gapAngle * numGroups;

  // Choose radius so adjacent nodes along the circumference always have generous spacing
  const minArcPerNode = 195;
  const radius = Math.max(360, Math.round((total * minArcPerNode) / usableAngle));

  // Start near top-left so Neutral sits across the top, Villains on the right, Heroes on the left
  let angle = -Math.PI * 0.72;

  orderedGroups.forEach((group) => {
    const groupSpan = (group.chars.length / total) * usableAngle;
    const step = groupSpan / group.chars.length;

    group.chars.forEach((c, idx) => {
      const theta = angle + step * (idx + 0.5);
      positions[c.id] = {
        x: Math.cos(theta) * radius - CARD_W / 2,
        y: Math.sin(theta) * radius - CARD_H / 2,
      };
    });

    angle += groupSpan + gapAngle;
  });

  return { positions, radius };
}

/**
 * Ego-centric focus layout:
 * Center character sits at (0, 0); directly connected neighbors sit on an evenly spaced outer ring.
 */
function calculateFocusPositions(centerChar, neighbors) {
  const positions = {};
  positions[centerChar.id] = { x: -CARD_W / 2, y: -CARD_H / 2 };

  const count = neighbors.length;
  if (count === 0) return { positions, radius: 0 };

  const radius = Math.max(320, Math.round((count * 225) / (Math.PI * 2)));
  const startAngle = -Math.PI / 2; // 12 o'clock

  neighbors.forEach((c, i) => {
    const theta = startAngle + (i / count) * Math.PI * 2;
    positions[c.id] = {
      x: Math.cos(theta) * radius - CARD_W / 2,
      y: Math.sin(theta) * radius - CARD_H / 2,
    };
  });

  return { positions, radius };
}

/**
 * Convert story data + UI state into React Flow nodes and curved edges
 */
export function buildGraph(storyData, options = {}) {
  if (!storyData) return { nodes: [], edges: [], resolvedFocusId: null };

  const {
    lang = 'en',
    eraFilter = 'all',
    groupFilter = 'all',
    relationshipFilter = 'all',
    graphMode = 'radial',
    focusCharacterId = null,
    activeNodeId = null,
    hoveredEdgeId = null,
    showAllLabels = false,
  } = options;

  const allCharacters = storyData.characters || [];
  const allRelationships = storyData.relationships || [];

  // Filter relationships by type first
  const typedRelationships =
    relationshipFilter !== 'all'
      ? allRelationships.filter((r) => r.type === relationshipFilter)
      : allRelationships;

  // ── Mode 2: Ego-Centric Focus View ──
  if (graphMode === 'focus' && allCharacters.length > 0) {
    const allDegrees = computeDegrees(allCharacters, allRelationships);
    const defaultChar = [...allCharacters].sort(
      (a, b) => (allDegrees[b.id] || 0) - (allDegrees[a.id] || 0)
    )[0];

    const centerChar =
      allCharacters.find((c) => c.id === focusCharacterId) ||
      allCharacters.find((c) => c.id === activeNodeId) ||
      defaultChar;

    const focusRels = typedRelationships.filter(
      (r) => r.source === centerChar.id || r.target === centerChar.id
    );

    const neighborIds = new Set();
    focusRels.forEach((r) => {
      neighborIds.add(r.source === centerChar.id ? r.target : r.source);
    });

    const neighbors = allCharacters.filter((c) => neighborIds.has(c.id));
    const { positions } = calculateFocusPositions(centerChar, neighbors);
    const focusChars = [centerChar, ...neighbors];

    const hoveredNeighborId =
      activeNodeId && activeNodeId !== centerChar.id ? activeNodeId : null;

    const nodes = focusChars.map((c) => {
      const isCenter = c.id === centerChar.id;
      const isHighlighted = isCenter || c.id === hoveredNeighborId;
      const isDimmed = Boolean(hoveredNeighborId) && !isCenter && c.id !== hoveredNeighborId;

      return {
        id: c.id,
        type: 'characterNode',
        position: positions[c.id] || { x: 0, y: 0 },
        data: {
          character: c,
          label: c.name,
          lang,
          degree: allDegrees[c.id] || 0,
          isFocusCenter: isCenter,
          isHighlighted,
          isDimmed,
        },
      };
    });

    const edges = focusRels.map((r, i) => {
      const edgeId = `e-${r.source}-${r.target}-${i}`;
      const style = EDGE_STYLES[r.type] || EDGE_STYLES.professional;
      const dash = EDGE_DASH[r.type] || '';
      const otherId = r.source === centerChar.id ? r.target : r.source;
      const isHighlighted =
        hoveredEdgeId === edgeId || (Boolean(hoveredNeighborId) && otherId === hoveredNeighborId);
      const isDimmed =
        (Boolean(hoveredEdgeId) && hoveredEdgeId !== edgeId) ||
        (Boolean(hoveredNeighborId) && otherId !== hoveredNeighborId);

      // Stagger label positions slightly when there are many spokes to guarantee zero overlap
      const labelT = focusRels.length > 6 ? (i % 2 === 0 ? 0.46 : 0.6) : 0.52;

      return {
        id: edgeId,
        source: r.source,
        target: r.target,
        type: 'curvedEdge',
        animated: style.animated && !isDimmed,
        style: {
          stroke: style.stroke,
          strokeWidth: style.strokeWidth,
          strokeDasharray: dash || undefined,
        },
        label: r.label?.[lang] || r.label?.en || '',
        data: {
          relationship: r,
          lang,
          mode: 'focus',
          center: { x: 0, y: 0 },
          isHighlighted,
          isDimmed,
          showLabel: true,
          labelT,
        },
      };
    });

    return { nodes, edges, resolvedFocusId: centerChar.id };
  }

  // ── Mode 1: Radial Grouped Overview ──
  let characters = allCharacters;
  if (eraFilter !== 'all') {
    characters = characters.filter((c) => c.era === eraFilter);
  }
  if (groupFilter !== 'all') {
    characters = characters.filter((c) => c.group === groupFilter);
  }

  const charIds = new Set(characters.map((c) => c.id));
  const relationships = typedRelationships.filter(
    (r) => charIds.has(r.source) && charIds.has(r.target)
  );

  const degrees = computeDegrees(characters, relationships);
  const { positions } = calculateRadialPositions(characters, degrees);

  // Determine Spotlight set (1-hop neighborhood of activeNodeId or endpoints of hoveredEdgeId)
  const spotlightNodes = new Set();
  const spotlightEdges = new Set();
  const hasSpotlight = Boolean(activeNodeId && charIds.has(activeNodeId)) || Boolean(hoveredEdgeId);

  if (hoveredEdgeId) {
    relationships.forEach((r, i) => {
      const edgeId = `e-${r.source}-${r.target}-${i}`;
      if (edgeId === hoveredEdgeId) {
        spotlightEdges.add(edgeId);
        spotlightNodes.add(r.source);
        spotlightNodes.add(r.target);
      }
    });
  } else if (activeNodeId && charIds.has(activeNodeId)) {
    spotlightNodes.add(activeNodeId);
    relationships.forEach((r, i) => {
      if (r.source === activeNodeId || r.target === activeNodeId) {
        spotlightEdges.add(`e-${r.source}-${r.target}-${i}`);
        spotlightNodes.add(r.source);
        spotlightNodes.add(r.target);
      }
    });
  }

  const nodes = characters.map((c) => {
    const isHighlighted = hasSpotlight && spotlightNodes.has(c.id);
    const isDimmed = hasSpotlight && !spotlightNodes.has(c.id);

    return {
      id: c.id,
      type: 'characterNode',
      position: positions[c.id] || { x: 0, y: 0 },
      data: {
        character: c,
        label: c.name,
        lang,
        degree: degrees[c.id] || 0,
        isFocusCenter: false,
        isHighlighted,
        isDimmed,
      },
    };
  });

  const edges = relationships.map((r, i) => {
    const edgeId = `e-${r.source}-${r.target}-${i}`;
    const style = EDGE_STYLES[r.type] || EDGE_STYLES.professional;
    const dash = EDGE_DASH[r.type] || '';
    const isHighlighted = hasSpotlight && spotlightEdges.has(edgeId);
    const isDimmed = hasSpotlight && !spotlightEdges.has(edgeId);

    return {
      id: edgeId,
      source: r.source,
      target: r.target,
      type: 'curvedEdge',
      animated: style.animated && !isDimmed,
      zIndex: isHighlighted ? 20 : 1,
      style: {
        stroke: style.stroke,
        strokeWidth: style.strokeWidth,
        strokeDasharray: dash || undefined,
      },
      label: r.label?.[lang] || r.label?.en || '',
      data: {
        relationship: r,
        lang,
        mode: 'radial',
        center: { x: 0, y: 0 },
        bend: 0.58,
        isHighlighted,
        isDimmed,
        showLabel: showAllLabels || isHighlighted,
        labelT: 0.5,
      },
    };
  });

  return { nodes, edges, resolvedFocusId: null };
}

export { EDGE_STYLES, EDGE_DASH, ROLE_STYLES };
