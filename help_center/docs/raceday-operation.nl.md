# Racedag-Bediening

## Starten en Pauzeren

Tijdens de racedag doorloopt het systeem geautomatiseerde fasen die worden beheerd door de wedstrijdleider via sneltoetsen, de werkbalk of externe baanknoppen:

### Heats Starten
- **Opstelling & Aftellen**: Zodra een heat wordt gestart, activeert Race Coordinator 2 een automatisch aftelproces (instelbaar via automatische start in de race-editor). Geluidstonen en startlichten bereiden de coureurs voor.
- **Groene Vlag**: Zodra de teller op nul staat, schakelt de baanstroom in en gaat de heat naar de status `Racing`.
- **Reactietijd**: Indien "Start achter sensor" actief is, meet de eerste sensordoorkomst de reactietijd bij de start in plaats van een volledige ronde.

### Pauzeren & Gele Vlaggen
- **Een Pauze Activeren**: Door op de spatiebalk te drukken, op het **Pauze**-pictogram te klikken of een externe noodknop in te drukken, wordt direct de gele vlag getoond (`Paused`).
- **Onmiddellijke Stroomonderbreking**: De relais openen ogenblikkelijk om alle auto's stil te zetten.
- **Vastleggen van Deeltijden**: In exact dezelfde milliseconde registreert de hardware de reeds verstreken deeltijd van elke actieve auto en slaat deze op in de openstaande tijd. Bij races geconfigureerd met **Automatische segmenten** berekent en toont het systeem tijdelijke pauzesegmenten, zodat de live ranglijst de werkelijke stilstandposities op de baan tijdens de gele vlag nauwkeurig weergeeft.
- **Uitrollen over de Finishlijn (Drift-rondes)**: Naderde een auto de finishlijn bij het wegvallen van de stroom, dan kan zijn vaart hem over de sensor dragen.
    - Wordt de sensor binnen het ingestelde **Drifttijd**-venster geactiveerd, dan wordt de doorkomst toegekend als **Drift-ronde** (`isDrift: true`). Er verschijnt een **`DRIFT`**-badge in de baanbalk, er klinkt een urgente spraakmelding en de ronde wordt toegekend.
    - Gebeurt dit na het verstrijken van de tijd, dan wordt de doorkomst genegeerd om te voorkomen dat baancommissarissen per ongeluk rondes toekennen.
    - Zie voor meer details [Race-editor: Driftmechanica & Timing van Uitrollen](race-editor.nl.md#drifting-and-drift-timing).

### De Race Hervatten
- **Herstart onder Groen**: Na het opheffen van de pauze start het aftellen opnieuw. Bij groen gaat de stroom weer aan, worden tijdelijke pauzesegmenten verwijderd en starten de hardware-timers op nul.
- **Ronde Voltooien (Rondes met Drift Erin)**: Wanneer een gestopte auto weer doorrijdt en onder stroom finisht, combineert zijn rondetijd het deel vóór de pauze met het deel na de herstart. Dit is een **Ronde met Drift Erin**. Als "Rondes met drift uitsluiten van records" is aangevinkt, telt de ronde mee voor de heat, maar kan deze geen records vestigen.

## Heat-beheer & finish-mechanica {: #finishing-heats }

Wanneer een heat het geplande einde bereikt (timer op nul of vereiste ronden gereden door de leider), reageren het racedag-scherm en de baanhardware volgens de ingestelde modus voor **Finish toestaan**:

- **Directe stroomuitschakeling (`None` of `NoneAutoSegments`)**: De baanstroom valt direct uit. In de modus `NoneAutoSegments` berekent de server direct het deeltegoed ($\text{deeltijd} / \text{mediaanrondetijd}$, max. 0,99) voor alle achteropkomende auto's en werkt de stand bij.
- **Finish-rondes (`Allow` of `SingleLap`)**: De stroom blijft aan voor de banen in de race. Coureurs rijden hun doelafstand of huidige ronde uit. Bij doorkomst schakelt de baan uit en toont de vlag **Coureur gefinisht** (Rood).
- **Finishronde met automatische segmenten (`SingleLapAutoSegments`)**: De stroom blijft aan terwijl de server de deeltijden bevriest. Coureurs voltooien een uitloopronde. Bij doorkomst wordt het segmenttegoed toegekend, schakelt de baan uit en rolt de auto veilig uit. Als iedereen over de streep is, valt de hoofdstroom uit.
- **Finish Toestaan DNF-aftelling (`allow_finish_dnf_time`)**: Indien groter dan `0`, toont de racetimer de DNF-aftelling met **Finish Toestaan** onder de timer tijdens de finishfase. Als de DNF-timer afloopt voordat een uitgevallen auto finisht, eindigt de heat alsnog, ontvangen DNF-coureurs geen automatische segmenten en wordt hun totale tijd verhoogd met de tijd sinds hun laatste ronde.

Voor volledige wiskundige formules en configuratiedetails, zie [Race-editor: Finish-opties en automatische segmentberekeningen](race-editor.nl.md#allow-finish-options).

## Ronde- en Tijdaanpassingen

Wedstrijdleiders kunnen handmatig het aantal ronden en de heattijden van coureurs aanpassen rechtstreeks vanaf het racedag-scherm om baanincidenten, gemiste sensordoorkomsten of straffen op te lossen:

### Het Aanpassingsvenster Openen
- **Cel Klikken**: Klik met de linkermuisknop op een cel of kaart van **Rondenaantal** (`lapCount`, `physicalLapCount`) of **Totale Tijd** (`totalTime`, `overallTotalTime`) voor die baan.
- **Menu Racebesturing**: Open het menu **Racebesturing** en kies **Rondesecties/tijd aanpassen** om coureurs over huidige, voorgaande of nog niet gestarte heats in batch te bewerken.
- **Resultatenschermen**: Tevens toegankelijk via de schermen **Heatresultaten** en **Raceresultaten** om verreden heats achteraf aan te passen.

### Snelle Sneltoetsen (Ronden)
Bij het klikken op een interactieve rondecel:
- **`Shift + Linksklikken`**: Voegt direct +0,25 ronden (+1/4 ronde) toe zonder het dialoogvenster te openen.
- **`Alt + Linksklikken`**: Trekt direct -0,25 ronden (-1/4 ronde) af zonder het dialoogvenster te openen.

### Bedieningselementen in het Dialoogvenster
1. **Baansecties**: Voer baansecties in (bijv. op basis van 100 secties per ronde) om het aantal ronden aan te passen. Een live voorvertoning toont de fractie van ronden (bijv. 25 secties = 0,25 ronden).
2. **Tijdaanpassing**: Voer positieve seconden (straftijd, bijv. `+5.000`) of negatieve seconden (tijdcompensatie, bijv. `-2.500`) in met millisecondeprecisie (`0.001s`).
3. **Live Totale Tijd Voorvertoning**: Het venster berekent en toont de aangepaste totale heattijd van de coureur in realtime voordat de wijzigingen worden toegepast.

### Effect op Standen en Statistieken
- **Aangepaste Ronden**: Verandert direct de positie in **Meeste Ronden**-klassementen en werkt de rondeverschillen (`gapLeader`, `gapPosition`) bij. Fysieke sensorronden, de snelste ronde, de mediaan-rondetijd en de fysieke gemiddelde pace blijven onveranderd.
- **Aangepaste Totale Tijd**: Verandert de positie in **Snelste Totale Tijd**-klassementen, fungeert als primaire tiebreaker bij een gelijk aantal ronden, en werkt de **Gemiddelde Rondetijd** ($\text{Aangepaste Totale Tijd} / \text{Fysieke Ronden}$) en tijdsverschillen bij.
- **Beschermde Statistieken**: De **Snelste Ronde** en de **Mediaan-Rondetijd** blijven strikt behouden op basis van echte sensordoorkomsten en worden nooit gewijzigd door tijdaanpassingen.

---

## Crash and Learn-Operaties {: #crash-and-learn-operations }

Wanneer een race wordt verreden met **Crash and Learn (CNL)** ingeschakeld, registreert Race Coordinator 2 baanafgangen (crashes) in realtime, handhaaft crashlimieten, kent straffen toe en regelt diskwalificaties.

### Crashdetectie & Baanoproepknoppen
- **Automatische Crashdetectie**: Indien geconfigureerd en de rondetijd de drempelwaarde voor **Automatische Crashtijd** overschrijdt, detecteert het systeem een baanafgang en telt een crash voor die coureur.
- **Automatische Gele Vlaggen**: Indien **Heat pauzeren bij crash** is ingeschakeld, activeert een automatische crash onmiddellijk een baangele vlag en schakelt de baanvoeding uit.
- **Meerdere Crashes per Ronde**: Indien **Meerdere crashes per ronde toestaan** is ingeschakeld, verzamelt een gestrande auto telkens een extra crash wanneer de crashtijd opnieuw verstrijkt zonder de finishlijn te passeren.
- **Baanoproepknoppen per Baanvak**: Op banen met knoppen per spoor pauzeert het indrukken van een knop de heat en rekent een crash aan dat spoor toe. Het indrukken van andere knoppen tijdens de pauze kent geen extra crashes toe.

### Diskwalificatiemechaniek (DQ)
Overschrijdt een coureur de ingestelde limiet voor **Maximaal Aantal Crashes** (bijv. 4 crashes bij een limiet van 3):
- **Zwarte Vlag**: De status van het spoor schakelt onmiddellijk over naar de zwarte vlag (`flag.disqualified`).
- **Uitschakeling van Spoorvoeding**: Indien relais per spoor aanwezig zijn, wordt de stroom van dat spoor onmiddellijk uitgeschakeld.
- **Ronden Tellen Gestopt**: Sensordoorkomsten en ronden worden voor gediskwalificeerde rijders voor de rest van de heat genegeerd.
- **Nul automatische segmenten**: In races met automatische segmenten (`NoneAutoSegments` of `SingleLapAutoSegments`) ontvangt een gediskwalificeerde rijder $0$ automatische segmenten. Omdat een crash of automatische baandetectie de rijder op de baan stopt, zou het toekennen van automatische segmenten een gediskwalificeerde rijder kunstmatig belonen met maximaal $0,99$ ronden.
- **Positie in het Klassement**: Een gediskwalificeerde coureur kan in de heatstand nooit boven een niet-gediskwalificeerde coureur eindigen. Meerdere gediskwalificeerde rijders worden gerangschikt op basis van hun score aangepast met het **Scorepercentage na Diskwalificatie**.

### Crashes & Straffen Controleren en Aanpassen
Wedstrijdleiders behouden volledige handmatige controle:
- **Crash-Teller Widgets**: Spoor-kolommen tonen het actuele aantal crashes van de heat.
- **Handmatige Crash-Aanpassingen**: Via de knoppen of het dialoogvenster **Baansecties / Tijd Aanpassen** kunnen crashes worden toegevoegd of afgetrokken.
- **Diskwalificatie Terugdraaien**: Zakt het aantal crashes door aftrek weer tot of onder de limiet, dan wordt de diskwalificatie onmiddellijk opgeheven: de vlag wordt groen, de stroom wordt hersteld en straffen worden herberekend.
- **Zichtbaarheid van Straffen**: Straf-ronden en straftijd worden weergegeven in het aanpassingsvenster naast de invoervelden.
