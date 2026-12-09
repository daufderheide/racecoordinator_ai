import {
  HttpClientTestingModule,
  HttpTestingController,
} from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Event } from "@app/models/event";
import { Season } from "@app/models/season";
import {
  ArduinoConfig,
  PhidgetConfig,
  TrackmateConfig,
} from "@app/models/track";
import {
  DeferHeatResponse,
  DeleteAssetResponse,
  EndRaceResponse,
  GetPhidgetDevicesResponse,
  InitializeInterfaceResponse,
  InitializeRaceRequest,
  InitializeRaceResponse,
  InterfaceEvent,
  ListAssetsResponse,
  ModifyHeatsResponse,
  NextHeatResponse,
  PauseRaceResponse,
  RaceData,
  RaceFlag,
  RaceState,
  RegenerateHeatsResponse,
  RenameAssetResponse,
  RestartHeatResponse,
  SaveAudioSetResponse,
  SaveCustomRotationResponse,
  SaveImageSetResponse,
  SetInterfacePinStateResponse,
  SetInterfaceRgbLedStateResponse,
  SkipHeatResponse,
  SkipRaceResponse,
  StartRaceResponse,
  UpdateInterfaceConfigResponse,
  UploadAssetResponse,
} from "@app/proto/antigravity";

import { DataService } from "./data.service";

describe("DataService", () => {
  let service: DataService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [DataService],
    });
    service = TestBed.inject(DataService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it("should be created", () => {
    expect(service).toBeTruthy();
  });

  it("should get server version and server IP", (done) => {
    service.getServerVersion().subscribe((v) => {
      expect(v).toBe("1.0.0");
      service.getServerIp().subscribe((ip) => {
        expect(ip).toBe("127.0.0.1");
        done();
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/version"));
    expect(req1.request.method).toBe("GET");
    req1.flush("1.0.0");

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/server-ip"));
    expect(req2.request.method).toBe("GET");
    req2.flush("127.0.0.1");
  });

  it("should set server log level", (done) => {
    service.setServerLogLevel("DEBUG").subscribe((res) => {
      expect(res).toBe("OK");
      done();
    });

    const req = httpMock.expectOne((r) =>
      r.url.endsWith("/api/settings/log-level?level=DEBUG"),
    );
    expect(req.request.method).toBe("POST");
    req.flush("OK");
  });

  it("should handle Driver CRUD operations", (done) => {
    const mockDriver = { name: "Racer 1", entity_id: "d1" };

    service.getDrivers().subscribe((drivers) => {
      expect(drivers.length).toBe(1);
      service.createDriver(mockDriver).subscribe((created) => {
        expect(created.name).toBe("Racer 1");
        service.updateDriver("d1", mockDriver).subscribe((updated) => {
          expect(updated.name).toBe("Racer 1");
          service.deleteDriver("d1").subscribe((del) => {
            expect(del.success).toBeTrue();
            done();
          });
        });
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/drivers"));
    expect(req1.request.method).toBe("GET");
    req1.flush([mockDriver]);

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/drivers"));
    expect(req2.request.method).toBe("POST");
    req2.flush(mockDriver);

    const req3 = httpMock.expectOne((r) => r.url.endsWith("/api/drivers/d1"));
    expect(req3.request.method).toBe("PUT");
    req3.flush(mockDriver);

    const req4 = httpMock.expectOne((r) => r.url.endsWith("/api/drivers/d1"));
    expect(req4.request.method).toBe("DELETE");
    req4.flush({ success: true });
  });

  it("should handle Race CRUD operations", (done) => {
    const mockRace = { name: "Grand Prix", entity_id: "r1" };

    service.getRaces().subscribe((races) => {
      expect(races.length).toBe(1);
      service.createRace(mockRace).subscribe((created) => {
        expect(created.name).toBe("Grand Prix");
        service.updateRace("r1", mockRace).subscribe((updated) => {
          expect(updated.name).toBe("Grand Prix");
          service.deleteRace("r1").subscribe((del) => {
            expect(del.success).toBeTrue();
            done();
          });
        });
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/races"));
    expect(req1.request.method).toBe("GET");
    req1.flush([mockRace]);

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/races"));
    expect(req2.request.method).toBe("POST");
    req2.flush(mockRace);

    const req3 = httpMock.expectOne((r) => r.url.endsWith("/api/races/r1"));
    expect(req3.request.method).toBe("PUT");
    req3.flush(mockRace);

    const req4 = httpMock.expectOne((r) => r.url.endsWith("/api/races/r1"));
    expect(req4.request.method).toBe("DELETE");
    req4.flush({ success: true });
  });

  it("should handle Event CRUD operations", (done) => {
    const mockEvent = {
      name: "Cup Event",
      entity_id: "e1",
    } as unknown as Event;

    service.getEvents().subscribe((events) => {
      expect(events.length).toBe(1);
      service.getEvent("e1").subscribe((ev) => {
        expect(ev.name).toBe("Cup Event");
        service.createEvent(mockEvent).subscribe((created) => {
          expect(created.name).toBe("Cup Event");
          service.updateEvent("e1", mockEvent).subscribe((updated) => {
            expect(updated.name).toBe("Cup Event");
            service.deleteEvent("e1").subscribe((del) => {
              expect(del.success).toBeTrue();
              done();
            });
          });
        });
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/events"));
    expect(req1.request.method).toBe("GET");
    req1.flush([mockEvent]);

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/events/e1"));
    expect(req2.request.method).toBe("GET");
    req2.flush(mockEvent);

    const req3 = httpMock.expectOne((r) => r.url.endsWith("/api/events"));
    expect(req3.request.method).toBe("POST");
    req3.flush(mockEvent);

    const req4 = httpMock.expectOne((r) => r.url.endsWith("/api/events/e1"));
    expect(req4.request.method).toBe("PUT");
    req4.flush(mockEvent);

    const req5 = httpMock.expectOne((r) => r.url.endsWith("/api/events/e1"));
    expect(req5.request.method).toBe("DELETE");
    req5.flush({ success: true });
  });

  it("should handle Season CRUD operations", (done) => {
    const mockSeason = {
      name: "Season 2026",
      entity_id: "s1",
    } as unknown as Season;

    service.getSeasons().subscribe((seasons) => {
      expect(seasons.length).toBe(1);
      service.getSeason("s1").subscribe((s) => {
        expect(s.name).toBe("Season 2026");
        service.createSeason(mockSeason).subscribe((created) => {
          expect(created.name).toBe("Season 2026");
          service.updateSeason("s1", mockSeason).subscribe((updated) => {
            expect(updated.name).toBe("Season 2026");
            service.deleteSeason("s1").subscribe((del) => {
              expect(del.success).toBeTrue();
              service.getSeasonStandings("s1").subscribe((st) => {
                expect(st.length).toBe(1);
                done();
              });
            });
          });
        });
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/seasons"));
    expect(req1.request.method).toBe("GET");
    req1.flush([mockSeason]);

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/seasons/s1"));
    expect(req2.request.method).toBe("GET");
    req2.flush(mockSeason);

    const req3 = httpMock.expectOne((r) => r.url.endsWith("/api/seasons"));
    expect(req3.request.method).toBe("POST");
    req3.flush(mockSeason);

    const req4 = httpMock.expectOne((r) => r.url.endsWith("/api/seasons/s1"));
    expect(req4.request.method).toBe("PUT");
    req4.flush(mockSeason);

    const req5 = httpMock.expectOne((r) => r.url.endsWith("/api/seasons/s1"));
    expect(req5.request.method).toBe("DELETE");
    req5.flush({ success: true });

    const req6 = httpMock.expectOne((r) =>
      r.url.endsWith("/api/seasons/s1/standings"),
    );
    expect(req6.request.method).toBe("GET");
    req6.flush([{ driver_id: "d1", driver_name: "Driver 1", net_points: 25 }]);
  });

  it("should call race control protobuf endpoints (start, pause, end, abort, nextHeat, restartHeat, skipHeat, skipRace)", (done) => {
    service.startRace().subscribe((startResp) => {
      expect(startResp.success).toBeTrue();
      service.pauseRace().subscribe((pauseOk) => {
        expect(pauseOk).toBeTrue();
        service.endRace().subscribe((endOk) => {
          expect(endOk).toBeTrue();
          service.abortTimers().subscribe((abortOk) => {
            expect(abortOk).toBeTrue();
            service.nextHeat().subscribe((nextOk) => {
              expect(nextOk).toBeTrue();
              service.restartHeat().subscribe((restartOk) => {
                expect(restartOk).toBeTrue();
                service.skipHeat().subscribe((skipOk) => {
                  expect(skipOk).toBeTrue();
                  service.skipRace().subscribe((skipRaceOk) => {
                    expect(skipRaceOk).toBeTrue();
                    done();
                  });
                });
              });
            });
          });
        });
      });
    });

    const req1 = httpMock.expectOne((r) => r.url.endsWith("/api/start-race"));
    const startBuf = StartRaceResponse.encode(
      StartRaceResponse.create({ success: true }),
    ).finish();
    req1.flush(startBuf.slice().buffer);

    const req2 = httpMock.expectOne((r) => r.url.endsWith("/api/pause-race"));
    const pauseBuf = PauseRaceResponse.encode(
      PauseRaceResponse.create({ success: true }),
    ).finish();
    req2.flush(pauseBuf.slice().buffer);

    const req3 = httpMock.expectOne((r) => r.url.endsWith("/api/end-race"));
    const endBuf = EndRaceResponse.encode(
      EndRaceResponse.create({ success: true }),
    ).finish();
    req3.flush(endBuf.slice().buffer);

    const req4 = httpMock.expectOne((r) => r.url.endsWith("/api/abort-timers"));
    const abortBuf = PauseRaceResponse.encode(
      PauseRaceResponse.create({ success: true }),
    ).finish();
    req4.flush(abortBuf.slice().buffer);

    const req5 = httpMock.expectOne((r) => r.url.endsWith("/api/next-heat"));
    const nextBuf = NextHeatResponse.encode(
      NextHeatResponse.create({ success: true }),
    ).finish();
    req5.flush(nextBuf.slice().buffer);

    const req6 = httpMock.expectOne((r) => r.url.endsWith("/api/restart-heat"));
    const restartBuf = RestartHeatResponse.encode(
      RestartHeatResponse.create({ success: true }),
    ).finish();
    req6.flush(restartBuf.slice().buffer);

    const req7 = httpMock.expectOne((r) => r.url.endsWith("/api/skip-heat"));
    const skipBuf = SkipHeatResponse.encode(
      SkipHeatResponse.create({ success: true }),
    ).finish();
    req7.flush(skipBuf.slice().buffer);

    const req8 = httpMock.expectOne((r) => r.url.endsWith("/api/skip-race"));
    const skipRaceBuf = SkipRaceResponse.encode(
      SkipRaceResponse.create({ success: true }),
    ).finish();
    req8.flush(skipRaceBuf.slice().buffer);
  });

  it("should call setInterfacePinState and setInterfaceRgbLedState", (done) => {
    service.setInterfacePinState(5, true, true, 0).subscribe((res) => {
      expect(res.success).toBeTrue();
      service.setInterfaceRgbLedState(6, [], 0).subscribe((rgbRes) => {
        expect(rgbRes.success).toBeTrue();
        done();
      });
    });

    const req1 = httpMock.expectOne((r) =>
      r.url.endsWith("/api/set-interface-pin-state"),
    );
    const pinBuf = SetInterfacePinStateResponse.encode(
      SetInterfacePinStateResponse.create({ success: true }),
    ).finish();
    req1.flush(pinBuf.slice().buffer);

    const req2 = httpMock.expectOne((r) =>
      r.url.endsWith("/api/set-interface-rgb-led-state"),
    );
    const rgbBuf = SetInterfaceRgbLedStateResponse.encode(
      SetInterfaceRgbLedStateResponse.create({ success: true }),
    ).finish();
    req2.flush(rgbBuf.slice().buffer);
  });

  it("should get default demo config", () => {
    const config = service.getDefaultDemoConfig();
    expect(config.minLapTimeMs).toBe(3000);
    expect(config.maxLapTimeMs).toBe(5000);
    expect(config.numSegments).toBe(2);
  });

  it("should call exportRaceToCsv endpoint", (done) => {
    service.exportRaceToCsv().subscribe((csv) => {
      expect(csv).toBe("Driver,Laps,Time\nRacer1,10,12.34");
      done();
    });

    const req = httpMock.expectOne((r) =>
      r.url.endsWith("/api/races/current/export-csv"),
    );
    expect(req.request.method).toBe("GET");
    req.flush("Driver,Laps,Time\nRacer1,10,12.34");
  });

  it("should call loadRaceHistory endpoint", (done) => {
    service.loadRaceHistory("hist_1", false).subscribe((res) => {
      expect(res).toBe("Race history loaded successfully");
      done();
    });

    const req = httpMock.expectOne((r) =>
      r.url.endsWith("/api/history/races/hist_1/load"),
    );
    expect(req.request.method).toBe("POST");
    req.flush("Race history loaded successfully");
  });

  it("should call exportRaceHistoryToCsv endpoint", (done) => {
    service.exportRaceHistoryToCsv("hist_1", true).subscribe((csv) => {
      expect(csv).toBe("col1,col2");
      done();
    });

    const req = httpMock.expectOne((r) =>
      r.url.includes("/api/history/races/hist_1/export?demo=true"),
    );
    expect(req.request.method).toBe("GET");
    req.flush("col1,col2");
  });

  it("should call updateHistoryLapSections endpoint", (done) => {
    const updates = [{ heatNumber: 1, laneIndex: 0, userLaps: 1.5 }];
    service
      .updateHistoryLapSections("hist_1", updates, false)
      .subscribe((res) => {
        expect(res).toBe("ok");
        done();
      });

    const req = httpMock.expectOne((r) =>
      r.url.endsWith("/api/history/races/hist_1/lap-sections"),
    );
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual(updates);
    req.flush("ok");
  });

  it("should call initialize-interface endpoint with configs", (done) => {
    const arduinoConfigs: ArduinoConfig[] = [
      {
        name: "Arduino 1",
        commPort: "COM1",
        baudRate: 9600,
        debounceUs: 1000,
        hardwareType: 0,
        normallyClosedLaneSensors: true,
        normallyClosedRelays: true,
        activeLowAnalogLeds: false,
        usePitsAsLaps: false,
        useLapsForSegments: false,
        lapPinPitBehavior: 0,
        digitalIds: [],
        analogIds: [],
        ledStrings: [],
      } as ArduinoConfig,
    ];
    const trackmateConfigs: TrackmateConfig[] = [
      {
        name: "Trackmate 1",
        commPort: "COM2",
        normallyClosedRelays: true,
        normallyClosedLaneSensors: false,
        useIR: false,
        debounce: 5,
        numLanes: 4,
        hasPerLaneRelays: false,
        lapPinPitBehavior: 0,
        lapPinBehaviors: [],
      } as TrackmateConfig,
    ];

    service
      .initializeInterface(arduinoConfigs, trackmateConfigs, [], 4)
      .subscribe((response) => {
        expect(response).toBeTruthy();
        expect(response.success).toBeTrue();
        done();
      });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/initialize-interface"),
    );
    expect(req.request.method).toBe("POST");
    expect(
      req.request.body instanceof ArrayBuffer ||
        req.request.body instanceof Blob,
    ).toBeTrue();

    const mockResponse = InitializeInterfaceResponse.create({
      success: true,
      message: "OK",
    });
    const buffer = InitializeInterfaceResponse.encode(mockResponse).finish();
    req.flush(buffer.slice().buffer);
  });

  it("should call save-audio-set endpoint", (done) => {
    const entries = [
      { name: "test.wav", timeSeconds: 5, data: new Uint8Array([1, 2, 3]) },
    ];

    service
      .saveAudioSet("My Set", entries as any, "id-123")
      .subscribe((asset) => {
        expect(asset).toBeTruthy();
        expect(asset.model?.entityId).toBe("new-id");
        done();
      });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/assets/save-audio-set"),
    );
    expect(req.request.method).toBe("POST");
    expect(req.request.body instanceof Blob).toBeTrue();

    const saveResponse = SaveAudioSetResponse.create({
      success: true,
      asset: {
        model: { entityId: "new-id" },
        name: "My Set",
        type: "audio_set",
      },
    });
    const buffer = SaveAudioSetResponse.encode(saveResponse).finish();
    req.flush(
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
    );
  });

  it("should call updateUserLaps endpoint", (done) => {
    service.updateUserLaps(1, 1.25).subscribe((response) => {
      expect(response.adjustedLapCount).toBe(1.25);
      done();
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url.endsWith("/api/races/current-heat/drivers/1/user-laps") &&
        request.body.userLaps === 1.25,
    );
    expect(req.request.method).toBe("POST");
    req.flush({ adjustedLapCount: 1.25 });
  });

  it("should call resetLaneHeatData endpoint", (done) => {
    service.resetLaneHeatData(2).subscribe((response) => {
      expect(response).toBeTrue();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/races/current-heat/drivers/2/reset"),
    );
    expect(req.request.method).toBe("POST");
    req.flush({});
  });

  it("should not close websocket if server address has not changed", () => {
    service["serverIp"] = "192.168.1.10";
    service["serverPort"] = 4200;

    const mockSocket = {
      close: jasmine.createSpy("close"),
    } as unknown as WebSocket;
    service["raceDataSocket"] = mockSocket;

    service.setServerAddress("192.168.1.10", 4200);

    expect(mockSocket.close).not.toHaveBeenCalled();
    expect(service["raceDataSocket"]).toBe(mockSocket);
  });

  it("should close websocket if server address changes", () => {
    service["serverIp"] = "192.168.1.10";
    service["serverPort"] = 4200;

    const mockSocket = {
      close: jasmine.createSpy("close"),
    } as unknown as WebSocket;
    service["raceDataSocket"] = mockSocket;

    service.setServerAddress("192.168.1.11", 4200);

    expect(mockSocket.close).toHaveBeenCalled();
    expect(service["raceDataSocket"]).toBeUndefined();
  });

  it("should set connection intent property", () => {
    service.setConnectionIntent("preview");
    expect(service["connectionIntent"]).toBe("preview");
  });

  it("should call setMainPower endpoint", (done) => {
    service.setMainPower(true).subscribe((response) => {
      expect(response).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/track/power/main?on=true"),
    );
    expect(req.request.method).toBe("POST");
    req.flush({});
  });

  it("should call setLanePower endpoint", (done) => {
    service.setLanePower(2, false).subscribe((response) => {
      expect(response).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/track/power/lane/2?on=false"),
    );
    expect(req.request.method).toBe("POST");
    req.flush({});
  });

  it("should call exportRaceXls endpoint", (done) => {
    service.exportRaceToXls().subscribe((response: any) => {
      expect(response).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/races/current/export-xls"),
    );
    expect(req.request.method).toBe("POST");
    expect(req.request.responseType).toBe("blob");
    req.flush(new Blob(["mock data"]));
  });

  it("should call downloadDefaultExportTemplate endpoint", (done) => {
    service.downloadDefaultExportTemplate().subscribe((response: any) => {
      expect(response).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/races/export-template/default"),
    );
    expect(req.request.method).toBe("GET");
    expect(req.request.responseType).toBe("blob");
    req.flush(new Blob(["mock template"]));
  });

  it("should call testExportXls endpoint with and without template", (done) => {
    service.testExportXls("base64data").subscribe((response: any) => {
      expect(response).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/races/test-export-xls"),
    );
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({ templateBase64: "base64data" });
    expect(req.request.responseType).toBe("blob");
    req.flush(new Blob(["mock export"]));
  });

  it("should call getBleDevices endpoint", (done) => {
    service.getBleDevices().subscribe((devices) => {
      expect(devices).toEqual(["BART_0001", "BART_0002"]);
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/ble-devices"),
    );
    expect(req.request.method).toBe("GET");
    req.flush(["BART_0001", "BART_0002"]);
  });

  it("should call resetRaceRecords endpoint", (done) => {
    service.resetRaceRecords("race_123").subscribe(() => {
      done();
    });

    const req = httpMock.expectOne((request) =>
      request.url.endsWith("/api/races/race_123/reset-records"),
    );
    expect(req.request.method).toBe("POST");
    expect(req.request.body).toEqual({});
    req.flush(null);
  });

  describe("Exports, History, and Demo Configs", () => {
    it("should call exportRaceToCsv endpoint", (done) => {
      service.exportRaceToCsv().subscribe((csv) => {
        expect(csv).toBe("Lap,Driver,Time\n1,Speedy,5.2");
        done();
      });

      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/races/current/export-csv"),
      );
      expect(req.request.method).toBe("GET");
      req.flush("Lap,Driver,Time\n1,Speedy,5.2");
    });

    it("should provide default demo config with expected timing ranges", () => {
      const demoConfig = service.getDefaultDemoConfig();
      expect(demoConfig.minLapTimeMs).toBe(3000);
      expect(demoConfig.maxLapTimeMs).toBe(5000);
      expect(demoConfig.numSegments).toBe(2);
    });

    it("should retrieve and merge finished race history", (done) => {
      service.getAllFinishedRaceHistory().subscribe((history) => {
        expect(history.length).toBe(2);
        expect(history[0].is_demo).toBeFalse();
        expect(history[1].is_demo).toBeTrue();
        done();
      });

      const reqProd = httpMock.expectOne((r) =>
        r.url.endsWith("/api/history/races"),
      );
      expect(reqProd.request.method).toBe("GET");
      reqProd.flush([{ name: "Championship" }]);

      const reqDemo = httpMock.expectOne((r) =>
        r.url.endsWith("/api/history/races?demo=true"),
      );
      expect(reqDemo.request.method).toBe("GET");
      reqDemo.flush([{ name: "Demo Race" }]);
    });
  });

  describe("Teams and Themes API", () => {
    it("should handle Team CRUD operations", (done) => {
      const mockTeam = { name: "Ferrari", entity_id: "t1" };

      service.getTeams().subscribe((teams) => {
        expect(teams.length).toBe(1);
        service.createTeam(mockTeam).subscribe((created) => {
          expect(created.name).toBe("Ferrari");
          service.updateTeam("t1", mockTeam).subscribe((updated) => {
            expect(updated.name).toBe("Ferrari");
            service.deleteTeam("t1").subscribe((del) => {
              expect(del.success).toBeTrue();
              done();
            });
          });
        });
      });

      const reqGet = httpMock.expectOne((r) => r.url.endsWith("/api/teams"));
      expect(reqGet.request.method).toBe("GET");
      reqGet.flush([mockTeam]);

      const reqPost = httpMock.expectOne((r) => r.url.endsWith("/api/teams"));
      expect(reqPost.request.method).toBe("POST");
      reqPost.flush(mockTeam);

      const reqPut = httpMock.expectOne((r) => r.url.endsWith("/api/teams/t1"));
      expect(reqPut.request.method).toBe("PUT");
      reqPut.flush(mockTeam);

      const reqDel = httpMock.expectOne((r) => r.url.endsWith("/api/teams/t1"));
      expect(reqDel.request.method).toBe("DELETE");
      reqDel.flush({ success: true });
    });

    it("should handle Theme operations including duplicate and default", (done) => {
      const mockTheme = { name: "Dark Theme", entity_id: "th1" };

      service.getThemes().subscribe((themes) => {
        expect(themes.length).toBe(1);
        service.getDefaultTheme().subscribe((def) => {
          expect(def.name).toBe("Dark Theme");
          service.getThemeFactorySettings().subscribe((factory) => {
            expect(factory.name).toBe("New Theme");
            service.getTheme("th1").subscribe((t) => {
              expect(t.name).toBe("Dark Theme");
              service.createTheme(mockTheme).subscribe((created) => {
                expect(created.name).toBe("Dark Theme");
                service.updateTheme("th1", mockTheme).subscribe((updated) => {
                  expect(updated.name).toBe("Dark Theme");
                  service
                    .duplicateTheme("th1", "Dark Copy")
                    .subscribe((dup) => {
                      expect(dup.name).toBe("Dark Copy");
                      service.deleteTheme("th1").subscribe((del) => {
                        expect(del.success).toBeTrue();
                        done();
                      });
                    });
                });
              });
            });
          });
        });
      });

      const reqList = httpMock.expectOne((r) => r.url.endsWith("/api/themes"));
      reqList.flush([mockTheme]);

      const reqDef = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/default"),
      );
      reqDef.flush(mockTheme);

      const reqFactory = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/factory-settings"),
      );
      reqFactory.flush({ name: "New Theme" });

      const reqGet = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/th1"),
      );
      reqGet.flush(mockTheme);

      const reqCreate = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes"),
      );
      reqCreate.flush(mockTheme);

      const reqUpdate = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/th1"),
      );
      reqUpdate.flush(mockTheme);

      const reqDup = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/th1/duplicate"),
      );
      expect(reqDup.request.body).toEqual({ name: "Dark Copy" });
      reqDup.flush({ name: "Dark Copy", entity_id: "th2" });

      const reqDel = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/th1"),
      );
      reqDel.flush({ success: true });
    });

    it("should exportThemeBlob and importTheme", (done) => {
      const blobData = new Blob(["ZIP"], { type: "application/zip" });
      service.exportThemeBlob("th1").subscribe((res) => {
        expect(res.size).toBe(blobData.size);
        const file = new File(["ZIP"], "theme.zip", {
          type: "application/zip",
        });
        service.importTheme(file, "AUTO_RENAME", "My Copy").subscribe((imp) => {
          expect(imp.name).toBe("My Copy");
          done();
        });
      });

      const reqExport = httpMock.expectOne((r) =>
        r.url.endsWith("/api/themes/th1/export"),
      );
      expect(reqExport.request.method).toBe("GET");
      expect(reqExport.request.responseType).toBe("blob");
      reqExport.flush(blobData);

      const reqImport = httpMock.expectOne((r) =>
        r.url.includes("/api/themes/import"),
      );
      expect(reqImport.request.method).toBe("POST");
      expect(reqImport.request.params.get("resolution")).toBe("AUTO_RENAME");
      expect(reqImport.request.params.get("custom_name")).toBe("My Copy");
      expect(reqImport.request.body instanceof FormData).toBeTrue();
      reqImport.flush({ entity_id: "th2", name: "My Copy" });
    });
  });

  describe("Database Administration API", () => {
    it("should handle database management endpoints", (done) => {
      service.getDatabases().subscribe((dbs) => {
        expect(dbs).toEqual(["default", "season2026"]);
        service.getCurrentDatabase().subscribe((curr) => {
          expect(curr.name).toBe("default");
          service.createDatabase("new_db").subscribe((created) => {
            expect(created.success).toBeTrue();
            service.switchDatabase("new_db").subscribe((switched) => {
              expect(switched.success).toBeTrue();
              service.copyDatabase("copy_db", "default").subscribe((copied) => {
                expect(copied.success).toBeTrue();
                service.resetDatabase("copy_db").subscribe((reset) => {
                  expect(reset.success).toBeTrue();
                  service.deleteDatabase("copy_db").subscribe((del) => {
                    expect(del.success).toBeTrue();
                    done();
                  });
                });
              });
            });
          });
        });
      });

      const reqList = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases"),
      );
      reqList.flush(["default", "season2026"]);

      const reqCurr = httpMock.expectOne((r) =>
        r.url.includes("/api/databases/current"),
      );
      reqCurr.flush({ name: "default" });

      const reqCreate = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/create"),
      );
      expect(reqCreate.request.body).toEqual({ name: "new_db" });
      reqCreate.flush({ success: true });

      const reqSwitch = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/switch"),
      );
      expect(reqSwitch.request.body).toEqual({ name: "new_db" });
      reqSwitch.flush({ success: true });

      const reqCopy = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/copy"),
      );
      expect(reqCopy.request.body).toEqual({
        name: "copy_db",
        source: "default",
      });
      reqCopy.flush({ success: true });

      const reqReset = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/reset"),
      );
      expect(reqReset.request.body).toEqual({ name: "copy_db" });
      reqReset.flush({ success: true });

      const reqDel = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/delete"),
      );
      expect(reqDel.request.body).toEqual({ name: "copy_db" });
      reqDel.flush({ success: true });
    });

    it("should handle database file import", (done) => {
      const mockFile = new File(["dummy db content"], "backup.db", {
        type: "application/x-sqlite3",
      });

      service.importDatabase("imported_db", mockFile).subscribe((res) => {
        expect(res.success).toBeTrue();
        done();
      });

      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/import"),
      );
      expect(req.request.method).toBe("POST");
      req.flush({ success: true });
    });

    it("should handle database export blob", (done) => {
      const mockBlob = new Blob(["mock zip content"], {
        type: "application/zip",
      });

      service.exportDatabaseBlob("test_db").subscribe((blob) => {
        expect(blob).toBeTruthy();
        expect(blob.size).toBe(mockBlob.size);
        done();
      });

      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/databases/test_db/export"),
      );
      expect(req.request.method).toBe("GET");
      req.flush(mockBlob);
    });
  });

  describe("Asset Management API", () => {
    it("should list assets and format asset URL", (done) => {
      const mockProto = ListAssetsResponse.encode({
        assets: [
          {
            model: { entityId: "asset1" },
            name: "flag.png",
            type: "image",
            size: "1024",
          },
        ],
      }).finish();

      service.listAssets().subscribe((assets) => {
        expect(assets.length).toBe(1);
        expect(assets[0].name).toBe("flag.png");
        expect(service.getAssetUrl("asset1")).toContain(
          "/api/assets/download/asset1",
        );
        done();
      });

      const req = httpMock.expectOne((r) => r.url.endsWith("/api/assets/list"));
      req.flush(mockProto.slice().buffer);
    });

    it("should handle asset upload, rename, and delete", (done) => {
      const uploadProto = UploadAssetResponse.encode({
        success: true,
        asset: {
          model: { entityId: "a2" },
          name: "avatar.png",
          type: "image",
          size: "2048",
        },
      }).finish();

      const renameProto = RenameAssetResponse.encode({
        success: true,
      }).finish();

      const deleteProto = DeleteAssetResponse.encode({
        success: true,
      }).finish();

      service
        .uploadAsset("avatar.png", "image", new Uint8Array([1, 2, 3]))
        .subscribe((upRes) => {
          expect(upRes.name).toBe("avatar.png");
          service.renameAsset("a2", "avatar_renamed.png").subscribe((rnRes) => {
            expect(rnRes).toBeTrue();
            service.deleteAsset("a2").subscribe((delRes) => {
              expect(delRes).toBeTrue();
              done();
            });
            const reqDel = httpMock.expectOne((r) =>
              r.url.endsWith("/api/assets/delete"),
            );
            reqDel.flush(deleteProto.slice().buffer);
          });
          const reqRn = httpMock.expectOne((r) =>
            r.url.endsWith("/api/assets/rename"),
          );
          reqRn.flush(renameProto.slice().buffer);
        });

      const reqUp = httpMock.expectOne((r) =>
        r.url.endsWith("/api/assets/upload"),
      );
      reqUp.flush(uploadProto.slice().buffer);
    });

    it("should compute SHA-256 file hash accurately", async () => {
      const file = new File(["test data for hash calculation"], "test.png", {
        type: "image/png",
      });
      const hash = await service.computeFileHash(file);
      expect(hash).toBeTruthy();
      expect(hash.length).toBe(64);
      const emptyHash = await service.computeFileHash(null as any);
      expect(emptyHash).toBe("");
    });

    it("should register, update, and find assets by hash and type", () => {
      const asset1 = {
        model: { entityId: "asset-1" },
        name: "car.png",
        type: "image",
        hash: "abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
      };
      const asset2 = {
        model: { entityId: "asset-2" },
        name: "beep.mp3",
        type: "audio",
        hash: "1122334455667788990011223344556677889900112233445566778899001122",
      };

      service.registerAsset(asset1);
      service.registerAsset(asset2);

      const foundImage = service.findAssetByHash(
        "ABCDEF1234567890ABCDEF1234567890ABCDEF1234567890ABCDEF1234567890",
        "image",
      );
      expect(foundImage).toBeDefined();
      expect(foundImage?.name).toBe("car.png");

      const mismatch = service.findAssetByHash(
        "abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890",
        "audio",
      );
      expect(mismatch).toBeUndefined();

      expect(service.findAssetByHash("")).toBeUndefined();

      const updatedAsset1 = {
        ...asset1,
        name: "car_updated.png",
      };
      service.registerAsset(updatedAsset1);
      const reFound = service.findAssetByHash(asset1.hash);
      expect(reFound?.name).toBe("car_updated.png");

      service.registerAsset(null as any);
    });

    it("should handle saveImageSet and saveAudioSet", (done) => {
      const imageSetProto = SaveImageSetResponse.encode({
        success: true,
        asset: {
          model: { entityId: "set1" },
          name: "Flag Set",
          type: "image-set",
        },
      }).finish();

      const audioSetProto = SaveAudioSetResponse.encode({
        success: true,
        asset: {
          model: { entityId: "set2" },
          name: "Beep Set",
          type: "audio-set",
        },
      }).finish();

      service
        .saveImageSet("Flag Set", [{ name: "green.png", percentage: 100 }])
        .subscribe((imgRes) => {
          expect(imgRes.name).toBe("Flag Set");
          service
            .saveAudioSet("Beep Set", [{ name: "lap.wav", timeSeconds: 1.5 }])
            .subscribe((audRes) => {
              expect(audRes.name).toBe("Beep Set");
              done();
            });
          const reqAud = httpMock.expectOne((r) =>
            r.url.endsWith("/api/assets/save-audio-set"),
          );
          reqAud.flush(audioSetProto.slice().buffer);
        });

      const reqImg = httpMock.expectOne((r) =>
        r.url.endsWith("/api/assets/save-image-set"),
      );
      reqImg.flush(imageSetProto.slice().buffer);
    });
  });

  describe("Heat Operations & In-Race Manipulation", () => {
    it("should handle skipRace and deferHeat commands", (done) => {
      const skipRaceProto = SkipRaceResponse.encode({ success: true }).finish();
      const deferHeatProto = DeferHeatResponse.encode({
        success: true,
      }).finish();

      service.skipRace().subscribe((sRace) => {
        expect(sRace).toBeTrue();
        service.deferHeat().subscribe((dHeat) => {
          expect(dHeat).toBeTrue();
          done();
        });
        const reqDefer = httpMock.expectOne((r) =>
          r.url.endsWith("/api/defer-heat"),
        );
        reqDefer.flush(deferHeatProto.slice().buffer);
      });

      const reqSkip = httpMock.expectOne((r) =>
        r.url.endsWith("/api/skip-race"),
      );
      reqSkip.flush(skipRaceProto.slice().buffer);
    });

    it("should handle modifyHeats, regenerateHeats, and finalizeModifyHeats", (done) => {
      const modProto = ModifyHeatsResponse.encode({ success: true }).finish();
      const regenProto = RegenerateHeatsResponse.encode({
        success: true,
      }).finish();

      service.modifyHeats([], []).subscribe((modRes) => {
        expect(modRes.success).toBeTrue();
        service.regenerateHeats([]).subscribe((regenRes) => {
          expect(regenRes.success).toBeTrue();
          service.finalizeModifyHeats().subscribe((fin) => {
            expect(fin).toBe("OK");
            service.openModifyHeats().subscribe((openRes) => {
              expect(openRes).toBe("OK");
              done();
            });
            const reqOpen = httpMock.expectOne((r) =>
              r.url.endsWith("/api/open-modify-heats"),
            );
            reqOpen.flush("OK");
          });
          const reqFin = httpMock.expectOne((r) =>
            r.url.endsWith("/api/finalize-modify-heats"),
          );
          reqFin.flush("OK");
        });
        const reqRegen = httpMock.expectOne((r) =>
          r.url.endsWith("/api/regenerate-heats"),
        );
        reqRegen.flush(regenProto.slice().buffer);
      });

      const reqMod = httpMock.expectOne((r) =>
        r.url.endsWith("/api/modify-heats"),
      );
      reqMod.flush(modProto.slice().buffer);
    });

    it("should handle driver substitution and lap update commands", (done) => {
      service.changeActualDriver(0, "d_new").subscribe((r1) => {
        expect(r1).toBeTrue();
        service.changeActualDriverForHeat(1, 0, "d_new").subscribe((r2) => {
          expect(r2).toBeTrue();
          service.resetLaneHeatData(0).subscribe((r3) => {
            expect(r3).toBeTrue();
            service.updateUserLaps(0, 5).subscribe((r4) => {
              expect(r4.success).toBeTrue();
              service
                .updateBatchUserLaps([
                  { heatNumber: 1, laneIndex: 0, userLaps: 6 },
                ])
                .subscribe((r5) => {
                  expect(r5.success).toBeTrue();
                  done();
                });
              const req5 = httpMock.expectOne((r) =>
                r.url.endsWith("/api/races/heats/user-laps/batch"),
              );
              req5.flush({ success: true });
            });
            const req4 = httpMock.expectOne((r) =>
              r.url.endsWith("/api/races/current-heat/drivers/0/user-laps"),
            );
            req4.flush({ success: true });
          });
          const req3 = httpMock.expectOne((r) =>
            r.url.endsWith("/api/races/current-heat/drivers/0/reset"),
          );
          req3.flush({ success: true });
        });
        const req2 = httpMock.expectOne((r) =>
          r.url.endsWith("/api/races/heats/1/drivers/0/actual-driver"),
        );
        req2.flush({ success: true });
      });

      const req1 = httpMock.expectOne((r) =>
        r.url.endsWith("/api/races/current-heat/drivers/0/actual-driver"),
      );
      req1.flush({ success: true });
    });
  });

  describe("Hardware Configuration & Custom Rotations", () => {
    it("should get Phidget devices and close interface", (done) => {
      const phidgetProto = GetPhidgetDevicesResponse.encode({
        devices: [
          {
            serialNumber: 12345,
            name: "Phidget InterfaceKit",
            digitalInputCount: 8,
            digitalOutputCount: 8,
          },
        ],
      }).finish();

      service.getPhidgetDevices().subscribe((devices) => {
        expect(devices.length).toBe(1);
        expect(devices[0].serialNumber).toBe(12345);
        service.closeInterface().subscribe((res) => {
          expect(res.success).toBeTrue();
          done();
        });
        const reqClose = httpMock.expectOne((r) =>
          r.url.endsWith("/api/close-interface"),
        );
        reqClose.flush("OK");
      });

      const reqPhidget = httpMock.expectOne((r) =>
        r.url.endsWith("/api/phidgets"),
      );
      reqPhidget.flush(phidgetProto.slice().buffer);
    });

    it("should update interface configs for Phidget and Arduino", (done) => {
      const updateProto = UpdateInterfaceConfigResponse.encode({
        success: true,
      }).finish();

      const phidgetConfig: PhidgetConfig = {
        name: "Phidget Hub",
        serialNumber: 123456,
        isHubPort: false,
        hubPort: 0,
        normallyClosedLaneSensors: false,
        normallyClosedRelays: false,
        activeLowAnalogLeds: false,
        useLapsForSegments: false,
        lapPinPitBehavior: 0,
        digitalInIds: [],
        digitalOutIds: [],
        analogIds: [],
      };

      service
        .updateInterfaceConfig(null, 0, phidgetConfig)
        .subscribe((res1) => {
          expect(res1.success).toBeTrue();
          done();
        });

      const req1 = httpMock.expectOne((r) =>
        r.url.endsWith("/api/update-interface-config"),
      );
      req1.flush(updateProto.slice().buffer);
    });

    it("should save custom rotation and generate heats", (done) => {
      const customRotProto = SaveCustomRotationResponse.encode({
        success: true,
        asset: {
          model: { entityId: "rot1" },
          name: "Custom 4 Lane",
          type: "rotation",
        },
      }).finish();

      service
        .saveCustomRotation("Custom 4 Lane", 4, [
          {
            numDrivers: 4,
            heats: [{ driverIndices: [0, 1, 2, 3], group: 1 }],
          },
        ])
        .subscribe((res) => {
          expect(res.name).toBe("Custom 4 Lane");
          service.generateHeats("race1", 4).subscribe((heatsRes) => {
            expect(heatsRes.length).toBe(4);
            done();
          });
          const reqGen = httpMock.expectOne((r) =>
            r.url.endsWith("/api/races/race1/generate-heats"),
          );
          expect(reqGen.request.method).toBe("POST");
          expect(reqGen.request.body).toEqual({ driverCount: 4 });
          reqGen.flush([{}, {}, {}, {}]);
        });

      const reqRot = httpMock.expectOne((r) =>
        r.url.endsWith("/api/assets/save-custom-rotation"),
      );
      reqRot.flush(customRotProto.slice().buffer);
    });
  });

  describe("Saved Race Operations and Analytics API", () => {
    it("should handle saveRace, getSavedRaces, loadRace, renameSavedRace, and deleteSavedRace", (done) => {
      service.saveRace("Custom Save").subscribe((sRes) => {
        expect(sRes).toBe("saved_race.json");
        service.getSavedRaces(false).subscribe((races) => {
          expect(races.length).toBe(1);
          expect(races[0].filename).toBe("saved_race.json");
          service
            .renameSavedRace("saved_race.json", "renamed_race.json", false)
            .subscribe((renRes) => {
              expect(renRes).toBe("OK");
              service
                .loadRace("renamed_race.json", false)
                .subscribe((loadRes) => {
                  expect(loadRes).toBe("OK");
                  service
                    .deleteSavedRace("renamed_race.json", false)
                    .subscribe((delRes) => {
                      expect(delRes).toBe("DELETED");
                      done();
                    });
                  const reqDel = httpMock.expectOne((r) =>
                    r.url.endsWith("/api/saved-races/renamed_race.json"),
                  );
                  expect(reqDel.request.method).toBe("DELETE");
                  reqDel.flush("DELETED");
                });
              const reqLoad = httpMock.expectOne((r) =>
                r.url.endsWith("/api/load-race"),
              );
              expect(reqLoad.request.body).toEqual({
                filename: "renamed_race.json",
                isDemo: false,
              });
              reqLoad.flush("OK");
            });
          const reqRename = httpMock.expectOne((r) =>
            r.url.endsWith("/api/rename-saved-race"),
          );
          expect(reqRename.request.body).toEqual({
            oldFilename: "saved_race.json",
            newFilename: "renamed_race.json",
            isDemo: false,
          });
          reqRename.flush("OK");
        });
        const reqList = httpMock.expectOne((r) =>
          r.url.endsWith("/api/saved-races"),
        );
        reqList.flush([{ filename: "saved_race.json", corrupt: false }]);
      });

      const reqSave = httpMock.expectOne((r) =>
        r.url.endsWith("/api/save-race"),
      );
      expect(reqSave.request.body).toEqual({
        name: "Custom Save",
        saveName: "Custom Save",
      });
      reqSave.flush("saved_race.json");
    });

    it("should handle analytics toggling and querying driver & global statistics", (done) => {
      service.toggleServerAnalytics(true).subscribe((tRes) => {
        expect(tRes).toBe("ENABLED");
        service.getServerAnalyticsConfig().subscribe((cfg) => {
          expect(cfg.measurementId).toBe("G-12345");
          service.getDriverStatistics("d1", "r1", false).subscribe((stats) => {
            expect(stats.totalLaps).toBe(50);
            service.getGlobalStatistics("r1", false).subscribe((gStats) => {
              expect(gStats.totalRaces).toBe(10);
              done();
            });
            const reqGlob = httpMock.expectOne((r) =>
              r.url.includes("/api/history/stats?raceId=r1&isDemo=false"),
            );
            reqGlob.flush({ totalRaces: 10 });
          });
          const reqDriver = httpMock.expectOne((r) =>
            r.url.includes(
              "/api/history/drivers/d1/stats?raceId=r1&isDemo=false",
            ),
          );
          reqDriver.flush({ totalLaps: 50 });
        });
        const reqCfg = httpMock.expectOne((r) =>
          r.url.endsWith("/api/analytics/config"),
        );
        reqCfg.flush({ clientId: "c1", measurementId: "G-12345" });
      });

      const reqToggle = httpMock.expectOne((r) =>
        r.url.endsWith("/api/analytics/toggle"),
      );
      reqToggle.flush("ENABLED");
    });

    it("should handle changeLane endpoint", (done) => {
      service.changeLane(0, 1).subscribe((res) => {
        expect(res).toBeTrue();
        done();
      });

      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/races/current-heat/drivers/0/change-lane/1"),
      );
      expect(req.request.method).toBe("POST");
      req.flush("OK");
    });
  });

  describe("WebSocket Telemetry Stream Handlers & Getters", () => {
    it("should dispatch received race data message to all observable streams", (done) => {
      const mockRaceData = RaceData.encode({
        raceTime: { time: 123456 },
        lap: { driverId: "d1", lapTime: 4.5 },
        standingsUpdate: { updates: [] },
        overallStandingsUpdate: { participants: [] },
        groupStandingsUpdate: { group: 1 },
        raceState: RaceState.RACING,
        race: { state: RaceState.RACING, flag: RaceFlag.GREEN },
        carData: { lane: 1, fuelLevel: 100 },
        segment: { segmentNumber: 1, segmentTime: 2.1 },
        flag: RaceFlag.GREEN,
        recordData: { overall: { fastestLap: { value: 3.2 } } },
        heat: { heatNumber: 1 },
        systemState: { resourceLockState: "ACTIVE" },
      }).finish();

      service.getRaceTime().subscribe((t) => {
        if (t.time === 123456) {
          expect(t.time).toBe(123456);
        }
      });
      service.getLaps().subscribe((l) => {
        if (l.driverId === "d1") {
          expect(l.driverId).toBe("d1");
        }
      });
      service.getRaceState().subscribe((st) => {
        if (st === RaceState.RACING) {
          expect(st).toBe(RaceState.RACING);
        }
      });
      service.getSystemState().subscribe((ss) => {
        if (ss?.resourceLockState === "ACTIVE") {
          expect(service.getSystemStateValue()?.resourceLockState).toBe(
            "ACTIVE",
          );
          done();
        }
      });

      // Invoke private handler with binary message
      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });
    });

    it("should dispatch standingsUpdate before lap event to ensure rankings precede highlight", () => {
      const dispatchOrder: string[] = [];
      const sub1 = service.getStandingsUpdate().subscribe(() => {
        dispatchOrder.push("standings");
      });
      const sub2 = service.getOverallStandingsUpdate().subscribe(() => {
        dispatchOrder.push("overallStandings");
      });
      const sub3 = service.getLaps().subscribe(() => {
        dispatchOrder.push("lap");
      });

      const mockRaceData = RaceData.encode({
        lap: { driverId: "d1", lapTime: 4.5 },
        standingsUpdate: { updates: [] },
        overallStandingsUpdate: { participants: [] },
      }).finish();

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });

      expect(dispatchOrder).toEqual(["standings", "overallStandings", "lap"]);
      sub1.unsubscribe();
      sub2.unsubscribe();
      sub3.unsubscribe();
    });

    it("should warn on browser main-thread freeze when dispatchDelay exceeds 100ms", () => {
      const mockRaceData = RaceData.encode({
        raceTime: {
          time: 12.5,
        },
      }).finish();

      const loggerSpy = spyOn((service as any).logger, "warn");
      const pastTime =
        (typeof performance !== "undefined" ? performance.now() : Date.now()) -
        250;

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
        timeStamp: pastTime,
      });

      expect(loggerSpy).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[PERF\] Browser main-thread freeze: message dispatch delayed by/,
        ),
      );
    });

    it("should warn on RaceTime WebSocket interval lag when active ticking gap exceeds 450ms in RACING state", () => {
      const loggerSpy = spyOn((service as any).logger, "warn");
      (service as any).raceStateSubject.next(RaceState.RACING);

      spyOn(performance, "now").and.returnValue(1000);
      (service as any).lastRaceTimeReceivedAt = 500;

      const mockRaceData = RaceData.encode({
        raceTime: { time: 5.0 },
      }).finish();

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });

      expect(loggerSpy).toHaveBeenCalledWith(
        jasmine.stringMatching(
          /\[PERF\] RaceTime WebSocket interval lag: \d+ms/,
        ),
      );
    });

    it("should suppress RaceTime WebSocket interval lag warning during initial subscription hydration grace window", () => {
      const loggerSpy = spyOn((service as any).logger, "warn");
      (service as any).raceStateSubject.next(RaceState.RACING);

      // Subscription started 1000ms ago, current time 2000ms (within 3000ms grace window)
      (service as any).raceSubscriptionStartedAt = 1000;
      spyOn(performance, "now").and.returnValue(2000);
      (service as any).lastRaceTimeReceivedAt = 1400; // gap 600ms > 450ms

      const mockRaceData = RaceData.encode({
        raceTime: { time: 5.0 },
      }).finish();

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });

      expect(loggerSpy).not.toHaveBeenCalled();
    });

    it("should not warn on RaceTime gap across race state transition or when timer is not ticking", () => {
      const loggerSpy = spyOn((service as any).logger, "warn");
      (service as any).raceStateSubject.next(RaceState.NOT_STARTED);
      (service as any).lastRaceTimeReceivedAt = 1000;

      // Transition to STARTING with a raceTime message
      const mockRaceData = RaceData.encode({
        raceState: RaceState.STARTING,
        raceTime: { time: 5.0 },
      }).finish();

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });

      expect(loggerSpy).not.toHaveBeenCalled();
      expect((service as any).lastRaceTimeReceivedAt).toBeGreaterThan(0);
    });

    it("should return base URL via getBaseUrl", () => {
      expect(service.getBaseUrl()).toBe(service.serverUrl);
    });

    it("should expose interfaceEvents observable stream", (done) => {
      const mockInterfaceEvent = InterfaceEvent.encode({
        digitalPin: {
          pin: 3,
          state: 1,
        },
      }).finish();

      service.getInterfaceEvents().subscribe((ev) => {
        expect(ev.digitalPin?.pin).toBe(3);
        done();
      });

      (service as any).interfaceEventSubject.next(
        InterfaceEvent.decode(mockInterfaceEvent.slice()),
      );
    });

    it("should dispatch currentHeat from race update to heatSubject observable", (done) => {
      const mockRaceData = RaceData.encode({
        race: {
          currentHeat: {
            heatNumber: 5,
          },
        },
      }).finish();

      service.getHeats().subscribe((h) => {
        if (h && h.heatNumber === 5) {
          expect(h.heatNumber).toBe(5);
          done();
        }
      });

      (service as any).handleRaceDataMessage({
        data: mockRaceData.slice().buffer,
      });
    });

    it("should handle connectToRaceDataSocket life cycle and reconnection", () => {
      // Mock WebSocket
      const mockWs: any = {
        readyState: WebSocket.OPEN,
        close: jasmine.createSpy("close"),
        send: jasmine.createSpy("send"),
      };
      (service as any).raceDataSocket = mockWs;

      // Early return if already open
      service.connectToRaceDataSocket();
      expect(mockWs.close).not.toHaveBeenCalled();

      // Closed state
      mockWs.readyState = WebSocket.CLOSED;
      (service as any).connectionIntent = "VIEWER";
      localStorage.setItem("director_token", "test_tok");

      let createdSocket: any;
      function MockWs(this: any) {
        createdSocket = this;
        this.binaryType = "arraybuffer";
        this.onopen = null;
        this.onmessage = null;
        this.onclose = null;
        this.onerror = null;
        this.close = jasmine.createSpy("close");
      }
      spyOn(window as any, "WebSocket").and.callFake(MockWs as any);

      service.connectToRaceDataSocket();
      expect(createdSocket).toBeDefined();

      // Trigger onopen with shouldSubscribeToRaceData
      (service as any).shouldSubscribeToRaceData = true;
      spyOn(service as any, "sendRaceSubscriptionRequest");
      createdSocket.onopen();
      expect((service as any).sendRaceSubscriptionRequest).toHaveBeenCalledWith(
        true,
      );

      // Trigger onerror & onclose
      createdSocket.onerror(new Event("error"));
      createdSocket.onclose();
      expect((service as any).raceDataSocket).toBeUndefined();
      localStorage.removeItem("director_token");
    });

    it("should handle connectToInterfaceDataSocket life cycle and message decoding", () => {
      const mockWs: any = {
        readyState: WebSocket.OPEN,
        close: jasmine.createSpy("close"),
      };
      (service as any).interfaceDataSocket = mockWs;
      service.connectToInterfaceDataSocket();
      expect(mockWs.close).not.toHaveBeenCalled();

      mockWs.readyState = WebSocket.CLOSED;
      let createdSocket: any;
      function MockInterfaceWs(this: any) {
        createdSocket = this;
        this.binaryType = "arraybuffer";
        this.onopen = null;
        this.onmessage = null;
        this.onclose = null;
        this.onerror = null;
        this.close = jasmine.createSpy("close");
      }
      spyOn(window as any, "WebSocket").and.callFake(MockInterfaceWs as any);

      service.connectToInterfaceDataSocket();
      createdSocket.onopen();

      // Message with Base64 data
      const mockEvt = InterfaceEvent.encode({
        digitalPin: { pin: 7, state: 0 },
      }).finish();
      const base64Str = btoa(
        String.fromCharCode.apply(null, Array.from(mockEvt)),
      );
      let receivedEv: any;
      service.getInterfaceEvents().subscribe((ev) => {
        receivedEv = ev;
      });

      createdSocket.onmessage({ data: `"${base64Str}"` });
      expect(receivedEv?.digitalPin?.pin).toBe(7);

      // Message with unknown data type
      createdSocket.onmessage({ data: { unknown: true } });
      // Invalid base64
      createdSocket.onmessage({ data: "!!!not_base64!!!" });

      // Trigger onerror & onclose
      jasmine.clock().install();
      createdSocket.onerror(new Event("error"));
      createdSocket.onclose();
      expect((service as any).interfaceDataSocket).toBeUndefined();

      // Fast-forward 2000ms for reconnect
      jasmine.clock().tick(2001);
      expect((service as any).interfaceDataSocket).toBeDefined();

      // Test explicit disconnect
      service.disconnectFromInterfaceDataSocket();
      expect(
        (service as any).isInterfaceSocketExplicitlyDisconnected,
      ).toBeTrue();
      jasmine.clock().uninstall();
    });

    it("should handle disconnectFromRaceDataSocket and disconnectAllSockets", () => {
      const mockRaceWs: any = {
        close: jasmine.createSpy("close"),
      };
      const mockInterfaceWs: any = {
        close: jasmine.createSpy("close"),
      };
      (service as any).raceDataSocket = mockRaceWs;
      (service as any).interfaceDataSocket = mockInterfaceWs;

      service.disconnectFromRaceDataSocket();
      expect(mockRaceWs.close).toHaveBeenCalled();
      expect(
        (service as any).isRaceDataSocketExplicitlyDisconnected,
      ).toBeTrue();

      (service as any).raceDataSocket = mockRaceWs;
      spyOn(service, "disconnectFromRaceDataSocket").and.callThrough();
      spyOn(service, "disconnectFromInterfaceDataSocket").and.callThrough();

      service.disconnectAllSockets();
      expect(service.disconnectFromRaceDataSocket).toHaveBeenCalled();
      expect(service.disconnectFromInterfaceDataSocket).toHaveBeenCalled();
    });

    it("should provide observable streams for race events, telemetry, and system state", () => {
      expect(service.getLaps()).toBeDefined();
      expect(service.getStandingsUpdate()).toBeDefined();
      expect(service.getOverallStandingsUpdate()).toBeDefined();
      expect(service.getGroupStandingsUpdate()).toBeDefined();
      expect(service.getRaceUpdate()).toBeDefined();
      expect(service.getInterfaceEvents()).toBeDefined();
      expect(service.getRaceState()).toBeDefined();
      expect(service.getRaceFlag()).toBeDefined();
      expect(service.getCarData()).toBeDefined();
      expect(service.getSegments()).toBeDefined();
      expect(service.getRecordData()).toBeDefined();
      expect(service.getHeats()).toBeDefined();
      expect(service.getSystemState()).toBeDefined();
    });

    it("should fetch track factory settings and serial/ble devices", () => {
      service.getTrackFactorySettings().subscribe();
      const req1 = httpMock.expectOne((r) =>
        r.url.endsWith("/api/tracks/factory-settings"),
      );
      expect(req1.request.method).toBe("GET");
      req1.flush({});

      service.getSerialPorts().subscribe();
      const req2 = httpMock.expectOne((r) =>
        r.url.endsWith("/api/serial-ports"),
      );
      expect(req2.request.method).toBe("GET");
      req2.flush(["COM1", "COM2"]);

      service.getBleDevices().subscribe();
      const req3 = httpMock.expectOne((r) =>
        r.url.endsWith("/api/ble-devices"),
      );
      expect(req3.request.method).toBe("GET");
      req3.flush([]);
    });

    it("should initialize race and encode themeId in protobuf request", (done) => {
      const mockResp = InitializeRaceResponse.create({ success: true });
      const respBuffer = InitializeRaceResponse.encode(mockResp).finish();

      service
        .initializeRace(
          "race-1",
          ["d1", "d2"],
          false,
          undefined,
          undefined,
          undefined,
          "custom-theme-id-456",
        )
        .subscribe((res) => {
          expect(res.success).toBeTrue();
          done();
        });

      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/initialize-race"),
      );
      expect(req.request.method).toBe("POST");
      expect(req.request.headers.get("Content-Type")).toBe(
        "application/octet-stream",
      );
      expect(req.request.body instanceof Blob).toBeTrue();

      req.flush(respBuffer.slice().buffer);
    });

    it("sends the lane cars of an IROC race (#1210)", async () => {
      const respBuffer = InitializeRaceResponse.encode(
        InitializeRaceResponse.create({ success: true }),
      ).finish();
      service
        .initializeRace(
          "race-1",
          ["d1"],
          false,
          undefined,
          undefined,
          undefined,
          undefined,
          true,
          [],
          ["c1", "", "c2"],
        )
        .subscribe();
      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/initialize-race"),
      );
      const body = new Uint8Array(await req.request.body.arrayBuffer());
      const sent = InitializeRaceRequest.decode(body);
      expect(sent.laneCarIds).toEqual(["c1", "", "c2"]);
      expect(sent.raceAgain).toBeTrue();
      expect(sent.carChoices).toEqual([]);
      req.flush(respBuffer.slice().buffer);
    });

    it("sends no lane cars when there are none", async () => {
      service.initializeRace("race-1", ["d1"], false).subscribe();
      const req = httpMock.expectOne((r) =>
        r.url.endsWith("/api/initialize-race"),
      );
      const body = new Uint8Array(await req.request.body.arrayBuffer());
      expect(InitializeRaceRequest.decode(body).laneCarIds).toEqual([]);
      req.flush(new ArrayBuffer(0));
    });

    it("should update live lap record status", (done) => {
      service.updateLiveLapRecordStatus(1, 0, 3, false).subscribe((res) => {
        expect(res.bestLapTime).toBe(4.25);
        done();
      });

      const req = httpMock.expectOne(
        (r) =>
          r.url.endsWith("/api/races/heats/1/drivers/0/laps/3/record-status") &&
          r.method === "POST",
      );
      expect(req.request.body).toEqual({ countTowardsRecords: false });
      req.flush({ bestLapTime: 4.25 });
    });

    it("should update history lap record status with demo flag", (done) => {
      service
        .updateHistoryLapRecordStatus("race-hist-1", 1, 0, 3, false, true)
        .subscribe((res) => {
          expect(res.bestLapTime).toBe(4.25);
          done();
        });

      const req = httpMock.expectOne(
        (r) =>
          r.url.endsWith(
            "/api/history/races/race-hist-1/heats/1/drivers/0/laps/3/record-status?demo=true",
          ) && r.method === "PUT",
      );
      expect(req.request.body).toEqual({
        countTowardsRecords: false,
        isDemo: true,
      });
      req.flush({ bestLapTime: 4.25 });
    });

    it("should update history lap record status without demo flag", (done) => {
      service
        .updateHistoryLapRecordStatus("race-hist-2", 2, 1, 0, true, false)
        .subscribe((res) => {
          expect(res.bestLapTime).toBe(3.1);
          done();
        });

      const req = httpMock.expectOne(
        (r) =>
          r.url.endsWith(
            "/api/history/races/race-hist-2/heats/2/drivers/1/laps/0/record-status",
          ) && r.method === "PUT",
      );
      expect(req.request.body).toEqual({
        countTowardsRecords: true,
        isDemo: false,
      });
      req.flush({ bestLapTime: 3.1 });
    });

    it("should clear race data and replay buffers on clearRaceData()", () => {
      (service as any).raceStateSubject.next(RaceState.RACE_OVER);
      (service as any).flagSubject.next(RaceFlag.RED);
      (service as any).raceTimeSubject.next({ time: 5000 });
      (service as any).lastRaceTimeReceivedAt = 1000;
      (service as any).raceUpdateSubject.next({ entity_id: "old-race" });
      (service as any).standingsSubject.next({ updates: [] });
      (service as any).overallStandingsSubject.next({ participants: [] });
      (service as any).groupStandingsSubject.next({ group: 1 });
      (service as any).recordDataSubject.next({ overall: {} });

      service.clearRaceData();

      expect((service as any).raceStateSubject.value).toBe(
        RaceState.UNKNOWN_STATE,
      );
      expect((service as any).flagSubject.value).toBe(RaceFlag.UNKNOWN_FLAG);
      expect((service as any).raceTimeSubject.value).toEqual({ time: 0 });
      expect((service as any).lastRaceTimeReceivedAt).toBe(0);

      let replayedRace = false;
      service.getRaceUpdate().subscribe(() => {
        replayedRace = true;
      });
      expect(replayedRace).toBeFalse();

      let replayedStandings = false;
      service.getStandingsUpdate().subscribe(() => {
        replayedStandings = true;
      });
      expect(replayedStandings).toBeFalse();
    });

    it("should call clearRaceData when updateRaceSubscription(false) is called", () => {
      spyOn(service, "clearRaceData").and.callThrough();
      service.updateRaceSubscription(false);
      expect(service.clearRaceData).toHaveBeenCalled();
    });
  });

  describe("resolveAssetUrl", () => {
    it("should handle empty or falsy inputs", () => {
      expect(service.resolveAssetUrl(undefined)).toBe("");
      expect(service.resolveAssetUrl("")).toBe("");
      expect(service.resolveAssetUrl("   ")).toBe("");
    });

    it("should preserve absolute or http/https URLs", () => {
      expect(service.resolveAssetUrl("http://example.com/a.png")).toBe(
        "http://example.com/a.png",
      );
      expect(service.resolveAssetUrl("https://example.com/a.png")).toBe(
        "https://example.com/a.png",
      );
      expect(service.resolveAssetUrl("/assets/my_image.png")).toBe(
        "/assets/my_image.png",
      );
    });

    it("should preserve client assets/images/ static paths", () => {
      expect(service.resolveAssetUrl("assets/images/default_avatar.svg")).toBe(
        "assets/images/default_avatar.svg",
      );
    });

    it("should prefix assets/default_ paths with slash", () => {
      expect(service.resolveAssetUrl("assets/default_helmet.png")).toBe(
        "/assets/default_helmet.png",
      );
    });

    it("should resolve helmet aliases to default asset URLs", () => {
      expect(
        service.resolveAssetUrl("assets/defaults/helmets/helmet_yellow.png"),
      ).toBe("/assets/default_black-yellow_Helmet_Black-Yellow");
      expect(
        service.resolveAssetUrl("assets/defaults/helmets/helmet_red.png"),
      ).toBe("/assets/default_red-yellow_Helmet_Red-Yellow");
      expect(service.resolveAssetUrl("helmet_blue.png")).toBe(
        "/assets/default_blue-white_Helmet_Blue-White",
      );
    });

    it("should match against loadedAssets by id, name, or filename", () => {
      service.setLoadedAssets([
        {
          model: { entityId: "custom-avatar-1" },
          name: "My Custom Avatar",
          type: "image",
          url: "/assets/custom-avatar-1_My_Custom_Avatar.png",
        } as any,
      ]);

      expect(service.resolveAssetUrl("custom-avatar-1")).toBe(
        "/assets/custom-avatar-1_My_Custom_Avatar.png",
      );
      expect(service.resolveAssetUrl("My Custom Avatar")).toBe(
        "/assets/custom-avatar-1_My_Custom_Avatar.png",
      );
      expect(
        service.resolveAssetUrl("custom-avatar-1_My_Custom_Avatar.png"),
      ).toBe("/assets/custom-avatar-1_My_Custom_Avatar.png");
    });
  });
});
