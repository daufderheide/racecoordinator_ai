import { ProposedChange } from "@app/services/assistant.service";

export type DiffReviewStatus = "pending" | "accepted" | "rejected";

export interface DiffReviewItem {
  path: string;
  label: string;
  sectionId?: string;
  currentValue: any;
  proposedValue: any;
  currentDisplay: string;
  proposedDisplay: string;
  reason?: string;
  status: DiffReviewStatus;
}

export interface DiffFieldDescriptor {
  label: string;
  sectionId?: string;
  formatValue?: (value: any) => string;
}

/**
 * Coordinates the Diff-Only Review Mode for an editor component, modeled after
 * inspector-shell's `onlyChanged` view: filters editor sections/fields down to
 * only the proposed changes, lets the user accept or reject each change, and
 * returns the accepted changes when finishing the review.
 */
export class DiffReviewController {
  isReviewing = false;
  items: DiffReviewItem[] = [];

  static filterEffectiveProposals(
    proposals: ProposedChange[] | undefined,
    readCurrent: (path: string) => any,
    descriptors: Record<string, DiffFieldDescriptor>,
  ): ProposedChange[] {
    const effective: ProposedChange[] = [];
    for (const proposal of proposals || []) {
      const desc = descriptors[proposal.path];
      if (!desc) continue;
      const currentValue = readCurrent(proposal.path);
      if (
        DiffReviewController.valuesEqualStatic(currentValue, proposal.value)
      ) {
        continue;
      }
      effective.push(proposal);
    }
    return effective;
  }

  /** Rewrites a proposed entity `name` with a `_#` suffix when it collides with existing items. */
  static resolveUniqueNameProposal(
    proposals: ProposedChange[] | undefined,
    generateUnique: (requestedName: string) => string,
  ): ProposedChange[] {
    return (proposals || []).map((proposal) => {
      if (proposal.path !== "name" || typeof proposal.value !== "string") {
        return proposal;
      }
      const trimmed = proposal.value.trim();
      if (!trimmed) return proposal;
      const uniqueName = generateUnique(trimmed);
      return uniqueName !== proposal.value
        ? { ...proposal, value: uniqueName }
        : proposal;
    });
  }

  beginReview(
    proposals: ProposedChange[],
    readCurrent: (path: string) => any,
    descriptors: Record<string, DiffFieldDescriptor>,
  ): boolean {
    const built: DiffReviewItem[] = [];
    for (const proposal of DiffReviewController.filterEffectiveProposals(
      proposals,
      readCurrent,
      descriptors,
    )) {
      const desc = descriptors[proposal.path];
      const currentValue = readCurrent(proposal.path);
      const fmt = desc.formatValue || ((v: any) => this.defaultFormat(v));
      built.push({
        path: proposal.path,
        label: desc.label,
        sectionId: desc.sectionId,
        currentValue,
        proposedValue: proposal.value,
        currentDisplay: fmt(currentValue),
        proposedDisplay: fmt(proposal.value),
        reason: proposal.reason,
        status: "pending",
      });
    }
    this.items = built;
    this.isReviewing = built.length > 0;
    return this.isReviewing;
  }

  hasField(path: string): boolean {
    if (!this.isReviewing) return true;
    return this.items.some((item) => item.path === path);
  }

  hasAnyField(paths: string[]): boolean {
    if (!this.isReviewing) return true;
    return paths.some((p) => this.hasField(p));
  }

  hasSection(sectionId: string): boolean {
    if (!this.isReviewing) return true;
    return this.items.some((item) => item.sectionId === sectionId);
  }

  getItem(path: string): DiffReviewItem | undefined {
    return this.items.find((item) => item.path === path);
  }

  effectiveValue<T>(path: string, fallback: T): T {
    if (!this.isReviewing) return fallback;
    const item = this.getItem(path);
    return item !== undefined ? (item.proposedValue as T) : fallback;
  }

  accept(path: string): void {
    const item = this.getItem(path);
    if (item) item.status = "accepted";
  }

  reject(path: string): void {
    const item = this.getItem(path);
    if (item) item.status = "rejected";
  }

  acceptAll(): void {
    for (const item of this.items) {
      item.status = "accepted";
    }
  }

  rejectAll(): void {
    for (const item of this.items) {
      item.status = "rejected";
    }
  }

  get acceptedCount(): number {
    return this.items.filter((i) => i.status === "accepted").length;
  }

  get rejectedCount(): number {
    return this.items.filter((i) => i.status === "rejected").length;
  }

  get pendingCount(): number {
    return this.items.filter((i) => i.status === "pending").length;
  }

  finishReview(): DiffReviewItem[] {
    const accepted = this.items.filter((i) => i.status === "accepted");
    this.isReviewing = false;
    this.items = [];
    return accepted;
  }

  cancelReview(): void {
    this.isReviewing = false;
    this.items = [];
  }

  private static valuesEqualStatic(a: any, b: any): boolean {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (typeof a === "object" || typeof b === "object") {
      try {
        return JSON.stringify(a) === JSON.stringify(b);
      } catch {
        return false;
      }
    }
    return false;
  }

  private defaultFormat(v: any): string {
    if (v === null || v === undefined || v === "") return "—";
    if (Array.isArray(v)) return `[${v.length} items]`;
    if (typeof v === "object") return JSON.stringify(v);
    return String(v);
  }
}
