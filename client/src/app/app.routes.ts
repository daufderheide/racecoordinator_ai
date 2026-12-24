import { inject } from "@angular/core";
import { ActivatedRouteSnapshot, ResolveFn, Routes } from "@angular/router";
import { RacedayWindowContextHelper } from "@app/components/raceday/helpers/raceday-window-context.helper";
import { RacedaySetupComponent } from "@app/components/raceday-setup/raceday-setup.component";
import { getCustomUiDisplayNameKey } from "@app/components/ui-editor/ui-editor-crud.helper";
import { AuthGuard } from "@app/guards/auth.guard";
import { DirtyCheckGuard } from "@app/guards/dirty-check.guard";
import { RacedayGuard } from "@app/guards/raceday.guard";
import { Role } from "@app/models/role";
import { CustomUiService } from "@app/services/custom-ui.service";
import { TranslationService } from "@app/services/translation.service";

export const racedayTitleResolver: ResolveFn<string> = (
  route: ActivatedRouteSnapshot,
) => {
  const customUiService = inject(CustomUiService, { optional: true });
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

  return "Raceday";
};

export const routes: Routes = [
  { path: "", redirectTo: "raceday-setup", pathMatch: "full" },
  {
    path: "raceday",
    loadComponent: () =>
      import("@app/components/raceday/raceday.component").then(
        (m) => m.RacedayComponent,
      ),
    canDeactivate: [RacedayGuard],
    title: racedayTitleResolver,
    data: { animation: "RacedayPage" },
  },
  {
    path: "default-raceday",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/display-client/display-client").then(
        (m) => m.DisplayClient,
      ),
    title: "Display Client",
    data: { animation: "DisplayClientPage" },
  },
  {
    path: "asset-manager",
    loadComponent: () =>
      import("@app/components/asset-manager/asset-manager.component").then(
        (m) => m.AssetManagerComponent,
      ),
    canActivate: [AuthGuard],
    title: "Asset Manager",
    data: { animation: "AssetManagerPage" },
  },
  {
    path: "custom-rotation-editor",
    loadComponent: () =>
      import("@app/components/asset-manager/custom-rotation-editor/custom-rotation-editor.component").then(
        (m) => m.CustomRotationEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Custom Rotation Set Editor",
    data: { animation: "CustomRotationEditorPage" },
  },
  {
    path: "driver-editor",
    loadComponent: () =>
      import("@app/components/driver-editor/driver-editor.component").then(
        (m) => m.DriverEditorComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/team-editor/team-editor.component").then(
        (m) => m.TeamEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Team Editor",
    data: { animation: "TeamEditorPage" },
  },
  {
    path: "car-editor",
    loadComponent: () =>
      import("@app/components/car-editor/car-editor.component").then(
        (m) => m.CarEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Slot Car Editor",
    data: { animation: "CarEditorPage" },
  },
  {
    path: "car-stats",
    loadComponent: () =>
      import("@app/components/car-stats/car-stats.component").then(
        (m) => m.CarStatsComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/track-editor/track-editor.component").then(
        (m) => m.TrackEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Track Editor",
    data: { animation: "TrackEditorPage" },
  },
  {
    path: "database-manager",
    loadComponent: () =>
      import("@app/components/database-manager/database-manager.component").then(
        (m) => m.DatabaseManagerComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/event-editor/event-editor.component").then(
        (m) => m.EventEditorComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/season-editor/season-editor.component").then(
        (m) => m.SeasonEditorComponent,
      ),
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
    loadComponent: () =>
      import("@app/components/race-editor/race-editor.component").then(
        (m) => m.RaceEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "Race Editor",
    data: { animation: "RaceEditorPage" },
  },
  {
    path: "ui-editor",
    loadComponent: () =>
      import("@app/components/ui-editor/ui-editor.component").then(
        (m) => m.UIEditorComponent,
      ),
    canActivate: [AuthGuard],
    canDeactivate: [DirtyCheckGuard],
    runGuardsAndResolvers: "always",
    title: "UI Editor",
    data: { animation: "UIEditorPage", requiredRole: Role.VIEWER },
  },
  {
    path: "layout-editor",
    loadComponent: () =>
      import("@app/components/layout-editor/layout-editor.component").then(
        (m) => m.LayoutEditorComponent,
      ),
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
    path: "driver-station/:lane",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: "Driver Station",
    data: { animation: "DriverStationPage" },
  },
  {
    path: "driver-view/:driverId",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: "Driver View",
    data: { animation: "DriverViewPage" },
  },
  {
    path: "heat-results",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: { animation: "HeatResultsPage", windowRole: "heat-results" },
  },
  {
    path: "modify-heats",
    loadComponent: () =>
      import("@app/components/raceday/modify-heats-modal/modify-heats-modal.component").then(
        (m) => m.ModifyHeatsModalComponent,
      ),
    canActivate: [AuthGuard],
    title: "Modify Heats",
    data: { animation: "ModifyHeatsPage" },
  },
  {
    path: "race-results",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: { animation: "RaceResultsPage", windowRole: "race-results" },
  },
  {
    path: "season-results",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: { animation: "SeasonResultsPage", windowRole: "season-results" },
  },
  {
    path: "prediction-results",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: {
      animation: "PredictionResultsPage",
      windowRole: "prediction-results",
    },
  },
  {
    path: "elo-rankings",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: { animation: "EloRankingsPage", windowRole: "elo-rankings" },
  },
  {
    path: "race-history",
    loadComponent: () =>
      import("@app/components/race-history/race-history.component").then(
        (m) => m.RaceHistoryComponent,
      ),
    title: "Race History",
    data: { animation: "RaceHistoryPage" },
  },
  {
    path: "elo-explorer",
    loadComponent: () =>
      import("@app/components/elo-explorer/elo-explorer.component").then(
        (m) => m.EloExplorerComponent,
      ),
    title: "ELO Explorer",
    data: { animation: "EloExplorerPage" },
  },
  {
    path: "driver-results/:driverId",
    loadComponent: () =>
      import("@app/components/raceday/default-raceday.component").then(
        (m) => m.DefaultRacedayComponent,
      ),
    title: racedayTitleResolver,
    data: { animation: "DriverResultsPage", windowRole: "driver-results" },
  },
  { path: "**", redirectTo: "" },
];
