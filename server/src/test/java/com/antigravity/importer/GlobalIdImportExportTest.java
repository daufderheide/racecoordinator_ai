package com.antigravity.importer;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotEquals;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import com.antigravity.context.DatabaseContext;
import com.antigravity.importer.model.CarImportCommitRequest;
import com.antigravity.importer.model.CarImportPreview;
import com.antigravity.importer.model.CarImportRow;
import com.antigravity.importer.model.DriverImportCommitRequest;
import com.antigravity.importer.model.DriverImportMapping;
import com.antigravity.importer.model.DriverImportPreview;
import com.antigravity.importer.model.DriverImportRow;
import com.antigravity.models.Car;
import com.antigravity.models.Driver;
import com.antigravity.models.DriverLabel;
import com.antigravity.models.Team;
import com.antigravity.repository.SqliteRepository;
import com.antigravity.service.AssetService;
import com.antigravity.util.GlobalIds;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import org.junit.After;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

/** Exports carry the global id (#1328), and imports find the same driver, car or team by it. */
public class GlobalIdImportExportTest {

  @Rule public TemporaryFolder tempFolder = new TemporaryFolder();

  /** A PC: its database, repositories, exporters and importers. */
  private static final class Pc {
    DatabaseContext db;
    SqliteRepository<Driver> drivers;
    SqliteRepository<Car> cars;
    SqliteRepository<Team> teams;
    DriverExporter driverExporter;
    DriverImporter driverImporter;
    CarExporter carExporter;
    CarImporter carImporter;
  }

  private Pc here;
  private Pc there;

  private Pc pc(String name) throws Exception {
    Pc pc = new Pc();
    String root = tempFolder.newFolder(name).getAbsolutePath() + File.separator;
    pc.db = new DatabaseContext("test_db", null, root);
    pc.drivers = new SqliteRepository<>(pc.db, "drivers", Driver.class);
    pc.cars = new SqliteRepository<>(pc.db, "cars", Car.class);
    pc.teams = new SqliteRepository<>(pc.db, "teams", Team.class);
    SqliteRepository<DriverLabel> labels =
        new SqliteRepository<>(pc.db, "driver_labels", DriverLabel.class);
    AssetService assets =
        new AssetService(
            pc.db, new File(new File(pc.db.getDataRoot(), "test_db"), "assets").getAbsolutePath());
    pc.driverExporter = new DriverExporter(pc.db, pc.drivers, assets, labels);
    pc.driverImporter = new DriverImporter(pc.db, pc.drivers, assets, labels);
    pc.carExporter = new CarExporter(pc.db, assets);
    pc.carImporter = new CarImporter(pc.db, assets);
    return pc;
  }

  @Before
  public void setUp() throws Exception {
    here = pc("here");
    there = pc("there");
  }

  @After
  public void tearDown() throws Exception {
    for (Pc pc : Arrays.asList(here, there)) {
      if (pc != null && pc.db.getConnection() != null) {
        pc.db.getConnection().close();
      }
    }
  }

  private static Driver driver(String id, String name, String nick) {
    return new Driver.Builder().withEntityId(id).withName(name).withNickname(nick).build();
  }

  private static DriverImportPreview importDrivers(Pc pc, byte[] zip) throws Exception {
    return pc.driverImporter.parseAndValidate(
        new ByteArrayInputStream(zip), "drivers.zip", new HashMap<>());
  }

  private static DriverImportCommitRequest commit(DriverImportPreview preview) {
    return new DriverImportCommitRequest(preview.getRows());
  }

  // ------------------------------------------------------------------------------------ drivers

  @Test
  public void everyDriverExportFormatCarriesTheGlobalId() throws Exception {
    here.drivers.insert(driver("1", "Dave", "Speedy"));
    String uid = here.drivers.findByEntityId("1").getUid();
    for (String format : Arrays.asList("csv", "xlsx", "json")) {
      byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), format);
      DriverImportPreview preview = importDrivers(there, zip);
      assertEquals(format, uid, preview.getRows().get(0).getUid());
    }
  }

  @Test
  public void aRenamedDriverIsStillTheSameDriver() throws Exception {
    here.drivers.insert(driver("1", "Dav", "Dav"));
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "csv");
    here.drivers.save(
        Driver.Builder.from(here.drivers.findByEntityId("1")).withName("Dave").build());

    DriverImportRow row = importDrivers(here, zip).getRows().get(0);

    assertEquals("CONFLICT", row.getStatus());
    assertEquals("SAME_ID", row.getConflictType());
    assertEquals("1", row.getExistingDriverId());
    assertEquals("SKIP", row.getSelectedResolution());
  }

  @Test
  public void theGlobalIdWinsOverANamesake() throws Exception {
    here.drivers.insert(driver("1", "Dave", "Dave"));
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "json");
    here.drivers.save(
        Driver.Builder.from(here.drivers.findByEntityId("1")).withName("David").build());
    here.drivers.insert(driver("2", "Dave", "Dave"));

    DriverImportRow row = importDrivers(here, zip).getRows().get(0);

    assertEquals("SAME_ID", row.getConflictType());
    assertEquals("1", row.getExistingDriverId());
  }

  @Test
  public void aDriverMovedToAnotherPcKeepsItsGlobalId() throws Exception {
    here.drivers.insert(driver("1", "Dave", "Speedy"));
    String uid = here.drivers.findByEntityId("1").getUid();
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "xlsx");

    DriverImportPreview preview = importDrivers(there, zip);
    assertEquals("VALID", preview.getRows().get(0).getStatus());
    there.driverImporter.commitImport(commit(preview));

    Driver moved = there.drivers.findAll().get(0);
    assertEquals(uid, moved.getUid());
  }

  @Test
  public void overwritingTheSameDriverKeepsItsGlobalId() throws Exception {
    here.drivers.insert(driver("1", "Dave", "Speedy"));
    String uid = here.drivers.findByEntityId("1").getUid();
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "csv");
    here.drivers.save(
        Driver.Builder.from(here.drivers.findByEntityId("1")).withName("Dav").build());

    DriverImportPreview preview = importDrivers(here, zip);
    preview.getRows().get(0).setSelectedResolution("OVERWRITE");
    here.driverImporter.commitImport(commit(preview));

    assertEquals(1, here.drivers.findAll().size());
    Driver updated = here.drivers.findByEntityId("1");
    assertEquals("Dave", updated.getName());
    assertEquals(uid, updated.getUid());
  }

  @Test
  public void importingTheSameDriverAsACopyGivesTheCopyItsOwnGlobalId() throws Exception {
    here.drivers.insert(driver("own-1", "Dave", "Speedy"));
    String uid = here.drivers.findByEntityId("own-1").getUid();
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "csv");

    DriverImportPreview preview = importDrivers(here, zip);
    preview.getRows().get(0).setSelectedResolution("AUTO_RENAME");
    here.driverImporter.commitImport(commit(preview));

    assertEquals(2, here.drivers.findAll().size());
    for (Driver d : here.drivers.findAll()) {
      if (!"own-1".equals(d.getEntityId())) {
        assertTrue(GlobalIds.isValid(d.getUid()));
        assertNotEquals(uid, d.getUid());
      }
    }
  }

  @Test
  public void theSameGlobalIdTwiceInAFileIsADuplicate() throws Exception {
    String uid = GlobalIds.newUid();
    String csv = "Name,Nickname,Global ID\nDave,Dave," + uid + "\nAlly,Ally," + uid + "\n";
    DriverImportPreview preview =
        there.driverImporter.parseAndValidate(
            new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)), "drivers.csv", null);
    assertEquals("VALID", preview.getRows().get(0).getStatus());
    assertEquals("DUPLICATE_IN_FILE", preview.getRows().get(1).getConflictType());
  }

  @Test
  public void aHandMadeFileWithoutGlobalIdsWorksAsBefore() throws Exception {
    there.drivers.insert(driver("1", "Dave", "Dave"));
    String csv = "Name,Nickname\nDave,Dave\nAlly,Ally\n";
    DriverImportPreview preview =
        there.driverImporter.parseAndValidate(
            new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)), "drivers.csv", null);
    assertEquals("DUPLICATE_NAME", preview.getRows().get(0).getConflictType());
    assertEquals("VALID", preview.getRows().get(1).getStatus());
    assertNull(preview.getRows().get(1).getUid());
  }

  @Test
  public void theDialogGetsTheGlobalIdsOfTheDriversHere() throws Exception {
    here.drivers.insert(driver("1", "Dave", "Dave"));
    byte[] zip = here.driverExporter.exportDriversZip(here.drivers.findAll(), "csv");
    DriverImportPreview preview = importDrivers(here, zip);
    assertEquals(
        here.drivers.findByEntityId("1").getUid(), preview.getExistingDrivers().get(0).getUid());
  }

  // --------------------------------------------------------------------------------------- cars

  private static Car car(String id, String name) {
    return new Car.Builder().withEntityId(id).withName(name).build();
  }

  @Test
  public void aRenamedCarIsStillTheSameCarInEveryFormat() throws Exception {
    here.cars.insert(car("1", "Porsche"));
    String uid = here.cars.findByEntityId("1").getUid();
    here.cars.save(Car.Builder.from(here.cars.findByEntityId("1")).withName("Porsche 911").build());
    for (String format : Arrays.asList("csv", "xlsx", "json")) {
      Car old = Car.Builder.from(here.cars.findByEntityId("1")).withName("Porsche").build();
      byte[] zip =
          here.carExporter.exportCarsZip(
              Collections.singletonList(old), Collections.emptyList(), format);
      CarImportRow row = here.carImporter.preview(zip, "cars.zip", null).getRows().get(0);
      assertEquals(format, uid, row.getUid());
      assertEquals(format, CarImportRow.CONFLICT_SAME_ID, row.getConflictType());
      assertEquals(format, "1", row.getExistingCarId());
      assertTrue(format + ": not an own field", row.getCustomValues().isEmpty());
    }
  }

  @Test
  public void aCarMovedToAnotherPcKeepsItsGlobalId() throws Exception {
    here.cars.insert(car("1", "Porsche"));
    String uid = here.cars.findByEntityId("1").getUid();
    byte[] zip =
        here.carExporter.exportCarsZip(here.cars.findAll(), Collections.emptyList(), "csv");

    CarImportPreview preview = there.carImporter.preview(zip, "cars.zip", null);
    assertEquals(CarImportRow.STATUS_VALID, preview.getRows().get(0).getStatus());
    CarImportCommitRequest request = new CarImportCommitRequest();
    request.setRows(preview.getRows());
    there.carImporter.commit(request);

    assertEquals(uid, there.cars.findAll().get(0).getUid());
    assertEquals(uid, preview.getRows().get(0).getUid());
  }

  @Test
  public void theCarDialogGetsTheGlobalIdsOfTheCarsHere() throws Exception {
    here.cars.insert(car("1", "Porsche"));
    byte[] zip =
        here.carExporter.exportCarsZip(here.cars.findAll(), Collections.emptyList(), "csv");
    CarImportPreview preview = here.carImporter.preview(zip, "cars.zip", null);
    assertEquals(here.cars.findByEntityId("1").getUid(), preview.getExistingCars().get(0).getUid());
  }

  // -------------------------------------------------------------------------------------- teams

  @Test
  public void aRenamedTeamInARacePackageIsStillTheSameTeam() throws Exception {
    here.teams.insert(new Team.Builder().withEntityId("1").withName("Red Bulls").build());
    Team fromPackage =
        Team.Builder.from(here.teams.findByEntityId("1"))
            .withEntityId("src-7")
            .withName("Red Bull")
            .build();
    here.teams.insert(new Team.Builder().withEntityId("2").withName("Red Bull").build());

    List<DriverImportMapping> mappings =
        TeamExportImportHelper.buildTeamImportMappings(
            Collections.singletonList(fromPackage), here.teams);

    assertEquals("EXACT_ID", mappings.get(0).getMatchType());
    assertEquals("t_1", mappings.get(0).getMatchedLocalDriverId());
  }

  @Test
  public void aNewTeamFromARacePackageKeepsItsGlobalId() throws Exception {
    here.teams.insert(new Team.Builder().withEntityId("1").withName("Red Bull").build());
    Team fromPackage = here.teams.findByEntityId("1");

    TeamExportImportHelper.resolveTeams(
        Collections.singletonList(fromPackage),
        new HashMap<>(),
        new ArrayList<>(),
        there.teams,
        new HashMap<>());

    assertEquals(1, there.teams.findAll().size());
    assertEquals(fromPackage.getUid(), there.teams.findAll().get(0).getUid());
    assertFalse(there.teams.findAll().get(0).getEntityId().isEmpty());
  }
}
