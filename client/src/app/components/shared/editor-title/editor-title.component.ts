import { NgTemplateOutlet } from "@angular/common";
import {
  AfterViewChecked,
  ChangeDetectorRef,
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  input,
  OnDestroy,
  output,
  ViewChild,
} from "@angular/core";
import { BrowserNavigationComponent } from "@app/components/shared/browser-navigation/browser-navigation.component";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import { MainMenuComponent } from "@app/components/shared/main-menu/main-menu.component";
import { PreviewBadgeComponent } from "@app/components/shared/preview-badge/preview-badge.component";
import { ToolbarComponent } from "@app/components/shared/toolbar/toolbar.component";
import { UndoManager } from "@app/components/shared/undo-redo-controls/undo-manager";
import { Settings } from "@app/models/settings";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { GuideStep, HelpService } from "@app/services/help.service";
import {
  KeyboardShortcutsService,
  ShortcutRow,
} from "@app/services/keyboard-shortcuts.service";

/** Above this many records the record picker gets a find box. */
export const EDITOR_PICKER_SEARCH_THRESHOLD = 6;

@Component({
  standalone: true,
  selector: "app-editor-title",
  templateUrl: "./editor-title.component.html",
  styleUrls: ["./editor-title.component.css"],
  imports: [
    ToolbarComponent,
    TranslatePipe,
    BrowserNavigationComponent,
    CustomSelectComponent,
    CustomOptionComponent,
    PreviewBadgeComponent,
    MainMenuComponent,
    NgTemplateOutlet,
  ],
})
export class EditorTitleComponent implements AfterViewChecked, OnDestroy {
  @ViewChild(ToolbarComponent) toolbar!: ToolbarComponent;
  private helpService = inject(HelpService, { optional: true });
  titleKey = input("");
  /**
   * Shows the main menu bar (Home, Race Setup, ...) and the logo in the title
   * row, with the page's own tools in a slim row underneath. Off inside dialogs.
   */
  showMainMenu = input(true);
  /**
   * The record picker ("Editing: ‹ name ▾ › 1/8") at the left of the tool row:
   * names the record being edited and switches to another one (with a find box
   * in long lists).
   */
  showItemNav = input(true);
  /** Marks the whole editor as a preview feature (see PreviewBadgeComponent). */
  showPreviewBadge = input(false);
  selectorTooltipKey = input<string>("EDITOR_OBJECT_SELECTOR_TOOLTIP");
  itemName = input<string | undefined>(undefined);
  trimmedItemName = computed(() => {
    const name = this.itemName();
    return name && name.trim() ? name.trim() : "";
  });
  items = input<{ id: string; name: string }[]>([]);
  longestItemName = computed(() => {
    const list = this.items();
    if (!list || list.length === 0) return "";
    let longest = "";
    for (const item of list) {
      const name = item?.name ? item.name.trim() : "";
      if (name.length > longest.length) {
        longest = name;
      }
    }
    return longest;
  });
  selectedId = input<string | undefined>(undefined);
  /**
   * The words in front of the record picker ("Editing:" / "Viewing:"), so it is always clear
   * which record the page is showing or changing. Empty editingLabelKey hides it.
   */
  editingLabelKey = input("EDITOR_EDITING_LABEL");
  viewingLabelKey = input("EDITOR_VIEWING_LABEL");
  activeLabelKey = computed(() => {
    if (!this.editingLabelKey()) return "";
    return this.showEdit() && !this.isEditMode()
      ? this.viewingLabelKey()
      : this.editingLabelKey();
  });
  /**
   * The button back to the overview of all records ("All teams"), at the start of the tool
   * row. Empty (the default) hides it; pages without an overview leave it out.
   */
  overviewKey = input("");
  disabledOverview = input(false);
  /** The picker gets a find box once the list is longer than this. */
  readonly searchThreshold = EDITOR_PICKER_SEARCH_THRESHOLD;
  pickerSearchable = computed(() => this.items().length > this.searchThreshold);
  /** The picker shows this for a record that isn't saved yet (and so isn't in the list). */
  pickerPlaceholder = computed(() =>
    this.currentIndex() < 0 ? this.trimmedItemName() : "",
  );
  isEditMode = input(false);
  showEdit = input(false);
  disabledEdit = input(false);
  showExpandCollapse = input(false);
  allExpanded = input(false);
  undoManager = input<UndoManager<any>>();
  showUndo = input(true);
  showRedo = input(true);
  showHelp = input(true);
  showHelpCenter = input(false);
  helpCenterTitleKey = input("ELO_BTN_HELP");
  showCopy = input(false);
  disabledCopy = input(false);
  copyDisabledTooltipKey = input("");
  showAdd = input(false);
  showDelete = input(false);
  disabledDelete = input(false);
  showRegenerate = input(false);
  disabledRegenerate = input(false);
  showLaneCheck = input(false);
  disabledLaneCheck = input(false);
  isHeatsEqual = input<boolean | undefined>(undefined);
  showImport = input(false);
  showExport = input(false);
  importTitleKey = input("DBM_BTN_IMPORT");
  importHelpTitleKey = input("TOOLBAR_HELP_IMPORT_TITLE");
  importHelpContentKey = input("TOOLBAR_HELP_IMPORT_CONTENT");
  importRc1TitleKey = input("AM_BTN_IMPORT_RC1_ROTATION");
  importRc1Icon = input("file_download");
  exportTitleKey = input("DBM_BTN_EXPORT");
  exportHelpTitleKey = input("TOOLBAR_HELP_EXPORT_TITLE");
  exportHelpContentKey = input("TOOLBAR_HELP_EXPORT_CONTENT");
  disabledImport = input(false);
  disabledImportRc1 = input(false);
  disabledExport = input(false);
  showReset = input(false);
  resetTitleKey = input("UI_EDITOR_RESET_LAYOUT_DEFAULTS");
  resetDisabledTooltipKey = input("");
  disabledReset = input(false);
  showClear = input(false);
  clearTitleKey = input("UI_EDITOR_CLEAR_LAYOUT");
  clearDisabledTooltipKey = input("");
  disabledClear = input(false);
  marginTop = input<number>(0);
  marginBottom = input<number>(0);
  isSaving = input(false);

  showZoom = input(false);
  zoomLevel = input(100);

  helpSteps = input<GuideStep[]>([]);
  helpTitle = input("");
  helpRecordName = input<keyof Settings>();

  help = output<void>();
  helpCenter = output<void>();
  copy = output<void>();
  add = output<void>();
  delete = output<void>();
  regenerate = output<void>();
  laneCheck = output<void>();
  import = output<void>();
  importRc1 = output<void>();
  export = output<void>();
  reset = output<void>();
  clear = output<void>();
  zoomLevelChange = output<number>();
  selectedIdChange = output<string>();
  edit = output<void>();
  expandCollapse = output<void>();
  overview = output<void>();

  currentIndex = computed(() => {
    const currentId = this.selectedId();
    const list = this.items();
    if (!currentId || !list || list.length === 0) return -1;
    return list.findIndex((i) => i.id === currentId);
  });

  hasPrevious = computed(() => {
    return this.currentIndex() > 0;
  });

  hasNext = computed(() => {
    const idx = this.currentIndex();
    return idx >= 0 && idx < this.items().length - 1;
  });

  constructor(private cdr: ChangeDetectorRef) {
    const unregister = inject(KeyboardShortcutsService).register(
      "editor-title",
      () => [
        {
          id: "editor",
          icon: "edit_note",
          title: "KS_GROUP_THIS_PAGE",
          rows: this.shortcutRows(),
        },
      ],
    );
    inject(DestroyRef).onDestroy(unregister);
  }

  /** The editor shortcuts this page offers, for the shortcuts sheet. */
  shortcutRows(): ShortcutRow[] {
    const rows: ShortcutRow[] = [];
    if (this.showItemNav() && this.items().length > 1) {
      rows.push({ label: "KS_PREV_ITEM", keys: ["←", "[", "Q"] });
      rows.push({ label: "KS_NEXT_ITEM", keys: ["→", "]", "E"] });
    }
    if (this.showEdit()) rows.push({ label: "KS_EDIT", keys: ["Ctrl+E"] });
    if (this.showUndo()) rows.push({ label: "KS_UNDO", keys: ["Ctrl+Z"] });
    if (this.showRedo()) {
      rows.push({ label: "KS_REDO", keys: ["Ctrl+Y", "Ctrl+Shift+Z"] });
    }
    if (this.showExpandCollapse()) {
      rows.push({ label: "KS_EXPAND_ALL", keys: ["X"] });
    }
    return rows;
  }

  ngOnDestroy() {
    if (this.helpService?.isVisible) {
      this.helpService.endGuide();
    }
  }

  ngAfterViewChecked() {
    // This can help with NG0100 when translations load late
    this.cdr.detectChanges();
  }

  onEdit() {
    this.edit.emit();
  }

  onSelectionChange(id: string) {
    this.selectedIdChange.emit(id);
  }

  selectPrevious() {
    if (this.isEditMode() || !this.hasPrevious()) return;
    const prevItem = this.items()[this.currentIndex() - 1];
    if (prevItem) {
      this.onSelectionChange(prevItem.id);
    }
  }

  selectNext() {
    if (this.isEditMode() || !this.hasNext()) return;
    const nextItem = this.items()[this.currentIndex() + 1];
    if (nextItem) {
      this.onSelectionChange(nextItem.id);
    }
  }

  onExpandCollapse() {
    this.expandCollapse.emit();
  }

  onOverview() {
    if (this.disabledOverview()) return;
    this.overview.emit();
  }

  @HostListener("window:keydown", ["$event"])
  handleKeyDown(event: KeyboardEvent) {
    // Suppress if any modal dialog or guided help is open
    if (
      document.querySelector(".modal-backdrop") ||
      document.querySelector(".help-overlay-container") ||
      this.helpService?.isVisible
    ) {
      return;
    }

    const isCmdOrCtrl = event.metaKey || event.ctrlKey;

    // Toggle Edit / View Mode: Cmd/Ctrl+E
    if (
      isCmdOrCtrl &&
      !event.shiftKey &&
      !event.altKey &&
      (event.key === "e" || event.key === "E")
    ) {
      if (this.showEdit() && !this.disabledEdit() && !this.isSaving()) {
        event.preventDefault();
        this.onEdit();
      }
      return;
    }

    if (this.isEditMode()) return;

    // Suppress if focus is in an input or editable field
    const activeEl = document.activeElement;
    if (
      activeEl &&
      (activeEl.tagName === "INPUT" ||
        activeEl.tagName === "TEXTAREA" ||
        activeEl.tagName === "SELECT" ||
        (activeEl as HTMLElement).isContentEditable)
    ) {
      return;
    }

    // Never interfere with system shortcuts (Cmd/Ctrl)
    if (isCmdOrCtrl) return;

    const key = event.key.toLowerCase();

    // Next Object: ArrowRight, ], e
    if (event.key === "ArrowRight" || event.key === "]" || key === "e") {
      if (this.hasNext()) {
        event.preventDefault();
        this.selectNext();
      }
      return;
    }

    // Previous Object: ArrowLeft, [, q
    if (event.key === "ArrowLeft" || event.key === "[" || key === "q") {
      if (this.hasPrevious()) {
        event.preventDefault();
        this.selectPrevious();
      }
      return;
    }

    // Toggle Expand/Collapse All: x
    if (key === "x" && this.showExpandCollapse()) {
      event.preventDefault();
      this.onExpandCollapse();
      return;
    }
  }

  onHelp() {
    this.help.emit();
  }

  onHelpCenter() {
    this.helpCenter.emit();
  }

  onCopy() {
    this.copy.emit();
  }

  onAdd() {
    this.add.emit();
  }

  onDelete() {
    this.delete.emit();
  }

  onRegenerate() {
    this.regenerate.emit();
  }

  onLaneCheck() {
    this.laneCheck.emit();
  }

  onImport() {
    this.import.emit();
  }

  onImportRc1() {
    this.importRc1.emit();
  }

  onExport() {
    this.export.emit();
  }

  onReset() {
    this.reset.emit();
  }

  onClear() {
    this.clear.emit();
  }

  onZoomLevelChange(level: number) {
    this.zoomLevelChange.emit(level);
  }
}
