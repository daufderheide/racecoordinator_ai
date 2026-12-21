import { LaneGridSession } from "@app/components/raceday/utils/lane-grid-replication.helper";
import { CustomUI } from "@app/models/custom-ui";

import {
  getEditableCanvasHeight,
  isScrollableLayout,
} from "./ui-editor-resolution.helper";

/** Resolves the editable vertical canvas height, allowing scrollable layouts to extend past baseHeight. */
export function resolveEditableHeight(
  comp: any,
  ui?: CustomUI,
  minRequiredHeight = 0,
): number {
  if (typeof comp?.getLayoutEditableHeight === "function") {
    return comp.getLayoutEditableHeight(ui, minRequiredHeight);
  }
  const layout = comp?.getLayout?.(ui || comp?.activeCustomUi);
  if (layout && isScrollableLayout(layout)) {
    return getEditableCanvasHeight(layout, minRequiredHeight);
  }
  return comp?.getLayoutBaseHeight ? comp.getLayoutBaseHeight(ui) : 1080;
}

/** Returns true when a grid widget's height is auto-calculated from grid bounds. */
export function isWidgetHeightAutoCalculated(
  widget: any,
  session?: LaneGridSession | null,
): boolean {
  if (!widget?.customSettings?.["gridId"]) return false;
  const isMirrored =
    session && session.gridId === widget.customSettings["gridId"]
      ? session.mirrorRows !== false
      : widget.customSettings["mirrorRows"] !== false;
  if (!isMirrored) return false;
  const dir =
    session && session.gridId === widget.customSettings["gridId"]
      ? session.direction
      : widget.customSettings["gridDirection"] || "vertical";
  return dir === "vertical";
}

/** Returns true when a grid widget's width is auto-calculated from grid bounds. */
export function isWidgetWidthAutoCalculated(
  widget: any,
  session?: LaneGridSession | null,
): boolean {
  if (!widget?.customSettings?.["gridId"]) return false;
  const isMirrored =
    session && session.gridId === widget.customSettings["gridId"]
      ? session.mirrorRows !== false
      : widget.customSettings["mirrorRows"] !== false;
  if (!isMirrored) return false;
  const dir =
    session && session.gridId === widget.customSettings["gridId"]
      ? session.direction
      : widget.customSettings["gridDirection"] || "vertical";
  return dir === "horizontal";
}

/** Updates a widget's X position, clamped to the layout width. */
export function handleWidgetXChange(
  comp: any,
  value: any,
  widget: any,
  ui?: CustomUI,
): void {
  if (!widget || isWidgetWidthAutoCalculated(widget, comp.activeGridSession))
    return;
  const baseWidth = comp.getLayoutBaseWidth
    ? comp.getLayoutBaseWidth(ui)
    : 1920;
  const rawVal =
    value && typeof value === "object" && "target" in value
      ? value.target.value
      : value;
  const num = Number(rawVal);
  const max = Math.max(0, baseWidth - (widget.width || 50));
  const val =
    rawVal === "" || rawVal === null || rawVal === undefined
      ? widget.x || 0
      : Math.max(0, Math.min(max, isNaN(num) ? 0 : Math.round(num)));
  if (value && typeof value === "object" && "target" in value && value.target) {
    value.target.value = String(val);
  }
  const hasChanged = widget.x !== val;
  widget.x = val;
  if (hasChanged) {
    comp.onWidgetInspectorChange(widget, ui);
  }
}

/** Updates a widget's Y position, clamped to the editable canvas height. */
export function handleWidgetYChange(
  comp: any,
  value: any,
  widget: any,
  ui?: CustomUI,
): void {
  if (!widget || isWidgetHeightAutoCalculated(widget, comp.activeGridSession))
    return;
  const baseHeight = resolveEditableHeight(
    comp,
    ui,
    (widget.y || 0) + (widget.height || 0),
  );
  const rawVal =
    value && typeof value === "object" && "target" in value
      ? value.target.value
      : value;
  const num = Number(rawVal);
  const max = Math.max(0, baseHeight - (widget.height || 50));
  const val =
    rawVal === "" || rawVal === null || rawVal === undefined
      ? widget.y || 0
      : Math.max(0, Math.min(max, isNaN(num) ? 0 : Math.round(num)));
  if (value && typeof value === "object" && "target" in value && value.target) {
    value.target.value = String(val);
  }
  const hasChanged = widget.y !== val;
  widget.y = val;
  if (hasChanged) {
    comp.onWidgetInspectorChange(widget, ui);
  }
}

/** Updates a widget's width, clamped to the remaining layout width. */
export function handleWidgetWidthChange(
  comp: any,
  value: any,
  widget: any,
  ui?: CustomUI,
): void {
  if (!widget || isWidgetWidthAutoCalculated(widget, comp.activeGridSession))
    return;
  const baseWidth = comp.getLayoutBaseWidth
    ? comp.getLayoutBaseWidth(ui)
    : 1920;
  const rawVal =
    value && typeof value === "object" && "target" in value
      ? value.target.value
      : value;
  const num = Number(rawVal);
  const val =
    rawVal === "" || rawVal === null || rawVal === undefined
      ? widget.width || 50
      : isNaN(num)
        ? 50
        : Math.round(num);
  const clamped = Math.max(50, Math.min(baseWidth - (widget.x || 0), val));
  if (value && typeof value === "object" && "target" in value && value.target) {
    value.target.value = String(clamped);
  }
  const hasChanged = widget.width !== clamped;
  widget.width = clamped;
  if (hasChanged) {
    comp.onWidgetInspectorChange(widget, ui);
  }
}

/** Updates a widget's height, clamped to the remaining editable canvas height. */
export function handleWidgetHeightChange(
  comp: any,
  value: any,
  widget: any,
  ui?: CustomUI,
): void {
  if (!widget || isWidgetHeightAutoCalculated(widget, comp.activeGridSession))
    return;
  const baseHeight = resolveEditableHeight(
    comp,
    ui,
    (widget.y || 0) + (widget.height || 0),
  );
  const rawVal =
    value && typeof value === "object" && "target" in value
      ? value.target.value
      : value;
  const num = Number(rawVal);
  const val =
    rawVal === "" || rawVal === null || rawVal === undefined
      ? widget.height || 20
      : isNaN(num)
        ? 50
        : Math.round(num);
  const clamped = Math.max(20, Math.min(baseHeight - (widget.y || 0), val));
  if (value && typeof value === "object" && "target" in value && value.target) {
    value.target.value = String(clamped);
  }
  const hasChanged = widget.height !== clamped;
  widget.height = clamped;
  if (hasChanged) {
    comp.onWidgetInspectorChange(widget, ui);
  }
}
