import {
  GridLabelPosition,
  LaneGridLabelHelper,
} from "@app/components/raceday/utils/lane-grid-label.helper";
import {
  LaneGridBounds,
  LaneGridSession,
} from "@app/components/raceday/utils/lane-grid-replication.helper";
import { withOpacity } from "@app/utils/widget-style.utils";

export class RacedayGridLabelDescriptorHelper {
  static buildLabelSessionConfig(
    host: any,
    gridId: string,
    gridWidgets: any[],
    first: any,
  ): {
    labelWidget: any;
    gridLabelPosition: GridLabelPosition;
    gridLabelText: string;
    gridLabelSize: number;
    gridLabelShowBorder: boolean;
    gridLabelBorderColor: string;
    gridLabelBorderWidth: number;
    gridLabelBorderRadius: number;
  } {
    const labelWidget =
      gridWidgets.find(
        (w: any) =>
          w.customSettings?.["gridLabelPosition"] &&
          w.customSettings?.["gridLabelPosition"] !== "none",
      ) ||
      gridWidgets.find(
        (w: any) =>
          w.customSettings?.["gridLabelText"] &&
          String(w.customSettings["gridLabelText"]).trim() !== "",
      ) ||
      gridWidgets.find((w: any) => !w.customSettings?.["isHeaderWidget"]) ||
      first;

    const cs = labelWidget?.customSettings;
    return {
      labelWidget,
      gridLabelPosition:
        (cs?.["gridLabelPosition"] as any) ||
        (host.getGridLabelPosition(gridId) as any) ||
        "none",
      gridLabelText:
        cs?.["gridLabelText"] ?? host.getGridCustomTitle(gridId) ?? "",
      gridLabelSize: Number(cs?.["gridLabelSize"]) || 40,
      gridLabelShowBorder: cs?.["gridLabelShowBorder"] !== false,
      gridLabelBorderColor: cs?.["gridLabelBorderColor"] || "",
      gridLabelBorderWidth:
        cs?.["gridLabelBorderWidth"] != null
          ? Number(cs["gridLabelBorderWidth"])
          : 1,
      gridLabelBorderRadius:
        cs?.["gridLabelBorderRadius"] != null
          ? Number(cs["gridLabelBorderRadius"])
          : 4,
    };
  }

  static extractGridLabelSettings(
    labelWidget: any,
    sessionLike: LaneGridSession,
  ) {
    const cs = labelWidget?.customSettings;
    return {
      labelPosition: sessionLike.gridLabelPosition || "none",
      labelText: sessionLike.gridLabelText || "",
      labelSize: sessionLike.gridLabelSize || 40,
      labelFontFamily: cs?.["gridLabelFontFamily"],
      labelFontSize: Number(cs?.["gridLabelFontSize"]) || 18,
      labelTextColor: cs?.["gridLabelTextColor"] || "#ffffff",
      labelBackgroundColor:
        withOpacity(
          cs?.["gridLabelBackgroundColor"] || "rgba(15, 23, 42, 0.85)",
          cs?.["gridLabelBackgroundOpacity"],
        ) || "rgba(15, 23, 42, 0.85)",
      labelFontBold: cs?.["gridLabelFontBold"] !== false,
      labelFontItalic: Boolean(cs?.["gridLabelFontItalic"]),
      labelAlignment: cs?.["gridLabelAlignment"] || "center",
      labelHorizontalOffset:
        Number(cs?.["gridLabelHorizontalOffset"] ?? 0) || 0,
      labelVerticalAlignment: cs?.["gridLabelVerticalAlignment"] || "",
      labelVerticalOffset: Number(cs?.["gridLabelVerticalOffset"] ?? 0) || 0,
      labelLetterSpacing:
        cs?.["gridLabelLetterSpacing"] != null
          ? Number(cs["gridLabelLetterSpacing"])
          : undefined,
      labelTextTransform: cs?.["gridLabelTextTransform"] || "",
      labelShowBorder: cs?.["gridLabelShowBorder"] !== false,
      labelBorderColor: cs?.["gridLabelBorderColor"] || "",
      labelBorderWidth:
        cs?.["gridLabelBorderWidth"] != null
          ? Number(cs["gridLabelBorderWidth"])
          : 1,
      labelBorderRadius:
        cs?.["gridLabelBorderRadius"] != null
          ? Number(cs["gridLabelBorderRadius"])
          : 4,
    };
  }

  static resolveGridLabelDescriptorData(
    sessionLike: any,
    labelWidget: any,
    gridWidgets: any[],
    labelBounds: LaneGridBounds | null,
  ) {
    const labelSettings = this.extractGridLabelSettings(
      labelWidget,
      sessionLike,
    );
    const isScaleAuto =
      gridWidgets.some((w: any) => w.scaleMode === "auto") ||
      (sessionLike as any)?.scaleMode === "auto" ||
      labelWidget?.scaleMode === "auto";
    const labelText =
      sessionLike.gridLabelText || labelSettings.labelText || "";
    const labelFontResult = LaneGridLabelHelper.computeEffectiveLabelFont(
      labelText,
      labelBounds,
      sessionLike.gridLabelPosition,
      labelSettings.labelFontSize,
      labelSettings.labelFontFamily,
      labelSettings.labelFontBold,
      isScaleAuto,
    );

    return {
      labelSettings,
      isScaleAuto,
      effectiveLabelFontSize: labelFontResult.fontSize,
      labelShouldWrap: labelFontResult.shouldWrap,
    };
  }

  static getBlueprintGridLabelFontSize(
    host: any,
    labelBounds: LaneGridBounds | null,
  ): number {
    const session = host.gridSession();
    if (!session) return 18;
    const isAuto = host.isGridSessionScaleAuto();
    const text = session.gridLabelText || "";
    return LaneGridLabelHelper.computeEffectiveLabelFont(
      text,
      labelBounds,
      session.gridLabelPosition,
      session.gridLabelFontSize,
      session.gridLabelFontFamily,
      session.gridLabelFontBold,
      isAuto,
    ).fontSize;
  }

  static getBlueprintGridLabelWrap(
    host: any,
    labelBounds: LaneGridBounds | null,
  ): boolean {
    const session = host.gridSession();
    if (!session) return false;
    const isAuto = host.isGridSessionScaleAuto();
    const text = session.gridLabelText || "";
    return LaneGridLabelHelper.computeEffectiveLabelFont(
      text,
      labelBounds,
      session.gridLabelPosition,
      session.gridLabelFontSize,
      session.gridLabelFontFamily,
      session.gridLabelFontBold,
      isAuto,
    ).shouldWrap;
  }

  static getBlueprintGridLabelBackgroundColor(host: any): string {
    const session = host.gridSession();
    return (
      withOpacity(
        session?.gridLabelBackgroundColor || "rgba(15, 23, 42, 0.85)",
        session?.gridLabelBackgroundOpacity,
      ) || "rgba(15, 23, 42, 0.85)"
    );
  }

  static isGridSessionScaleAuto(host: any): boolean {
    const session = host.gridSession();
    if (!session) return false;
    return (
      host.layout?.widgets?.some(
        (w: any) =>
          w.customSettings?.["gridId"] === session.gridId &&
          w.scaleMode === "auto",
      ) ?? false
    );
  }
}
