import { Component, input, model, OnInit } from "@angular/core";
import { TranslatePipe } from "@app/pipes/translate.pipe";

/** Remembered for every editor with a side panel: fold it once, it stays folded. */
export const EDITOR_PANEL_COLLAPSED_KEY = "editor_side_panel_collapsed";

/**
 * Folds an editor's left column (the name and the section menu) into a slim rail, so the
 * settings get the full width. Put it first in the `.editor-panel`; the panel gets the
 * `panel-collapsed` class from `collapsed`.
 */
@Component({
  standalone: true,
  selector: "app-editor-panel-toggle",
  templateUrl: "./editor-panel-toggle.component.html",
  styleUrls: ["./editor-panel-toggle.component.css"],
  imports: [TranslatePipe],
})
export class EditorPanelToggleComponent implements OnInit {
  readonly collapsed = model(false);
  readonly storageKey = input(EDITOR_PANEL_COLLAPSED_KEY);

  ngOnInit(): void {
    try {
      if (localStorage.getItem(this.storageKey()) === "true") {
        this.collapsed.set(true);
      }
    } catch {
      // Storage unavailable: start open.
    }
  }

  toggle(): void {
    const next = !this.collapsed();
    this.collapsed.set(next);
    try {
      localStorage.setItem(this.storageKey(), String(next));
    } catch {
      // Storage unavailable: the choice lasts for this page only.
    }
  }
}
