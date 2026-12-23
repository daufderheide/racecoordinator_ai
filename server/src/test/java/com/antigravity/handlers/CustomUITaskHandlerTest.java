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
import static org.mockito.Mockito.when;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomUI;
import com.antigravity.repository.SqliteRepository;
import io.javalin.Javalin;
import io.javalin.http.Context;
import java.io.File;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;
import org.mockito.ArgumentCaptor;

public class CustomUITaskHandlerTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  private DatabaseContext databaseContext;
  private Javalin app;
  private CustomUITaskHandler handler;
  private Context ctx;

  @Before
  public void setUp() throws Exception {
    String rootDir = tempFolder.newFolder("db_root").getAbsolutePath() + File.separator;
    databaseContext = new DatabaseContext("test_db", null, rootDir);
    app = mock(Javalin.class);
    ctx = mock(Context.class);

    handler = org.mockito.Mockito.spy(new CustomUITaskHandler(databaseContext, app));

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
  public void testEnsureDefaultCustomUIs_CreatesDefaults() {
    handler.ensureDefaultCustomUIs();

    handler.listCustomUIs(ctx);
    ArgumentCaptor<Object> captor = ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(ctx), captor.capture());

    @SuppressWarnings("unchecked")
    List<CustomUI> uis = (List<CustomUI>) captor.getValue();
    assertNotNull(uis);
    assertTrue(uis.size() >= 4);

    boolean foundDefault = false;
    boolean foundPractice = false;
    boolean foundFuel = false;
    boolean foundDriverStation = false;
    for (CustomUI ui : uis) {
      if (CustomUI.DEFAULT_UI_ID.equals(ui.getEntityId())) {
        foundDefault = true;
        assertTrue(ui.isDefault());
      }
      if (CustomUI.PRACTICE_UI_ID.equals(ui.getEntityId())) {
        foundPractice = true;
        assertTrue(ui.isDefault());
      }
      if (CustomUI.FUEL_UI_ID.equals(ui.getEntityId())) {
        foundFuel = true;
        assertTrue(ui.isDefault());
      }
      if (CustomUI.DRIVER_STATION_UI_ID.equals(ui.getEntityId())) {
        foundDriverStation = true;
        assertTrue(ui.isDefault());
      }
    }
    assertTrue(foundDefault);
    assertTrue(foundPractice);
    assertTrue(foundFuel);
    assertTrue(foundDriverStation);
  }

  @Test
  public void testGetCustomUI_Found() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.DEFAULT_UI_ID);
    handler.getCustomUI(ctx);
    verify(handler).setJson(eq(ctx), any(CustomUI.class));
  }

  @Test
  public void testGetCustomUI_NotFound() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn("non_existent_id");
    handler.getCustomUI(ctx);
    verify(handler).setStatus(ctx, 404);
  }

  @Test
  public void testCreateCustomUI_Success() {
    handler.ensureDefaultCustomUIs();

    CustomUI newUi =
        new CustomUI("My New Layout", false, "[]", null, null, null, null, null, "new", null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(newUi);

    handler.createCustomUI(ctx);
    verify(handler).setStatus(ctx, 201);
  }

  @Test
  public void testCreateCustomUI_PopulatesFactoryDefaultsWhenEmpty() {
    handler.ensureDefaultCustomUIs();

    CustomUI newUi =
        new CustomUI(
            "Factory Default Layout", false, null, null, null, null, null, null, "new", null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(newUi);

    handler.createCustomUI(ctx);
    verify(handler).setStatus(ctx, 201);

    ArgumentCaptor<Object> captor = ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(ctx), captor.capture());

    CustomUI created = (CustomUI) captor.getValue();
    org.junit.Assert.assertNotNull(created);
    org.junit.Assert.assertFalse(created.isDefault());
    org.junit.Assert.assertNotNull(created.getLayoutJson());
    org.junit.Assert.assertEquals(
        CustomUI.createDefault().getLayoutJson(), created.getLayoutJson());
    org.junit.Assert.assertEquals(
        CustomUI.createDefault().getColumnsJson(), created.getColumnsJson());
  }

  @Test
  public void testCreateCustomUI_FromRawJsonWithoutId_SuccessfullyDeserializesAndCreates() {
    handler.ensureDefaultCustomUIs();

    String rawJson = "{\"entity_id\":\"new\",\"name\":\"EndToEnd UI Layout\",\"is_default\":false}";
    when(ctx.body()).thenReturn(rawJson);

    handler.createCustomUI(ctx);
    verify(handler).setStatus(ctx, 201);

    ArgumentCaptor<Object> captor = ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(ctx), captor.capture());

    CustomUI created = (CustomUI) captor.getValue();
    org.junit.Assert.assertNotNull(created);
    org.junit.Assert.assertTrue(com.antigravity.util.GlobalIds.isValid(created.getEntityId()));
    org.junit.Assert.assertEquals("EndToEnd UI Layout", created.getName());
    org.junit.Assert.assertEquals(
        CustomUI.createDefault().getLayoutJson(), created.getLayoutJson());
  }

  @Test
  public void testCreateCustomUI_DuplicateName() {
    handler.ensureDefaultCustomUIs();

    CustomUI newUi =
        new CustomUI("My New Layout", false, "[]", null, null, null, null, null, "new", null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(newUi);
    handler.createCustomUI(ctx);

    // Try creating duplicate name
    CustomUI duplicate =
        new CustomUI("My New Layout", false, "[]", null, null, null, null, null, null, null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(duplicate);
    handler.createCustomUI(ctx);
    verify(handler).setStatus(ctx, 409);
  }

  @Test
  public void testUpdateCustomUI_DefaultAllowed() {
    handler.ensureDefaultCustomUIs();

    CustomUI updateDefault =
        new CustomUI(
            "Default UI Layout Updated",
            true,
            "[{\"widgetType\":\"lane-view\"}]",
            "[\"laneNumber\"]",
            null,
            null,
            null,
            null,
            CustomUI.DEFAULT_UI_ID,
            null);
    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.DEFAULT_UI_ID);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(updateDefault);
    handler.updateCustomUI(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(eq(ctx), any(CustomUI.class));
  }

  @Test
  public void testUpdateCustomUI_Success() {
    handler.ensureDefaultCustomUIs();

    // Create user UI
    CustomUI userUi =
        new CustomUI(
            "Editable Layout", false, "[]", null, null, null, null, null, "editable-1", null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(userUi);
    handler.createCustomUI(ctx);

    // Update user UI -> success
    CustomUI updated =
        new CustomUI(
            "Edited Layout Name", false, "[]", null, null, null, null, null, "editable-1", null);
    when(handler.getPathParam(ctx, "id")).thenReturn("editable-1");
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(updated);
    handler.updateCustomUI(ctx);
    verify(handler, org.mockito.Mockito.atLeastOnce()).setJson(eq(ctx), any(CustomUI.class));
  }

  @Test
  public void testHeatListTableSettingsSurviveLayoutUpdateAndRead() {
    String id = "heat-list-table-layout";
    SqliteRepository<CustomUI> repository =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repository.save(
        new CustomUI("Heat Schedule", false, "{}", null, null, null, null, null, id, null));
    String layoutJson =
        "{\"widgets\":[{\"id\":\"heats\",\"widgetType\":\"heat-list\",\"customSettings\":{"
            + "\"heatListLayout\":\"table\",\"heatTableShowStatus\":false,"
            + "\"heatTableShowLaneColors\":false,\"heatTableShowDetails\":true}}]}";
    CustomUI edited =
        new CustomUI("Heat Schedule", false, layoutJson, null, null, null, null, null, id, null);
    when(handler.getPathParam(ctx, "id")).thenReturn(id);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(edited);
    handler.updateCustomUI(ctx);

    org.mockito.Mockito.clearInvocations(handler);
    handler.getCustomUI(ctx);
    ArgumentCaptor<CustomUI> restored = ArgumentCaptor.forClass(CustomUI.class);
    verify(handler).setJson(eq(ctx), restored.capture());
    assertEquals(layoutJson, restored.getValue().getLayoutJson());
  }

  @Test
  public void testLiveLabelSourcesSurviveLayoutUpdateAndRead() {
    String id = "record-label-layout";
    SqliteRepository<CustomUI> repository =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repository.save(
        new CustomUI("Record Board", false, "{}", null, null, null, null, null, id, null));

    String layoutJson =
        "{\"widgets\":[{\"id\":\"record-label\",\"widgetType\":\"label\",\"customSettings\":{"
            + "\"recordField\":\"heatBestTime\",\"recordDecimals\":2,"
            + "\"emptyValueMode\":\"text\",\"emptyValueText\":\"Awaiting lap\"}},"
            + "{\"id\":\"clock-label\",\"widgetType\":\"label\",\"customSettings\":{"
            + "\"labelSource\":\"raceTimer\",\"fontSize\":42}}]}";
    CustomUI edited =
        new CustomUI("Record Board", false, layoutJson, null, null, null, null, null, id, null);
    when(handler.getPathParam(ctx, "id")).thenReturn(id);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(edited);
    handler.updateCustomUI(ctx);

    org.mockito.Mockito.clearInvocations(handler);
    handler.getCustomUI(ctx);
    ArgumentCaptor<CustomUI> restored = ArgumentCaptor.forClass(CustomUI.class);
    verify(handler).setJson(eq(ctx), restored.capture());
    assertEquals(layoutJson, restored.getValue().getLayoutJson());
  }

  @Test
  public void testUpdateCustomUI_NotFound() {
    handler.ensureDefaultCustomUIs();

    CustomUI updated =
        new CustomUI(
            "Edited Layout Name", false, "[]", null, null, null, null, null, "missing-ui", null);
    when(handler.getPathParam(ctx, "id")).thenReturn("missing-ui");
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(updated);
    handler.updateCustomUI(ctx);
    verify(handler).setStatus(ctx, 404);
  }

  @Test
  public void testDeleteCustomUI_DefaultAllowed() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.DEFAULT_UI_ID);
    handler.deleteCustomUI(ctx);
    verify(handler).setStatus(ctx, 204);
    assertTrue(databaseContext.isDefaultArtifactDeleted("custom_ui", CustomUI.DEFAULT_UI_ID));
  }

  @Test
  public void testDeleteDefaultCustomUIs_DoesNotRecreateOnEnsureDefaults() {
    handler.ensureDefaultCustomUIs();

    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    assertNotNull(repo.findByEntityId(CustomUI.PRACTICE_UI_ID));
    assertNotNull(repo.findByEntityId(CustomUI.FUEL_UI_ID));
    assertNotNull(repo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID));

    // Delete Practice and Fuel custom UIs
    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.PRACTICE_UI_ID);
    handler.deleteCustomUI(ctx);
    verify(handler).setStatus(ctx, 204);

    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.FUEL_UI_ID);
    handler.deleteCustomUI(ctx);

    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.DRIVER_STATION_UI_ID);
    handler.deleteCustomUI(ctx);

    assertTrue(databaseContext.isDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID));
    assertTrue(databaseContext.isDefaultArtifactDeleted("custom_ui", CustomUI.FUEL_UI_ID));
    assertTrue(
        databaseContext.isDefaultArtifactDeleted("custom_ui", CustomUI.DRIVER_STATION_UI_ID));

    // Calling ensureDefaultCustomUIs() should NOT recreate them
    handler.ensureDefaultCustomUIs();
    assertNull(repo.findByEntityId(CustomUI.PRACTICE_UI_ID));
    assertNull(repo.findByEntityId(CustomUI.FUEL_UI_ID));
    assertNull(repo.findByEntityId(CustomUI.DRIVER_STATION_UI_ID));

    // Recreating custom UI with name restores/unmarks it
    CustomUI recreatedPractice =
        new CustomUI(
            CustomUI.PRACTICE_UI_NAME,
            false,
            "[]",
            null,
            null,
            null,
            null,
            null,
            "new_prac_ui",
            null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(recreatedPractice);
    handler.createCustomUI(ctx);
    assertFalse(databaseContext.isDefaultArtifactDeleted("custom_ui", CustomUI.PRACTICE_UI_ID));
  }

  @Test
  public void testDeleteCustomUI_NotFound() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn("non_existent");
    handler.deleteCustomUI(ctx);
    verify(handler).setStatus(ctx, 404);
  }

  @Test
  public void testDeleteCustomUI_Success() {
    handler.ensureDefaultCustomUIs();

    CustomUI customUi =
        new CustomUI(
            "Deletable Layout", false, "[]", null, null, null, null, null, "deletable-1", null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(customUi);
    handler.createCustomUI(ctx);

    when(handler.getPathParam(ctx, "id")).thenReturn("deletable-1");
    handler.deleteCustomUI(ctx);
    verify(handler).setStatus(ctx, 204);
  }

  @Test
  public void testDuplicateCustomUI_Success() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn(CustomUI.DEFAULT_UI_ID);
    when(ctx.queryParam("name")).thenReturn(null);

    handler.duplicateCustomUI(ctx);
    verify(handler).setStatus(ctx, 201);
  }

  @Test
  public void testDuplicateCustomUI_NotFound() {
    handler.ensureDefaultCustomUIs();

    when(handler.getPathParam(ctx, "id")).thenReturn("missing-layout");
    handler.duplicateCustomUI(ctx);
    verify(handler).setStatus(ctx, 404);
  }

  @Test
  public void testCustomUIWithSequenceId2_PreservedAndDeletable() {
    handler.ensureDefaultCustomUIs();

    // Create custom UI with entityId "2"
    CustomUI custom2 =
        new CustomUI("My New Custom UI", false, "[]", null, null, null, null, null, "2", null);
    new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class).save(custom2);

    // Call ensureDefaultCustomUIs again
    handler.ensureDefaultCustomUIs();

    // Verify custom UI "2" was NOT deleted or mutated into Fuel UI
    CustomUI retrieved =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class).findByEntityId("2");
    assertNotNull(retrieved);
    assertEquals("My New Custom UI", retrieved.getName());

    // Delete custom UI "2"
    when(handler.getPathParam(ctx, "id")).thenReturn("2");
    handler.deleteCustomUI(ctx);
    verify(handler).setStatus(ctx, 204);
  }

  @Test
  public void testCustomUIPreservesLayoutWithoutCountdownWidget() {
    handler.ensureDefaultCustomUIs();

    // Save a custom layout without countdown widget (e.g. user removed countdown)
    String layoutJson =
        "{\"widgets\":[{\"id\":\"w-old\",\"widgetType\":\"timer\"}],\"baseWidth\":1920,\"baseHeight\":1080}";
    CustomUI customLayout =
        new CustomUI(
            "Heat List",
            false,
            layoutJson,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            "heat-list-layout-123",
            null);
    new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class).save(customLayout);

    // Call ensureDefaultCustomUIs (called on every listCustomUIs request)
    handler.ensureDefaultCustomUIs();

    // Verify custom layout still does NOT contain countdown widget (user deletion preserved)
    CustomUI retrieved =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class)
            .findByEntityId("heat-list-layout-123");
    assertNotNull(retrieved);
    assertFalse(retrieved.getLayoutJson().contains("widget-countdown"));
    assertFalse(retrieved.getLayoutJson().contains("\"widgetType\":\"countdown\""));
  }

  @Test
  public void testEnsureDefaultCustomUIs_RenamesLegacyDefaultNames() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    repo.save(
        new CustomUI(
            "Default UI Layout",
            true,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null));
    repo.save(
        new CustomUI(
            "Default Practice UI Layout",
            true,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));
    repo.save(
        new CustomUI(
            "Default Fuel UI Layout",
            true,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.FUEL_UI_ID,
            null));
    repo.save(
        new CustomUI(
            "My Custom Layout", false, "{}", "[]", "{}", "{}", "{}", "{}", "custom_ui_1", null));

    handler.ensureDefaultCustomUIs();

    CustomUI defaultUi = repo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(defaultUi);
    assertEquals(CustomUI.DEFAULT_UI_NAME, defaultUi.getName());

    CustomUI practiceUi = repo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(practiceUi);
    assertEquals(CustomUI.PRACTICE_UI_NAME, practiceUi.getName());

    CustomUI fuelUi = repo.findByEntityId(CustomUI.FUEL_UI_ID);
    assertNotNull(fuelUi);
    assertEquals(CustomUI.FUEL_UI_NAME, fuelUi.getName());

    CustomUI customUi = repo.findByEntityId("custom_ui_1");
    assertNotNull(customUi);
    assertEquals("My Custom Layout", customUi.getName());
  }

  @Test
  public void testHeatResultsLayoutPersistsPurposeAndWidgetSettings() {
    assertResultsLayoutPersists("heat-results");
  }

  @Test
  public void testRaceResultsLayoutPersistsPurposeAndWidgetSettings() {
    assertResultsLayoutPersists("race-results");
  }

  private void assertResultsLayoutPersists(String purpose) {
    String id = "custom-" + purpose + "-layout";
    SqliteRepository<CustomUI> repository =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repository.save(
        new CustomUI("Club Results", false, "{}", null, null, null, null, null, id, null));
    String layoutJson =
        "{\"purpose\":\""
            + purpose
            + "\",\"widgets\":[{\"id\":\"standings\","
            + "\"widgetType\":\""
            + purpose
            + "-standings\",\"customSettings\":{\"showGap\":false}}]}";
    CustomUI edited =
        new CustomUI("Club Results", false, layoutJson, null, null, null, null, null, id, null);
    when(handler.getPathParam(ctx, "id")).thenReturn(id);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(edited);
    handler.updateCustomUI(ctx);

    org.mockito.Mockito.clearInvocations(handler);
    handler.getCustomUI(ctx);
    ArgumentCaptor<CustomUI> restored = ArgumentCaptor.forClass(CustomUI.class);
    verify(handler).setJson(eq(ctx), restored.capture());
    assertEquals(layoutJson, restored.getValue().getLayoutJson());
  }

  @Test
  public void testEnsureDefaultCustomUIs_MigratesLegacyFuelId2() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    repo.save(new CustomUI("Fuel UI", true, "{}", "[]", "{}", "{}", "{}", "{}", "2", null));

    handler.ensureDefaultCustomUIs();

    org.junit.Assert.assertNull(repo.findByEntityId("2"));
    CustomUI fuelUi = repo.findByEntityId(CustomUI.FUEL_UI_ID);
    assertNotNull(fuelUi);
    assertEquals(CustomUI.FUEL_UI_NAME, fuelUi.getName());
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesLegacyRaceResultsLayout() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String legacyLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-rr-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"w-rr-graph\",\"widgetType\":\"race-line-graph\",\"width\":908}"
            + "]}";
    repo.save(
        new CustomUI(
            CustomUI.RACE_RESULTS_UI_NAME,
            true,
            legacyLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.RACE_RESULTS_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI raceResults = repo.findByEntityId(CustomUI.RACE_RESULTS_UI_ID);
    assertNotNull(raceResults);
    org.junit.Assert.assertFalse(raceResults.getLayoutJson().contains("w-rr-close"));
    org.junit.Assert.assertTrue(raceResults.getLayoutJson().contains("track-records"));
    org.junit.Assert.assertTrue(raceResults.getLayoutJson().contains("1840"));
    org.junit.Assert.assertTrue(raceResults.getLayoutJson().contains("\"height\":650"));
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesLegacyPrototypeRaceResultsEvenIfNotDefaultFlag() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String legacyPrototypeLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"widget-close\",\"widgetType\":\"action-close\"},"
            + "{\"id\":\"widget-records\",\"widgetType\":\"records\"},"
            + "{\"id\":\"widget-xls\",\"widgetType\":\"action-export-xls\"},"
            + "{\"id\":\"widget-graph-1\",\"widgetType\":\"race-line-graph\",\"width\":920},"
            + "{\"id\":\"widget-graph-2\",\"widgetType\":\"race-line-graph\",\"width\":920},"
            + "{\"id\":\"widget-bar\",\"widgetType\":\"lap-bar-chart\",\"width\":1880}"
            + "]}";
    repo.save(
        new CustomUI(
            CustomUI.RACE_RESULTS_UI_NAME,
            false,
            legacyPrototypeLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.RACE_RESULTS_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI raceResults = repo.findByEntityId(CustomUI.RACE_RESULTS_UI_ID);
    assertNotNull(raceResults);
    org.junit.Assert.assertFalse(raceResults.getLayoutJson().contains("action-close"));
    org.junit.Assert.assertFalse(raceResults.getLayoutJson().contains("action-export-xls"));
    org.junit.Assert.assertTrue(raceResults.getLayoutJson().contains("w-rr-track-records"));
    org.junit.Assert.assertTrue(raceResults.getLayoutJson().contains("race_results_bg.png"));
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesLegacyHeatResultsLayout() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String legacyHeatLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1440,\"widgets\":["
            + "{\"id\":\"w-hr-close\",\"widgetType\":\"action-close\",\"x\":40,\"y\":42},"
            + "{\"id\":\"w-hr-graph-rank\",\"widgetType\":\"race-line-graph\",\"x\":40,\"y\":636,\"width\":908,\"height\":420}"
            + "]}";
    repo.save(
        new CustomUI(
            CustomUI.HEAT_RESULTS_UI_NAME,
            true,
            legacyHeatLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.HEAT_RESULTS_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI heatResults = repo.findByEntityId(CustomUI.HEAT_RESULTS_UI_ID);
    assertNotNull(heatResults);
    org.junit.Assert.assertFalse(heatResults.getLayoutJson().contains("w-hr-close"));
    org.junit.Assert.assertTrue(heatResults.getLayoutJson().contains("grid-heat-cards"));
    org.junit.Assert.assertTrue(heatResults.getLayoutJson().contains("\"lap-history-list\""));
    org.junit.Assert.assertTrue(heatResults.getLayoutJson().contains("\"height\":650"));
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesLegacyDriverResultsLayout() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String legacyDriverLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1560,\"widgets\":["
            + "{\"id\":\"w-dr-close\",\"widgetType\":\"action-close\",\"x\":40,\"y\":42},"
            + "{\"id\":\"grid-driver-overall-c0\",\"widgetType\":\"lane-column\"}"
            + "]}";
    repo.save(
        new CustomUI(
            CustomUI.DRIVER_RESULTS_UI_NAME,
            true,
            legacyDriverLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DRIVER_RESULTS_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI driverResults = repo.findByEntityId(CustomUI.DRIVER_RESULTS_UI_ID);
    assertNotNull(driverResults);
    org.junit.Assert.assertFalse(driverResults.getLayoutJson().contains("w-dr-close"));
    org.junit.Assert.assertTrue(
        driverResults.getLayoutJson().contains("driver-heat-participations"));
  }

  @Test
  public void testEnsureDefaultCustomUIs_PreservesCustomRaceResultsLayout() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String customLayout =
        "{\"baseWidth\":1920,\"baseHeight\":1080,\"widgets\":["
            + "{\"id\":\"w-custom\",\"widgetType\":\"label\",\"text\":\"Custom\"}"
            + "]}";
    repo.save(
        new CustomUI(
            CustomUI.RACE_RESULTS_UI_NAME,
            true,
            customLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.RACE_RESULTS_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI raceResults = repo.findByEntityId(CustomUI.RACE_RESULTS_UI_ID);
    assertNotNull(raceResults);
    assertEquals(customLayout, raceResults.getLayoutJson());
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesResultsExpandWithContentOnlyForResultsPages() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String predLayout =
        "{\"widgets\":[{\"id\":\"w-pr-table\",\"widgetType\":\"prediction-table\",\"customSettings\":{}}]}";
    String defaultLayout =
        "{\"widgets\":[{\"id\":\"w-main\",\"widgetType\":\"lane-column\",\"customSettings\":{\"gridId\":\"grid-main\"}}]}";
    repo.save(
        new CustomUI(
            CustomUI.PREDICTION_RESULTS_UI_NAME,
            true,
            predLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PREDICTION_RESULTS_UI_ID,
            null));
    repo.save(
        new CustomUI(
            CustomUI.DEFAULT_UI_NAME,
            true,
            defaultLayout,
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.DEFAULT_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI pred = repo.findByEntityId(CustomUI.PREDICTION_RESULTS_UI_ID);
    CustomUI mainUi = repo.findByEntityId(CustomUI.DEFAULT_UI_ID);
    assertNotNull(pred);
    assertNotNull(mainUi);
    org.junit.Assert.assertTrue(pred.getLayoutJson().contains("\"expandWithContent\":true"));
    org.junit.Assert.assertFalse(mainUi.getLayoutJson().contains("expandWithContent"));
  }

  @Test
  public void testCreateUpdateAndDuplicate_PreservesDriverAudioOverrides() {
    handler.ensureDefaultCustomUIs();

    java.util.Map<String, com.antigravity.models.AudioConfig> overrides = new java.util.HashMap<>();
    overrides.put(
        "lap", new com.antigravity.models.AudioConfig("tts", null, "{driver} {lap_time}"));

    CustomUI newUi =
        new CustomUI(
            "Driver Audio Layout",
            false,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            overrides,
            null,
            null);
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(newUi);
    handler.createCustomUI(ctx);
    verify(handler).setStatus(ctx, 201);

    ArgumentCaptor<Object> createCaptor = ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(ctx), createCaptor.capture());
    CustomUI created = (CustomUI) createCaptor.getValue();
    assertNotNull(created.getDriverAudioOverrides());
    assertEquals("{driver} {lap_time}", created.getDriverAudioOverrides().get("lap").getText());

    // Update overrides
    java.util.Map<String, com.antigravity.models.AudioConfig> updatedOverrides =
        new java.util.HashMap<>();
    updatedOverrides.put(
        "best_lap", new com.antigravity.models.AudioConfig("preset", "default_driveby", null));
    CustomUI updatePayload =
        new CustomUI(
            "Driver Audio Layout",
            false,
            "{}",
            "[]",
            "{}",
            "{}",
            "{}",
            "{}",
            updatedOverrides,
            created.getEntityId(),
            created.getId());
    when(handler.getPathParam(ctx, "id")).thenReturn(created.getEntityId());
    when(handler.getBody(ctx, CustomUI.class)).thenReturn(updatePayload);
    handler.updateCustomUI(ctx);

    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    CustomUI reloaded = repo.findByEntityId(created.getEntityId());
    assertNotNull(reloaded.getDriverAudioOverrides().get("best_lap"));
    assertNull(reloaded.getDriverAudioOverrides().get("lap"));

    // Duplicate preserves overrides
    Context dupCtx = mock(Context.class);
    when(handler.getPathParam(dupCtx, "id")).thenReturn(created.getEntityId());
    handler.duplicateCustomUI(dupCtx);
    verify(handler).setStatus(dupCtx, 201);
    ArgumentCaptor<Object> dupCaptor = ArgumentCaptor.forClass(Object.class);
    verify(handler).setJson(eq(dupCtx), dupCaptor.capture());
    CustomUI duplicated = (CustomUI) dupCaptor.getValue();
    assertNotNull(duplicated.getDriverAudioOverrides().get("best_lap"));
  }

  @Test
  public void testEnsureDefaultCustomUIs_UpgradesUncustomizedPracticeAndPreservesCustom() {
    SqliteRepository<CustomUI> repo =
        new SqliteRepository<>(databaseContext, "custom_uis", CustomUI.class);
    repo.drop();

    String oldGrid = CustomUI.loadResourceLayout("/defaults/legacy_grid_practice_ui_layout.json");
    repo.save(
        new CustomUI(
            CustomUI.PRACTICE_UI_NAME,
            true,
            oldGrid,
            "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI upgraded = repo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(upgraded);
    assertEquals(CustomUI.createPractice().getLayoutJson(), upgraded.getLayoutJson());
    assertEquals(CustomUI.createPractice().getColumnLayoutsJson(), upgraded.getColumnLayoutsJson());

    repo.drop();
    String customGrid = oldGrid.replace("\"timeFontSize\":90", "\"timeFontSize\":72");
    repo.save(
        new CustomUI(
            CustomUI.PRACTICE_UI_NAME,
            true,
            customGrid,
            "[\"laneNumber\",\"lastLapTime\",\"bestLapTime\",\"lastLaps\",\"lapCount\"]",
            "{}",
            "{}",
            "{}",
            "{}",
            CustomUI.PRACTICE_UI_ID,
            null));

    handler.ensureDefaultCustomUIs();

    CustomUI preserved = repo.findByEntityId(CustomUI.PRACTICE_UI_ID);
    assertNotNull(preserved);
    assertTrue(preserved.getLayoutJson().contains("\"timeFontSize\":72"));
    assertFalse(preserved.getLayoutJson().contains("\"widgetType\":\"clock\""));
  }
}
