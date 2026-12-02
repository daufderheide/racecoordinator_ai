import { CommonModule } from "@angular/common";
import { Component } from "@angular/core";

import { DefaultEloRankingsComponent } from "./default-elo-rankings.component";

@Component({
  standalone: true,
  selector: "app-elo-rankings",
  templateUrl: "./elo-rankings.component.html",
  styleUrls: ["./elo-rankings.component.css"],
  imports: [CommonModule, DefaultEloRankingsComponent],
})
export class EloRankingsComponent {}
