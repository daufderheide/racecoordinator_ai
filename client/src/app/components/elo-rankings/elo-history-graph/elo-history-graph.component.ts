import { CommonModule } from "@angular/common";
import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  LiveDriverRating,
  RatingHistoryPoint,
} from "@app/services/elo-rankings.service";
import { TranslationService } from "@app/services/translation.service";

export interface EloTimelineEvent {
  key: string;
  raceId: string;
  raceName: string;
  timestamp: number;
  isLive: boolean;
  x: number;
  primaryLabel: string;
  secondaryLabel: string;
  fullDateLabel: string;
}

export interface EloSeriesPoint {
  eventIndex: number;
  x: number;
  y: number;
  rating: number;
  deltaFromPrev: number | null;
  isLive: boolean;
}

export interface EloDriverSeries {
  key: string;
  name: string;
  color: string;
  backgroundColor: string;
  visible: boolean;
  latestRating: number;
  pathData: string;
  points: EloSeriesPoint[];
}

export interface EloHoverEntry {
  key: string;
  name: string;
  color: string;
  rating: number;
  deltaFromPrev: number | null;
}

const LINE_COLORS = [
  "#00e5ff",
  "#ffd700",
  "#34d399",
  "#e879f9",
  "#fb923c",
  "#38bdf8",
  "#fb7185",
  "#a3e635",
  "#a78bfa",
  "#2dd4bf",
];

const MAX_AUTO_VISIBLE_DRIVERS = 6;

@Component({
  standalone: true,
  selector: "app-elo-history-graph",
  templateUrl: "./elo-history-graph.component.html",
  styleUrls: ["./elo-history-graph.component.css"],
  imports: [CommonModule, TranslatePipe],
})
export class EloHistoryGraphComponent {
  rows = input<LiveDriverRating[]>([]);
  scope = input<"overall" | "race" | "season">("overall");
  viewFilter = input<"all" | "race">("all");
  raceName = input<string | undefined>(undefined);
  startRating = input<number>(1500);
  focusedKeys = input<string[] | null>(null);
  initialSelectedKeys = input<string[] | null>(null);
  raceSelected = output<EloTimelineEvent>();
  selectedKeysChange = output<string[] | null>();

  private translationService = inject(TranslationService, { optional: true });

  readonly svgWidth = 1120;
  readonly svgHeight = 320;
  readonly padding = { top: 28, right: 36, bottom: 78, left: 74 };
  readonly plotLeft = this.padding.left;
  readonly plotRight = this.svgWidth - this.padding.right;
  readonly plotTop = this.padding.top;
  readonly plotBottom = this.svgHeight - this.padding.bottom;
  readonly plotWidth = this.plotRight - this.plotLeft;
  readonly plotHeight = this.plotBottom - this.plotTop;

  hoveredDriverKey = signal<string | null>(null);
  hoveredEventIndex = signal<number | null>(null);
  private customSelection = signal<Set<string> | null>(null);
  private lastTabSignature = "";

  constructor() {
    effect(() => {
      const focusedSig = (this.focusedKeys() || []).join(",");
      const sig = `${this.scope()}:${this.viewFilter()}:${focusedSig}`;
      if (sig !== this.lastTabSignature) {
        const isInitial = this.lastTabSignature === "";
        this.lastTabSignature = sig;
        untracked(() => {
          const initialKeys = isInitial ? this.initialSelectedKeys() : null;
          this.customSelection.set(initialKeys ? new Set(initialKeys) : null);
          if (!isInitial) {
            this.selectedKeysChange.emit(null);
          }
          this.hoveredEventIndex.set(null);
          this.hoveredDriverKey.set(null);
        });
      }
    });
  }

  readonly rowsWithHistory = computed(() =>
    (this.rows() || []).filter((r) => (r.history?.length || 0) > 0),
  );

  readonly hasData = computed(() => this.rowsWithHistory().length > 0);

  readonly activeSelection = computed(() => {
    const custom = this.customSelection();
    const candidates = this.rowsWithHistory();
    if (custom !== null) {
      return custom;
    }
    const focused = this.focusedKeys();
    if (focused && focused.length > 0) {
      return new Set<string>(focused);
    }
    const defaults = new Set<string>();
    const sorted = [...candidates].sort(
      (a, b) => a.live_position - b.live_position,
    );
    for (const row of sorted.slice(0, MAX_AUTO_VISIBLE_DRIVERS)) {
      defaults.add(`${row.kind}:${row.id}`);
    }
    return defaults;
  });

  readonly timeline = computed<EloTimelineEvent[]>(() => {
    const eventMap = new Map<string, EloTimelineEvent>();
    for (const row of this.rowsWithHistory()) {
      for (const pt of row.history || []) {
        const key = this.eventKey(pt);
        if (!eventMap.has(key)) {
          eventMap.set(key, {
            key,
            raceId: pt.race_id || key,
            raceName: pt.race_name || pt.race_id || "",
            timestamp: pt.timestamp || 0,
            isLive: Boolean(pt.is_live),
            x: 0,
            primaryLabel: "",
            secondaryLabel: "",
            fullDateLabel: "",
          });
        }
      }
    }

    const events = Array.from(eventMap.values()).sort((a, b) => {
      if (a.isLive !== b.isLive) {
        return a.isLive ? 1 : -1;
      }
      if (a.timestamp !== b.timestamp) {
        return a.timestamp - b.timestamp;
      }
      return a.raceId.localeCompare(b.raceId);
    });

    const count = events.length;
    return events.map((ev, index) => {
      const x =
        count <= 1
          ? this.plotLeft + this.plotWidth / 2
          : this.plotLeft + (index / (count - 1)) * this.plotWidth;
      const dateStr = this.formatShortDate(ev.timestamp);
      const fullDate = this.formatFullDate(ev.timestamp);
      const liveText = this.translate("ELO_STATE_LIVE", "Live");
      const nameOrRace =
        ev.raceName ||
        this.raceName() ||
        this.translate("ELO_GRAPH_RACE", "Race");
      const primary = ev.isLive
        ? nameOrRace
          ? `${liveText}: ${this.clip(nameOrRace, 12)}`
          : liveText
        : this.clip(nameOrRace, 16);
      return {
        ...ev,
        x,
        primaryLabel: primary,
        secondaryLabel: dateStr || `#${index + 1}`,
        fullDateLabel: fullDate,
      };
    });
  });

  readonly visibleTickIndices = computed<number[]>(() => {
    const events = this.timeline();
    const n = events.length;
    if (n === 0) return [];
    if (n <= 7) {
      return events.map((_, idx) => idx);
    }
    const indices: number[] = [];
    const step = Math.ceil((n - 1) / 6);
    for (let i = 0; i < n - 1; i += step) {
      indices.push(i);
    }
    const lastIdx = n - 1;
    const prevIdx = indices[indices.length - 1];
    if (events[lastIdx].x - events[prevIdx].x < 92) {
      indices[indices.length - 1] = lastIdx;
    } else {
      indices.push(lastIdx);
    }
    return indices;
  });

  readonly yBounds = computed(() => {
    const selected = this.activeSelection();
    const hovered = this.hoveredDriverKey();
    const activeRows = this.rowsWithHistory().filter((r) => {
      const key = `${r.kind}:${r.id}`;
      return selected.has(key) || hovered === key;
    });
    const sourceRows =
      activeRows.length > 0 ? activeRows : this.rowsWithHistory();

    let minVal = Infinity;
    let maxVal = -Infinity;
    for (const row of sourceRows) {
      for (const pt of row.history || []) {
        if (pt.rating < minVal) minVal = pt.rating;
        if (pt.rating > maxVal) maxVal = pt.rating;
      }
    }

    const baseline = this.startRating();
    if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) {
      return { min: baseline - 50, max: baseline + 50 };
    }

    const pad = Math.max(10, (maxVal - minVal) * 0.15);
    const min = Math.floor((minVal - pad) / 10) * 10;
    const max = Math.ceil((maxVal + pad) / 10) * 10;
    if (max - min < 40) {
      const mid = Math.round((max + min) / 2);
      return { min: mid - 20, max: mid + 20 };
    }
    return { min, max };
  });

  readonly yTicks = computed<number[]>(() => {
    const { min, max } = this.yBounds();
    const span = max - min;
    const ticks: number[] = [];
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      ticks.push(Math.round(min + (span * i) / steps));
    }
    return ticks;
  });

  readonly startRefY = computed<number | null>(() => {
    const ref = this.startRating();
    const { min, max } = this.yBounds();
    if (ref < min || ref > max) return null;
    return this.scaleY(ref);
  });

  readonly series = computed<EloDriverSeries[]>(() => {
    const events = this.timeline();
    const indexByKey = new Map<string, number>();
    events.forEach((ev, idx) => indexByKey.set(ev.key, idx));

    const selected = this.activeSelection();
    const ordered = [...this.rowsWithHistory()].sort(
      (a, b) => a.live_position - b.live_position,
    );

    return ordered.map((row, idx) => {
      const key = `${row.kind}:${row.id}`;
      const color = LINE_COLORS[idx % LINE_COLORS.length];
      const rawPoints = (row.history || [])
        .map((pt) => ({
          eventIndex: indexByKey.get(this.eventKey(pt)) ?? -1,
          rating: pt.rating,
          isLive: Boolean(pt.is_live),
        }))
        .filter((p) => p.eventIndex >= 0)
        .sort((a, b) => a.eventIndex - b.eventIndex);

      const points: EloSeriesPoint[] = rawPoints.map((p, pIdx) => ({
        eventIndex: p.eventIndex,
        x: events[p.eventIndex].x,
        y: this.scaleY(p.rating),
        rating: p.rating,
        deltaFromPrev:
          pIdx > 0
            ? Math.round((p.rating - rawPoints[pIdx - 1].rating) * 10) / 10
            : null,
        isLive: p.isLive,
      }));

      const pathData =
        points.length > 0
          ? points
              .map(
                (pt, pIdx) =>
                  `${pIdx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`,
              )
              .join(" ")
          : "";

      return {
        key,
        name: row.name,
        color,
        backgroundColor: "#0a101a",
        visible: selected.has(key),
        latestRating: row.live_rating,
        pathData,
        points,
      };
    });
  });

  /** Rendered lines: all toggled-on series PLUS any hidden series currently hovered in legend. */
  readonly renderedSeries = computed(() => {
    const hovered = this.hoveredDriverKey();
    return this.series().filter((s) => s.visible || s.key === hovered);
  });

  readonly hoveredEvent = computed<EloTimelineEvent | null>(() => {
    const idx = this.hoveredEventIndex();
    const events = this.timeline();
    if (idx === null || idx < 0 || idx >= events.length) return null;
    return events[idx];
  });

  readonly hoveredEntries = computed<EloHoverEntry[]>(() => {
    const idx = this.hoveredEventIndex();
    if (idx === null) return [];
    const entries: EloHoverEntry[] = [];
    for (const s of this.renderedSeries()) {
      const match = s.points.find((p) => p.eventIndex === idx);
      if (match) {
        entries.push({
          key: s.key,
          name: s.name,
          color: s.color,
          rating: match.rating,
          deltaFromPrev: match.deltaFromPrev,
        });
      }
    }
    return entries.sort((a, b) => b.rating - a.rating);
  });

  readonly allSelected = computed(() => {
    const all = this.series();
    return all.length > 0 && all.every((s) => s.visible);
  });

  scaleY(rating: number): number {
    const { min, max } = this.yBounds();
    const span = max - min || 1;
    const ratio = (rating - min) / span;
    return this.plotBottom - ratio * this.plotHeight;
  }

  getHitColLeft(index: number): number {
    const events = this.timeline();
    if (events.length <= 1) return this.plotLeft;
    if (index === 0) return this.plotLeft;
    return (events[index - 1].x + events[index].x) / 2;
  }

  getHitColWidth(index: number): number {
    const events = this.timeline();
    if (events.length <= 1) return this.plotWidth;
    const left = this.getHitColLeft(index);
    const right =
      index === events.length - 1
        ? this.plotRight
        : (events[index].x + events[index + 1].x) / 2;
    return Math.max(8, right - left);
  }

  isDriverVisible(key: string): boolean {
    return this.activeSelection().has(key);
  }

  onLegendClick(key: string): void {
    const next = new Set(this.activeSelection());
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    this.customSelection.set(next);
    this.selectedKeysChange.emit(Array.from(next));
  }

  onLegendDblClick(key: string): void {
    const current = this.activeSelection();
    const all = this.series();
    const next =
      current.size === 1 && current.has(key)
        ? new Set(all.map((s) => s.key))
        : new Set([key]);
    this.customSelection.set(next);
    this.selectedKeysChange.emit(Array.from(next));
  }

  selectTopDrivers(): void {
    this.customSelection.set(null);
    this.selectedKeysChange.emit(null);
  }

  selectAllDrivers(): void {
    const next = new Set(this.series().map((s) => s.key));
    this.customSelection.set(next);
    this.selectedKeysChange.emit(Array.from(next));
  }

  formatDelta(val: number | null): string {
    if (val === null) return "";
    const fixed = val.toFixed(1);
    return val > 0 ? `+${fixed}` : fixed;
  }

  private eventKey(pt: RatingHistoryPoint): string {
    if (pt.is_live) return "__live__";
    return pt.race_id || `${pt.timestamp}:${pt.race_name || ""}`;
  }

  private formatShortDate(timestamp: number): string {
    if (!timestamp || timestamp <= 0) return "";
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(timestamp));
    } catch {
      return "";
    }
  }

  private formatFullDate(timestamp: number): string {
    if (!timestamp || timestamp <= 0) return "";
    try {
      return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(timestamp));
    } catch {
      return "";
    }
  }

  private clip(text: string, maxLen: number): string {
    const trimmed = text.trim();
    if (trimmed.length <= maxLen) return trimmed;
    return `${trimmed.slice(0, maxLen - 1)}…`;
  }

  private translate(key: string, fallback: string): string {
    if (!this.translationService) return fallback;
    const translated = this.translationService.translate(key);
    return translated && translated !== key ? translated : fallback;
  }
}
