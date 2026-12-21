import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  HostListener,
  input,
  model,
  OnDestroy,
  OnInit,
  output,
  ViewChild,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Subscription } from "rxjs";
import {
  CustomOptionComponent,
  CustomSelectComponent,
} from "@app/components/shared/custom-select/custom-select.component";
import {
  ArduinoWiringComponent,
  ArduinoWiringHost,
} from "@app/components/track-editor/arduino-editor/arduino-wiring.component";
import { HwArtComponent } from "@app/components/track-editor/hw-art/hw-art.component";
import { DataService } from "@app/data.service";
import { Lane } from "@app/models/lane";
import { PhidgetConfig } from "@app/models/track";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import {
  InterfaceStatus,
  IPhidgetDeviceInfo,
  PinBehavior,
} from "@app/proto/antigravity";
import { GuideStep } from "@app/services/help.service";
import { LoggerService } from "@app/services/logger.service";
import { TranslationService } from "@app/services/translation.service";

import {
  buildPhidgetActionGroups,
  buildPhidgetWiringPins,
  computePhidgetCapabilities,
  phidgetActionToBehavior,
  PhidgetCapabilities,
  phidgetPinAction,
  PhidgetPinType,
  phidgetSupportsAnalogLeds,
  PinAction,
  PinGroup,
} from "./phidget-pin.helper";

export type { PinAction, PinGroup };

export interface PhidgetEditorSections {
  phidget: boolean;
  main: boolean;
  wiring?: boolean;
  pins: boolean;
  digitalIn: boolean;
  digitalOut: boolean;
  analogIn?: boolean;
}

@Component({
  selector: "app-phidget-editor",
  templateUrl: "./phidget-editor.component.html",
  styleUrls: ["./phidget-editor.component.css"],
  standalone: true,
  imports: [
    HwArtComponent,
    ArduinoWiringComponent,
    CommonModule,
    FormsModule,
    TranslatePipe,
    CustomSelectComponent,
    CustomOptionComponent,
  ],
})
export class PhidgetEditorComponent implements OnInit, OnDestroy {
  config = model.required<PhidgetConfig>();
  allPhidgetConfigs = input<PhidgetConfig[]>([]);
  interfaceIndex = input.required<number>();
  lanes = input.required<number | Lane[]>();
  isEditMode = input<boolean>(true);
  /** Shown inside a card on the Track Editor: the card supplies the title bar and remove button. */
  embedded = input<boolean>(false);

  change = output<void>();
  remove = output<void>();
  driverError = output<void>();

  devices: IPhidgetDeviceInfo[] = [];
  status: string = "DISCONNECTED";

  get showAllPins(): boolean {
    return this.sectionsExpanded.pins;
  }
  set showAllPins(val: boolean) {
    this.sectionsExpanded.pins = !!val;
    localStorage.setItem(
      `rc.phidget-editor.sections.${this.interfaceIndex()}`,
      JSON.stringify(this.sectionsExpanded),
    );
  }

  @ViewChild("wiring") private wiringView?: ArduinoWiringComponent;

  sectionsExpanded: PhidgetEditorSections = {
    phidget: true,
    main: true,
    wiring: true,
    pins: false,
    digitalIn: true,
    digitalOut: true,
    analogIn: true,
  };

  selectedDeviceKeyStr: string = "";
  openPinDropdown: string | null = null;
  dropdownOpenUp: { [key: string]: boolean } = {};
  groupsCollapsed: { [key: string]: boolean } = {};
  pinActivity: { [key: string]: boolean } = {};
  pinState: { [key: string]: boolean } = {};

  private subscriptions = new Subscription();
  private pinActivityTimers: { [key: string]: any } = {};

  constructor(
    private dataService: DataService,
    private cdr: ChangeDetectorRef,
    public translationService: TranslationService,
    private logger: LoggerService,
  ) {}

  ngOnInit(): void {
    if (!this.config()) {
      throw new Error("PhidgetConfig is required");
    }

    this.updateSelectedDeviceKey();
    this.loadSavedSections();
    this.subscribeToPhidgetDevices();
    this.subscribeToInterfaceEvents();
  }

  private loadSavedSections(): void {
    const savedSections = localStorage.getItem(
      `rc.phidget-editor.sections.${this.interfaceIndex()}`,
    );
    if (savedSections) {
      try {
        this.sectionsExpanded = {
          ...this.sectionsExpanded,
          ...JSON.parse(savedSections),
        };
      } catch (e) {}
    }
  }

  private subscribeToPhidgetDevices(): void {
    this.subscriptions.add(
      this.dataService.getPhidgetDevices().subscribe({
        next: (devices) => {
          this.devices = devices;
          this.updateSelectedDeviceKey();
          this.cdr.detectChanges();
        },
        error: (err) => {
          if (err.status === 500) {
            let msg = "";
            if (err.error instanceof ArrayBuffer) {
              msg = new TextDecoder("utf-8").decode(err.error);
            } else if (typeof err.error === "string") {
              msg = err.error;
            }
            if (msg.includes("MISSING_PHIDGET_DRIVER")) {
              this.driverError.emit();
            }
          }
        },
      }),
    );
  }

  private subscribeToInterfaceEvents(): void {
    this.subscriptions.add(
      this.dataService.getInterfaceEvents().subscribe({
        next: (event) => this.handleInterfaceEvent(event),
      }),
    );
  }

  private handleInterfaceEvent(event: any): void {
    if (
      event.status &&
      (event.status.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const statusCode = event.status.status as number;
      if (statusCode === InterfaceStatus.CONNECTED) {
        this.status = "CONNECTED";
      } else if (statusCode === InterfaceStatus.NO_DATA) {
        this.status = "NO_DATA";
      } else {
        this.status = "DISCONNECTED";
      }
      this.cdr.detectChanges();
    } else if (
      event.lap &&
      (event.lap.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const pin = event.lap.interfaceId ?? -1;
      if (pin >= 0) {
        this.triggerPinPulse(`in-${pin}`);
      }
    } else if (
      event.segment &&
      (event.segment.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const pin = event.segment.interfaceId ?? -1;
      if (pin >= 0) {
        this.triggerPinPulse(`in-${pin}`);
      }
    } else if (
      event.callbutton &&
      (event.callbutton.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const lane = event.callbutton.lane;
      const c = this.config();
      if (c?.digitalInIds) {
        for (let i = 0; i < c.digitalInIds.length; i++) {
          const behavior = c.digitalInIds[i];
          if (
            behavior === PinBehavior.BEHAVIOR_CALL_BUTTON ||
            behavior === PinBehavior.BEHAVIOR_CALL_BUTTON_BASE + (lane ?? 0)
          ) {
            this.triggerPinPulse(`in-${i}`);
          }
        }
      }
    } else if (
      event.digitalPin &&
      (event.digitalPin.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const pin = event.digitalPin.pin ?? 0;
      const isDigital = event.digitalPin.isDigital ?? true;
      const state = event.digitalPin.state ?? 0;
      const key = `${isDigital ? "in" : "analog"}-${pin}`;
      const nc = !!this.config()?.normallyClosedLaneSensors;
      const isTrip = nc ? state === 0 : state === 1;

      this.pinActivity[key] = isTrip;
      if (this.pinActivityTimers[key]) {
        clearTimeout(this.pinActivityTimers[key]);
        delete this.pinActivityTimers[key];
      }
      this.cdr.detectChanges();
    } else if (
      event.analogData &&
      (event.analogData.interfaceIndex ?? 0) === this.interfaceIndex()
    ) {
      const pin = event.analogData.pin ?? 0;
      const key = `analog-${pin}`;
      this.triggerPinPulse(key);
    }
  }

  triggerPinPulse(key: string) {
    this.pinActivity[key] = true;
    if (this.pinActivityTimers[key]) {
      clearTimeout(this.pinActivityTimers[key]);
    }
    this.pinActivityTimers[key] = setTimeout(() => {
      this.pinActivity[key] = false;
      this.cdr.detectChanges();
    }, 500);
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    Object.values(this.pinActivityTimers).forEach((timer) =>
      clearTimeout(timer),
    );
  }

  onConfigChange() {
    if (!this.isEditMode()) {
      return;
    }
    this.updateSelectedDeviceKey();
    const c = this.config();
    if (c) {
      this.dataService
        .updateInterfaceConfig(null, this.interfaceIndex(), c)
        .subscribe({
          next: () => {
            this.change.emit();
          },
          error: (err) => {
            this.logger.error(
              "Error calling updateInterfaceConfig for Phidget",
              err,
            );
            this.change.emit();
          },
        });
    } else {
      this.change.emit();
    }
  }

  updateSelectedDeviceKey() {
    const c = this.config();
    if (!c || c.serialNumber <= 0) {
      this.selectedDeviceKeyStr = "";
    } else {
      this.selectedDeviceKeyStr = this.getDeviceKey(c);
    }
  }

  getDeviceKey(device: any): string {
    if (!device) return "";
    const serial = device.serialNumber || 0;
    const isHubPort = !!device.isHubPort;
    const hubPort =
      isHubPort &&
      device.hubPort !== undefined &&
      device.hubPort !== null &&
      device.hubPort >= 0
        ? device.hubPort
        : 0;
    return `${serial}_${isHubPort}_${hubPort}`;
  }

  isDeviceSelectedByOther(device: IPhidgetDeviceInfo): boolean {
    if (!device || !device.serialNumber || device.serialNumber <= 0) {
      return false;
    }
    const devKey = this.getDeviceKey(device);
    const currentConf = this.config();
    const allConfigs = this.allPhidgetConfigs();

    return allConfigs.some((c) => {
      if (!c || c === currentConf || !c.serialNumber || c.serialNumber <= 0) {
        return false;
      }
      return this.getDeviceKey(c) === devKey;
    });
  }

  onDeviceSelectChange(key: string) {
    if (!this.isEditMode()) {
      return;
    }
    this.status = "DISCONNECTED";
    const selected = this.devices.find((d) => this.getDeviceKey(d) === key);
    const c = this.config();
    if (selected && c) {
      c.serialNumber = selected.serialNumber ?? 0;
      c.isHubPort = !!selected.isHubPort;
      c.hubPort =
        c.isHubPort &&
        selected.hubPort !== undefined &&
        selected.hubPort !== null &&
        selected.hubPort >= 0
          ? selected.hubPort
          : 0;
      c.name = selected.name || "Phidget Device";
    }
    this.onConfigChange();
  }

  onRemove() {
    if (!this.isEditMode()) {
      return;
    }
    this.remove.emit();
  }

  toggleSection(section: keyof PhidgetEditorSections) {
    if (section in this.sectionsExpanded) {
      this.sectionsExpanded[section] = !this.sectionsExpanded[section];
      localStorage.setItem(
        `rc.phidget-editor.sections.${this.interfaceIndex()}`,
        JSON.stringify(this.sectionsExpanded),
      );
    }
  }

  isDeviceSelected(): boolean {
    const c = this.config();
    return !!(
      (this.selectedDeviceKeyStr && this.selectedDeviceKeyStr !== "") ||
      (c && c.serialNumber && c.serialNumber > 0)
    );
  }

  get isConfiguredDeviceDisconnected(): boolean {
    const c = this.config();
    if (!c || !c.serialNumber || c.serialNumber <= 0) return false;
    const key = this.getDeviceKey(c);
    return !this.devices.some((d) => this.getDeviceKey(d) === key);
  }

  private selectedDeviceInfo(): IPhidgetDeviceInfo | undefined {
    const key = this.selectedDeviceKeyStr;
    return this.devices.find((d) => this.getDeviceKey(d) === key);
  }

  /** Normalized lane list (supports callers passing either a count or Lane[]). */
  laneList(): Lane[] {
    const value = this.lanes();
    if (Array.isArray(value)) return value;
    const count = Number(value) || 0;
    return Array.from(
      { length: count },
      (_, i) => new Lane(`lane_${i}`, "#ffffff", "#38bdf8", 0),
    );
  }

  private laneCount(): number {
    const value = this.lanes();
    return Array.isArray(value) ? value.length : Number(value) || 0;
  }

  /** Shared host adapter connecting Phidget pin banks to ArduinoWiringComponent. */
  readonly wiringHost: ArduinoWiringHost = {
    config: () => this.config(),
    lanes: () => this.laneList(),
    isEditMode: () => this.isEditMode(),
    index: () => this.interfaceIndex(),
    availablePins: [],
    availableAnalogPins: [],
    wiringPrefix: () => "phidget-wiring",
    wiringCacheKey: () => {
      const c = this.config();
      const lanes = this.laneList();
      return [
        c?.serialNumber,
        c?.name,
        c?.isHubPort,
        c?.hubPort,
        c?.digitalInIds?.join(","),
        c?.digitalOutIds?.join(","),
        c?.analogIds?.join(","),
        this.devices.length,
        lanes.map((l) => l.background_color).join(","),
        this.isEditMode(),
      ].join("|");
    },
    wiringPins: () =>
      buildPhidgetWiringPins(
        this.getCapabilities(),
        this.supportsAnalogLeds(),
        this.laneCount(),
        (type, ch) => this.getPinBehaviorVal(type, ch),
        (type, ch) => this.isPinActive(type, ch),
        (type, ch, action) => this.selectPinAction(type, ch, action),
        this.translationService,
      ),
    getPinBehavior: () => PinBehavior.BEHAVIOR_UNUSED,
    setPinAction: () => undefined,
    isPinActive: () => false,
    getFilteredActions: () => [],
  };

  getCapabilities(): PhidgetCapabilities {
    return computePhidgetCapabilities(
      this.config(),
      this.selectedDeviceInfo(),
      this.isDeviceSelected(),
    );
  }

  supportsAnalogLeds(): boolean {
    return phidgetSupportsAnalogLeds(
      this.getCapabilities(),
      this.config(),
      this.selectedDeviceInfo(),
    );
  }

  getBoardImagePath(): string {
    const key = this.selectedDeviceKeyStr;
    const selected = this.selectedDeviceInfo();
    const c = this.config();
    const name = (selected?.name || c?.name || "").toLowerCase();

    if (!key || !c || c.serialNumber <= 0) {
      return "assets/images/phidget_composite_boards.png";
    }

    if (name.includes("0/0/4") || name.includes("1014")) {
      return "assets/images/phidget_0_0_4_board.png";
    }

    if (name.includes("8/8/8") || name.includes("1018")) {
      return "assets/images/phidget_8_8_8_board.png";
    }

    return "assets/images/phidget_composite_boards.png";
  }

  get availableDigitalInputPins(): number[] {
    const count = this.getCapabilities().digitalInputs;
    return Array.from({ length: count }, (_, i) => i);
  }

  get availableDigitalOutputPins(): number[] {
    const count = this.getCapabilities().digitalOutputs;
    return Array.from({ length: count }, (_, i) => i);
  }

  get availableAnalogInputPins(): number[] {
    const count = this.getCapabilities().analogInputs;
    return Array.from({ length: count }, (_, i) => i);
  }

  get pinBankConfigs() {
    const idx = this.interfaceIndex();
    return [
      {
        sectionKey: "digitalIn" as const,
        type: "in" as const,
        sectionId: `phidget-inputs-${idx}`,
        headerClass: "digital-in-section-header",
        contentClass: "digital-in-section-content",
        titleKey: "PHIDGET_DIGITAL_INPUTS",
        itemPrefix: "phidget-in-item",
        statusPrefix: "phidget-in-status",
        labelPrefix: "In",
        pins: this.availableDigitalInputPins,
        clickableStatus: false,
      },
      {
        sectionKey: "digitalOut" as const,
        type: "out" as const,
        sectionId: `phidget-outputs-${idx}`,
        headerClass: "digital-out-section-header",
        contentClass: "digital-out-section-content",
        titleKey: "PHIDGET_DIGITAL_OUTPUTS",
        itemPrefix: "phidget-out-item",
        statusPrefix: "phidget-out-status",
        labelPrefix: "Out",
        pins: this.availableDigitalOutputPins,
        clickableStatus: true,
      },
      {
        sectionKey: "analogIn" as const,
        type: "analog" as const,
        sectionId: `phidget-analog-${idx}`,
        headerClass: "analog-in-section-header",
        contentClass: "analog-in-section-content",
        titleKey: "PHIDGET_ANALOG_INPUTS",
        itemPrefix: "phidget-analog-item",
        statusPrefix: "phidget-analog-status",
        labelPrefix: "A",
        pins: this.availableAnalogInputPins,
        clickableStatus: false,
      },
    ];
  }

  getFilteredActions(type: PhidgetPinType, _channel: number): PinGroup[] {
    return buildPhidgetActionGroups(
      type,
      this.laneCount(),
      this.supportsAnalogLeds(),
      this.translationService,
    );
  }

  getPinBehaviorVal(type: "in" | "out" | "analog", channel: number): number {
    const c = this.config();
    if (!c) return PinBehavior.BEHAVIOR_UNUSED;
    if (type === "in") {
      return c.digitalInIds && c.digitalInIds[channel] != null
        ? c.digitalInIds[channel]
        : PinBehavior.BEHAVIOR_UNUSED;
    } else if (type === "out") {
      return c.digitalOutIds && c.digitalOutIds[channel] != null
        ? c.digitalOutIds[channel]
        : PinBehavior.BEHAVIOR_UNUSED;
    } else {
      return c.analogIds && c.analogIds[channel] != null
        ? c.analogIds[channel]
        : PinBehavior.BEHAVIOR_UNUSED;
    }
  }

  getPinAction(type: PhidgetPinType, channel: number): string {
    return phidgetPinAction(this.getPinBehaviorVal(type, channel));
  }

  getCurrentActionLabel(
    type: "in" | "out" | "analog",
    channel: number,
  ): string {
    const actionVal = this.getPinAction(type, channel);
    if (!actionVal) {
      return this.translationService.translate("AE_PIN_UNUSED");
    }
    const groups = this.getFilteredActions(type, channel);
    for (const g of groups) {
      for (const a of g.actions) {
        if (a.value === actionVal) {
          return a.label;
        }
      }
    }
    return this.translationService.translate("AE_PIN_UNUSED");
  }

  selectPinAction(type: PhidgetPinType, channel: number, action: string): void {
    if (!this.isEditMode()) {
      return;
    }
    const val = phidgetActionToBehavior(action);

    const c = this.config();
    if (c) {
      let targetArray: number[];
      if (type === "in") {
        c.digitalInIds = c.digitalInIds || [];
        targetArray = c.digitalInIds;
      } else if (type === "out") {
        c.digitalOutIds = c.digitalOutIds || [];
        targetArray = c.digitalOutIds;
      } else {
        c.analogIds = c.analogIds || [];
        targetArray = c.analogIds;
      }

      while (targetArray.length <= channel) {
        targetArray.push(PinBehavior.BEHAVIOR_UNUSED);
      }
      targetArray[channel] = val;
    }

    if (type === "out") {
      const key = `${type}-${channel}`;
      delete this.pinState[key];
    }

    this.openPinDropdown = null;
    this.onConfigChange();
  }

  @HostListener("document:click")
  onDocumentClick() {
    this.openPinDropdown = null;
  }

  togglePinDropdown(dropdownId: string, event: MouseEvent) {
    event.stopPropagation();
    if (!this.isEditMode()) {
      return;
    }
    if (this.openPinDropdown === dropdownId) {
      this.openPinDropdown = null;
    } else {
      this.openPinDropdown = dropdownId;
      const target = event.currentTarget as HTMLElement;
      if (target) {
        const rect = target.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        this.dropdownOpenUp[dropdownId] = spaceBelow < 250;
      }
    }
  }

  isPinDropdownOpen(dropdownId: string): boolean {
    return this.openPinDropdown === dropdownId;
  }

  toggleGroupCollapse(groupKey: string, event: MouseEvent) {
    event.stopPropagation();
    this.groupsCollapsed[groupKey] = !this.groupsCollapsed[groupKey];
  }

  isGroupCollapsed(groupKey: string): boolean {
    return !!this.groupsCollapsed[groupKey];
  }

  isPinActive(type: "in" | "out" | "analog", pin: number): boolean {
    const key = `${type}-${pin}`;
    if (type === "out") {
      return !!this.pinState[key];
    }
    return !!this.pinActivity[key];
  }

  togglePinState(type: "in" | "out" | "analog", pin: number) {
    if (!this.isEditMode()) {
      return;
    }
    if (type !== "out") return;

    const key = `${type}-${pin}`;
    const currentState = !!this.pinState[key];
    const newState = !currentState;

    this.pinState[key] = newState;
    this.cdr.detectChanges();

    this.dataService
      .setInterfacePinState(pin, true, newState, this.interfaceIndex())
      .subscribe({
        next: (response) => {
          if (!response.success) {
            this.logger.warn("Failed to set pin state", response.message);
            this.pinState[key] = currentState;
            this.cdr.detectChanges();
          }
        },
        error: (err) => {
          this.logger.error("Error setting pin state", err);
          this.pinState[key] = currentState;
          this.cdr.detectChanges();
        },
      });
  }

  revealOption(id: string): void {
    const group = /^phidget-wiring-([a-z]+)-\d+$/.exec(id);
    if (group) this.wiringView?.unfold(group[1]);
    if (
      id.startsWith("phidget-pin-layout-") ||
      id.startsWith("phidget-inputs-") ||
      id.startsWith("phidget-outputs-") ||
      id.startsWith("phidget-analog-") ||
      id.startsWith("phidget-all-pins-")
    ) {
      this.sectionsExpanded.pins = true;
    }
    this.ensureSectionsExpanded();
  }

  ensureSectionsExpanded(): void {
    this.sectionsExpanded.phidget = true;
    this.sectionsExpanded.main = true;
    this.sectionsExpanded.wiring = true;
    this.sectionsExpanded.digitalIn = true;
    this.sectionsExpanded.digitalOut = true;
    this.sectionsExpanded.analogIn = true;
    this.cdr.detectChanges();
  }

  getHelpSteps(): GuideStep[] {
    const expandMain = () => {
      this.sectionsExpanded.phidget = true;
      this.sectionsExpanded.main = true;
      this.cdr.detectChanges();
    };
    const expandDigitalIn = () => {
      this.sectionsExpanded.phidget = true;
      this.sectionsExpanded.digitalIn = true;
      this.showAllPins = true;
      this.cdr.detectChanges();
    };
    const expandDigitalOut = () => {
      this.sectionsExpanded.phidget = true;
      this.sectionsExpanded.digitalOut = true;
      this.showAllPins = true;
      this.cdr.detectChanges();
    };

    const steps: GuideStep[] = [
      {
        selector: `#phidget-editor-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_TITLE",
        content: "TE_HELP_PHIDGET_CONTENT",
        position: "right",
        onEnter: expandMain,
      },
      {
        selector: `#device-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_DEVICE_TITLE",
        content: "TE_HELP_PHIDGET_DEVICE_CONTENT",
        position: "bottom",
        onEnter: expandMain,
      },
      {
        selector: `#phidget-status-badge-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_STATUS_TITLE",
        content: "TE_HELP_PHIDGET_STATUS_CONTENT",
        position: "right",
        onEnter: expandMain,
      },
      {
        selector: `#phidget-nc-sensors-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_NC_SENSORS_TITLE",
        content: "TE_HELP_PHIDGET_NC_SENSORS_CONTENT",
        position: "bottom",
        onEnter: expandMain,
      },
      {
        selector: `#phidget-nc-relays-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_NC_RELAYS_TITLE",
        content: "TE_HELP_PHIDGET_NC_RELAYS_CONTENT",
        position: "bottom",
        onEnter: expandMain,
      },
      {
        selector: `#phidget-active-low-analog-leds-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_ACTIVE_LOW_LEDS_TITLE",
        content: "TE_HELP_PHIDGET_ACTIVE_LOW_LEDS_CONTENT",
        position: "bottom",
        onEnter: expandMain,
      },
    ];

    if (this.availableDigitalInputPins.length > 0) {
      const firstPin = this.availableDigitalInputPins[0];
      steps.push({
        selector: `#phidget-in-item-${firstPin}-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_DIGITAL_IN_TITLE",
        content: "TE_HELP_PHIDGET_DIGITAL_IN_CONTENT",
        position: "bottom",
        onEnter: expandDigitalIn,
      });
      steps.push({
        selector: `#phidget-in-status-${firstPin}`,
        title: "TE_HELP_PHIDGET_IN_STATUS_TITLE",
        content: "TE_HELP_PHIDGET_IN_STATUS_CONTENT",
        position: "bottom",
        onEnter: expandDigitalIn,
      });
    }

    if (this.availableDigitalOutputPins.length > 0) {
      const firstPin = this.availableDigitalOutputPins[0];
      steps.push({
        selector: `#phidget-out-item-${firstPin}-${this.interfaceIndex()}`,
        title: "TE_HELP_PHIDGET_DIGITAL_OUT_TITLE",
        content: "TE_HELP_PHIDGET_DIGITAL_OUT_CONTENT",
        position: "bottom",
        onEnter: expandDigitalOut,
      });
    }

    return steps;
  }
}
