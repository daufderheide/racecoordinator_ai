# Gestione Risorse

## Panoramica {: #overview }

La **Gestione Risorse** ti consente di caricare, organizzare e gestire tutti i file multimediali per le tue gare, inclusi file audio, immagini personalizzate, set di immagini e schemi di rotazione in Race Coordinator AI.

Le risorse sono elementi personalizzati utilizzati per rendere unica l'esperienza di gara:

- **File audio:** Annunci vocali personalizzati, segnali acustici di partenza, trombe di traguardo e commenti.
- **Set audio:** Raccolte raggruppate di suoni o frasi di sintesi vocale (TTS) mappate su soglie specifiche (secondi rimanenti, giri rimanenti o livello carburante).
- **Immagini:** Grafiche delle auto, avatar dei piloti, bandiere personalizzate, loghi degli sponsor e sfondi. RC AI include bandiere che sventolano e tre set aggiuntivi di luci di partenza (**Neon**, **Panel**, **Dial**). Si scelgono per ogni gara nell'editor gara, nella sezione delle immagini.
- **Set di immagini:** Sequenze di immagini collegate (come indicatori di carburante o semafori di partenza).
- **Set di rotazioni personalizzate:** Schemi di rotazione delle corsie definiti dall'utente per formati di gara specifici.

### Orientarsi {: #section-menu }

La colonna di sinistra contiene, dall'alto verso il basso:

- L'elenco **Libreria**: **Tutti**, **Immagini**, **Set di immagini**, **Suoni**, **Set audio** e **Set di rotazioni personalizzate**, ciascuno con il proprio conteggio. Fai clic su una voce per mostrare solo quel tipo. Come gli elenchi dei salvati negli editor, si chiude su una riga.
- Lo spazio occupato nel database attivo, per tipo di risorsa.
- L'area di caricamento e i pulsanti **Nuovo set di immagini**, **Nuovo set audio** e **Nuovo set di rotazioni personalizzate**.

Le risorse del tipo scelto sono mostrate sulla destra, sotto una fascia con il nome del tipo e il numero di risorse che contiene.

---

## Aggiunta di risorse {: #adding-assets }

La parte inferiore della colonna di sinistra fornisce quattro controlli per aggiungere risorse alla libreria, singolarmente o in blocco:

1. **Area di caricamento (Drop Zone):** Trascina uno o più file direttamente nell'area tratteggiata o fai clic per aprire la finestra di selezione dei file. Puoi caricare più file contemporaneamente.
   - Formati immagine supportati: `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Formati audio supportati: `.wav`, `.mp3`, `.ogg`.
2. **Nuovo set di immagini:** Apre l'Editor set di immagini per creare sequenze grafiche animate e indicatori di stato (come le barre del carburante).
3. **Nuovo set audio:** Apre l'Editor set audio per creare sequenze sonore attivate in base a timer, giri rimanenti o percentuali di carburante.
4. **Nuovo set di rotazioni personalizzate:** Apre l'Editor rotazioni per definire schemi personalizzati di scambio corsie.

---

## Libreria risorse & Azioni {: #asset-library }

La libreria sulla destra mostra le risorse visive e sonore memorizzate nel database.

Passando il cursore su qualsiasi elemento compaiono comandi rapidi:
- **Riproduzione audio:** Fai clic sul pulsante di riproduzione sulle schede audio per ascoltare immediatamente il suono senza aprire alcun editor.
- **Anteprima immagine:** Mostra l'immagine a piena risoluzione e i singoli fotogrammi dei set di immagini.
- **Rinomina diretta:** Fai clic sul nome per rinominare rapidamente la risorsa direttamente nella griglia.
- **Elimina risorsa:** Fai clic sull'icona del cestino per rimuovere file inutilizzati dal database.

Puoi anche selezionare più risorse facendo clic su di esse. Con elementi selezionati, la barra degli strumenti superiore offre azioni di modifica ed eliminazione in blocco.

---

## Filtri e opzioni di visualizzazione {: #filter-tabs }

La Gestione Risorse offre questi strumenti per trovare e organizzare le risorse:

- **Elenco Libreria (colonna di sinistra):** Filtra rapidamente la libreria in base al tipo di risorsa (la scelta viene automaticamente salvata e ripristinata alle visite successive). Ogni voce mostra quante risorse di quel tipo hai:
  - **Tutti:** Mostra ogni risorsa memorizzata nel database.
  - **Immagini:** Singoli file grafici statici (`.png`, `.jpg`, `.svg`, ecc.).
  - **Set di immagini:** Animazioni e indicatori composti da più immagini.
  - **Suoni:** Singoli file sonori (`.wav`, `.mp3`, `.ogg`).
  - **Set audio:** Raccolte sonore legate a soglie numeriche.
  - **Set di rotazioni personalizzate:** Schemi di rotazione delle corsie per le manche.
- **Layout di visualizzazione (in cima alla libreria):** Passa tra **Vista a elenco**, **Miniature piccole**, **Miniature medie** e **Miniature grandi**.
- **Filtra per nome (in cima alla libreria):** Campo di ricerca in tempo reale che restringe istantaneamente l'elenco durante la digitazione.

---

## Set audio e valori di attivazione

Un **Set audio** consente di programmare una serie di suoni o annunci vocali che si attivano al raggiungimento di determinate soglie:

*   **Tempo in secondi:** Utilizzato nei temi per conti alla rovescia, secondi rimanenti, avvio automatico e avanzamento automatico.
*   **Conteggio giri:** Utilizzato nei temi per annunciare i giri mancanti del battistrada.
*   **Percentuale carburante (%):** Utilizzato nel profilo dei piloti per avvisi di riserva e rifornimento completato.

### Modalità di attivazione: Rimanente vs Trascorso

Ciascuna voce può essere configurata in due modalità:
*   **Rimanente (Conto alla rovescia):** Si attiva quando la manche si avvicina alla conclusione o allo zero.
*   **Trascorso (Conto progressivo):** Si attiva man mano che la gara avanza dalla partenza.

---

## Utilizzo delle risorse nei temi e nei layout

Una volta caricate o create, le tue risorse sono subito disponibili nell'intera applicazione:

- Seleziona suoni nell'[Editor di gara](race-editor.it.md#media-audio) per i tempi sul giro e gli annunci di fine gara.
- Assegna immagini nell'[Editor piloti](driver-editor.it.md) per foto e avatar.
- Configura widget visivi nell'[Editor layout](layout-editor.it.md).
- Collega set di rotazioni personalizzate nell'[Editor gare](race-editor.it.md).
