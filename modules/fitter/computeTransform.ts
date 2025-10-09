// /modules/patch/computeTransform.ts
export type XY = { x: number; y: number };

// MediaPipe FaceMesh landmark indices we use
const LM = {
  FOREHEAD: 10,  // good “center–upper forehead” anchor
  LEFT_TEMPLE: 127,
  RIGHT_TEMPLE: 356,
};

/**
 * Get a landmark as canvas-space XY
 * Accepts arrays of {x,y} (normalized 0..1) OR absolute px points if you already mapped them.
 * If points are normalized, pass the canvas width/height.
 */
function toXY(
  lm: any,
  canvasW: number,
  canvasH: number
): XY {
  // If it already looks like px, just return it
  if (typeof lm.x === "number" && lm.x > 1.2) {
    return { x: lm.x, y: lm.y };
  }
  // Otherwise treat as normalized 0..1
  return { x: lm.x * canvasW, y: lm.y * canvasH };
}

/** Euclidean distance */
function dist(a: XY, b: XY) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

/** Angle in radians from b -> a (for temple baseline) */
function angle(a: XY, b: XY) {
  return Math.atan2(a.y - b.y, a.x - b.x);
}

export type ComputeTransformParams = {
  // landmarks array from FaceMesh output (expects `landmarks[0]` to be the face)
  landmarks: any[]; // array of points (either normalized {x,y} or pixel {x,y})
  canvasWidth: number;
  canvasHeight: number;

  /**
   * How far ABOVE the forehead point to place the patch (in temple-width units).
   * Positive numbers push the patch upward (toward hairline). Default ~0.18.
   */
  foreheadLift?: number;

  /**
   * How wide (in temple-width units) you want the patch to be BEFORE applying PatchRenderer's baseWidth.
   * We return `scale = (templeWidth / desiredBaseWidthPx) * widthUnits`
   * In practice we just return the *templeWidth*, and PatchRenderer will compute width from baseWidth.
   * Leaving this here for future tweaking; not used directly.
   */
  widthUnits?: number;
};

export type PatchTransform = {
  x: number;        // px (canvas space) — CENTER of the patch
  y: number;        // px (canvas space)
  scale: number;    // scale multiplier for PatchRenderer baseWidth
  rotation: number; // radians
  debug?: {
    templeLeft: XY;
    templeRight: XY;
    forehead: XY;
    crosshair: XY;
  };
};

/**
 * Compute the patch transform so the patch is CENTERED at the crosshair point.
 * Rotation aligns with the temple line. Scale is proportional to temple width.
 */
export function computeTransform({
  landmarks,
  canvasWidth,
  canvasHeight,
  foreheadLift = 0.18, // move patch a bit higher than LM10 to sit on hairline
}: ComputeTransformParams): PatchTransform | null {
  if (!landmarks || landmarks.length === 0) return null;
  const pts = landmarks as any[];

  const L = toXY(pts[LM.LEFT_TEMPLE], canvasWidth, canvasHeight);
  const R = toXY(pts[LM.RIGHT_TEMPLE], canvasWidth, canvasHeight);
  const F = toXY(pts[LM.FOREHEAD], canvasWidth, canvasHeight);

  // Temple baseline
  const templeAngle = angle(R, L);
  const templeWidth = dist(L, R);

  // Crosshair point: start at forehead and lift upward along the *negative normal*
  // Normal = rotate the baseline by -90deg
  const nx = Math.cos(templeAngle - Math.PI / 2);
  const ny = Math.sin(templeAngle - Math.PI / 2);

  const liftPx = foreheadLift * templeWidth;
  const crosshair: XY = { x: F.x + nx * liftPx, y: F.y + ny * liftPx };

  return {
    x: crosshair.x,
    y: crosshair.y,
    rotation: templeAngle,
    // scale is “how many baseWidth pixels should the patch span?”
    // PatchRenderer uses `displayWidth = baseWidth * scale`
    // Choose scale so baseWidth ~= templeWidth (nice first-order fit)
    scale: templeWidth / 200, // tweak 200 to your baseWidth default target
    debug: { templeLeft: L, templeRight: R, forehead: F, crosshair },
  };
}