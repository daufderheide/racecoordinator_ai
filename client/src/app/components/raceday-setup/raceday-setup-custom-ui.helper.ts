import { ComponentRef, ViewContainerRef } from "@angular/core";
import { DynamicComponentService } from "@app/services/dynamic-component.service";
import { FileSystemService } from "@app/services/file-system.service";
import { LoggerService } from "@app/services/logger.service";

import { CustomUiBaseComponent } from "./custom-ui-base.component";

/**
 * Loads custom HTML/CSS/TS files for RacedaySetup and instantiates the
 * dynamic component inside the provided ViewContainerRef.
 */
export async function loadCustomRacedaySetupComponent(
  fileSystem: FileSystemService,
  dynamicComponentService: DynamicComponentService,
  logger: LoggerService,
  container: ViewContainerRef,
  subfolder?: string,
): Promise<ComponentRef<any>> {
  try {
    const html = await fileSystem.getCustomFile(
      "raceday-setup.component.html",
      subfolder,
    );
    let css = "";
    try {
      css = await fileSystem.getCustomFile(
        "raceday-setup.component.css",
        subfolder,
      );
    } catch (e) {
      logger.debug(
        "No custom CSS found or could not be read, fetching default stylesheet...",
      );
      try {
        const response = await fetch(
          "/assets/default-styles/raceday-setup/default-raceday-setup.component.css",
        );
        if (response.ok) {
          css = await response.text();
        }
      } catch (fetchErr) {
        logger.warn(
          "Failed to fetch default stylesheet for raceday-setup",
          fetchErr,
        );
      }
    }

    let tsCode = "";
    try {
      tsCode = await fileSystem.getCustomFile(
        "raceday-setup.component.ts",
        subfolder,
      );
    } catch (e) {
      logger.debug("No custom TS found");
    }

    const componentType = await dynamicComponentService.createDynamicComponent(
      CustomUiBaseComponent,
      html,
      css,
      tsCode,
    );
    return container.createComponent(componentType);
  } catch (e: any) {
    const errorMsg = e instanceof Error ? e.message : "Unknown error";
    if (errorMsg.includes("Permission denied")) {
      throw new Error(
        "Permission denied to access custom files. Please re-select the folder.",
      );
    } else if (errorMsg.includes("not found")) {
      throw new Error(`Required file not found in custom folder: ${e.message}`);
    }
    throw e;
  }
}
