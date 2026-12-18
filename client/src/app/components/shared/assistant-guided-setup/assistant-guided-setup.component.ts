import { CommonModule } from "@angular/common";
import { Component, computed, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { TranslatePipe } from "@app/pipes/translate.pipe";
import { AssistantService } from "@app/services/assistant.service";
import {
  GUIDED_FLOW_PAGES,
  GuidedInstruction,
} from "@app/services/assistant-guided-setup";
import { AssistantGuidedSetupService } from "@app/services/assistant-guided-setup.service";

/** The step-by-step setup card shown inside the assistant panel. */
@Component({
  standalone: true,
  selector: "app-assistant-guided-setup",
  templateUrl: "./assistant-guided-setup.component.html",
  styleUrls: ["./assistant-guided-setup.component.css"],
  imports: [CommonModule, FormsModule, TranslatePipe],
})
export class AssistantGuidedSetupComponent {
  readonly guided = inject(AssistantGuidedSetupService);
  private readonly assistant = inject(AssistantService);

  readonly stepNumber = computed(() =>
    Math.min(this.guided.stepIndex() + 1, this.guided.questionCount()),
  );

  readonly progressPercent = computed(() => {
    const total = this.guided.questionCount();
    return total > 0 ? Math.round((this.stepNumber() / total) * 100) : 0;
  });

  readonly isFirst = computed(() => this.guided.stepIndex() === 0);

  /** True when the last "Show me" found nothing to point at yet. */
  readonly showMeMissed = signal(false);

  onRun(item: GuidedInstruction): void {
    this.showMeMissed.set(!this.guided.runInstruction(item));
  }

  openEditor(): void {
    const flow = this.guided.flow();
    const page = flow ? GUIDED_FLOW_PAGES[flow] : null;
    if (page) {
      this.assistant.navigateToPage(`/${page}`);
    }
  }

  onNameChange(value: string): void {
    this.guided.nameInput.set(value);
  }
}
