import { generateUniqueCarName } from "@app/components/car-editor/car-editor.helper";
import {
  DiffFieldDescriptor,
  DiffReviewController,
} from "@app/components/shared/editor-diff-review/diff-review.controller";
import {
  buildRegistryUiTargets,
  resolvePageAssistantHelpSteps,
  StandardDiffReviewCoordinator,
} from "@app/components/shared/editor-diff-review/diff-review-assistant.utils";
import { Car } from "@app/models/car";
import {
  AllowedFieldSpec,
  AssistantEditorContext,
  ProposedChange,
} from "@app/services/assistant.service";

export const CAR_ASSISTANT_ALLOWED_FIELDS: AllowedFieldSpec[] = [
  { path: "name", type: "string", label: "Slotcar Name" },
  { path: "brand", type: "string", label: "Brand / Maker" },
  { path: "carClass", type: "string", label: "Car Class" },
  {
    path: "scale",
    type: "string",
    label: "Car Scale",
    enumValues: ["", "1/24", "1/32", "1/43", "1/64", "other"],
  },
  { path: "motor", type: "string", label: "Motor" },
  { path: "magnet", type: "string", label: "Magnet" },
  { path: "chassis", type: "string", label: "Chassis" },
  { path: "gears", type: "string", label: "Gears" },
  { path: "tyres", type: "string", label: "Tyres / Tires" },
  { path: "modified", type: "boolean", label: "Modified / Stock" },
  { path: "notes", type: "string", label: "Notes" },
];

export const CAR_DIFF_DESCRIPTORS: Record<string, DiffFieldDescriptor> = {
  name: { label: "Car Name", sectionId: "car-profile-panel" },
  brand: { label: "Brand / Maker", sectionId: "car-profile-panel" },
  carClass: { label: "Class", sectionId: "car-profile-panel" },
  scale: { label: "Car Scale", sectionId: "car-profile-panel" },
  motor: { label: "Motor", sectionId: "car-setup-section" },
  magnet: { label: "Magnet", sectionId: "car-setup-section" },
  chassis: { label: "Chassis", sectionId: "car-setup-section" },
  gears: { label: "Gears", sectionId: "car-setup-section" },
  tyres: { label: "Tyres", sectionId: "car-setup-section" },
  modified: { label: "Modified", sectionId: "car-setup-section" },
  notes: { label: "Notes", sectionId: "car-notes-section" },
};

function withUniqueCarName(
  host: any,
  changes: ProposedChange[],
  createNew?: boolean,
): ProposedChange[] {
  const allCars: any[] = host.allCars || [];
  const competing = createNew
    ? allCars
    : allCars.filter((c) => c.entity_id !== host.editingCar?.entity_id);
  return DiffReviewController.resolveUniqueNameProposal(changes, (name) =>
    generateUniqueCarName(name, competing, false),
  );
}

/** Creates the Assistant coordinator and EditorContext for CarEditorComponent. */
export function createCarAssistantHelper(host: any): {
  coordinator: StandardDiffReviewCoordinator<Car>;
  context: AssistantEditorContext;
} {
  const coordinator = new StandardDiffReviewCoordinator<Car>({
    page: "car-editor",
    controller: host.diffReview,
    descriptors: CAR_DIFF_DESCRIPTORS,
    getEditingEntity: () => host.editingCar,
    setEditingEntity: (c) => {
      host.editingCar = c;
    },
    createInMemoryTemplate: () => {
      const unique = generateUniqueCarName(
        "New Slotcar",
        host.allCars || [],
        false,
      );
      return new Car("new", unique);
    },
    resolveUniqueChanges: (changes, createNew) =>
      withUniqueCarName(host, changes, createNew),
    captureSnapshot: () => ({
      editingCar: host.editingCar,
      originalCar: host.originalCar,
      selectedCar: host.selectedCar,
      selectedCarId: host.selectedCarId,
      isEditMode: host.isEditMode,
      defaultCarName: host.defaultCarName,
    }),
    restoreSnapshot: (snap) => {
      host.editingCar = snap.editingCar;
      host.originalCar = snap.originalCar;
      host.selectedCar = snap.selectedCar;
      host.selectedCarId = snap.selectedCarId;
      host.isEditMode = snap.isEditMode;
      host.defaultCarName = snap.defaultCarName;
      host.undoManager?.resetTracking?.(snap.editingCar);
    },
    ensureEditMode: () => {
      host.isEditMode = true;
    },
    commitCreatedEntity: () => {
      host.isEditMode = true;
      host.selectedCarId = "new";
      host.updateCar?.(false, true);
    },
    onChangesApplied: () => {
      host.captureState?.();
    },
    assistantService: host.assistantService,
    cdr: host.cdr,
  });

  const context: AssistantEditorContext = {
    page: "car-editor",
    getEditorState: () => host.editingCar || null,
    allowedFields: CAR_ASSISTANT_ALLOWED_FIELDS,
    getHelpSteps: () => host.getHelpSteps(),
    getUiTargets: () =>
      buildRegistryUiTargets("car-editor", host.translationService),
    resolveHelpSteps: (ids, msg) =>
      resolvePageAssistantHelpSteps(
        "car-editor",
        ids,
        () => host.getHelpSteps(),
        msg,
        host.translationService,
      ),
    filterProposedChanges: (changes, options) =>
      coordinator.filterProposedChanges(changes, options),
    startReview: (changes, options) =>
      coordinator.beginReview(changes, options),
  };

  return { coordinator, context };
}
