import "zone.js/testing";
import { getTestBed } from "@angular/core/testing";
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting,
} from "@angular/platform-browser-dynamic/testing";

// Prevent accidental file downloads to host disk during automated tests
if (typeof HTMLAnchorElement !== "undefined") {
  const originalAnchorClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    if (this.hasAttribute("download") || this.download) {
      return;
    }
    return originalAnchorClick.apply(this, arguments as any);
  };
}

import { LayoutBackgroundComponent } from "./app/components/shared/layout-background/layout-background.component";
import { ConverterCache } from "./app/converters/converter_cache";
import { CustomUiService } from "./app/services/custom-ui.service";
import { TranslationService } from "./app/services/translation.service";

// First, initialize the Angular testing environment.
getTestBed().initTestEnvironment(
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting(),
);

// Reset all converter caches before each test to prevent static cache pollution between tests
beforeEach(() => {
  ConverterCache.clearAll();
  CustomUiService.clearSnapshot();
  TranslationService.clearSnapshot();
  LayoutBackgroundComponent.clearDecodedCache();
});

afterEach(() => {
  CustomUiService.clearSnapshot();
  TranslationService.clearSnapshot();
  LayoutBackgroundComponent.clearDecodedCache();
});

// Then we find all the tests.
declare const require: {
  context(
    path: string,
    deep?: boolean,
    filter?: RegExp,
  ): {
    keys(): string[];
    <T>(id: string): T;
  };
};
const context = require.context("./", true, /\.spec\.ts$/);
// And load the modules.
context.keys().map(context);

// Also discover and execute test specs co-located within custom_widgets
const customWidgetsContext = require.context(
  "../../custom_widgets",
  true,
  /\.spec\.ts$/,
);
customWidgetsContext.keys().map(customWidgetsContext);
