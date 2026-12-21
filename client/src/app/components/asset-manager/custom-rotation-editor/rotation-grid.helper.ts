import { ICustomHeat, ICustomRotation } from "@app/proto/antigravity";

/** One lane of one heat in the heat grid; `heat` is the index in `rotation.heats`. */
export interface GridCell {
  heat: number;
  lane: number;
}

/** What is being dragged: a driver from the palette, or the contents of a grid cell. */
export interface GridDragSource {
  value?: number;
  cell?: GridCell;
}

/** A key pressed while a grid cell is selected, as an edit or a move. */
export type GridKeyAction =
  | { kind: "place"; value: number }
  | { kind: "clear" }
  | { kind: "stepUp" }
  | { kind: "escape" }
  | { kind: "move"; key: string }
  | { kind: "ignore" };

const MOVE_KEYS = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

function lanesOf(heat: ICustomHeat): number[] {
  if (!heat.driverIndices) heat.driverIndices = [];
  return heat.driverIndices;
}

/**
 * Puts `value` (a driver, a negative step-up, or 0 for empty) in one lane of a heat.
 * A driver already in another lane of the same heat swaps places: it moves to the lane
 * the new driver came from, so no driver races twice in one heat.
 */
export function placeDriverInLanes(
  lanes: number[],
  laneIdx: number,
  value: number,
): void {
  if (value !== 0) {
    const other = lanes.findIndex((v, i) => i !== laneIdx && v === value);
    if (other >= 0) lanes[other] = lanes[laneIdx] ?? 0;
  }
  lanes[laneIdx] = value;
}

/**
 * Swaps two grid cells. In one heat the two lanes trade drivers; across heats each
 * side is placed with the in-heat swap rule, so neither heat ends up with a driver twice.
 */
export function swapGridCells(
  heats: ICustomHeat[],
  from: GridCell,
  to: GridCell,
): boolean {
  const src = heats[from.heat];
  const dst = heats[to.heat];
  if (!src || !dst) return false;
  if (from.heat === to.heat && from.lane === to.lane) return false;
  const a = lanesOf(src)[from.lane] ?? 0;
  const b = lanesOf(dst)[to.lane] ?? 0;
  if (from.heat === to.heat) {
    src.driverIndices![from.lane] = b;
    src.driverIndices![to.lane] = a;
    return true;
  }
  placeDriverInLanes(dst.driverIndices!, to.lane, a);
  placeDriverInLanes(src.driverIndices!, from.lane, b);
  return true;
}

/** A drop on a grid cell: a palette driver is placed, a cell is swapped. */
export function applyGridDrop(
  heats: ICustomHeat[],
  source: GridDragSource,
  target: GridCell,
): boolean {
  if (source.cell) return swapGridCells(heats, source.cell, target);
  const heat = heats[target.heat];
  if (!heat || source.value === undefined) return false;
  placeDriverInLanes(lanesOf(heat), target.lane, source.value);
  return true;
}

/** n heats where heat i, lane li holds driver ((i + li) % n) + 1; lanes past n stay empty. */
export function buildRoundRobinHeats(
  numDrivers: number,
  numLanes: number,
): ICustomHeat[] {
  const n = Math.max(0, Math.floor(numDrivers || 0));
  return Array.from({ length: n }, (_, i) => ({
    driverIndices: Array.from({ length: numLanes }, (_, li) =>
      li < n ? ((i + li) % n) + 1 : 0,
    ),
    group: 0,
    isStepUpBoundary: false,
    step: 1,
  }));
}

/** The drivers 1..numDrivers that are not in this heat. */
export function heatSitsOut(
  heat: ICustomHeat,
  numDrivers: number | null | undefined,
): number[] {
  const inHeat = new Set(heat.driverIndices || []);
  const out: number[] = [];
  for (let d = 1; d <= (numDrivers || 0); d++) {
    if (!inHeat.has(d)) out.push(d);
  }
  return out;
}

/** The cell after this one: the next lane, then the first lane of the next visible heat. */
export function nextGridCell(
  cell: GridCell,
  visibleHeats: number[],
  numLanes: number,
): GridCell {
  if (cell.lane + 1 < numLanes) return { heat: cell.heat, lane: cell.lane + 1 };
  const pos = visibleHeats.indexOf(cell.heat);
  if (pos >= 0 && pos + 1 < visibleHeats.length) {
    return { heat: visibleHeats[pos + 1], lane: 0 };
  }
  return cell;
}

/** The cell an arrow key moves to, kept inside the grid; null for other keys. */
export function moveGridCell(
  cell: GridCell,
  key: string,
  visibleHeats: number[],
  numLanes: number,
): GridCell | null {
  const pos = visibleHeats.indexOf(cell.heat);
  const last = visibleHeats.length - 1;
  switch (key) {
    case "ArrowLeft":
      return { heat: cell.heat, lane: Math.max(0, cell.lane - 1) };
    case "ArrowRight":
      return { heat: cell.heat, lane: Math.min(numLanes - 1, cell.lane + 1) };
    case "ArrowUp":
      return last < 0
        ? cell
        : { heat: visibleHeats[Math.max(0, pos - 1)], lane: cell.lane };
    case "ArrowDown":
      return last < 0
        ? cell
        : {
            heat: visibleHeats[pos < 0 ? 0 : Math.min(last, pos + 1)],
            lane: cell.lane,
          };
    default:
      return null;
  }
}

/**
 * What a key does to the selected cell: 1-9 places a driver (or, after "s", a step-up),
 * Delete/Backspace empties, arrows move, Escape deselects. Numbers above the
 * rotation's drivers (or the step-up count) are swallowed without an edit.
 */
export function gridKeyAction(
  key: string,
  stepUpPending: boolean,
  numDrivers: number,
  numStepUps: number,
): GridKeyAction | null {
  if (/^[1-9]$/.test(key)) {
    const n = Number(key);
    if (stepUpPending) {
      return n <= numStepUps
        ? { kind: "place", value: -n }
        : { kind: "ignore" };
    }
    return n <= numDrivers ? { kind: "place", value: n } : { kind: "ignore" };
  }
  if (key === "s" || key === "S") return { kind: "stepUp" };
  if (key === "Delete" || key === "Backspace") return { kind: "clear" };
  if (key === "Escape") return { kind: "escape" };
  if (MOVE_KEYS.includes(key)) return { kind: "move", key };
  return null;
}

/** True while the user types in a field, so grid keys stay out of the way. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as Element | null;
  if (!el || typeof el.closest !== "function") return false;
  return !!el.closest(
    'input, textarea, select, [contenteditable="true"], app-custom-select',
  );
}

/** What the grid needs from the editor. */
export interface RotationGridHost {
  rotation(): ICustomRotation | undefined;
  /** Indices in `rotation.heats` of the heats on screen, in order. */
  visibleHeats(): number[];
  numLanes(): number;
  numStepUps(): number;
  /** Validates the rotation and records the edit for undo and autosave. */
  commit(rotation: ICustomRotation): void;
}

/** Selection, typing and drag-and-drop of the heat grid. */
export class RotationGridController {
  selected: GridCell | null = null;
  stepUpPending = false;
  drag: GridDragSource | null = null;
  dropTarget: GridCell | null = null;

  constructor(private readonly host: RotationGridHost) {}

  select(heat: number, lane: number): void {
    this.selected = { heat, lane };
    this.stepUpPending = false;
  }

  clear(): void {
    this.selected = null;
    this.stepUpPending = false;
  }

  isSelected(heat: number, lane: number): boolean {
    return this.selected?.heat === heat && this.selected?.lane === lane;
  }

  isDropTarget(heat: number, lane: number): boolean {
    return this.dropTarget?.heat === heat && this.dropTarget?.lane === lane;
  }

  /** Handles a key for the selected cell; returns true when the key was used. */
  handleKey(event: KeyboardEvent): boolean {
    const rotation = this.host.rotation();
    if (!this.selected || !rotation) return false;
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (isTypingTarget(event.target)) return false;
    const action = gridKeyAction(
      event.key,
      this.stepUpPending,
      rotation.numDrivers ?? 0,
      this.host.numStepUps(),
    );
    if (!action) return false;
    event.preventDefault();
    this.apply(action, rotation, this.selected);
    return true;
  }

  private apply(
    action: GridKeyAction,
    rotation: ICustomRotation,
    cell: GridCell,
  ): void {
    const lanes = this.host.numLanes();
    const heat = rotation.heats?.[cell.heat];
    if (action.kind === "stepUp") {
      this.stepUpPending = true;
      return;
    }
    this.stepUpPending = false;
    if (action.kind === "escape") {
      this.clear();
    } else if (action.kind === "move") {
      this.selected =
        moveGridCell(cell, action.key, this.host.visibleHeats(), lanes) ?? cell;
    } else if (heat && action.kind === "place") {
      placeDriverInLanes(lanesOf(heat), cell.lane, action.value);
      this.selected = nextGridCell(cell, this.host.visibleHeats(), lanes);
      this.host.commit(rotation);
    } else if (heat && action.kind === "clear") {
      lanesOf(heat)[cell.lane] = 0;
      this.host.commit(rotation);
    }
  }

  startDrag(event: DragEvent, source: GridDragSource): void {
    this.drag = source;
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", "rotation-driver");
    }
  }

  dragOver(event: DragEvent, cell: GridCell): void {
    if (!this.drag) return;
    event.preventDefault();
    if (!this.isDropTarget(cell.heat, cell.lane)) this.dropTarget = cell;
  }

  endDrag(): void {
    this.drag = null;
    this.dropTarget = null;
  }

  drop(event: DragEvent, cell: GridCell): void {
    const source = this.drag;
    const rotation = this.host.rotation();
    this.endDrag();
    if (!source || !rotation) return;
    event.preventDefault();
    if (applyGridDrop(rotation.heats || [], source, cell)) {
      this.selected = cell;
      this.stepUpPending = false;
      this.host.commit(rotation);
    }
  }
}
