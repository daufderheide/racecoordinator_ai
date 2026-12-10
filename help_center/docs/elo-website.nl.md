# Ranglijstwebsite

De **ranglijstwebsite** toont de ELO-ranglijsten van elke club die ze deelt, met grafieken, records en race-uitslagen: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Elke club krijgt een eigen pagina, en **All drivers** zet de coureurs van alle clubs samen in één lijst.

## Je club op de website zetten {: #join }

Je club verschijnt op de website zodra hij zijn ranglijsten deelt met **Club Sync**:

1. Open de **ELO-verkenner** en klik op het sync-icoon in de werkbalk.
2. Zet **Club ELO-synchronisatie inschakelen** en **Cloud Hub inschakelen** aan.
3. Vul je **Clubnaam** in en, als je wilt, een **Locatie**. Laat **Cloud Hub-URL** en **Toegangssleutel** leeg.
4. Klik op **Sync-instellingen opslaan**. De app registreert je club bij de officiële hub en toont de **Toegangssleutel** van je club. Klik op **Website openen** om de pagina van je club te zien.

Om nog een pc van dezelfde club toe te voegen, vul je daar die **Toegangssleutel** in (met **Cloud Hub-URL** leeg). Daarna stuurt elke pc zijn races na elke race, bij het opstarten en met **Nu synchroniseren**. De website werkt een paar minuten later bij.

Zie [Club ELO-sync](elo-explorer.md#community-rankings) voor alle instellingen, ook het USB-bestand voor een pc zonder internet.

## Wat er op de website staat {: #whats-on-it }

- **Clubs**: een kaart per club met het aantal coureurs en races, en de snelste ronde.
- **De pagina van een club**: de ranglijst met de rating, vorm en trend van elke coureur, grafieken van hoe de ratings veranderden, de grootste stijgers en dalers, racedagen, baanrecords per baan, de meest gereden auto's, de constantste coureurs, ronden, rondes aan kop en reactietijden, en de nieuwste race-uitslagen.
- **De pagina van een coureur**: zijn rating door de tijd, zijn races, snelste ronden en de auto's waarmee hij reed.
- **De pagina van een race**: de uitslag, en een rondegrafiek als de club rondetijden deelt. De rondegrafiek laat de staande start en ronden met een crash weg, zodat hij het echte tempo toont.
- **All drivers**: de coureurs van alle clubs in één lijst.

De ratings zijn **precies de ratings die de ELO-verkenner** op je pc toont: de website rekent ze nooit opnieuw uit.

## Wat je club deelt {: #what-is-shared }

- **Coureurs op bijnaam**, met hun rating, races, overwinningen, podiumplaatsen en ratinggeschiedenis. Alleen echte races tellen; demoraces worden nooit verstuurd.
- **Racegegevens** van elke race: hoe hij verreden is, de baan en zijn banen, de ronden van elke coureur, snelste en gemiddelde ronde, constantheid, rondes aan kop, punten, valse starts en reactietijd, en de auto waarmee gereden is (naam, merk, klasse, schaal en motor; geen foto's of notities).
- **Rondetijden** alleen als je **Ook elke rondetijd delen op de website van de club** aanvinkt in Club Sync. Standaard staat het uit.

## Dezelfde coureur op meer dan één pc {: #same-driver }

Elke pc geeft zijn eigen coureurs een eigen **Club Sync-ID**, dus dezelfde persoon op twee pc's begint als twee coureurs. Club Sync voegt ze nooit op naam samen. Als de namen overeenkomen, vraagt Club Sync 'Dezelfde persoon?'; je kunt ze ook zelf koppelen door de ID van de andere pc in de [Coureureditor](driver-editor.md#club-sync-id) te plakken. Zodra ze gekoppeld zijn, toont de website ze als één coureur.

## Een club van de website halen {: #remove }

De officiële hub wordt beheerd door het Race Coordinator AI-team. Om je club van de website te halen, zet je **Cloud Hub inschakelen** uit en vraag je het op de [GitHub-pagina van Race Coordinator AI](https://github.com/daufderheide/racecoordinator_ai/issues).

## Je eigen hub {: #own-hub }

Een club of groep clubs kan ook een eigen hub draaien, gratis, met een **GitHub**-repository en een **Cloudflare Worker**. Eén persoon zet hem één keer op; de baan-pc's hebben alleen het adres van de hub en een sleutel nodig.

1. **Data-repository**: maak een GitHub-repository en kopieer de inhoud van de map `cloud/elo-sync-hub/github-repo-template/` erin. Maak hem **openbaar** en zet **Settings → Pages → Source** op **GitHub Actions** als je je eigen ranglijstwebsite wilt.
2. **Toegangstoken**: maak een fine-grained GitHub-token met **Contents: Read and write** op alleen die repository.
3. **Worker**: maak in het Cloudflare-dashboard een Worker, plak `cloud/elo-sync-hub/worker/index.js` erin en deploy hem. Voeg de variabelen `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (geheim) en `CLUB_KEYS_JSON` (geheim: de clubs en hun toegangssleutels) toe.
4. **Baan-pc's**: vul in Club Sync het adres van de Worker in als **Cloud Hub-URL** en de sleutel van je club uit `CLUB_KEYS_JSON` als **Toegangssleutel**.

Alle stappen staan in de [README van de hub op GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
