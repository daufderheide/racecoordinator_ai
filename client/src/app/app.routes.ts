import { inject } from "@angular/core";
import { ActivatedRouteSnapshot, ResolveFn, Routes } from "@angular/router";
import { AssetManagerComponent } from "@app/components/asset-manager/asset-manager.component";
import { CustomRotationEditorComponent } from "@app/components/asset-manager/custom-rotation-editor/custom-rotation-editor.component";
import { CarEditorComponent } from "@app/components/car-editor/car-editor.component";
import { CarStatsComponent } from "@app/components/car-stats/car-stats.component";
import { DatabaseManagerComponent } from "@app/components/database-manager/database-manager.component";
import { DisplayClient } from "@app/components/display-client/display-client";
import { DriverEditorComponent } from "@app/components/driver-editor/driver-editor.component";
import { EloExplorerComponent } from "@app/components/elo-explorer/elo-explorer.component";
import { EventEditorComponent } from "@app/components/event-editor/event-editor.component";
import { LayoutEditorComponent } from "@app/components/layout-editor/layout-editor.component";
import { RaceEditorComponent } from "@app/components/race-editor/race-editor.component";
import { RaceHistoryComponent } from "@app/components/race-history/race-history.component";
import { DefaultRacedayComponent } from "@app/components/raceday/default-raceday.component";
import { RacedayWindowContextHelper } from "@app/components/raceday/helpers/raceday-window-context.helper";
import { ModifyHeatsModalComponent } from "@app/components/raceday/modify-heats-modal/modify-heats-modal.component";
import { RacedayComponent } from "@app/components/raceday/raceday.component";
import { RacedaySetupComponent } from "@app/components/raceday-setup/raceday-setup.component";
import { SeasonEditorComponent } from "@app/components/season-editor/season-editor.component";
import { TeamEditorComponent } from "@app/components/team-editor/team-editor.component";
import { ThemeEditorComponent } from "@app/components/theme-editor/theme-editor.component";
import { TrackEditorComponent } from "@app/components/track-editor/track-editor.component";
import { UIEditorComponent } from "@app/components/ui-editor/ui-editor.component";
import {
  getCustomUiDisplayNameKey,
  getThemeDisplayNameKey,
} from "@app/components/ui-editor/ui-editor-crud.helper";
import { AuthGuard } from "@app/guards/auth.guard";
import { DirtyCheckGuard } from "@app/guards/dirty-check.guard";
import { RacedayGuard } from "@app/guards/raceday.guard";
import { Role } from "@app/models/role";
import { CustomUiService } from "@app/services/custom-ui.service";
import { ThemeService } from "@app/services/theme.service";
import { TranslationService } from "@app/services/translation.service";

export const racedayTitleResolver: ResolveFn<string> = (
  route: ActivatedRouteSnapshot,
) => {
  const customUiService = inject(CustomUiService, { optional: true });
  const themeService = inject(ThemeService, { optional: true });
  const translationService = inject(TranslationService, { optional: true });

  const windowTitle = (route.queryParams?.["windowTitle"] || "").trim();
  if (windowTitle) {
    return windowTitle;
  }

  const layoutId = route.queryParams?.["layoutId"];
  if (layoutId) {
    const customUi = customUiService?.getCustomUI?.(layoutId);
    if (customUi) {
      const key = getCustomUiDisplayNameKey(
        customUi,
        translationService ?? undefined,
      );
      const translated = translationService?.translate?.(key);
      return translated && translated !== key
        ? translated
        : customUi.name || translated || "Raceday";
    }
    return "Raceday";
  }

  const windowRole = route.data?.["windowRole"];
  if (RacedayWindowContextHelper.isWindowRole(windowRole)) {
    const roleTitle = RacedayWindowContextHelper.resolveWindowRoleTitle(
      windowRole,
      translationService ?? undefined,
    );
    if (roleTitle) return roleTitle;
  }

  const themeId = route.queryParams?.["themeId"];
  if (themeId) {
    const theme =
      themeService?.getActiveTheme?.() ||
      themeService?.getThemes?.()?.find?.((t) => t.entity_id === themeId);
    if (theme) {
      const displayNameKey = getThemeDisplayNameKey(
        theme,
        translationService ?? undefined,
      );
      const translated = translationService?.translate?.(displayNameKey);
      return translated || theme.name;
    }
    const roleTitleMap: Record<string, { key: string; fallback: string }> = {
      practice_theme_rc_ai: {
        key: "UE_LABEL_PRACTICE_THEME",
        fallback: "RC AI (Practice)",
      },
      default_fuel_theme_rc_ai: {
        key: "UE_LABEL_FUEL_THEME",
        fallback: "RC AI (Fuel)",
      },
      default_classic_rc_ai: {
        key: "UE_LABEL_DEFAULT_THEME",
        fallback: "RC AI",
      },
    };
    const mapped = roleTitleMap[themeId];
    if (mapped) {
      return translationService?.translate?.(mapped.key) || mapped.fallback;
    }
  }
  return "Raceday";
};

export const routes: Routes = [
  { path: "", redirectTo: "raceday-setup", pathMatch: "full" },
  {
    path: "raceday",
    component: RacedayComponent,
    canDeactivate: [RacedayGuard],
    title: racedayTitleResolver,
    data: { animation: "RacedayPage" },
  },
  {
    path: "default-raceday",
    component: DefaultRacedayComponent,
    canDeactivate: [RacedayGuard],
    title: racedayTitleResolver,
    data: { animation: "RacedayPage" },
  },
  {
    path: "raceday-setup",
    component: RacedaySetupComponent,
    title: "Raceday Setup",
    data: { animation: "RacedaySetupPage" },
  },
  {
    path: "display-client",
    component: DisplayClient,
    title: "Display Client",
    data: { animation: "DisplayClientPage" },
  },
  {
    path: "asset-manager",
    component: AssetManagerComponent,
    canActivate: [AuthGuard],
    title: "Asset Manager",
    data: { animation: "AssetManagerPage" },
  },
  {
    path: "custom-rotation-editor",
    component: CustomRotationEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Custom Rotation Set Editor",
    data: { animation: "CustomRotationEditorPage" },
  },
  {
    path: "driver-editor",
    component: DriverEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Driver Editor",
    data: { animation: "DriverEditorPage" },
  },
  {
    path: "driver-manager",
    redirectTo: "driver-editor",
    pathMatch: "full",
  },
  {
    path: "team-manager",
    redirectTo: "team-editor",
    pathMatch: "full",
  },
  {
    path: "team-editor",
    component: TeamEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Team Editor",
    data: { animation: "TeamEditorPage" },
  },
  {
    path: "car-editor",
    component: CarEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Slotcar Editor",
    data: { animation: "CarEditorPage" },
  },
  {
    path: "car-stats",
    component: CarStatsComponent,
    title: "Car Stats",
    data: { animation: "CarStatsPage" },
  },
  {
    path: "track-manager",
    redirectTo: "track-editor",
    pathMatch: "full",
  },
  {
    path: "track-editor",
    component: TrackEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Track Editor",
    data: { animation: "TrackEditorPage" },
  },
  {
    path: "database-manager",
    component: DatabaseManagerComponent,
    canActivate: [AuthGuard],
    title: "Database Manager",
    data: { animation: "DatabaseManagerPage" },
  },
  {
    path: "event-manager",
    redirectTo: "event-editor",
    pathMatch: "full",
  },
  {
    path: "event-editor",
    component: EventEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Event Editor",
    data: { animation: "EventEditorPage" },
  },
  {
    path: "season-manager",
    redirectTo: "season-editor",
    pathMatch: "full",
  },
  {
    path: "season-editor",
    component: SeasonEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Season Editor",
    data: { animation: "SeasonEditorPage" },
  },
  {
    path: "race-manager",
    redirectTo: "race-editor",
    pathMatch: "full",
  },
  {
    path: "race-editor",
    component: RaceEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Race Editor",
    data: { animation: "RaceEditorPage" },
  },
  {
    path: "ui-editor",
    component: UIEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "UI Editor",
    data: { animation: "UIEditorPage", requiredRole: Role.VIEWER },
  },
  {
    path: "layout-editor",
    component: LayoutEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Layout Editor",
    data: { animation: "LayoutEditorPage", requiredRole: Role.VIEWER },
  },
  {
    path: "layout-manager",
    redirectTo: "layout-editor",
    pathMatch: "full",
  },
  {
    path: "theme-editor",
    component: ThemeEditorComponent,
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Theme Editor",
    data: { animation: "ThemeEditorPage", requiredRole: Role.VIEWER },
  },
  {
    path: "theme-manager",
    redirectTo: "theme-editor",
    pathMatch: "full",
  },
  {
    path: "driver-station/:lane",
    component: DefaultRacedayComponent,
    title: "Driver Station",
    data: { animation: "DriverStationPage" },
  },
  {
    path: "driver-view/:driverId",
    component: DefaultRacedayComponent,
    title: "Driver View",
    data: { animation: "DriverViewPage" },
  },
  {
    path: "heat-results",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: { animation: "HeatResultsPage", windowRole: "heat-results" },
  },
  {
    path: "modify-heats",
    component: ModifyHeatsModalComponent,
    canActivate: [AuthGuard],
    title: "Modify Heats",
    data: { animation: "ModifyHeatsPage" },
  },
  {
    path: "race-results",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: { animation: "RaceResultsPage", windowRole: "race-results" },
  },
  {
    path: "season-results",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: { animation: "SeasonResultsPage", windowRole: "season-results" },
  },
  {
    path: "prediction-results",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: {
      animation: "PredictionResultsPage",
      windowRole: "prediction-results",
    },
  },
  {
    path: "elo-rankings",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: { animation: "EloRankingsPage", windowRole: "elo-rankings" },
  },
  {
    path: "race-history",
    component: RaceHistoryComponent,
    title: "Race History",
    data: { animation: "RaceHistoryPage" },
  },
  {
    path: "elo-explorer",
    component: EloExplorerComponent,
    title: "ELO Explorer",
    data: { animation: "EloExplorerPage" },
  },
  {
    path: "driver-results/:driverId",
    component: DefaultRacedayComponent,
    title: racedayTitleResolver,
    data: { animation: "DriverResultsPage", windowRole: "driver-results" },
  },
  { path: "**", redirectTo: "" },
];
