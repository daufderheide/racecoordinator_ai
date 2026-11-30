package com.antigravity.race;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.antigravity.context.DatabaseContext;
import com.antigravity.models.CustomRotation;
import com.antigravity.models.HeatRotationType;
import com.antigravity.models.Lane;
import com.antigravity.models.Track;
import com.antigravity.proto.AssetMessage;
import com.antigravity.service.AssetService;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;

public class RaceCustomRotationManagerTest {

  private Path tempDbDir;
  private DatabaseContext dbContext;

  @Before
  public void setUp() throws Exception {
    tempDbDir = Files.createTempDirectory("custom_rotation_mgr_test");
    dbContext = new DatabaseContext("test_db", null, tempDbDir.toString());
  }

  @After
  public void tearDown() {
    if (tempDbDir != null && Files.exists(tempDbDir)) {
      try {
        Files.walk(tempDbDir)
            .sorted(Comparator.reverseOrder())
            .map(Path::toFile)
            .forEach(File::delete);
      } catch (Exception ignored) {
      }
    }
  }

  @Test
  public void testConstructorAndGettersSetters() {
    Race race = mock(Race.class);
    CustomRotation rot = new CustomRotation(4, Collections.emptyList(), "Desc");
    RaceCustomRotationManager manager =
        new RaceCustomRotationManager(race, Collections.singletonList(rot), "Asset1");

    assertEquals(1, manager.getCustomRotations().size());
    assertEquals("Asset1", manager.getCustomRotationAssetName());

    manager.setCustomRotationAssetName("Asset2");
    assertEquals("Asset2", manager.getCustomRotationAssetName());
  }

  @Test
  public void testGetCustomRotationsDisplay() {
    Race race = mock(Race.class);
    com.antigravity.models.Race model = mock(com.antigravity.models.Race.class); // fqn-collision
    when(race.getRaceModel()).thenReturn(model);

    // 1. Asset name present
    RaceCustomRotationManager manager = new RaceCustomRotationManager(race, null, "MyAssetName");
    assertEquals("MyAssetName", manager.getCustomRotationsDisplay());

    // 2. No asset name, but model has rotations
    when(race.getDatabaseContext()).thenReturn(null);
    CustomRotation rot = new CustomRotation(4, Collections.emptyList(), "Desc");
    when(model.getCustomRotations()).thenReturn(Collections.singletonList(rot));
    RaceCustomRotationManager manager2 = new RaceCustomRotationManager(race, null, null);
    assertEquals(Collections.singletonList(rot), manager2.getCustomRotationsDisplay());

    // 3. Neither present
    when(model.getCustomRotations()).thenReturn(null);
    RaceCustomRotationManager manager3 = new RaceCustomRotationManager(race, null, null);
    assertEquals("[]", manager3.getCustomRotationsDisplay());
  }

  @Test
  public void testInitCustomRotations_NonCustomRotation() {
    Race race = mock(Race.class);
    com.antigravity.models.Race model = mock(com.antigravity.models.Race.class); // fqn-collision
    when(model.getHeatRotationType()).thenReturn(HeatRotationType.RoundRobin);
    when(race.getRaceModel()).thenReturn(model);

    RaceCustomRotationManager manager = new RaceCustomRotationManager(race, null, null);
    manager.initCustomRotations();
    assertTrue(manager.getCustomRotations().isEmpty());
  }

  @Test
  public void testResolveCustomRotations_DatabaseContextNull() {
    Race race = mock(Race.class);
    when(race.getDatabaseContext()).thenReturn(null);

    RaceCustomRotationManager manager = new RaceCustomRotationManager(race, null, null);
    assertNull(manager.resolveCustomRotations("asset-id", 4));
  }

  @Test
  public void testResolveAndInitCustomRotations_FromAssetService() throws Exception {
    AssetService assetService =
        new AssetService(
            dbContext,
            Paths.get(dbContext.getDataRoot(), dbContext.getCurrentDatabaseName(), "assets")
                .toString());

    com.antigravity.proto.CustomHeat protoHeat =
        com.antigravity.proto.CustomHeat.newBuilder()
            .addAllDriverIndices(Arrays.asList(1, 2, 3, 4))
            .setGroup(0)
            .build();
    com.antigravity.proto.CustomRotation protoRot =
        com.antigravity.proto.CustomRotation.newBuilder()
            .setNumDrivers(4)
            .addHeats(protoHeat)
            .setDescription("4-Lane Test")
            .build();

    AssetMessage saved =
        assetService.saveCustomRotation(
            "custom-rot-uuid", "Custom Rot 4L", 4, Collections.singletonList(protoRot));

    Race race = mock(Race.class);
    com.antigravity.models.Race model = mock(com.antigravity.models.Race.class); // fqn-collision
    when(model.getHeatRotationType()).thenReturn(HeatRotationType.Custom);
    when(model.getCustomRotationAssetId()).thenReturn(saved.getModel().getEntityId());
    when(race.getRaceModel()).thenReturn(model);
    when(race.getDatabaseContext()).thenReturn(dbContext);

    Track track = mock(Track.class);
    when(track.getLanes())
        .thenReturn(
            Arrays.asList(
                new Lane("#FFFFFF", "#FF0000", 50),
                new Lane("#FFFFFF", "#00FF00", 50),
                new Lane("#FFFFFF", "#0000FF", 50),
                new Lane("#FFFFFF", "#FFFF00", 50)));
    when(race.getTrack()).thenReturn(track);

    RaceCustomRotationManager manager = new RaceCustomRotationManager(race, null, null);
    manager.initCustomRotations();

    assertEquals("Custom Rot 4L", manager.getCustomRotationAssetName());
    assertEquals(1, manager.getCustomRotations().size());
    assertEquals(4, manager.getCustomRotations().get(0).getNumDrivers());
    assertEquals("4-Lane Test", manager.getCustomRotations().get(0).getDescription());
  }

  @Test
  public void testResolveCustomRotations_FallbackByLaneCount() throws Exception {
    AssetService assetService =
        new AssetService(
            dbContext,
            Paths.get(dbContext.getDataRoot(), dbContext.getCurrentDatabaseName(), "assets")
                .toString());

    com.antigravity.proto.CustomHeat protoHeat =
        com.antigravity.proto.CustomHeat.newBuilder()
            .addAllDriverIndices(Arrays.asList(1, 2))
            .setGroup(0)
            .build();
    com.antigravity.proto.CustomRotation protoRot =
        com.antigravity.proto.CustomRotation.newBuilder()
            .setNumDrivers(2)
            .addHeats(protoHeat)
            .setDescription("2-Lane Test")
            .build();

    assetService.saveCustomRotation(
        "rot-2l-uuid", "Custom Rot 2L", 2, Collections.singletonList(protoRot));

    Race race = mock(Race.class);
    when(race.getDatabaseContext()).thenReturn(dbContext);

    RaceCustomRotationManager manager = new RaceCustomRotationManager(race, null, null);
    // Passing non-existent assetId with lane count 2 -> falls back to 2-lane asset
    List<CustomRotation> resolved = manager.resolveCustomRotations("non-existent-id", 2);
    assertNotNull(resolved);
    assertEquals(1, resolved.size());
    assertEquals(2, resolved.get(0).getNumDrivers());
    assertEquals("Custom Rot 2L", manager.getCustomRotationAssetName());
  }
}
