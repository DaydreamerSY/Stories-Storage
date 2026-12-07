import { BaseEdge, EdgeLabelRenderer } from '@xyflow/react';

// Half-dimensions of the character node card for perimeter trimming
const NODE_RX = 82;
const NODE_RY = 62;

/**
 * Distance from node center to its rounded-rect/ellipse boundary along direction (dx, dy)
 */
function perimeterTrim(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 1e-3) return 0;
  const ux = dx / len;
  const uy = dy / len;
  return 1 / Math.hypot(ux / NODE_RX, uy / NODE_RY);
}

/**
 * Evaluate a quadratic Bezier curve at parameter t in [0, 1]
 */
function quadPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

/**
 * Custom curved relationship edge:
 * - 'force': gentle quadratic bow so nearby edges separate cleanly without cutting through nodes
 * - 'radial': pulls chords smoothly toward circle center (chord bundling)
 * - 'focus': crisp straight radial spokes with zero overlap
 */
export default function CurvedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  style = {},
  markerEnd,
  label,
  data = {},
}) {
  const {
    mode = 'force',
    center = { x: 0, y: 0 },
    bend = 0.45,
    curveSign = 1,
    isHighlighted = false,
    isDimmed = false,
    showLabel = false,
    labelT = 0.5,
  } = data;

  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const dist = Math.hypot(dx, dy) || 1;
  const midX = (sourceX + targetX) / 2;
  const midY = (sourceY + targetY) / 2;

  let ctrlX = midX;
  let ctrlY = midY;

  if (mode === 'radial') {
    const toCenterX = center.x - midX;
    const toCenterY = center.y - midY;
    const distToCenter = Math.hypot(toCenterX, toCenterY);

    if (distToCenter < 45) {
      ctrlX = midX + (-dy / dist) * 55 * curveSign;
      ctrlY = midY + (dx / dist) * 55 * curveSign;
    } else {
      ctrlX = midX + toCenterX * bend;
      ctrlY = midY + toCenterY * bend;
    }
  } else if (mode === 'force') {
    // Gentle perpendicular bow proportional to edge length (capped) so edges separate cleanly
    const bow = Math.min(72, Math.max(22, dist * 0.14)) * curveSign;
    ctrlX = midX + (-dy / dist) * bow;
    ctrlY = midY + (dx / dist) * bow;
  }

  // Trim start/end right to each card's outer perimeter
  const startDx = ctrlX - sourceX;
  const startDy = ctrlY - sourceY;
  const startLen = Math.hypot(startDx, startDy) || 1;
  const startTrim = Math.min(perimeterTrim(startDx, startDy), startLen * 0.45);
  const sx = sourceX + (startDx / startLen) * startTrim;
  const sy = sourceY + (startDy / startLen) * startTrim;

  const endDx = ctrlX - targetX;
  const endDy = ctrlY - targetY;
  const endLen = Math.hypot(endDx, endDy) || 1;
  const endTrim = Math.min(perimeterTrim(endDx, endDy) + 4, endLen * 0.45);
  const tx = targetX + (endDx / endLen) * endTrim;
  const ty = targetY + (endDy / endLen) * endTrim;

  const edgePath =
    mode === 'focus'
      ? `M ${sx} ${sy} L ${tx} ${ty}`
      : `M ${sx} ${sy} Q ${ctrlX} ${ctrlY} ${tx} ${ty}`;

  const labelPos =
    mode === 'focus'
      ? { x: sx + (tx - sx) * labelT, y: sy + (ty - sy) * labelT }
      : quadPoint({ x: sx, y: sy }, { x: ctrlX, y: ctrlY }, { x: tx, y: ty }, labelT);

  const opacity = isDimmed ? 0.06 : isHighlighted ? 1 : mode === 'focus' ? 0.92 : 0.48;
  const baseWidth = style.strokeWidth || 2;
  const strokeWidth = isHighlighted ? baseWidth + 1.2 : baseWidth;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={isDimmed ? 0 : 12}
        style={{
          ...style,
          strokeWidth,
          opacity,
          pointerEvents: isDimmed ? 'none' : undefined,
          transition: 'opacity 0.18s ease, stroke-width 0.18s ease',
        }}
      />

      {showLabel && label && !isDimmed && (
        <EdgeLabelRenderer>
          <div
            className={`curved-edge-label ${mode === 'focus' ? 'is-focus' : 'is-overview'} ${isHighlighted ? 'is-highlighted' : ''}`}
            style={{
              transform: `translate(-50%, -50%) translate(${labelPos.x}px, ${labelPos.y}px)`,
              borderColor: style.stroke,
            }}
          >
            {label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
