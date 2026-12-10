# Coureur ELO-ranglijst

Race Coordinator AI houdt voor elke coureur en elk team een vaardigheidsscore bij met een **ELO-ratingsysteem**. Open het venster **ELO-ranglijst** op de racedag via **Vensters → ELO-ranglijst** (of een aangepaste actieknop) om de algemene ranglijst te bekijken, te zien wat er op het spel staat en live wijzigingen te volgen zodra coureurs finishen.

Demoraces en echte races hebben elk hun eigen ranglijst. Tijdens een demorace zie je de **demoranglijst**, onder een gestreepte melding **Demodata**, zodat je ELO kunt uitproberen zonder je echte ranglijst aan te raken. **Sorteren op ranglijst** in de Racedag-instellingen, Club Sync en de rankingwebsite gebruiken altijd alleen de echte ranglijst. Tijdens een race met **Gebruiken voor de coureursranglijst** uit, staat bovenaan dat die race geen enkele score verandert: je ziet de mogelijke veranderingen als voorbeeld.

---

## Overzichtskaarten

Bovenaan het venster tonen vier kaarten een direct overzicht:

- **Koploper**: De coureur of het team met de hoogste ELO-score (inclusief live projectie tijdens een actieve race).
- **Racevoortgang**: Hoeveel deelnemers in de huidige race al hun geplande heats hebben voltooid (bijv. `2 / 6 Gefinisht`).
- **Grootste stijger**: De deelnemer die op basis van de huidige tussenstand de meeste ELO-punten wint.
- **ELO-systeem**: De actieve instellingen (`K=32 · Start 1500`).

---

## Filters & duelbediening

- **Tabbladen voor algemeen en race-ELO**: Zodra een race is geladen, zijn er vier tabbladen beschikbaar:
  - **Algemeen: Alle coureurs**: Algemene ELO-ranglijst over alle gerangschikte races voor alle coureurs en teams.
  - **Algemeen: Huidige race**: Algemene ELO-ranglijst gefilterd op alleen de deelnemers van de huidige race.
  - **Deze race: Alle coureurs**: ELO specifiek voor deze race, uitsluitend berekend op basis van eerdere edities van dezelfde raceconfiguratie (vanaf `1500`) inclusief live wijzigingen.
  - **Deze race: Huidige race**: Race-specifieke ELO gefilterd op alleen de deelnemers van de huidige race.
- **Alle duels uitklappen**: Klap alle onderlinge duels van de huidige race tegelijk in of uit. U kunt ook op een individuele rij klikken.
- **Niet-gerangschikte race**: Als **Gebruiken voor de coureursranglijst** uit staat (standaard voor Practice), verschijnt er een melding. **Winst / Verlies** en **Winstkans** blijven als voorbeeld zichtbaar, terwijl **Racewijziging** op `0.0` blijft.

---

## Tabelkolommen

Klik op een kolomkop om oplopend of aflopend te sorteren:

| Kolom | Hoofdwaarde | Subtekst / Badges |
| :--- | :--- | :--- |
| **Pos.** | Globale ELO-positie (`#1`, `#2`, …) | **`▲N` / `▼N`** geeft aan hoeveel plaatsen iemand wint of verliest ten opzichte van vóór de race. |
| **Coureur** | Naam van coureur of team | **`TEAM`** voor teams; **`VOORL`** bij voorlopige score (`< 5` races); status **`In race`**, **`Racend (heats/totaal)`** of **`Gefinisht`**. |
| **ELO-score** | Live ELO-score (`1512.3`) | **`Vooraf → Live`** (`1521.8 → 1512.3`) tijdens een gerangschikte race. |
| **Racewijziging** | Live ELO-verschil (`+3.3`, `-9.5`) | **`Race #N`** toont de huidige algemene positie in de race. |
| **Winst / Verlies** | Maximale winst (1e) / maximaal verlies (laatste) (`+14.8 / -17.2`) | **`Verw. #N`** is de verwachte eindpositie op basis van ELO-winstkansen. |
| **Balans** | Eerdere gerangschikte races en zeges | **`Vorige: +/-X.X`** toont de ELO-wijziging uit de vorige voltooide race. |

---

## Onderlinge duels

Wanneer u een deelnemer in de race uitklapt, verschijnt er voor elke tegenstander een duelkaart:

- **Tegenstander & positie**: Naam, ELO-score vooraf en huidige racepositie (`#N`).
- **Winstkans**: Berekende winstkans op basis van de ELO-scores voorafgaand aan de race.
- **Wint / Verliest**: Exacte ELO-punten bij winst of verlies tegen deze specifieke tegenstander.
- **Impact & status**: Live ELO-bijdrage van dit duel (`In afwachting`, `Voor`, `Achter`, `Gelijk`, en `Gewonnen`, `Verloren`, `Gelijk` zodra beiden gefinisht zijn). De som van alle impacts is gelijk aan de **Racewijziging**.

---

## ELO-verloop in de tijd

Onder de ranglijst toont de grafiek **ELO-verloop in de tijd** de progressie voor het gekozen tabblad:

- **Assen**: De Y-as toont de **ELO-score** (met gestippelde startlijn) en de X-as de **racenaam** en **datum / tijd** van elke meetellende race (inclusief de live race).
- **Interactieve legenda**: Dezelfde bediening als bij de race- en heatresultaten:
  - **Aanwijzen**: Licht de lijn van één coureur op (of toont deze tijdelijk als hij verborgen is) en vervaagt de rest.
  - **Klikken**: Schakelt een coureur in of uit.
  - **Dubbelklikken**: Isoleert één coureur (nogmaals dubbelklikken toont weer iedereen).
- **Tooltip**: Beweeg over de grafiek om racenaam, tijdstip, score en delta per coureur te bekijken.

---

## Hoe ELO wordt berekend

Alle scores worden op de server berekend vanuit de racegeschiedenis (zie [Gebruiken voor de coureursranglijst](race-editor.md#general-settings)):

1. **Startwaarde & K-factor**: Nieuwe coureurs en teams starten op **`1500.0`**. Het basisgewicht is **`K = 32`**, verdeeld over alle `(N - 1)` tegenstanders ($k = \frac{32}{N - 1}$).
2. **Verwachte score**: $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Berekening**: $S_{A,B} \in \{1.0, 0.5, 0.0\}$ voor winst, gelijkspel of verlies; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Voorlopige factor (`VOORL`)**: Voor de eerste **5** gerangschikte races worden ELO-wijzigingen met **`2×`** vermenigvuldigd.
5. **Groepen, teams & Demo-scheiding**: Groepen worden per groep vergeleken; teams hebben een eigen teamscore; Demo- en echte races blijven gescheiden.
