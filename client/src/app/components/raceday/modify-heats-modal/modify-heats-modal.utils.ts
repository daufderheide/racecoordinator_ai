import { moveItemInArray } from "@angular/cdk/drag-drop";
import {
  UndoEventType,
  UndoManager,
} from "@app/components/shared/undo-redo-controls/undo-manager";
import { CarConverter } from "@app/converters/car.converter";
import { Driver } from "@app/models/driver";
import { RaceParticipant } from "@app/models/race_participant";
import { Team } from "@app/models/team";
import { Track } from "@app/models/track";
import { IHeat, IRaceParticipant, RaceState } from "@app/proto/antigravity";
import { DriverHeatData } from "@app/race/driver_heat_data";
import { Heat } from "@app/race/heat";
import { TranslationService } from "@app/services/translation.service";
import { isRacingState } from "@app/utils/race-state.utils";
import { naturalSortCompare } from "@app/utils/sorting.utils";

export interface ModifyHeatsState {
  heats: Heat[];
  participants: RaceParticipant[];
}

export function isPlaceholderParticipant(
  p: RaceParticipant | null | undefined,
): boolean {
  if (!p) return true;
  if (p.isStepUp) return false;
  return Driver.isEmpty(p.driver) && !p.team;
}

export function isStepUpParticipant(
  p: RaceParticipant | null | undefined,
): boolean {
  if (!p) return false;
  if (p.isStepUp) return true;
  if (
    p.driver &&
    (Driver.isStepUp(p.driver) ||
      (p.driver.entity_id && p.driver.entity_id.startsWith("STEP_UP_")))
  ) {
    return true;
  }
  return !!p.objectId && p.objectId.startsWith("STEP_UP_");
}

export function areModifyHeatsStatesEqual(
  a: ModifyHeatsState,
  b: ModifyHeatsState,
): boolean {
  const heatsMatch =
    a.heats.length === b.heats.length &&
    a.heats.every((h, i) => {
      const otherH = b.heats[i];
      const validA = h.heatDrivers.filter(
        (d) => !isPlaceholderParticipant(d.participant),
      );
      const validB = otherH.heatDrivers.filter(
        (d) => !isPlaceholderParticipant(d.participant),
      );
      return (
        h.objectId === otherH.objectId &&
        h.group === otherH.group &&
        validA.length === validB.length &&
        validA.every((dhd, j) => {
          const otherDhd = validB[j];
          return (
            dhd.laneIndex === otherDhd.laneIndex &&
            dhd.participant.objectId === otherDhd.participant.objectId
          );
        })
      );
    });

  const validPartsA = a.participants.filter(
    (p) => !isPlaceholderParticipant(p),
  );
  const validPartsB = b.participants.filter(
    (p) => !isPlaceholderParticipant(p),
  );
  const participantsMatch =
    validPartsA.length === validPartsB.length &&
    validPartsA.every((p, i) => p.objectId === validPartsB[i].objectId);

  return heatsMatch && participantsMatch;
}

export function filterDriverPool(
  localParticipants: RaceParticipant[],
): RaceParticipant[] {
  return localParticipants.filter((p) => !isPlaceholderParticipant(p));
}

export function filterDatabaseParticipants(
  localParticipants: RaceParticipant[],
  allDrivers: Driver[],
  allTeams: Team[],
): {
  databaseDrivers: Driver[];
  databaseTeams: Team[];
  databaseParticipants: (Driver | Team)[];
} {
  const participantDriverIds = new Set<string>();
  const participantTeamIds = new Set<string>();

  localParticipants.forEach((p) => {
    const dId = p.driver?.entity_id;
    if (dId && dId !== "EMPTY_LANE") {
      participantDriverIds.add(dId);
    }
    const team = p.team;
    const tId = team?.entity_id;
    if (tId && team) {
      participantTeamIds.add(tId);
      const driverIds = team.driverIds || (team as any).driver_ids || [];
      driverIds.forEach((id: string) => participantDriverIds.add(id));
    }
  });

  const databaseDrivers = allDrivers.filter((d) => {
    const id = d.entity_id;
    return id && id !== "EMPTY_LANE" && !participantDriverIds.has(id);
  });

  const databaseTeams = allTeams.filter((t) => {
    const id = t.entity_id || t.objectId || (t as any).entityId;
    if (id && participantTeamIds.has(id)) return false;
    const driverIds = (t as any).driver_ids || t.driverIds || [];
    return !driverIds.some((dId: string) => participantDriverIds.has(dId));
  });

  const databaseParticipants: (Driver | Team)[] = [
    ...databaseDrivers,
    ...databaseTeams,
  ];
  databaseParticipants.sort((a, b) => naturalSortCompare(a.name, b.name));

  return { databaseDrivers, databaseTeams, databaseParticipants };
}

export function buildDropListConnections(
  heatCount: number,
  laneCount: number,
): string[] {
  const ids: string[] = ["driver-pool", "database-drivers", "step-up-pool"];
  for (let hIdx = 0; hIdx < heatCount; hIdx++) {
    for (let lIdx = 0; lIdx < laneCount; lIdx++) {
      ids.push(`heat-${hIdx}-lane-${lIdx}`);
    }
  }
  return ids;
}

export function cloneHeat(heat: Heat): Heat {
  const clonedDrivers = heat.heatDrivers.map((dhd: DriverHeatData) => {
    if (!dhd || isPlaceholderParticipant(dhd.participant)) return null;
    const newDhd = new DriverHeatData(
      dhd.objectId,
      dhd.participant,
      dhd.laneIndex,
      dhd.actualDriver,
    );
    newDhd.reactionTime = dhd.reactionTime;
    newDhd.falseStarts = dhd.falseStarts;
    newDhd.addLapTime(0, 0, 0, 0, 0, dhd.lapTimes.length, "", false);
    return newDhd;
  });
  const validDrivers = clonedDrivers.filter(
    (d: DriverHeatData | null): d is DriverHeatData => d !== null,
  );
  const newHeat = new Heat(
    heat.objectId,
    heat.heatNumber,
    validDrivers,
    [...heat.standings],
    heat.started,
  );
  newHeat.group = heat.group;
  newHeat.step = heat.step || 0;
  newHeat.isStepUpBoundary = !!heat.isStepUpBoundary;
  newHeat.originalHeatNumber = heat.originalHeatNumber;
  return newHeat;
}

export function createParticipantFromDriver(driver: Driver): RaceParticipant {
  const id = driver.entity_id;
  return new RaceParticipant(
    `new-driver-${id}-${Math.random().toString(36).substring(7)}`,
    driver,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    100,
    0,
    0,
  );
}

export function createParticipantFromTeam(team: Team): RaceParticipant {
  const id = team.entity_id || team.objectId || (team as any).entityId;
  return new RaceParticipant(
    `new-team-${id}-${Math.random().toString(36).substring(7)}`,
    new Driver("EMPTY_LANE", "Empty", "Empty"),
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    100,
    0,
    0,
    team,
  );
}

export function isDriver(data: any): data is Driver {
  return (
    data instanceof Driver || ("nickname" in data && !("driverIds" in data))
  );
}

export function isTeam(data: any): data is Team {
  return data instanceof Team || "driverIds" in data;
}

export function getParticipantName(
  participant: RaceParticipant,
  translationService?: TranslationService,
): string {
  if (isStepUpParticipant(participant)) {
    const idx =
      participant.stepUpIndex != null && participant.stepUpIndex > 0
        ? participant.stepUpIndex
        : 1;
    return translationService
      ? translationService.translate("RD_STEP_UP_N", { n: idx })
      : `Step-Up ${idx}`;
  }
  if (participant.team) {
    return participant.team.name;
  }
  return participant.driver.name;
}

/** Full display nickname for a participant (falling back to name, or team/step-up label). */
export function getParticipantNickname(
  participant: RaceParticipant,
  translationService?: TranslationService,
): string {
  if (isStepUpParticipant(participant) || participant.team) {
    return getParticipantName(participant, translationService);
  }
  return participant.driver.nickname || participant.driver.name;
}

export function getParticipantMeta(
  p: RaceParticipant,
  translationService: TranslationService,
): string {
  if (p.team) {
    return `${p.team.driverIds.length} ${translationService.translate("RDS_TEAM_DRIVERS")}`;
  }
  return p.driver.nickname || p.driver.name;
}

/** Secondary line for a participant in the Racing pool when nickname is prominent. */
export function getParticipantPoolMeta(
  p: RaceParticipant,
  translationService: TranslationService,
): string {
  if (p.team) {
    return getParticipantMeta(p, translationService);
  }
  return p.driver?.name || "";
}

export function getParticipantKey(
  participant: RaceParticipant | null | undefined,
): string {
  if (!participant) return "";
  return participant.objectId || participant.driver?.entity_id || "";
}

export const DRIVER_HIGHLIGHT_PALETTE: readonly string[] = [
  "#f59e0b", // Amber
  "#06b6d4", // Electric Cyan
  "#ec4899", // Neon Pink
  "#10b981", // Emerald Green
  "#a855f7", // Vivid Purple
  "#f97316", // Radiant Orange
  "#3b82f6", // Electric Blue
  "#84cc16", // Lime Green
  "#f43f5e", // Crimson Rose
  "#14b8a6", // Teal
  "#eab308", // Golden Yellow
  "#7c3aed", // Deep Violet
  "#fb7185", // Coral Pink
  "#38bdf8", // Sky Blue
  "#34d399", // Mint Green
  "#d946ef", // Vibrant Magenta
];

export function allocateHighlightColor(usedColors: Set<string>): string {
  const normalized = new Set(
    Array.from(usedColors).map((c) => c.toLowerCase()),
  );
  for (const color of DRIVER_HIGHLIGHT_PALETTE) {
    if (!normalized.has(color.toLowerCase())) {
      return color;
    }
  }
  let index = usedColors.size;
  while (true) {
    const hue = Math.round((index * 137.508) % 360);
    const generated = `hsl(${hue}, 90%, 55%)`;
    if (!normalized.has(generated.toLowerCase())) {
      return generated;
    }
    index++;
  }
}

export function getDatabaseItemTrackId(item: Driver | Team): string {
  const prefix = isDriver(item) ? "driver_" : "team_";
  const id =
    (item as any).entity_id ||
    (item as any).objectId ||
    (item as any).entityId ||
    "";
  return prefix + id;
}

export function getParticipantAvatar(
  participant: RaceParticipant,
): string | undefined {
  if (participant.team) {
    return participant.team.avatarUrl;
  }
  return participant.driver.avatarUrl;
}

export {
  getModifyHeatsValidationError,
  isHardValidationError,
  validateGroupSequence,
} from "./modify-heats-validation.helper";

export function convertHeatsToProto(
  heats: Heat[],
  track: Track,
  isHeatStarted: (h: Heat) => boolean,
): IHeat[] {
  return heats.map((h: Heat) => {
    const heatDrivers: any[] = [];
    const laneCount = track?.lanes?.length || 0;
    for (let i = 0; i < laneCount; i++) {
      const dhd = h.heatDrivers.find((d) => d.laneIndex === i);
      if (dhd && !isPlaceholderParticipant(dhd.participant)) {
        const isStepUp = isStepUpParticipant(dhd.participant);
        const driverProto: any = {
          objectId: dhd.participant.objectId,
          isStepUp,
          stepUpIndex: dhd.participant.stepUpIndex || 0,
        };
        if (dhd.participant.driver) {
          driverProto.driver = {
            name: dhd.participant.driver.name,
            nickname: dhd.participant.driver.nickname,
            avatarUrl: dhd.participant.driver.avatarUrl,
            model: { entityId: dhd.participant.driver.entity_id },
          };
        }
        if (dhd.participant.team) {
          driverProto.team = {
            name: dhd.participant.team.name,
            avatarUrl: dhd.participant.team.avatarUrl,
            model: {
              entityId:
                dhd.participant.team.entity_id || dhd.participant.team.objectId,
            },
            driverIds: dhd.participant.team.driverIds,
          };
        }
        heatDrivers.push({
          objectId: dhd.objectId,
          driver: driverProto,
        });
      } else {
        heatDrivers.push({
          objectId: `empty-lane-${i}-${h.objectId}`,
          driver: { objectId: "" } as any,
        });
      }
    }

    return {
      objectId: h.objectId,
      heatNumber: h.heatNumber,
      heatDrivers: heatDrivers,
      started: isHeatStarted(h),
      standings: h.standings,
      group: h.group,
      step: h.step || 0,
      isStepUpBoundary: !!h.isStepUpBoundary,
    } as IHeat;
  });
}

export function convertParticipantsToProto(
  participants: RaceParticipant[],
): IRaceParticipant[] {
  return participants.map((p: RaceParticipant) => {
    const proto: IRaceParticipant = {
      objectId: p.objectId,
      driver: {
        name: p.driver.name,
        nickname: p.driver.nickname,
        avatarUrl: p.driver.avatarUrl,
        model: { entityId: p.driver.entity_id },
      },
      seed: p.seed,
      isStepUp: p.isStepUp || false,
      stepUpIndex: p.stepUpIndex || 0,
      // The racer's slotcar(s) (#1210), whole cars: the server keeps what it gets.
      car: CarConverter.toProto(p.car),
      carPerDriver: p.carPerDriver === true,
      driverCars: (p.driverCars || []).map((dc) => ({
        driverId: dc.driverId,
        car: CarConverter.toProto(dc.car),
      })),
    };
    if (p.team) {
      proto.team = {
        name: p.team.name,
        avatarUrl: p.team.avatarUrl,
        model: { entityId: p.team.entity_id || p.team.objectId },
        driverIds: p.team.driverIds,
      };
    }
    return proto;
  });
}

export type HeatDropAction =
  | { type: "swap"; targetIndex: number }
  | { type: "insert"; slotIndex: number }
  | null;

export interface HeatCardRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export interface HeatCardBounds {
  index: number;
  rect: DOMRect | HeatCardRect;
  started?: boolean;
}

export function calculateHeatDropAction(
  pointerX: number,
  pointerY: number,
  cards: HeatCardBounds[],
  lastStartedIdx: number = -1,
): HeatDropAction {
  if (!cards || cards.length === 0) return null;

  // Heats shown as rows of the heat grid (one heat per row, wider than tall):
  // insert above or below a row, or swap with it.
  if (isRowLayout(cards)) {
    return calculateRowDropAction(pointerY, cards, lastStartedIdx);
  }

  // Group cards into rows based on vertical alignment (cards with similar top within 30px)
  const sorted = [...cards].sort(
    (a, b) => a.rect.top - b.rect.top || a.rect.left - b.rect.left,
  );
  const rows: HeatCardBounds[][] = [];
  for (const card of sorted) {
    const existingRow = rows.find(
      (r) => Math.abs(r[0].rect.top - card.rect.top) < 30,
    );
    if (existingRow) {
      existingRow.push(card);
    } else {
      rows.push([card]);
    }
  }

  for (const row of rows) {
    row.sort((a, b) => a.rect.left - b.rect.left);
  }

  // Find the row that best matches pointerY
  let bestRow = rows[0];
  let minRowDist = Infinity;
  for (const row of rows) {
    const rowTop = row[0].rect.top;
    const rowBottom = row[0].rect.bottom;
    if (pointerY >= rowTop - 25 && pointerY <= rowBottom + 25) {
      bestRow = row;
      minRowDist = 0;
      break;
    }
    const rowCenterY = (rowTop + rowBottom) / 2;
    const dist = Math.abs(pointerY - rowCenterY);
    if (dist < minRowDist) {
      minRowDist = dist;
      bestRow = row;
    }
  }

  // In bestRow, determine action based on pointerX
  const firstCard = bestRow[0];
  const lastCard = bestRow[bestRow.length - 1];

  // If pointer is to the left of the first card in the row
  if (pointerX < firstCard.rect.left) {
    const slotIdx = firstCard.index;
    return slotIdx > lastStartedIdx
      ? { type: "insert", slotIndex: slotIdx }
      : null;
  }

  // If pointer is to the right of the last card in the row
  if (pointerX > lastCard.rect.right) {
    const slotIdx = lastCard.index + 1;
    return slotIdx > lastStartedIdx
      ? { type: "insert", slotIndex: slotIdx }
      : null;
  }

  // Check each card and gap in the row
  for (let i = 0; i < bestRow.length; i++) {
    const card = bestRow[i];
    const width = card.rect.width;

    // Check inside card
    if (pointerX >= card.rect.left && pointerX <= card.rect.right) {
      if (pointerX < card.rect.left + width * 0.2) {
        // Left 20% -> Insert before this card
        const slotIdx = card.index;
        return slotIdx > lastStartedIdx
          ? { type: "insert", slotIndex: slotIdx }
          : null;
      }
      if (pointerX > card.rect.right - width * 0.2) {
        // Right 20% -> Insert after this card
        const slotIdx = card.index + 1;
        return slotIdx > lastStartedIdx
          ? { type: "insert", slotIndex: slotIdx }
          : null;
      }
      // Middle 60% -> Swap with this card
      if (card.index > lastStartedIdx && !card.started) {
        return { type: "swap", targetIndex: card.index };
      }
      return null;
    }

    // Check gap between this card and the next card in the row
    if (i < bestRow.length - 1) {
      const nextCard = bestRow[i + 1];
      if (pointerX > card.rect.right && pointerX < nextCard.rect.left) {
        // Between card and nextCard -> slot index is nextCard.index
        const slotIdx = nextCard.index;
        return slotIdx > lastStartedIdx
          ? { type: "insert", slotIndex: slotIdx }
          : null;
      }
    }
  }

  return null;
}

/** True when every heat is its own full-width row (the heat grid). */
export function isRowLayout(cards: HeatCardBounds[]): boolean {
  if (cards.length === 0) return false;
  const tops = new Set(cards.map((c) => Math.round(c.rect.top / 10)));
  return (
    tops.size === cards.length &&
    cards.every((c) => c.rect.width > c.rect.height * 3)
  );
}

/** Rows: top quarter inserts above, bottom quarter below, the middle swaps. */
export function calculateRowDropAction(
  pointerY: number,
  cards: HeatCardBounds[],
  lastStartedIdx: number = -1,
): HeatDropAction {
  const rows = [...cards].sort((a, b) => a.rect.top - b.rect.top);
  const insert = (slotIdx: number): HeatDropAction =>
    slotIdx > lastStartedIdx ? { type: "insert", slotIndex: slotIdx } : null;
  if (pointerY < rows[0].rect.top) return insert(rows[0].index);
  const last = rows[rows.length - 1];
  if (pointerY > last.rect.bottom) return insert(last.index + 1);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (pointerY >= row.rect.top && pointerY <= row.rect.bottom) {
      const h = row.rect.height || 1;
      if (pointerY < row.rect.top + h * 0.25) return insert(row.index);
      if (pointerY > row.rect.bottom - h * 0.25) return insert(row.index + 1);
      return row.index > lastStartedIdx && !row.started
        ? { type: "swap", targetIndex: row.index }
        : null;
    }
    const next = rows[i + 1];
    if (next && pointerY > row.rect.bottom && pointerY < next.rect.top) {
      return insert(next.index);
    }
  }
  return null;
}

export function executeHeatReorder(
  heats: Heat[],
  fromIdx: number,
  action: HeatDropAction,
  lastStartedIdx: number = -1,
): { reordered: boolean; newHeats: Heat[] } {
  if (!action || fromIdx < 0 || fromIdx >= heats.length) {
    return { reordered: false, newHeats: heats };
  }

  const heatToMove = heats[fromIdx];
  if (fromIdx <= lastStartedIdx || heatToMove.started) {
    return { reordered: false, newHeats: heats };
  }

  const updatedHeats = [...heats];

  if (action.type === "swap") {
    const toIdx = action.targetIndex;
    if (toIdx === fromIdx || toIdx < 0 || toIdx >= updatedHeats.length) {
      return { reordered: false, newHeats: heats };
    }
    const targetHeat = updatedHeats[toIdx];
    if (toIdx <= lastStartedIdx || targetHeat.started) {
      return { reordered: false, newHeats: heats };
    }

    const temp = updatedHeats[fromIdx];
    updatedHeats[fromIdx] = updatedHeats[toIdx];
    updatedHeats[toIdx] = temp;
  } else if (action.type === "insert") {
    const slotIdx = action.slotIndex;
    if (
      slotIdx <= lastStartedIdx ||
      slotIdx < 0 ||
      slotIdx > updatedHeats.length
    ) {
      return { reordered: false, newHeats: heats };
    }

    const targetIdx = fromIdx < slotIdx ? slotIdx - 1 : slotIdx;
    if (targetIdx === fromIdx) {
      return { reordered: false, newHeats: heats };
    }

    moveItemInArray(updatedHeats, fromIdx, targetIdx);
  }

  // Renumber heats to maintain order
  updatedHeats.forEach((h, i) => (h.heatNumber = i + 1));
  return { reordered: true, newHeats: updatedHeats };
}

export function isParticipantInStartedHeat(
  participant: RaceParticipant,
  heats: Heat[],
  isHeatStarted: (heat: Heat) => boolean,
): boolean {
  for (const heat of heats) {
    if (isHeatStarted(heat)) {
      const isInHeat = heat.heatDrivers?.some(
        (dhd) =>
          !isPlaceholderParticipant(dhd.participant) &&
          dhd.participant.objectId === participant.objectId,
      );
      if (isInHeat) {
        return true;
      }
    }
  }
  return false;
}

export function getLastStartedHeatIndex(
  heats: Heat[],
  isHeatStarted: (heat: Heat) => boolean,
): number {
  let lastStartedIdx = -1;
  for (let i = 0; i < heats.length; i++) {
    if (isHeatStarted(heats[i])) {
      lastStartedIdx = i;
    }
  }
  return lastStartedIdx;
}

export function calculateHeatCardHoverAction(
  index: number,
  rect: DOMRect,
  clientX: number,
  lastStartedIdx: number,
  targetHeat: Heat,
  isHeatStarted: (heat: Heat) => boolean,
  clientY?: number,
): HeatDropAction {
  // A heat-grid row (wider than tall) uses the pointer's height instead.
  const isRow =
    clientY !== undefined && rect.height > 0 && rect.width > rect.height * 3;
  const ratio = isRow
    ? (clientY! - rect.top) / rect.height
    : rect.width > 0
      ? (clientX - rect.left) / rect.width
      : 0.5;
  const low = isRow ? 0.25 : 0.2;
  const high = isRow ? 0.75 : 0.8;

  if (ratio < low) {
    if (index > lastStartedIdx) {
      return { type: "insert", slotIndex: index };
    }
  } else if (ratio > high) {
    if (index + 1 > lastStartedIdx) {
      return { type: "insert", slotIndex: index + 1 };
    }
  } else {
    if (!isHeatStarted(targetHeat) && index > lastStartedIdx) {
      return { type: "swap", targetIndex: index };
    }
  }
  return null;
}

export function collectHeatCardBounds(
  heats: Heat[],
  isHeatStarted: (heat: Heat) => boolean,
): HeatCardBounds[] {
  const cardEls = Array.from(
    document.querySelectorAll(
      ".heats-grid .heat-card:not(.cdk-drag-placeholder):not(.cdk-drag-preview)",
    ),
  ) as HTMLElement[];

  const bounds: HeatCardBounds[] = [];
  for (const el of cardEls) {
    const idxAttr = el.getAttribute("data-heat-idx");
    const idx = idxAttr ? parseInt(idxAttr, 10) : -1;
    if (idx !== -1 && idx < heats.length) {
      bounds.push({
        index: idx,
        rect: el.getBoundingClientRect(),
        started: isHeatStarted(heats[idx]),
      });
    }
  }
  return bounds;
}

export { performLaneCheck } from "./modify-heats-lane-check.helper";

export function revertSaveFailure(
  triggeredBy: UndoEventType,
  undoManager: UndoManager<ModifyHeatsState>,
): void {
  if (triggeredBy === "undo") {
    undoManager.redo();
    undoManager.popUndo();
  } else if (triggeredBy === "redo") {
    undoManager.undo();
    undoManager.popRedo();
  } else {
    undoManager.undo();
    undoManager.clearRedo();
  }
}

export function getContrastTextColor(hexColor: string): string {
  if (!hexColor) return "#0f172a";
  let color = hexColor.trim();
  if (color.startsWith("#")) {
    color = color.substring(1);
    if (color.length === 3) {
      color = color
        .split("")
        .map((c) => c + c)
        .join("");
    }
    const r = parseInt(color.substring(0, 2), 16) || 0;
    const g = parseInt(color.substring(2, 4), 16) || 0;
    const b = parseInt(color.substring(4, 6), 16) || 0;
    const yiq = (r * 299 + g * 587 + b * 114) / 1000;
    return yiq >= 128 ? "#0f172a" : "#ffffff";
  }
  const hslMatch = color.match(/hsl\(\s*\d+\s*,\s*\d+%\s*,\s*(\d+)%\s*\)/i);
  if (hslMatch) {
    const lightness = parseInt(hslMatch[1], 10);
    return lightness >= 50 ? "#0f172a" : "#ffffff";
  }
  return "#0f172a";
}

export function getOriginalHeatDisplay(
  heat: Heat,
  originalHeats: Heat[] = [],
): string {
  if (heat.originalHeatNumber !== undefined) {
    return `${heat.originalHeatNumber}`;
  }
  if (heat.objectId && !heat.objectId.startsWith("new-heat-")) {
    const orig = originalHeats.find((h) => h.objectId === heat.objectId);
    if (orig && orig.heatNumber) {
      return `${orig.heatNumber}`;
    }
  }
  return "--";
}

export function shouldShowOriginalHeatTag(
  heat: Heat,
  originalHeats: Heat[] = [],
): boolean {
  return (
    getOriginalHeatDisplay(heat, originalHeats) !== String(heat.heatNumber)
  );
}

export function isHeatStarted(
  heat: Heat,
  currentHeatNumber: number,
  raceState: RaceState,
): boolean {
  if (
    heat.started ||
    heat.heatNumber < currentHeatNumber ||
    raceState === RaceState.RACE_OVER
  ) {
    return true;
  }

  if (heat.heatNumber === currentHeatNumber) {
    if (
      raceState === RaceState.STARTING ||
      isRacingState(raceState) ||
      raceState === RaceState.HEAT_OVER ||
      raceState === RaceState.PAUSED
    ) {
      return true;
    }
  }

  return false;
}

export function calculateModalScale(
  windowWidth: number,
  windowHeight: number,
  targetWidth: number = 1600,
  targetHeight: number = 900,
): number {
  return Math.min(windowWidth / targetWidth, windowHeight / targetHeight);
}

export function getHeatHighlightColors(
  heat: Heat,
  getHighlightColor: (p: RaceParticipant | null | undefined) => string | null,
): string[] {
  const colors: string[] = [];
  for (const dhd of heat.heatDrivers) {
    if (dhd.participant && !isPlaceholderParticipant(dhd.participant)) {
      const color = getHighlightColor(dhd.participant);
      if (color && !colors.includes(color)) {
        colors.push(color);
      }
    }
  }
  return colors;
}

/**
 * Infers step-up boundaries from step-up participants or existing steps when no boundaries are set.
 */
export function inferBoundariesFromDrivers(heats: Heat[]): void {
  if (!heats || heats.length === 0) return;
  if (heats.some((h) => h.isStepUpBoundary)) {
    return;
  }
  for (let i = 0; i < heats.length - 1; i++) {
    const curHeat = heats[i];
    const nextHeat = heats[i + 1];
    const curHasStepUp = curHeat.heatDrivers.some((dhd) =>
      isStepUpParticipant(dhd.participant),
    );
    const nextHasStepUp = nextHeat.heatDrivers.some((dhd) =>
      isStepUpParticipant(dhd.participant),
    );
    if (!curHasStepUp && nextHasStepUp) {
      curHeat.isStepUpBoundary = true;
    } else if (curHeat.step && nextHeat.step && curHeat.step < nextHeat.step) {
      curHeat.isStepUpBoundary = true;
    }
  }
}

/**
 * Assigns sequential step numbers to all heats based on step-up boundaries.
 * When groups are present, steps are tracked independently per group.
 * Every heat is guaranteed to have a valid step (>= 1).
 */
export function assignStepNumbers(heats: Heat[], stepUp?: number): void {
  if (!heats || heats.length === 0) return;
  const hasStepUp =
    (stepUp != null && stepUp > 0) ||
    heats.some(
      (h) =>
        h.isStepUpBoundary ||
        (h.step && h.step > 1) ||
        h.heatDrivers?.some((d) => isStepUpParticipant(d.participant)),
    );
  if (!hasStepUp) return;

  const groupSteps = new Map<number, number>();
  for (let i = 0; i < heats.length; i++) {
    const h = heats[i];
    const grp = h.group || 0;
    const currentStep = groupSteps.get(grp) || 1;
    h.step = currentStep;
    if (h.isStepUpBoundary) {
      groupSteps.set(grp, currentStep + 1);
    }
  }
}
