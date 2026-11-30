import {
  allFields,
  isFieldVisible,
} from "@app/components/ui-editor/inspector-kit/inspector-schema";

import { WIDGET_SCHEMAS } from "./widget-schemas";

describe("timer schema", () => {
  // The Timer reads these settings to switch off its digit glow and inner shadow (#1212). They
  // went missing from the Widget Configuration panel once already (#1277).
  for (const key of ["timerGlow", "timerInnerShadow"]) {
    it(`offers the ${key} switch, on by default`, () => {
      const field: any = allFields(WIDGET_SCHEMAS["timer"]).find(
        (f: any) => f.key === key,
      );
      expect(field).toBeDefined();
      expect(field.type).toBe("switch");
      expect(field.default).toBeTrue();
      expect(isFieldVisible(field, {})).toBeTrue();
    });
  }
});
