export interface WidgetResizeStartRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WidgetResizeContext {
  start: WidgetResizeStartRect;
  handle: string;
  deltaX: number;
  deltaY: number;
  baseWidth: number;
  baseHeight: number;
  isWidthAutoCalculated: boolean;
  isHeightAutoCalculated: boolean;
  snap: (
    rect: { x: number; y: number; w: number; h: number },
    handle: string,
    baseWidth: number,
    baseHeight: number,
  ) => { x: number; y: number; w: number; h: number };
}

/**
 * Computes clamped, snapped widget bounds during resize pointer drag.
 */
export function computeResizedWidgetBounds(
  ctx: WidgetResizeContext,
): WidgetResizeStartRect {
  const {
    start,
    handle,
    deltaX,
    deltaY,
    baseWidth,
    baseHeight,
    isWidthAutoCalculated,
    isHeightAutoCalculated,
  } = ctx;
  let newW = start.width;
  let newH = start.height;
  let newX = start.x;
  let newY = start.y;

  if (handle.includes("e")) newW += deltaX;
  if (handle.includes("w")) {
    newW -= deltaX;
    newX += deltaX;
  }
  if (handle.includes("s")) newH += deltaY;
  if (handle.includes("n")) {
    newH -= deltaY;
    newY += deltaY;
  }

  if (newW < 50) {
    if (handle.includes("w")) newX -= 50 - newW;
    newW = 50;
  }
  if (newH < 50) {
    if (handle.includes("n")) newY -= 50 - newH;
    newH = 50;
  }

  if (newX < 0) {
    if (handle.includes("w")) newW += newX;
    newX = 0;
  }
  if (newY < 0) {
    if (handle.includes("n")) newH += newY;
    newY = 0;
  }
  if (newX + newW > baseWidth) newW = baseWidth - newX;
  if (newY + newH > baseHeight) newH = baseHeight - newY;

  if (newW < 50) {
    if (handle.includes("w")) newX -= 50 - newW;
    newW = 50;
  }
  if (newH < 50) {
    if (handle.includes("n")) newY -= 50 - newH;
    newH = 50;
  }

  if (isHeightAutoCalculated) {
    newH = start.height;
    newY = start.y;
  }
  if (isWidthAutoCalculated) {
    newW = start.width;
    newX = start.x;
  }

  const snapped = ctx.snap(
    { x: newX, y: newY, w: newW, h: newH },
    handle,
    baseWidth,
    baseHeight,
  );

  const clampedX = isWidthAutoCalculated
    ? start.x
    : Math.max(0, Math.min(baseWidth - 50, snapped.x));
  const clampedY = isHeightAutoCalculated
    ? start.y
    : Math.max(0, Math.min(baseHeight - 50, snapped.y));

  return {
    x: clampedX,
    y: clampedY,
    width: isWidthAutoCalculated
      ? start.width
      : Math.max(50, Math.min(baseWidth - clampedX, snapped.w)),
    height: isHeightAutoCalculated
      ? start.height
      : Math.max(50, Math.min(baseHeight - clampedY, snapped.h)),
  };
}
