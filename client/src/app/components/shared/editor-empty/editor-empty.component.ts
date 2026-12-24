import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/**
 * What an editor shows when there is nothing to edit yet: says so and offers
 * to make the first one, instead of silently creating and saving a record.
 */
@Component({
  standalone: true,
  selector: "app-editor-empty",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    <div class="editor-empty" id="editor-empty">
      <span class="material-icons" aria-hidden="true">{{ icon() }}</span>
      <p>{{ textKey() | translate }}</p>
      <button type="button" class="card-add-btn" (click)="create.emit()">
        <span class="material-icons" aria-hidden="true">add</span
        >{{ createKey() | translate }}
      </button>
    </div>
  `,
  styleUrls: ["./editor-empty.component.css"],
})
export class EditorEmptyComponent {
  icon = input("inventory_2");
  textKey = input.required<string>();
  createKey = input.required<string>();
  create = output<void>();
}
