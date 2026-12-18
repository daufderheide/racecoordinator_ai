import { LayoutBackgroundComponent } from "./app/components/shared/layout-background/layout-background.component";
import { ConverterCache } from "./app/converters/converter_cache";
import { CustomUiService } from "./app/services/custom-ui.service";
import { TranslationService } from "./app/services/translation.service";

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

// Reset static caches and cross-window snapshots before and after every spec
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
