# Editor di Layout

L'**Editor di Layout** offre un'interfaccia canvas dedicata a schermo intero per personalizzare, organizzare e progettare layout visivi per Race Coordinator 2. Condivide la stessa barra degli strumenti unificata, selezione degli oggetti, protezione in sola lettura e ciclo di vita della modalità di modifica utilizzati negli editor Piloti, Tracciati e Gare.

---

## Panoramica e Navigazione

L'Editor di Layout è accessibile da diverse posizioni all'interno dell'applicazione:

- **Barra degli strumenti Configurazione Giorno di Gara**: Selezionare **Personalizzazione > Editor dei layout** (`/layout-editor` o `/layout-manager`).
- **Menu Personalizzazione Giorno di Gara**: Selezionare **Personalizzazione > Editor dei layout** (`/layout-editor`). La navigazione durante una gara attiva mantiene la connessione e lo stato della gara.
- **Editor UI**: Fare clic su **Apri Editor di Layout** dalla sezione Layout UI nell'Editor UI (`/ui-editor`).

### Ciclo di Vita Modalità Sola Lettura e Modifica

- **Modalità Sola Lettura (Predefinita)**: Le proprietà del layout, i widget del canvas, le dimensioni e i campi dell'ispettore sono protetti da modifiche accidentali.
- **Modalità Modifica**: Facendo clic sull'icona a forma di matita (**Modifica**) nella barra degli strumenti si sbloccano il canvas di layout, i controlli di zoom, il riposizionamento/ridimensionamento dei widget e la modifica nell'ispettore.
- **Salvataggio Automatico e Convalida**: Quando si esce dalla modalità di modifica, le modifiche vengono convalidate (ad es. garantendo un nome layout univoco e non vuoto) e salvate. Le configurazioni non valide generano un avviso e mantengono l'editor in modalità di modifica.
- **Annulla Modifiche**: Uscire o navigare verso un'altra schermata con modifiche non salvate mostra il consueto modale di conferma per l'annullamento, proteggendo dalla perdita di dati.
- **Annulla / Ripeti**: Pienamente integrato con le scorciatoie da tastiera standard (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> e <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Per personalizzare la schermata dei risultati della manche, crea un layout dal modello **Risultati manche**. Sposta o ridimensiona il selettore e la classifica. In **Contenuto** puoi scegliere le colonne e i colori delle corsie. Salva il layout e scegli **Layout dei risultati** nella schermata dei risultati. La scelta viene salvata nel browser e vale anche per le gare aperte dalla cronologia.

Per la classifica generale, usa il modello **Risultati gara**. Sposta o ridimensiona il widget e scegli le colonne in **Contenuto**. Salva il layout e selezionalo in **Layout dei risultati**, per una gara in corso o aperta dalla cronologia.

Usa il modello **Risultati del pilota** per disporre le statistiche, la posizione e le partecipazioni alle manche. Puoi aggiungere la valutazione delle previsioni, visibile quando i dati sono disponibili. Salva il layout, apri i risultati di un pilota e selezionalo in **Layout dei risultati**. La scelta è indipendente e si applica anche alle gare aperte dalla cronologia.

---

## Azioni della Barra degli Strumenti

La barra degli strumenti superiore fornisce azioni di gestione standardizzate:

- **Selettore Layout**: Menu a discesa per selezionare qualsiasi layout di sistema o personalizzato, ordinato naturalmente con i nomi predefiniti localizzati (*UI Predefinita Giorno di Gara*, *UI Predefinita Prove*, *UI Predefinita Postazione Pilota*).
- **Modifica / Fine Modifica**: Alterna tra la modalità sola lettura e la modalità di modifica.
- **Libreria Widget (<span class="material-icons">widgets</span>)**: Attiva/disattiva la visibilità della casella degli strumenti mobile.
- **Configurazione Widget (<span class="material-icons">tune</span>)**: Attiva/disattiva la visibilità del pannello laterale Configurazione Widget.
- **Anteprima Conto alla Rovescia (<span class="material-icons">visibility</span>)**: Visualizza in anteprima la sequenza delle luci del conto alla rovescia sul canvas senza avviare una gara reale.
- **Aggiungi Layout (<span class="material-icons">add</span>)**: Apre una finestra di dialogo per la selezione del modello che consente di creare un nuovo layout partendo da qualsiasi layout predefinito di Race Coordinator 2 (*Giorno di Gara (RC2)*, *Allenamento (RC2)*, *Carburante (RC2)*, *Postazione Pilota (RC2)*) o da un layout completamente vuoto.
- **Copia Layout (<span class="material-icons">content_copy</span>)**: Duplica il layout attualmente selezionato con un nome univoco (ad es. *Nome Layout (Copia)*).
- **Elimina Layout (<span class="material-icons">delete</span>)**: Elimina il layout personalizzato corrente previa conferma. I layout di sistema predefiniti sono protetti e non possono essere eliminati.
- **Guida Interattiva (<span class="material-icons">help_outline</span>)**: Avvia un tour guidato interattivo che evidenzia il selettore layout, le azioni di testata, il canvas, la libreria dei widget e l'ispettore dei widget.

---

## Controlli Canvas e Risoluzione {: #layout-controls }

Posizionati nella barra dei controlli sotto la barra degli strumenti:

### Preimpostazioni Formato e Risoluzione
Selezionare un formato preimpostato (**16:9**, **16:10**, **4:3**, **21:9**, **Personalizzato** o **Altezza Dinamica (1920px scorrevole)**) per configurare automaticamente le dimensioni base del canvas (ad es. 1920×1080, 1920×1200, 1440×1080). Scegliendo **Altezza Dinamica**, la larghezza base resta 1920 px, il ridimensionamento passa ad **Adatta Larghezza** e l'altezza della pagina si adatta automaticamente a tutti i widget e ai contenuti espandibili.

### Modalità di Ridimensionamento
- **Adattamento Automatico (Scala Uniforme)**: Preserva le proporzioni dei widget adattandoli allo schermo di destinazione.
- **Allunga per Adattare**: Allunga i widget indipendentemente in larghezza e altezza.
- **Fisso / Mappatura Pixel 1:1**: Mantiene le dimensioni esatte delle coordinate senza ridimensionamento.
- **Adatta Larghezza (Canvas Scorrevole)**: Scala la larghezza proporzionalmente alla finestra consentendo lo scorrimento verticale per pagine ricche di grafici e risultati.

### Controles Zoom
- Regolare lo zoom in modo continuo dal **25%** al **400%** utilizzando i pulsanti **-** e **+** o digitando direttamente una percentuale.
- Fare clic su **Reimposta Zoom** per ripristinare il 100%.
- Le impostazioni di zoom vengono memorizzate nel browser per ogni layout.

### Libreria dei widget e controlli di configurazione {: #widget-panels }

Nel widget **Elenco manche**, apri **Contenuto** e scegli **Tabella** in **Layout** per mostrare una riga per manche. Puoi visualizzare stato, gruppi e assegnazioni di corsia. Le assegnazioni usano i nomi attuali di piloti e squadre. Puoi disattivare i colori delle corsie separatamente. Scegli **Schede** per visualizzare le schede e i riepiloghi delle manche. Attiva **Dettagli manche espandibili** e seleziona un numero di manche per vedere le assegnazioni, il cronometraggio in diretta o i risultati.

Per creare un pannello dei record, aggiungi etichette e scegli un detentore o un valore in **Origine del contenuto**. Puoi usare il miglior giro assoluto, il miglior punteggio assoluto, il giro più veloce della gara in corso e quello della manche in corso. I numeri possono avere da zero a tre decimali. Quando mancano i dati, scegli trattini, uno spazio vuoto o un testo personalizzato. Usa le etichette di testo per i titoli e posiziona ogni widget nell’area di lavoro.

Per collocare il tempo di gara separatamente, scegli **Cronometro di gara** in **Origine del contenuto**. L’etichetta segue il cronometro integrato, inclusi i conti alla rovescia automatici. L’editor mostra un tempo di esempio per aiutarti a posizionarla. Aggiungi un’etichetta di testo separata per il titolo.

Posizionati sulla barra degli strumenti principale a sinistra dell'icona di anteprima conto alla rovescia:
- **Libreria dei widget (<span class="material-icons">widgets</span>)**: Attiva/disattiva la visibilità della casella degli strumenti mobile. Un clic ripristina la casella se è ridotta a icona o posizionata fuori dallo schermo visibile.
- **Configurazione Widget (<span class="material-icons">tune</span>)**: Attiva/disattiva la visibilità del pannello laterale Configurazione Widget. Quando è nascosto, il canvas può estendersi sull'intera larghezza della pagina se le proporzioni del layout lo consentono (proprio come in modalità di sola lettura).
- **Pannello scuro / giallo (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)**: Situato nell'intestazione della casella mobile per passare la Libreria dei widget dal tema giallo classico alla modalità scura (salvata nel browser).
- **Ripristina posizione (<span class="material-icons">restart_alt</span>)**: Situato nell'intestazione della casella mobile per riportarla istantaneamente all'origine `(0, 0)` in alto a sinistra.
- **Riduci (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)**: Comprime la casella degli strumenti in una barra del titolo compatta per liberare spazio sul canvas.

---

## Canvas dei Widget e Ispettore {: #canvas-and-widgets }

Il canvas funge da anteprima dal vivo autentica del layout, esattamente come piloti e spettatori lo vedranno durante un evento di gara. In **Modalità Modifica**, è possibile aggiungere, rimuovere, riposizionare, ridimensionare e configurare i widget che compongono il layout.

### Interazioni sul Canvas
- **Posizionamento e Selezione**: Fare clic su qualsiasi widget direttamente nel canvas o selezionarlo dal menu a discesa **Seleziona Widget** nella barra degli strumenti dei controlli superiori.
- **Riposizionamento e Dimensionamento**: Trascinare liberamente i widget entro i limiti del canvas. Utilizzare il pannello laterale Configurazione Widget per inserire coordinate numeriche precise di **X**, **Y**, **Larghezza** e **Altezza**.
- **Spostamento da Tastiera**:
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Sposta il widget selezionato di 1px.
  - <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd>: Sposta il widget selezionato di 10px.
  - <kbd>Canc</kbd> o <kbd>Backspace</kbd>: Rimuove il widget selezionato.
- **Replica Corsie**: Replica una scheda di colonna corsia selezionata su tutte le corsie attive, posizioni della manche, classifiche generali o teste di serie dei piloti.
- **Rilevamento e Riparazione Colonne Sovrapposte**: L'editor rileva automaticamente colonne duplicate o sovrapposte nelle griglie di corsia. Un banner di avviso fornisce una **Correzione Rapida** in un clic o l'opzione **Esamina Problemi** in una finestra di dialogo interattiva.

### Widget Disponibili e Opzioni di Configurazione

Race Coordinator 2 include una collezione completa di widget integrati:

1. **Tabellone / Griglia (Leaderboard)**:
   - **Scopo**: Mostra una classifica tabellare in tempo reale di piloti, posizioni, giri, metriche telemetriche e distacchi.
   - **Opzioni di Configurazione**: Origine dati (**Dati Manche** vs. **Dati Gara Generale**), **Espandi per adattarsi al numero di corsie** (per le griglie Dati Manche, adatta automaticamente la griglia durante la gara al numero di corsie della pista così un unico layout funziona per 2, 4, 6 o più corsie), ordine e visibilità delle colonne personalizzati, altezza delle righe, regole di ordinamento, impaginazione automatica e tipografia.
2. **Colonna Corsia (Schede Modulari)**:
   - **Scopo**: Visualizza i dati telemetrici per una singola corsia, posizione di arrivo, classifica generale o (se usata come scheda autonoma per **Chiamate di Pista Manche** o **Chiamate Pista Generali**) il totale di pause e chiamate di pista di manche o gara.
   - **Opzioni di Configurazione**: Associazione bersaglio (**Corsia 1–8**, **Posizione Manche**, **Classifica Generale** o **Testa di Serie Pilota**; omessa quando **Ambito** è **Totale** nei widget autonomi delle chiamate di pista), fino a 8 **Slot Interni** perimetrali (per avatar, metriche secondarie o badge), barra del titolo, colori testo/sfondo, bordi, allineamento del testo e ridimensionamento caratteri.
3. **Timer e Tempo Totale**:
   - **Scopo**: Mostra il tempo rimanente della manche, il tempo trascorso o la durata complessiva dell'evento.
   - **Opzioni di Configurazione**: Preimpostazioni di visualizzazione (**Dinamico**, **Minuti e Secondi**, **Orologio Completo**, **Secondi Totali**), soglie di precisione al decimo/centesimo di secondo, anteprima del formato, impostazioni del **Testo di stato** (interruttore generale **Mostra testo di stato**, formato **Maiuscolo** e controlli individuali per **Mostra**, testo personalizzato, posizione **Sopra** / **Sotto**, **Bagliore esterno** [colore, dimensione, intensità] e **Impulso** [ciclo, opacità min., scala] per **Avvio automatico**, **Avanzamento automatico**, **Riscaldamento**, **Raffreddamento** e **Consenti arrivo**) e controlli individuali di tipografia e dimensione carattere nella cartella **Testo**.
4. **Widget Conto alla Rovescia (Luci di Partenza)**:
   - **Scopo**: Sequenza visiva delle luci di partenza con audio sincronizzato.
   - **Opzioni di Configurazione**: Numero di luci (da 1 a 10), orientamento orizzontale o verticale, animazione di dissolvenza, sfocatura di sfondo ed effetti di bagliore.
5. **Pulsanti Azione**:
   - **Scopo**: Pulsanti interattivi touch e clic per il controllo della gara.
   - **Opzioni di Configurazione**: Azioni di attivazione (**Avvia/Pausa**, **Bandiera Gialla / Chiamata Pista**, **Chiamata Audio**, **Ripristina**, **Cambio Layout**), testo personalizzato del pulsante, icone vettoriali Material Icons e stili di colore.
6. **Widget Record**:
   - **Scopo**: Mostra i record della pista e della sessione (giro più veloce di sempre, giro più veloce su corsia, record giri totali) e i risultati dei piloti.
   - **Opzioni di Configurazione**: Tipi di metriche dei record, formattazione del titolo, tipografia e stile dello sfondo.
7. **Widget Immagine**:
   - **Scopo**: Mostra tracciati del circuito, banner degli sponsor, loghi del club e risorse grafiche.
   - **Opzioni di Configurazione**: URL o percorso immagine dal gestore risorse, modalità di adattamento (**Adatta**, **Riempi**, **Allunga**), opacità e raggio del bordo.
8. **Widget Testo Informativo (Info Manche, Nome Gara, Evento, Stagione, Pista)**:
   - **Scopo**: Mostra metadati dinamici di gara (Nome Gara, Manche Attuale, Nome Pista, Evento e Stagione).
   - **Opzioni di Configurazione**: **Info Manche** e **Nome Gara** consentono di attivare/disattivare (**Mostra etichetta**) e personalizzare (**Testo dell'etichetta**) l'etichetta in **Contenuto**, oltre a carattere, dimensione, stile, allineamento e colori.
9. **Widget Barra dei Menu**:
   - **Scopo**: Barra dei menu superiore del giorno di gara: **Home** (ritorno alla preparazione, salvataggio, esportazione, cronologia), **Controllo gara** (comandi della manche, alimentazione pista, correzioni), **Visualizza** (finestre secondarie), **Personalizzazione** (editor), **Impostazioni** (lingua) e **Aiuto**. Un badge a destra mostra chi ha effettuato l'accesso (Spettatore, Direttore Gara o Admin); fai clic per accedere o uscire.
   - **Opzioni di Configurazione**: Mostra o nascondi **Home**, **Controllo gara**, **Visualizza**, **Personalizzazione** e **Impostazioni** sotto **Contenuto** (tutti attivi per impostazione predefinita; **Aiuto** è sempre visibile e non può essere rimosso), oltre a tipografia del testo del menu, colori, sfondo, bordo (incluso **Bagliore del bordo**) e opzioni di layout.
10. **Prossime Manche (Prossima Manche e On Deck)**:
    - **Scopo**: Informa i piloti sulla formazione della prossima manche e sulle rotazioni delle corsie.
    - **Opzioni di Configurazione**: **Prossima Manche** consente di attivare/disattivare (**Mostra titolo**) e personalizzare (**Testo del titolo**) l'intestazione in **Contenuto**, oltre a bagliore del titolo, ombreggiatura righe, contrasto righe alternate e tipografia. Sia **Prossima Manche** che **On Deck** supportano una **Spaziatura righe** configurabile in **Layout** (**Auto**, **Compatto** o **Personalizzato** con **Distanza righe** e **Spaziatura riga** in pixel).
11. **Widget Personalizzati**:
    - **Scopo**: Carica dinamicamente componenti web esterni e indicatori telemetrici dalla cartella dei widget personalizzati.
    - **Opzioni di Configurazione**: Campi di proprietà personalizzati (colori, soglie, selettori, etichette di testo) definiti nel manifest del widget.
12. **Widget Indicatore di Drift**:
    - **Scopo**: Mostra un indicatore quando un pilota registra un giro di drift durante la manche. Quando è presente nel layout (come widget autonomo, colonna di tabella o slot di riquadro/inset), sostituisce automaticamente il badge "DRIFT" predefinito visualizzato sotto il tempo sul giro.
    - **Opzioni di Configurazione**: Modalità di visualizzazione (**Testo statico** con testo personalizzabile, tipografia e colore del testo, o **Immagine risorsa** selezionata dalla libreria immagini), associazione corsia, colore di sfondo (con ereditarietà opzionale del colore corsia), bordi e posizionamento nei riquadri (insets).
13. **Widget Indicatore Giro Minimo**:
    - **Scopo**: Mostra un indicatore quando un pilota attiva un evento di tempo minimo sul giro durante la manche, rimanendo visibile fino al completamento del giro valido successivo. Supporta widget autonomi, colonne di tabella e riquadri (insets).
    - **Opzioni di Configurazione**: Modalità di visualizzazione (**Testo statico** con testo personalizzabile, tipografia e colore del testo, o **Immagine risorsa** selezionata dalla libreria immagini), associazione corsia, colore di sfondo (con ereditarietà opzionale del colore corsia), bordi e posizionamento nei riquadri (insets).
14. **Widget Indicatore Falsa Partenza**:
    - **Scopo**: Mostra un indicatore quando un pilota effettua una falsa partenza, rimanendo visibile fino al completamento del giro valido successivo o all'inizio di una nuova manche. Supporta widget autonomi, colonne di tabella e riquadri (insets).
    - **Opzioni di Configurazione**: Modalità di visualizzazione (**Testo statico** con testo personalizzabile, tipografia e colore del testo, o **Immagine risorsa** selezionata dalla libreria immagini), associazione corsia, colore di sfondo (con ereditarietà opzionale del colore corsia), bordi e posizionamento nei riquadri (insets).
15. **Widget Orologio (Clock)**:
    - **Scopo**: Mostra l'ora locale del PC (o qualsiasi fuso orario IANA) in modalità digitale, analogica o combinata.
    - **Opzioni di Configurazione**: Stile (**Digitale**, **Analogico** o **Entrambi** impilato, affiancato o nel quadrante), formato 12/24 ore o automatico, secondi, zero iniziale, AM/PM, separatore lampeggiante o personalizzato, cifre a larghezza fissa, bagliore digitale, data opzionale (sopra, sotto o in linea con formati predefiniti o modello personalizzato), etichetta fuso orario, stili di quadrante (*Classico*, *Moderno*, *Ferroviario svizzero*, *Cronografo motorsport*, *Retro vintage*), forma del quadrante, numeri, tacche, stili delle lancette, movimento a scatto o continuo, e tipografia e colori indipendenti per ogni elemento.

16. **Grafici, Analisi e Widget Elementari di Finestra**:
    - **Grafico a Linee (`race-line-graph`)**, **Grafico a Barre Giri (`lap-bar-chart`)**, **Storico ELO (`elo-history-graph`)**, **Record della Pista (`track-records`)**, **Dettagli Corsia Manche (`heat-expanders`)**, **Risultati Pilota (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Selettore Manche (`heat-selector`)**, **Barra Filtri ELO (`elo-filter-bar`)**, **Banner di Stato (`status-banner`)**, **Dettaglio Gare Stagione (`season-race-breakdown`)**, **Sfide ELO (`elo-matchups`)**, **Tabella ELO (`elo-table`)** e **Tabella Previsioni (`prediction-table`)** (inclusi i record globali e per corsia).
    - Le griglie supportano **Nome Auto (`car.name`)**, **Origine Manche**, **Azione al Clic** (*Apri Risultati Pilota*) ed **Espandi con il contenuto (spingi pagina)** per griglie verticali e tabelle dei risultati (attivo sulle pagine Risultati, Stagione, Previsioni ed ELO per usare un'unica barra di scorrimento); la **Barra dei Menu** consente di modificare le **Voci menu Visualizza**.

17. **Widget Indicatore Ultimo Giro (Dati Batteria & Generali)**:
    - **Scopo**: Mostra una freccia direzionale verde o rossa che confronta l'ultimo giro di un pilota con una metrica configurabile (media personale, mediana, giro precedente, miglior giro personale, riferimenti del leader di batteria o generale, record di corsia/pista o tempo obiettivo personalizzato). Disponibile sia in **Dati Batteria** (`lastLapTimeIndicator`) che in **Dati Generali Gara** (`overallLastLapTimeIndicator`), supporta schede autonome, colonne griglia, `lane-view` e slot inset.
    - **Opzioni di Configurazione**: **Metrica di confronto**, **Tempo obiettivo (s)** (per obiettivo personalizzato), **Direzione freccia** (**Verde Su / Rosso Giù** o **Verde Giù / Rosso Su**), associazione, allineamento e bordi.

Per informazioni dettagliate sullo stile dei widget, formule e sviluppo di widget personalizzati, consultare la [Guida all'Editor UI](ui-editor.it.md) e la [Guida ai Widget Personalizzati](custom-widgets.it.md).

---

## Importazione, Esportazione e Migrazione

- **Importa Layout**: Importare un file JSON di layout esistente tramite selezione file.
- **Esporta Layout**: Scaricare il layout attivo come file JSON autonomo.
- **Backup Pre-Migrazione**: Per i layout aggiornati da versioni precedenti, ripristinare snapshot di backup pre-migrazione o esportare la diagnostica di migrazione per la risoluzione dei problemi.
---

## Sfondo dell'area di lavoro {: #canvas-background }

Ogni layout gestisce il proprio sfondo indipendentemente. In **Modalità modifica**, fai clic su uno spazio vuoto o sul pulsante **Sfondo layout** (<span class="material-icons">wallpaper</span>):

- **Preset**: Scegli tra stili preconfigurati (*Blu RC*, *Box Carbonio*, *Cyber Neon*, *Apice Cremisi*, *Circuito Smeraldo*, *Scacchi*, *Mezzanotte*, *Trasparente*). I layout di gara mantengono come predefinita la sfumatura blu classica e i layout dei risultati mantengono l'immagine predefinita finché non vengono personalizzati.
- **Riempimento e immagine**: Tinta unita (`0–100%` o **Trasparente**), sfumature **Lineare/Radiale/Conica** o immagini dalla libreria risorse con adattamento, opacità e tinta/fusione.
- **Effetti visivi**: **Motivo sovrapposto**, **Bagliori**, **Vignetta** e filtri **Sfocatura, Luminosità, Contrasto, Saturazione**.
- **Ambito schermo**: Scegli **Schermo intero** oppure **Riquadro layout**.
---

## Sostituzioni Audio Pilota {: #driver-audio }

Normalmente ogni pilota utilizza i suoni configurati nell'[Editor piloti](driver-editor.it.md). Ogni layout dispone del pulsante **Sostituzioni audio pilota** (<span class="material-icons">graphic_eq</span>) nella barra dei controlli per sovrascrivere selettivamente gli eventi audio quando quel layout è attivo (ad es. annunci vocali su una **Postazione Pilota**).

- **Ereditarietà predefinita**: Tutti gli slot non selezionati ereditano eventuali sostituzioni configurate nell'[Editor di gara](race-editor.it.md#media-driver-audio) o, altrimenti, il profilo del singolo pilota. Quando impostate sul layout, queste prevalgono sulle sostituzioni della gara per singolo slot.
- **Sostituzione per slot**: In modalità modifica, abilita qualsiasi slot per scegliere un suono preimpostato, una risorsa audio, un messaggio vocale (TTS) o **Nessuno** (muto).
- **Imposta tutto su Nessuno**: In modalità modifica, fai clic su **Imposta tutto su Nessuno** per sostituire e silenziare tutti gli slot audio del pilota per questo layout in un solo passaggio. Usa **Annulla** per ripristinare le sostituzioni precedenti.
- **Ripristina tutto**: Ripristina tutti gli slot ai profili dei piloti.
