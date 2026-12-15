import { CommonModule } from "@angular/common";
import { Component, input, output } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

import { DiffReviewItem } from "./diff-review.controller";

@Component({
  standalone: true,
  selector: "app-editor-diff-control",
  imports: [CommonModule, TranslatePipe],
  host: {
    "[style.display]": "item() ? 'block' : 'none'",
  },
  template: `
    @if (item(); as diff) {
      <div
        class="diff-field-chip"
        [attr.data-diff-status]="diff.status"
        [attr.data-diff-path]="diff.path"
      >
        <div class="diff-values">
          <span class="diff-old" [title]="'ASSISTANT_DIFF_CURRENT' | translate">
            {{ diff.currentDisplay }}
          </span>
          <span class="material-icons diff-arrow">arrow_forward</span>
          <span
            class="diff-new"
            [title]="'ASSISTANT_DIFF_PROPOSED' | translate"
          >
            {{ diff.proposedDisplay }}
          </span>
          @if (diff.reason) {
            <span class="diff-reason">{{ diff.reason }}</span>
          }
        </div>
        <div class="diff-toggle-actions">
          <button
            type="button"
            class="diff-icon-btn accept"
            [class.active]="diff.status === 'accepted'"
            [title]="'ASSISTANT_DIFF_ACCEPT' | translate"
            [attr.aria-label]="'ASSISTANT_DIFF_ACCEPT' | translate"
            (click)="accept.emit(diff.path)"
          >
            <span class="material-icons">check</span>
          </button>
          <button
            type="button"
            class="diff-icon-btn reject"
            [class.active]="diff.status === 'rejected'"
            [title]="'ASSISTANT_DIFF_REJECT' | translate"
            [attr.aria-label]="'ASSISTANT_DIFF_REJECT' | translate"
            (click)="reject.emit(diff.path)"
          >
            <span class="material-icons">close</span>
          </button>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .diff-field-chip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 6px;
        padding: 6px 10px;
        border-radius: 6px;
        background: rgba(15, 23, 42, 0.7);
        border: 1px solid rgba(56, 189, 248, 0.35);
        font-size: 0.82rem;
      }
      .diff-field-chip[data-diff-status="accepted"] {
        border-color: rgba(34, 197, 94, 0.65);
        background: rgba(34, 197, 94, 0.12);
      }
      .diff-field-chip[data-diff-status="rejected"] {
        border-color: rgba(239, 68, 68, 0.5);
        background: rgba(239, 68, 68, 0.08);
        opacity: 0.72;
      }
      .diff-values {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .diff-old {
        color: #94a3b8;
        text-decoration: line-through;
      }
      .diff-arrow {
        font-size: 14px;
        color: #38bdf8;
      }
      .diff-new {
        color: #4ade80;
        font-weight: 600;
      }
      .diff-reason {
        color: #cbd5e1;
        font-style: italic;
        margin-left: 4px;
      }
      .diff-toggle-actions {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .diff-icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        background: transparent;
        border: 1px solid transparent;
        border-radius: 6px;
        cursor: pointer;
        color: #94a3b8;
      }
      .diff-icon-btn .material-icons {
        font-size: 17px;
      }
      .diff-icon-btn.accept:hover,
      .diff-icon-btn.accept.active {
        background: rgba(34, 197, 94, 0.2);
        color: #4ade80;
        border-color: rgba(34, 197, 94, 0.45);
      }
      .diff-icon-btn.reject:hover,
      .diff-icon-btn.reject.active {
        background: rgba(239, 68, 68, 0.15);
        color: #ef4444;
        border-color: rgba(239, 68, 68, 0.45);
      }
    `,
  ],
})
export class EditorDiffFieldControlComponent {
  item = input<DiffReviewItem | undefined>(undefined);
  accept = output<string>();
  reject = output<string>();
}
