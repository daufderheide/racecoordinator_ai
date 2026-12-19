import {
  Component,
  computed,
  input,
  OnInit,
  output,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** A small coloured chip on a card (a label, a class, a part). */
export interface OverviewChip {
  text: string;
  color?: string;
}

/** One number under the card, e.g. ELO 1548. */
export interface OverviewStat {
  labelKey: string;
  value: string;
}

/** A small coloured dot on a card, e.g. one per lane in its lane colour. */
export interface OverviewDot {
  color: string;
  /** A short text in the dot (a lane number). */
  text?: string;
  textColor?: string;
}

/** The overview's card style. */
export type OverviewLook = "helmet" | "car" | "icon";

/** One record (driver, team, car, track, race format, event, season) in the overview. */
export interface OverviewCard {
  id: string;
  name: string;
  sub: string;
  /** Avatar or car picture URL ("" = drawn placeholder). */
  image: string;
  /** The Material icon in the "icon" look (e.g. "route"). */
  icon?: string;
  /** A row of coloured dots under the name (e.g. the lanes). */
  dots?: OverviewDot[];
  chips: OverviewChip[];
  stats: OverviewStat[];
  /** Team members' avatars. */
  members?: string[];
  /** 1–3 shows a medal tag. */
  rank?: number;
  /** Filter ids this card matches (labels, classes). */
  filterKeys: string[];
  /** Values to sort on, by sort id. Numbers sort high first unless asc. */
  sortValues: Record<string, number | string>;
}

export interface OverviewFilter {
  id: string;
  label: string;
  color?: string;
}

export interface OverviewSort {
  id: string;
  labelKey: string;
  /** Low first (e.g. best lap). Text always sorts A–Z. */
  asc?: boolean;
}

/**
 * The overview every record editor (Drivers, Teams, Slotcars, Tracks, Race
 * formats, Events, Seasons) opens on: every record as a card (or a compact
 * list), with search, filters and sorting. A card opens its editor.
 */
@Component({
  standalone: true,
  selector: "app-entity-overview",
  templateUrl: "./entity-overview.component.html",
  styleUrls: ["./entity-overview.component.css"],
  imports: [FormsModule, TranslatePipe],
})
export class EntityOverviewComponent implements OnInit {
  cards = input<OverviewCard[]>([]);
  filters = input<OverviewFilter[]>([]);
  sorts = input<OverviewSort[]>([]);
  /** "helmet" (round avatars), "car" (wide pictures) or "icon" (a Material icon per card). */
  look = input<OverviewLook>("helmet");
  newKey = input.required<string>();
  searchKey = input.required<string>();
  countKey = input.required<string>();
  /** Remembers the list/cards choice per page. */
  storageKey = input.required<string>();
  disabled = input(false);

  open = output<string>();
  create = output<void>();

  readonly search = signal("");
  readonly filter = signal<string | null>(null);
  readonly sort = signal<string>("name");
  readonly view = signal<"cards" | "list">("cards");

  readonly shown = computed(() => {
    const q = this.search().trim().toLowerCase();
    const f = this.filter();
    const sortId = this.sort();
    const asc = this.sorts().find((s) => s.id === sortId)?.asc ?? false;
    const list = this.cards().filter(
      (c) =>
        (!f || c.filterKeys.includes(f)) &&
        (!q || `${c.name} ${c.sub}`.toLowerCase().includes(q)),
    );
    return [...list].sort((a, b) => {
      const va = a.sortValues[sortId];
      const vb = b.sortValues[sortId];
      if (typeof va === "number" && typeof vb === "number" && va !== vb) {
        return asc ? va - vb : vb - va;
      }
      return a.name.localeCompare(b.name);
    });
  });

  ngOnInit(): void {
    try {
      const saved = localStorage.getItem(`overview_view_${this.storageKey()}`);
      if (saved === "list" || saved === "cards") this.view.set(saved);
    } catch {
      // ignore
    }
  }

  setView(v: "cards" | "list"): void {
    this.view.set(v);
    try {
      localStorage.setItem(`overview_view_${this.storageKey()}`, v);
    } catch {
      // ignore
    }
  }

  toggleFilter(id: string | null): void {
    this.filter.set(this.filter() === id ? null : id);
  }
}
