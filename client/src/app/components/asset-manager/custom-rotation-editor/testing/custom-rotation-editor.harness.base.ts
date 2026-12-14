export abstract class CustomRotationEditorHarnessBase {
  static readonly hostSelector = "app-custom-rotation-editor";

  static readonly selectors = {
    editorContainer: ".page-container",
  };

  abstract exists(): Promise<boolean>;
}
