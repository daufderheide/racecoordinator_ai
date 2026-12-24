import { Component, input, output } from "@angular/core";
import { AudioConfig } from "@app/models/driver";
import { TranslatePipe } from "@app/pipes/translate.pipe";

import { DriverAudioConfigComponent } from "./driver-audio-config.component";

/**
 * Shared driver audio override editor shared between the Layout Editor modal
 * and the Race Editor expander so override behavior stays identical.
 */
@Component({
  standalone: true,
  selector: "app-driver-audio-overrides",
  templateUrl: "./driver-audio-overrides.component.html",
  styleUrls: ["./driver-audio-overrides.component.css"],
  imports: [DriverAudioConfigComponent, TranslatePipe],
})
export class DriverAudioOverridesComponent {
  readonly = input<boolean>(false);
  overrides = input<Record<string, AudioConfig>>({});
  assets = input<any[]>([]);
  ttsContext = input<any>(undefined);
  hintKey = input<string>("");
  overrideDescriptionKey = input<string>("DAC_OVERRIDE_DESCRIPTION");
  idPrefix = input<string>("");

  overrideChange = output<{ key: string; config: AudioConfig | null }>();
  resetAllOverrides = output<void>();
  setAllOverridesToNone = output<{ [key: string]: AudioConfig }>();
  assetSelected = output<any>();
}
