package com.antigravity.handlers;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.AudioConfig;
import com.antigravity.models.CustomUI;
import com.antigravity.models.Theme;
import com.antigravity.models.Track;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ThemeTaskHandlerTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext databaseContext;
  private Javalin app;
  private ThemeTaskHandler handler;
  private Context ctx;

  @Before
  public void setUp() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    databaseContext = new DatabaseContext("test_db", null, rootDir);
    app = mock(Javalin.class);
    ctx = mock(Context.class);

    handler = org.mockito.Mockito.spy(new ThemeTaskHandler(databaseContext, app));

    org.mockito.Mockito.doNothing().when(handler).setStatus(any(), anyInt());
    org.mockito.Mockito.doNothing().when(handler).setResult(any(), anyString());
    org.mockito.Mockito.doNothing().when(handler).setJson(any(), any());
  }

  @After
  public void tearDown() {
    if (databaseContext != null && databaseContext.getConnection() != null) {
      try {
        databaseContext.getConnection().close();
      } catch (Exception ignored) {
      }
    }
  }

  @Test
  public void testListThemes_Success() {
    handler.listThemes(ctx);
    verify(handler).setJson(any(), any());
  }

  @Test
  public void testGetDefaultTheme_Success() {
    handler.getDefaultTheme(ctx);
    verify(handler).setJson(any(), any());
  }

  @Test
  public void testGetFactoryTheme_Success() {
    handler.getFactoryTheme(ctx);
    org.mockito.ArgumentCaptor<Object> captor = org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(any(), captor.capture());
    Theme factory = (Theme) captor.getValue();
    assertNotNull(factory);
    assertEquals("New Theme", factory.getName());
    assertFalse(factory.isDefault());
    assertEquals(CustomUI.DEFAULT_UI_ID, factory.getUiId());
    assertNotNull(factory.getSlots());
    assertEquals("default_flag_green", factory.getSlots().get("flag.racing"));
    assertNotNull(factory.getAudioSlots());
    assertEquals("default_countdown", factory.getAudioSlots().get("audio.countdown").getUrl());
    assertNotNull(factory.getCompanionThemeIds());
    assertFalse(factory.getCompanionThemeIds().isEmpty());
  }

  @Test
  public void testEnsureDefaultTheme_CreatesDefaultThemeWhenEmpty() {
    handler.ensureDefaultTheme();
    org.mockito.ArgumentCaptor<Object> captor = org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.listThemes(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), captor.capture());

    @SuppressWarnings("unchecked")
    List<Theme> themes = (List<Theme>) captor.getValue();
    assertNotNull(themes);
    assertFalse(themes.isEmpty());
    Theme defaultTheme =
        themes.stream()
            .filter(t -> Theme.DEFAULT_THEME_ID.equals(t.getEntityId()))
            .findFirst()
            .orElse(null);
    assertNotNull(defaultTheme);
    org.junit.Assert.assertEquals(CustomUI.DEFAULT_UI_ID, defaultTheme.getUiId());
    assertNotNull(defaultTheme.getAudioSlots());
    org.junit.Assert.assertEquals(
        "tts", defaultTheme.getAudioSlots().get("audio.min_lap_time").getType());
    org.junit.Assert.assertEquals(
        "Min lap time for {driver.nickname}",
        defaultTheme.getAudioSlots().get("audio.min_lap_time").getText());
    org.junit.Assert.assertEquals(
        "default_yellow_flag", defaultTheme.getAudioSlots().get("audio.yellowflag").getUrl());

    Theme practiceTheme =
        themes.stream()
            .filter(t -> Theme.PRACTICE_THEME_ID.equals(t.getEntityId()))
            .findFirst()
            .orElse(null);
    assertNotNull(practiceTheme);
    org.junit.Assert.assertEquals(CustomUI.PRACTICE_UI_ID, practiceTheme.getUiId());
    assertTrue(practiceTheme.isDefault());

    Theme fuelTheme =
        themes.stream()
            .filter(t -> Theme.FUEL_THEME_ID.equals(t.getEntityId()))
            .findFirst()
            .orElse(null);
    assertNotNull(fuelTheme);
    org.junit.Assert.assertEquals(CustomUI.FUEL_UI_ID, fuelTheme.getUiId());
    assertTrue(fuelTheme.isDefault());

    Theme driverStationTheme =
        themes.stream()
            .filter(t -> Theme.DRIVER_STATION_THEME_ID.equals(t.getEntityId()))
            .findFirst()
            .orElse(null);
    assertNotNull(driverStationTheme);
    org.junit.Assert.assertEquals(CustomUI.DRIVER_STATION_UI_ID, driverStationTheme.getUiId());
    assertTrue(driverStationTheme.isDefault());
  }

  @Test
  public void testCreateTheme_Success() {
    Theme themeRequest =
        new Theme("New Theme", false, new HashMap<>(), new HashMap<>(), "new", null);
    org.mockito.Mockito.doReturn(themeRequest).when(handler).getBody(any(), eq(Theme.class));

    handler.createTheme(ctx);
    verify(handler).setStatus(any(), eq(201));
    verify(handler).setJson(any(), any());
  }

  @Test
  public void testGetTheme_FoundAndNotFound() {
    handler.ensureDefaultTheme();
    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));

    handler.getTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), any());

    // Not found
    org.mockito.Mockito.doReturn("nonexistent_id").when(handler).getPathParam(any(), eq("id"));
    handler.getTheme(ctx);
    verify(handler).setStatus(any(), eq(404));
  }

  @Test
  public void testUpdateTheme_SuccessAndForbiddenDefault() {
    handler.ensureDefaultTheme();

    // Updating default theme -> success
    Theme themeUpdate =
        new Theme(
            "Updated Default",
            true,
            new HashMap<>(),
            new HashMap<>(),
            Theme.DEFAULT_THEME_ID,
            null);
    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(themeUpdate).when(handler).getBody(any(), eq(Theme.class));

    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), any());

    // Create custom theme and update it
    Theme custom =
        new Theme("Custom Theme", false, new HashMap<>(), new HashMap<>(), "custom_1", null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(custom);

    Theme updatedCustom =
        new Theme(
            "Custom Theme Renamed", false, new HashMap<>(), new HashMap<>(), "custom_1", null);
    org.mockito.Mockito.doReturn("custom_1").when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(updatedCustom).when(handler).getBody(any(), eq(Theme.class));

    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), any());
  }

  @Test
  public void testDeleteTheme_DefaultAndCustomDeleted() {
    handler.ensureDefaultTheme();

    // Delete custom -> 204
    Theme custom =
        new Theme("To Delete", false, new HashMap<>(), new HashMap<>(), "delete_1", null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(custom);

    org.mockito.Mockito.doReturn("delete_1").when(handler).getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);
    verify(handler).setStatus(any(), eq(204));

    // Delete default -> 204
    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setStatus(any(), eq(204));
    assertTrue(databaseContext.isDefaultArtifactDeleted("theme", Theme.DEFAULT_THEME_ID));
  }

  @Test
  public void testDeleteDefaultThemes_DoesNotRecreateOnEnsureDefaults() {
    handler.ensureDefaultTheme();

    com.antigravity.repository.SqliteRepository<Theme> repo =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class);
    assertNotNull(repo.findByEntityId(Theme.PRACTICE_THEME_ID));
    assertNotNull(repo.findByEntityId(Theme.FUEL_THEME_ID));
    assertNotNull(repo.findByEntityId(Theme.DRIVER_STATION_THEME_ID));

    // Delete Practice and Fuel themes
    org.mockito.Mockito.doReturn(Theme.PRACTICE_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);

    org.mockito.Mockito.doReturn(Theme.FUEL_THEME_ID).when(handler).getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);

    org.mockito.Mockito.doReturn(Theme.DRIVER_STATION_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);

    assertTrue(databaseContext.isDefaultArtifactDeleted("theme", Theme.PRACTICE_THEME_ID));
    assertTrue(databaseContext.isDefaultArtifactDeleted("theme", Theme.FUEL_THEME_ID));
    assertTrue(databaseContext.isDefaultArtifactDeleted("theme", Theme.DRIVER_STATION_THEME_ID));

    // Calling ensureDefaultTheme() should NOT recreate them
    handler.ensureDefaultTheme();
    assertNull(repo.findByEntityId(Theme.PRACTICE_THEME_ID));
    assertNull(repo.findByEntityId(Theme.FUEL_THEME_ID));
    assertNull(repo.findByEntityId(Theme.DRIVER_STATION_THEME_ID));

    // Calling createTheme with name restores/unmarks it
    Theme recreatedPractice =
        new Theme(
            Theme.PRACTICE_THEME_NAME,
            false,
            new HashMap<>(),
            new HashMap<>(),
            null,
            "new_prac",
            null);
    org.mockito.Mockito.doReturn(recreatedPractice).when(handler).getBody(any(), eq(Theme.class));
    handler.createTheme(ctx);
    assertFalse(databaseContext.isDefaultArtifactDeleted("theme", Theme.PRACTICE_THEME_ID));
  }

  @Test
  public void testDuplicateTheme_SuccessAndNotFound() {
    handler.ensureDefaultTheme();

    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    handler.duplicateTheme(ctx);
    verify(handler).setStatus(any(), eq(201));

    // Not found
    org.mockito.Mockito.doReturn("nonexistent_id").when(handler).getPathParam(any(), eq("id"));
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setStatus(any(), eq(404));
  }

  @Test
  public void testUpdateTheme_UpdatesActiveRaceTheme() {
    Theme custom =
        new Theme("Active Custom", false, new HashMap<>(), new HashMap<>(), "theme_active_1", null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(custom);

    com.antigravity.models.Race raceModel =
        new com.antigravity.models.Race.Builder()
            .withName("Active Race")
            .withEntityId("r1")
            .build();
    Track track = com.antigravity.service.DatabaseService.getInstance().getFactoryTrack();
    com.antigravity.race.Race realRace =
        new com.antigravity.race.Race.Builder().model(raceModel).track(track).theme(custom).build();
    com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(realRace);

    try {
      java.util.Map<String, String> updatedSlots = new HashMap<>();
      updatedSlots.put("flag.heat_paused", "default_flag_checkered");
      Theme updated =
          new Theme("Active Custom", false, updatedSlots, new HashMap<>(), "theme_active_1", null);

      org.mockito.Mockito.doReturn("theme_active_1").when(handler).getPathParam(any(), eq("id"));
      org.mockito.Mockito.doReturn(updated).when(handler).getBody(any(), eq(Theme.class));

      handler.updateTheme(ctx);

      assertEquals(updatedSlots, realRace.getTheme().getSlots());
    } finally {
      com.antigravity.race.ClientSubscriptionManager.getInstance().setRace(null);
    }
  }

  @Test
  public void testCustomThemeWithSequenceId2_PreservedAndDeletable() {
    handler.ensureDefaultTheme();

    // Create custom theme with ID "2" (generated by sequence)
    Theme custom2 =
        new Theme(
            "My New Custom Theme",
            false,
            new HashMap<>(),
            new HashMap<>(),
            "default_ui_layout_rc_ai",
            "2",
            null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(custom2);

    // Call ensureDefaultTheme again (which runs on listThemes)
    handler.ensureDefaultTheme();

    // Verify custom theme "2" was NOT deleted or mutated into Fuel Theme
    Theme retrieved =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
            .findByEntityId("2");
    assertNotNull(retrieved);
    assertEquals("My New Custom Theme", retrieved.getName());
    assertFalse(retrieved.isDefault());

    // Delete custom theme "2"
    org.mockito.Mockito.doReturn("2").when(handler).getPathParam(any(), eq("id"));
    handler.deleteTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setStatus(any(), eq(204));

    Theme afterDelete =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
            .findByEntityId("2");
    assertNull(afterDelete);
  }

  @Test
  public void testCustomThemeReferencingCustomUiId2_UiIdPreserved() {
    handler.ensureDefaultTheme();

    // Create custom theme with ID "3" referencing custom UI "2"
    Theme custom3 =
        new Theme(
            "Theme with Custom UI 2", false, new HashMap<>(), new HashMap<>(), "2", "3", null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(custom3);

    // Call ensureDefaultTheme again
    handler.ensureDefaultTheme();

    // Verify custom theme "3" retained uiId "2" (NOT changed to default_fuel_ui_layout_rc_ai)
    Theme retrieved =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
            .findByEntityId("3");
    assertNotNull(retrieved);
    assertEquals("2", retrieved.getUiId());
    assertEquals("Theme with Custom UI 2", retrieved.getName());
  }

  @Test
  public void testCustomThemeWithNullUiId_BackfilledToDefaultUi() {
    handler.ensureDefaultTheme();

    // Create legacy theme with ID "legacy_1" without uiId (null)
    Theme legacy =
        new Theme("Legacy Theme", false, new HashMap<>(), new HashMap<>(), null, "legacy_1", null);
    new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
        .save(legacy);

    // Run startup backfill
    handler.ensureDefaultTheme();

    Theme retrieved =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class)
            .findByEntityId("legacy_1");
    assertNotNull(retrieved);
    assertEquals(com.antigravity.models.CustomUI.DEFAULT_UI_ID, retrieved.getUiId());
  }

  @Test
  public void testEnsureDefaultTheme_RenamesLegacyThemeNames() {
    com.antigravity.repository.SqliteRepository<Theme> repo =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class);
    repo.drop();

    repo.save(
        new Theme(
            "Classic Theme",
            true,
            new HashMap<>(),
            new HashMap<>(),
            null,
            Theme.DEFAULT_THEME_ID,
            null));
    repo.save(
        new Theme(
            "Practice Theme",
            true,
            new HashMap<>(),
            new HashMap<>(),
            null,
            Theme.PRACTICE_THEME_ID,
            null));
    repo.save(
        new Theme(
            "Fuel Theme", true, new HashMap<>(), new HashMap<>(), null, Theme.FUEL_THEME_ID, null));
    repo.save(
        new Theme(
            "Driver Station Theme",
            true,
            new HashMap<>(),
            new HashMap<>(),
            null,
            Theme.DRIVER_STATION_THEME_ID,
            null));
    repo.save(
        new Theme(
            "My Custom Theme",
            false,
            new HashMap<>(),
            new HashMap<>(),
            "custom_ui",
            "custom_1",
            null));

    handler.ensureDefaultTheme();

    Theme defaultTheme = repo.findByEntityId(Theme.DEFAULT_THEME_ID);
    assertNotNull(defaultTheme);
    assertEquals(Theme.DEFAULT_THEME_NAME, defaultTheme.getName());

    Theme practiceTheme = repo.findByEntityId(Theme.PRACTICE_THEME_ID);
    assertNotNull(practiceTheme);
    assertEquals(Theme.PRACTICE_THEME_NAME, practiceTheme.getName());

    Theme fuelTheme = repo.findByEntityId(Theme.FUEL_THEME_ID);
    assertNotNull(fuelTheme);
    assertEquals(Theme.FUEL_THEME_NAME, fuelTheme.getName());

    Theme driverStationTheme = repo.findByEntityId(Theme.DRIVER_STATION_THEME_ID);
    assertNotNull(driverStationTheme);
    assertEquals(Theme.DRIVER_STATION_THEME_NAME, driverStationTheme.getName());

    Theme customTheme = repo.findByEntityId("custom_1");
    assertNotNull(customTheme);
    assertEquals("My Custom Theme", customTheme.getName());
  }

  @Test
  public void testCreateAndUpdateTheme_WithDriverThemes() {
    Theme themeRequest =
        new Theme(
            "Driver Config Theme",
            false,
            new HashMap<>(),
            new HashMap<>(),
            "ui-main",
            "custom-ds-theme",
            "custom-dv-theme",
            "new",
            null);
    org.mockito.Mockito.doReturn(themeRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> createCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.createTheme(ctx);
    verify(handler).setStatus(any(), eq(201));
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), createCaptor.capture());

    Theme created = (Theme) createCaptor.getValue();
    assertEquals("custom-ds-theme", created.getDriverStationThemeId());
    assertEquals("custom-dv-theme", created.getDriverViewThemeId());

    // Update with new values
    Theme updateRequest =
        new Theme(
            "Driver Config Theme Renamed",
            false,
            new HashMap<>(),
            new HashMap<>(),
            "ui-main-2",
            "updated-ds-theme",
            "updated-dv-theme",
            created.getEntityId(),
            null);
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(updateRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> updateCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), updateCaptor.capture());

    Theme updated = (Theme) updateCaptor.getValue();
    assertEquals("updated-ds-theme", updated.getDriverStationThemeId());
    assertEquals("updated-dv-theme", updated.getDriverViewThemeId());

    // Duplicate theme
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(new HashMap<>())
        .when(handler)
        .getBody(any(), eq(java.util.Map.class));
    org.mockito.ArgumentCaptor<Object> dupCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), dupCaptor.capture());

    Theme duplicated = (Theme) dupCaptor.getValue();
    assertEquals("updated-ds-theme", duplicated.getDriverStationThemeId());
    assertEquals("updated-dv-theme", duplicated.getDriverViewThemeId());
  }

  @Test
  public void testCreateUpdateAndDuplicateTheme_WithWindowThemes() {
    Theme themeRequest =
        new Theme.Builder()
            .withName("Window Themes Config")
            .withUiId("ui-main")
            .withHeatResultsThemeId("hr-theme-1")
            .withRaceResultsThemeId("rr-theme-1")
            .withSeasonResultsThemeId("sr-theme-1")
            .withPredictionResultsThemeId("pr-theme-1")
            .withEloRankingsThemeId("er-theme-1")
            .withDriverResultsThemeId("dr-theme-1")
            .withEntityId("new")
            .build();
    org.mockito.Mockito.doReturn(themeRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> createCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.createTheme(ctx);
    verify(handler).setStatus(any(), eq(201));
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), createCaptor.capture());

    Theme created = (Theme) createCaptor.getValue();
    assertEquals("hr-theme-1", created.getHeatResultsThemeId());
    assertEquals("rr-theme-1", created.getRaceResultsThemeId());
    assertEquals("sr-theme-1", created.getSeasonResultsThemeId());
    assertEquals("pr-theme-1", created.getPredictionResultsThemeId());
    assertEquals("er-theme-1", created.getEloRankingsThemeId());
    assertEquals("dr-theme-1", created.getDriverResultsThemeId());

    // Update window themes
    Theme updateRequest =
        Theme.Builder.from(created)
            .withHeatResultsThemeId("hr-theme-2")
            .withRaceResultsThemeId("rr-theme-2")
            .withSeasonResultsThemeId(null)
            .build();
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(updateRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> updateCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), updateCaptor.capture());

    Theme updated = (Theme) updateCaptor.getValue();
    assertEquals("hr-theme-2", updated.getHeatResultsThemeId());
    assertEquals("rr-theme-2", updated.getRaceResultsThemeId());
    assertNull(updated.getSeasonResultsThemeId());
    assertEquals("pr-theme-1", updated.getPredictionResultsThemeId());
    assertEquals("er-theme-1", updated.getEloRankingsThemeId());
    assertEquals("dr-theme-1", updated.getDriverResultsThemeId());

    // Duplicate preserves window themes
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(new HashMap<>())
        .when(handler)
        .getBody(any(), eq(java.util.Map.class));
    org.mockito.ArgumentCaptor<Object> dupCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), dupCaptor.capture());

    Theme duplicated = (Theme) dupCaptor.getValue();
    assertEquals("hr-theme-2", duplicated.getHeatResultsThemeId());
    assertEquals("rr-theme-2", duplicated.getRaceResultsThemeId());
    assertEquals("pr-theme-1", duplicated.getPredictionResultsThemeId());
    assertEquals("er-theme-1", duplicated.getEloRankingsThemeId());
    assertEquals("dr-theme-1", duplicated.getDriverResultsThemeId());
  }

  @Test
  public void testCreateAndUpdateTheme_WithDriverAudioOverrides() {
    Map<String, AudioConfig> overrides = new HashMap<>();
    overrides.put("lapAudio", new AudioConfig("preset", "theme_lap_sound.wav", null));
    overrides.put("penaltyAudio", new AudioConfig("none", null, null));

    Theme themeRequest =
        new Theme(
            "Driver Audio Override Theme",
            false,
            new HashMap<>(),
            new HashMap<>(),
            overrides,
            "ui-main",
            Theme.DRIVER_STATION_THEME_ID,
            Theme.DRIVER_STATION_THEME_ID,
            "new",
            null);
    org.mockito.Mockito.doReturn(themeRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> createCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.createTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), createCaptor.capture());

    Theme created = (Theme) createCaptor.getValue();
    assertNotNull(created.getDriverAudioOverrides());
    assertEquals(2, created.getDriverAudioOverrides().size());
    assertEquals("theme_lap_sound.wav", created.getDriverAudioOverrides().get("lapAudio").getUrl());

    // Update with new audio overrides
    Map<String, AudioConfig> updatedOverrides = new HashMap<>(overrides);
    updatedOverrides.put("bestLapAudio", new AudioConfig("tts", null, "Fastest lap!"));
    Theme updateRequest =
        new Theme(
            "Driver Audio Override Theme",
            false,
            new HashMap<>(),
            new HashMap<>(),
            updatedOverrides,
            "ui-main",
            Theme.DRIVER_STATION_THEME_ID,
            Theme.DRIVER_STATION_THEME_ID,
            created.getEntityId(),
            null);
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(updateRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> updateCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), updateCaptor.capture());

    Theme updated = (Theme) updateCaptor.getValue();
    assertNotNull(updated.getDriverAudioOverrides());
    assertEquals(3, updated.getDriverAudioOverrides().size());
    assertEquals("tts", updated.getDriverAudioOverrides().get("bestLapAudio").getType());

    // Duplicate theme preserves driverAudioOverrides
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(new HashMap<>())
        .when(handler)
        .getBody(any(), eq(java.util.Map.class));
    org.mockito.ArgumentCaptor<Object> dupCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), dupCaptor.capture());

    Theme duplicated = (Theme) dupCaptor.getValue();
    assertNotNull(duplicated.getDriverAudioOverrides());
    assertEquals(3, duplicated.getDriverAudioOverrides().size());
    assertEquals(
        "theme_lap_sound.wav", duplicated.getDriverAudioOverrides().get("lapAudio").getUrl());
  }

  @Test
  public void testCompanionThemeIdsLifecycleAndDuplication() {
    Theme newTheme =
        new Theme.Builder()
            .withName("Suite Master Theme")
            .withUiId("ui-master")
            .withCompanionThemeIds(Arrays.asList("theme_leaderboard", "theme_pit_wall"))
            .build();

    org.mockito.Mockito.doReturn(newTheme).when(handler).getBody(any(), eq(Theme.class));
    org.mockito.ArgumentCaptor<Object> createCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.createTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), createCaptor.capture());

    Theme created = (Theme) createCaptor.getValue();
    assertNotNull(created.getCompanionThemeIds());
    assertEquals(2, created.getCompanionThemeIds().size());
    assertTrue(created.getCompanionThemeIds().contains("theme_leaderboard"));
    assertTrue(created.getCompanionThemeIds().contains("theme_pit_wall"));

    // Builder.from test
    Theme copiedViaBuilder = Theme.Builder.from(created).build();
    assertEquals(created.getCompanionThemeIds(), copiedViaBuilder.getCompanionThemeIds());

    // Update with new companion IDs
    Theme updateRequest =
        Theme.Builder.from(created)
            .withCompanionThemeIds(Arrays.asList("theme_spectator_screen"))
            .build();

    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(updateRequest).when(handler).getBody(any(), eq(Theme.class));

    org.mockito.ArgumentCaptor<Object> updateCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.updateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), updateCaptor.capture());

    Theme updated = (Theme) updateCaptor.getValue();
    assertNotNull(updated.getCompanionThemeIds());
    assertEquals(1, updated.getCompanionThemeIds().size());
    assertEquals("theme_spectator_screen", updated.getCompanionThemeIds().get(0));

    // Duplicate theme preserves companionThemeIds
    org.mockito.Mockito.doReturn(created.getEntityId()).when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(new HashMap<>())
        .when(handler)
        .getBody(any(), eq(java.util.Map.class));
    org.mockito.ArgumentCaptor<Object> dupCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), dupCaptor.capture());

    Theme duplicated = (Theme) dupCaptor.getValue();
    assertNotNull(duplicated.getCompanionThemeIds());
    assertEquals(1, duplicated.getCompanionThemeIds().size());
    assertEquals("theme_spectator_screen", duplicated.getCompanionThemeIds().get(0));
  }

  @Test
  public void testNewThemeAutomaticallyAddedToAllThemesWithAllSelected() {
    handler.ensureDefaultTheme();
    com.antigravity.repository.SqliteRepository<Theme> repo =
        new com.antigravity.repository.SqliteRepository<>(databaseContext, "themes", Theme.class);

    List<Theme> initialThemes = repo.findAll();
    List<String> initialIds =
        initialThemes.stream().map(Theme::getEntityId).collect(Collectors.toList());

    // Create a theme with ALL themes selected
    Theme themeWithAll =
        new Theme.Builder()
            .withName("Theme With All Selected")
            .withEntityId("t_with_all")
            .withCompanionThemeIds(new ArrayList<>(initialIds))
            .build();
    repo.save(themeWithAll);

    // Create a theme with only a SUBSET of themes selected
    Theme themeWithSubset =
        new Theme.Builder()
            .withName("Theme With Subset")
            .withEntityId("t_with_subset")
            .withCompanionThemeIds(Arrays.asList("default_classic_rc_ai"))
            .build();
    repo.save(themeWithSubset);

    // Create a theme with NONE selected
    Theme themeWithNone =
        new Theme.Builder()
            .withName("Theme With None")
            .withEntityId("t_with_none")
            .withCompanionThemeIds(Collections.emptyList())
            .build();
    repo.save(themeWithNone);

    // Now create a NEW theme via createTheme
    List<String> currentIds =
        repo.findAll().stream().map(Theme::getEntityId).collect(Collectors.toList());

    // Ensure themeWithAll has all currently existing IDs before creating the new theme
    themeWithAll =
        Theme.Builder.from(themeWithAll).withCompanionThemeIds(new ArrayList<>(currentIds)).build();
    repo.save(themeWithAll);

    Theme newTheme =
        new Theme.Builder()
            .withName("Newly Created Theme")
            .withCompanionThemeIds(new ArrayList<>(currentIds))
            .build();

    org.mockito.Mockito.doReturn(newTheme).when(handler).getBody(any(), eq(Theme.class));
    org.mockito.ArgumentCaptor<Object> createCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.createTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), createCaptor.capture());

    Theme created = (Theme) createCaptor.getValue();
    assertNotNull(created);
    String createdId = created.getEntityId();
    assertNotNull(createdId);

    // Verify new theme itself contains its own ID since it had all selected
    assertTrue(created.getCompanionThemeIds().contains(createdId));

    // Verify themeWithAll now contains createdId
    Theme retrievedWithAll = repo.findByEntityId("t_with_all");
    assertNotNull(retrievedWithAll);
    assertTrue(retrievedWithAll.getCompanionThemeIds().contains(createdId));

    // Verify themeWithSubset still only has its original subset
    Theme retrievedWithSubset = repo.findByEntityId("t_with_subset");
    assertNotNull(retrievedWithSubset);
    assertEquals(1, retrievedWithSubset.getCompanionThemeIds().size());
    assertFalse(retrievedWithSubset.getCompanionThemeIds().contains(createdId));

    // Verify themeWithNone still has empty list
    Theme retrievedWithNone = repo.findByEntityId("t_with_none");
    assertNotNull(retrievedWithNone);
    assertTrue(retrievedWithNone.getCompanionThemeIds().isEmpty());

    // Test duplicateTheme also adds to themes with all selected
    org.mockito.Mockito.doReturn("t_with_all").when(handler).getPathParam(any(), eq("id"));
    org.mockito.Mockito.doReturn(new HashMap<>())
        .when(handler)
        .getBody(any(), eq(java.util.Map.class));
    org.mockito.ArgumentCaptor<Object> dupCaptor =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    handler.duplicateTheme(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(any(), dupCaptor.capture());

    Theme duplicated = (Theme) dupCaptor.getValue();
    assertNotNull(duplicated);
    String dupId = duplicated.getEntityId();
    assertNotNull(dupId);

    // Verify themes with all selected now contain dupId
    retrievedWithAll = repo.findByEntityId("t_with_all");
    assertTrue(retrievedWithAll.getCompanionThemeIds().contains(dupId));

    // Verify themeWithSubset still does NOT contain dupId
    retrievedWithSubset = repo.findByEntityId("t_with_subset");
    assertFalse(retrievedWithSubset.getCompanionThemeIds().contains(dupId));
  }

  @Test
  public void testExportTheme_NotFoundAndSuccess() {
    org.mockito.Mockito.doReturn("nonexistent_theme").when(handler).getPathParam(any(), eq("id"));
    handler.exportTheme(ctx);
    verify(handler).setStatus(any(), eq(404));

    handler.ensureDefaultTheme();
    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    Context exportCtx = mock(Context.class);
    handler.exportTheme(exportCtx);

    verify(exportCtx).contentType("application/zip");
    verify(exportCtx)
        .header(eq("Content-Disposition"), eq("attachment; filename=\"RC_AI_theme.zip\""));
    org.mockito.ArgumentCaptor<byte[]> bytesCaptor =
        org.mockito.ArgumentCaptor.forClass(byte[].class);
    verify(exportCtx).result(bytesCaptor.capture());
    assertTrue(bytesCaptor.getValue().length > 0);
  }

  @Test
  public void testImportTheme_EmptyConflictAndResolutions() throws Exception {
    // 1. Empty upload -> 400
    Context emptyCtx = mock(Context.class);
    org.mockito.Mockito.when(emptyCtx.uploadedFile("file")).thenReturn(null);
    org.mockito.Mockito.when(emptyCtx.bodyAsBytes()).thenReturn(new byte[0]);
    handler.importTheme(emptyCtx);
    verify(handler).setStatus(eq(emptyCtx), eq(400));

    // Export default theme to get a real ZIP payload
    handler.ensureDefaultTheme();
    org.mockito.Mockito.doReturn(Theme.DEFAULT_THEME_ID)
        .when(handler)
        .getPathParam(any(), eq("id"));
    Context exportCtx = mock(Context.class);
    handler.exportTheme(exportCtx);
    org.mockito.ArgumentCaptor<byte[]> zipCaptor =
        org.mockito.ArgumentCaptor.forClass(byte[].class);
    verify(exportCtx).result(zipCaptor.capture());
    byte[] zipBytes = zipCaptor.getValue();

    // 2. Import without resolution when "RC AI" already exists -> 409 conflict
    Context conflictCtx = mock(Context.class);
    io.javalin.http.UploadedFile uploadedFile = mock(io.javalin.http.UploadedFile.class);
    org.mockito.Mockito.when(uploadedFile.getFilename()).thenReturn("RC_AI_theme.zip");
    org.mockito.Mockito.when(uploadedFile.getContent())
        .thenAnswer(inv -> new java.io.ByteArrayInputStream(zipBytes));
    org.mockito.Mockito.when(conflictCtx.uploadedFile("file")).thenReturn(uploadedFile);

    handler.importTheme(conflictCtx);
    verify(handler).setStatus(eq(conflictCtx), eq(409));
    org.mockito.ArgumentCaptor<Object> conflictBody =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(conflictCtx), conflictBody.capture());
    RaceConfigExportImportHandler.ConflictResponse conflictResp =
        (RaceConfigExportImportHandler.ConflictResponse) conflictBody.getValue();
    assertTrue(conflictResp.isConflict());
    assertEquals(Theme.DEFAULT_THEME_NAME, conflictResp.getExistingName());
    assertEquals("RC AI (1)", conflictResp.getSuggestedName());

    // 3. Import with AUTO_RENAME -> 201 and creates "RC AI (1)"
    Context renameCtx = mock(Context.class);
    org.mockito.Mockito.when(renameCtx.uploadedFile("file")).thenReturn(uploadedFile);
    org.mockito.Mockito.when(renameCtx.queryParam("resolution")).thenReturn("AUTO_RENAME");
    handler.importTheme(renameCtx);
    verify(handler).setStatus(eq(renameCtx), eq(201));
    org.mockito.ArgumentCaptor<Object> createdBody =
        org.mockito.ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(renameCtx), createdBody.capture());
    Theme imported = (Theme) createdBody.getValue();
    assertEquals("RC AI (1)", imported.getName());
    assertFalse(imported.isDefault());
  }
}
