/**
 * Convert story data into React Flow nodes and edges.
 * Supports three graph layouts (plus Arc Diagram & Matrix rendered by sibling views):
 *  1. 'force'  — Compact Force-Directed Clustered Graph (connected characters pull into tight story clusters)
 *  2. 'radial' — Compact Concentric Double-Ring Radial (core characters inner ring, supporting cast outer ring)
 *  3. 'focus'  — Ego-Centric Radial View (1-hop neighborhood around a locked center character; zero hover flicker)
 */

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

const ROLE_STYLES = {
  protagonist:  { borderWidth: 3, borderStyle: 'solid'  },
  antagonist:   { borderWidth: 3, borderStyle: 'double' },
  'anti-hero':  { borderWidth: 2, borderStyle: 'dashed' },
  supporting:   { borderWidth: 2, borderStyle: 'solid'  },
};

const CARD_W = 152;
const CARD_H = 114;

/**
 * Count degree (number of relationships) per character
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
 * Pick default focus character (highest degree)
 */
export function getDefaultFocusCharacter(characters = [], relationships = []) {
  if (!characters.length) return null;
  const deg = computeDegrees(characters, relationships);
  return [...characters].sort((a, b) => (deg[b.id] || 0) - (deg[a.id] || 0))[0];
}

/**
 * 1. Compact Force-Directed Clustered Layout (deterministic, zero-dependency)
 * - Pulls connected characters close (~235px) into natural story clusters
 * - Applies gentle faction zone gravity (Heroes left, Neutral center, Villains right)
 * - Enforces rectangular bounding-box collision so cards NEVER overlap yet stay tight & readable
 */
function calculateForcePositions(characters, relationships, degrees) {
  const positions = {};
  const n = characters.length;
  if (n === 0) return positions;
  if (n === 1) {
    positions[characters[0].id] = { x: -CARD_W / 2, y: -CARD_H / 2 };
    return positions;
  }

  const groupAnchorX = { heroes: -340, neutral: 0, villains: 340 };

  // Deterministic initial seed arranged cleanly by group + golden angle
  const state = characters.map((c, idx) => {
    const g = c.group || 'neutral';
    const baseX = groupAnchorX[g] ?? 0;
    const angle = idx * 2.39996; // golden angle radians
    const spread = 120 + (idx % 5) * 45;
    return {
      id: c.id,
      group: g,
      degree: degrees[c.id] || 0,
      x: baseX + Math.cos(angle) * spread,
      y: Math.sin(angle) * spread,
      vx: 0,
      vy: 0,
    };
  });

  const idxById = new Map(state.map((s, i) => [s.id, i]));
  const links = relationships
    .map((r) => ({ s: idxById.get(r.source), t: idxById.get(r.target) }))
    .filter((l) => l.s !== undefined && l.t !== undefined && l.s !== l.t);

  const BOX_W = 192; // card 152 + 40px horizontal breathing room
  const BOX_H = 152; // card 114 + 38px vertical breathing room
  const IDEAL_EDGE = 245;

  for (let iter = 0; iter < 220; iter++) {
    const cooling = 1 - iter / 240;

    // 1. Gentle repulsion between all node pairs
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = state[i];
        const b = state[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy + 1;
        const dist = Math.sqrt(distSq);

        // Soft inverse-distance repulsion (keeps unrelated nodes apart without flying away)
        const rep = (16000 / distSq) * cooling;
        const fx = (dx / dist) * rep;
        const fy = (dy / dist) * rep;
        a.vx -= fx;
        a.vy -= fy;
        b.vx += fx;
        b.vy += fy;
      }
    }

    // 2. Spring attraction along relationship edges
    for (let k = 0; k < links.length; k++) {
      const a = state[links[k].s];
      const b = state[links[k].t];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 1;
      const force = (dist - IDEAL_EDGE) * 0.045 * cooling;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      a.vx += fx;
      a.vy += fy;
      b.vx -= fx;
      b.vy -= fy;
    }

    // 3. Soft gravity toward center & group horizontal band (keeps overall layout compact)
    for (let i = 0; i < n; i++) {
      const a = state[i];
      const targetX = (groupAnchorX[a.group] ?? 0) * 0.72;
      a.vx += (targetX - a.x) * 0.014 * cooling;
      a.vy += (0 - a.y) * 0.018 * cooling;
    }

    // 4. Integrate with damping
    for (let i = 0; i < n; i++) {
      const a = state[i];
      a.vx *= 0.78;
      a.vy *= 0.78;
      a.x += Math.max(-40, Math.min(40, a.vx));
      a.y += Math.max(-40, Math.min(40, a.vy));
    }

    // 5. Strict rectangular bounding-box collision resolution (zero overlapping cards!)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = state[i];
        const b = state[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const overlapX = BOX_W - Math.abs(dx);
        const overlapY = BOX_H - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const push = overlapX * 0.52 * (dx >= 0 ? 1 : -1);
            a.x -= push;
            b.x += push;
          } else {
            const push = overlapY * 0.52 * (dy >= 0 ? 1 : -1);
            a.y -= push;
            b.y += push;
          }
        }
      }
    }
  }

  // Re-center bounding box around (0, 0)
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  state.forEach((a) => {
    if (a.x < minX) minX = a.x;
    if (a.x > maxX) maxX = a.x;
    if (a.y < minY) minY = a.y;
    if (a.y > maxY) maxY = a.y;
  });
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  state.forEach((a) => {
    positions[a.id] = {
      x: Math.round(a.x - cx - CARD_W / 2),
      y: Math.round(a.y - cy - CARD_H / 2),
    };
  });

  return positions;
}

/**
 * 2. Compact Concentric Double-Ring Radial Layout:
 * - For <= 12 characters: single compact ring
 * - For > 12 characters: splits high-degree core characters onto an inner ring (R≈320)
 *   and remaining characters onto an outer ring (R≈575), cutting total diameter nearly in half!
 */
function calculateRadialPositions(characters, degrees) {
  const positions = {};
  const total = characters.length;
  if (total === 0) return { positions, radius: 0 };
  if (total === 1) {
    positions[characters[0].id] = { x: -CARD_W / 2, y: -CARD_H / 2 };
    return { positions, radius: 0 };
  }

  const placeRing = (ringChars, minRadius) => {
    if (!ringChars.length) return 0;
    const orderedGroups = ['neutral', 'villains', 'heroes']
      .map((key) => ({
        key,
        chars: ringChars
          .filter((c) => (c.group || 'neutral') === key)
          .sort((a, b) => (degrees[b.id] || 0) - (degrees[a.id] || 0)),
      }))
      .filter((g) => g.chars.length > 0);

    const numGroups = orderedGroups.length;
    const gapAngle = numGroups > 1 ? 0.18 : 0;
    const usableAngle = Math.PI * 2 - gapAngle * numGroups;
    const r = Math.max(minRadius, Math.round((ringChars.length * 182) / usableAngle));
    let angle = -Math.PI * 0.72;

    orderedGroups.forEach((group) => {
      const span = (group.chars.length / ringChars.length) * usableAngle;
      const step = span / group.chars.length;
      group.chars.forEach((c, idx) => {
        const theta = angle + step * (idx + 0.5);
        positions[c.id] = {
          x: Math.round(Math.cos(theta) * r - CARD_W / 2),
          y: Math.round(Math.sin(theta) * r - CARD_H / 2),
        };
      });
      angle += span + gapAngle;
    });
    return r;
  };

  if (total <= 12) {
    const r = placeRing(characters, 270);
    return { positions, radius: r };
  }

  // Split into inner ring (~36% highest degree) and outer ring (~64%)
  const sorted = [...characters].sort((a, b) => (degrees[b.id] || 0) - (degrees[a.id] || 0));
  const innerCount = Math.max(6, Math.min(10, Math.round(total * 0.35)));
  const innerChars = sorted.slice(0, innerCount);
  const outerChars = sorted.slice(innerCount);

  const innerR = placeRing(innerChars, 290);
  const outerR = placeRing(outerChars, innerR + 235);
  return { positions, radius: outerR };
}

/**
 * 3. Ego-Centric Focus Layout:
 * Center character sits at (0, 0); directly connected neighbors sit on a compact outer ring.
 */
function calculateFocusPositions(centerChar, neighbors) {
  const positions = {};
  positions[centerChar.id] = { x: -CARD_W / 2, y: -CARD_H / 2 };

  const count = neighbors.length;
  if (count === 0) return { positions, radius: 0 };

  const radius = Math.max(270, Math.round((count * 205) / (Math.PI * 2)));
  const startAngle = -Math.PI / 2;

  neighbors.forEach((c, i) => {
    const theta = startAngle + (i / count) * Math.PI * 2;
    positions[c.id] = {
      x: Math.round(Math.cos(theta) * radius - CARD_W / 2),
      y: Math.round(Math.sin(theta) * radius - CARD_H / 2),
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
    graphMode = 'force',
    focusCharacterId = null,
    selectedNodeId = null,
    hoveredNodeId = null,
    hoveredEdgeId = null,
    showAllLabels = false,
  } = options;

  const allCharacters = storyData.characters || [];
  const allRelationships = storyData.relationships || [];

  const typedRelationships =
    relationshipFilter !== 'all'
      ? allRelationships.filter((r) => r.type === relationshipFilter)
      : allRelationships;

  // ── Mode: Ego-Centric Focus View ──
  // IMPORTANT: centerChar NEVER reads hoveredNodeId so hovering outer nodes NEVER shifts layout or flickers!
  if (graphMode === 'focus' && allCharacters.length > 0) {
    const allDegrees = computeDegrees(allCharacters, allRelationships);
    const defaultChar = getDefaultFocusCharacter(allCharacters, allRelationships);

    const centerChar =
      allCharacters.find((c) => c.id === focusCharacterId) ||
      allCharacters.find((c) => c.id === selectedNodeId) ||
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
      hoveredNodeId && hoveredNodeId !== centerChar.id ? hoveredNodeId : null;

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

      const labelT = focusRels.length > 6 ? (i % 2 === 0 ? 0.45 : 0.6) : 0.52;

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

  // ── Modes: Compact Force Cluster ('force') & Concentric Double-Ring Radial ('radial') ──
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
  const positions =
    graphMode === 'radial'
      ? calculateRadialPositions(characters, degrees).positions
      : calculateForcePositions(characters, relationships, degrees);

  const activeNodeId = hoveredNodeId || selectedNodeId || null;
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

  const edgeMode = graphMode === 'radial' ? 'radial' : 'force';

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
        mode: edgeMode,
        center: { x: 0, y: 0 },
        bend: 0.48,
        curveSign: i % 2 === 0 ? 1 : -1,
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
