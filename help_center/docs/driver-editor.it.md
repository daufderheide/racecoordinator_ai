# Editor Piloti

L'**Editor Piloti** consente di creare, visualizzare e personalizzare profili pilota, soprannomi, avatar e annunci audio personalizzati.

## Panoramica

L'Editor Piloti integra la selezione e la modifica dei piloti in un'interfaccia unificata:

- **Selettore Pilota**: Situato nell'intestazione superiore accanto al titolo, questo menu a discesa elenca tutti i piloti esistenti e consente di passare rapidamente dall'uno all'altro.
- **Modalità Sola Lettura**: Per impostazione predefinita, l'editor mostra i dettagli del pilota in modalità sola lettura. I campi del modulo sono bloccati per prevenire modifiche accidentali, pur consentendo l'ascolto dei campioni audio.
- **Modalità Modifica**: Cliccando sull'icona **Modifica** (matita) sulla barra degli strumenti, i campi del modulo vengono sbloccati. Durante la modalità di modifica, il selettore dei piloti è bloccato per evitare perdite di dati.
- **Salvataggio delle modifiche**: Cliccando sull'icona **Fine Modifica** (segno di spunta), le modifiche vengono convalidate, salvate sul server e l'editor torna in modalità sola lettura.
- **Annullamento delle modifiche**: Se si tenta di lasciare l'editor con modifiche non salvate, viene mostrata una richiesta di conferma. Annullando le modifiche, tutti i campi tornano alla versione salvata in precedenza.

### Orientarsi {: #section-menu }

L'Editor Piloti funziona come l'[Editor di Gara](race-editor.md): il nome del pilota, i piloti salvati e un menu delle sezioni si trovano nella colonna di sinistra, e le impostazioni sono schede sulla destra, in due gruppi:

- **Pilota:** Profilo, Etichette e Sincronizzazione club.
- **Suoni:** Suoni Giro Personale, Suoni giro di gara, Suoni Miglior Giro Assoluto / Pista e Suoni Eventi.

Ogni scheda mostra un riepilogo di una riga nell'intestazione, ad esempio quanti dei suoi suoni sono attivi ("3 su 5 attivi"). Fai clic sull'intestazione di una scheda per aprirla o chiuderla. Fai clic su una sezione del menu per aprirla e andarci; la casella **Trova una sezione** filtra il menu.

L'elenco **Piloti salvati** sotto il nome mostra tutti i tuoi piloti. Fai clic su un pilota per aprirlo; se ci sono modifiche non salvate, ti viene chiesto prima. Con più di sei piloti compare una casella di filtro, e l'elenco si chiude su una riga come il menu delle sezioni.

Usa il pulsante **«** in cima alla colonna di sinistra per chiuderla in una barra sottile e dare alle schede tutta la larghezza; **»** la riapre. Ogni editor con un menu delle sezioni ricorda questa scelta.

## Azioni della Barra degli Strumenti

La barra degli strumenti superiore offre le seguenti azioni:

- **Indietro**: Torna alla vista precedente o alla Configurazione della Gara.
- **Aggiungi Pilota (+)**: Crea un nuovo profilo pilota ed entra in modalità modifica.
- **Copia Pilota**: Duplica il profilo del pilota selezionato.
- **Modifica / Fine Modifica**: Alterna tra modalità sola lettura e modalità modifica (scorciatoia da tastiera: Cmd/Ctrl+E).
- **Importa Piloti**: Apre la finestra modale per importare profili pilota, avatar e impostazioni audio da file esterni.
- **Esporta Piloti**: Apre la finestra modale per esportare i piloti e i relativi file audio e avatar in un archivio ZIP scaricabile in formato CSV, Excel o JSON.
- **Espandi / Comprimi tutto**: Apre o chiude tutte le schede contemporaneamente.
- **Elimina Pilota**: Rimuove il profilo del pilota selezionato previa conferma.
- **Guida (?)**: Avvia il tour guidato interattivo che illustra le sezioni dell'editor.

## Profilo del Pilota {: #driver-profile }

Il nome del pilota si trova in cima alla colonna di sinistra; la scheda **Profilo** contiene l'avatar e il soprannome, e la scheda **Etichette** le etichette del pilota:

- **Avatar**: Scegli un'immagine o un'icona personalizzata per il pilota. In modalità Modifica, fai clic per caricare una nuova immagine o sceglierne una esistente.
- **Nome**: Il nome completo ufficiale del pilota visualizzato nelle classifiche.
- **Soprannome**: Un nome breve o fonetico utilizzato per gli annunci vocali (TTS).
- **Collega Nome e Soprannome**: Quando attivo, la digitazione del nome aggiorna automaticamente il soprannome.
- **Etichette pilota**: Assegna etichette con codice colore (simili alle etichette dei ticket di GitHub) per organizzare i piloti in gruppi personalizzati (come "Pro", "Rookie" o "Classe A"). I piloti possono appartenere a qualsiasi numero di gruppi. In modalità Modifica, fai clic su **Gestisci etichette** per creare, modificare, ricolorare, eliminare o assegnare etichette. Nella schermata di Configurazione del Giorno di Gara, puoi filtrare i partecipanti disponibili per etichetta per comporre rapidamente i gruppi di gara.

## ID Club Sync {: #club-sync-id }

La scheda **Sincronizzazione club** mostra l'**ID Club Sync** del pilota. Ogni pilota salvato ne ha uno: un ID globale che viaggia con le sue gare quando il tuo club sincronizza le classifiche ELO. Ogni PC dà ai propri piloti un ID proprio, quindi la stessa persona su due PC ha due ID, e Club Sync non li unisce mai solo per nome.

- **Copia**: copia l'ID da incollare su un altro PC del tuo club.
- **Collega un pilota di un altro PC** (direttori, con Club Sync attivo): incolla l'ID dello stesso pilota dell'altro PC e fai clic su **Verifica**. RC AI mostra a chi appartiene l'ID; fai clic su **Collega** per farne un unico pilota. Il collegamento arriva a tutti i PC del club con la prossima sincronizzazione o file USB.
- **Scollega**: separa di nuovo un pilota collegato.

L'ID non è una password: si trova anche nei file delle gare sincronizzate. Solo un direttore può collegare i piloti, e solo per il proprio club.

## Annunci Audio e Suoni {: #audio-callouts-sounds }

Configura effetti sonori o annunci vocali (TTS) per questo pilota. Il gruppo **Suoni** ha quattro schede; ogni intestazione conta quanti dei suoi suoni sono attivi. In modalità modifica, seleziona **Imposta tutto su Nessuno** per silenziare tutti gli slot audio del pilota in una sola volta e usa **Annulla** per ripristinare le impostazioni precedenti in un solo passaggio:

### Cos'è un suono predefinito (Preset Sound)? {: #preset-sound }

**Suono Predefinito (Preset Sound)** riproduce **qualsiasi singolo file audio salvato nella Gestione Risorse** — includendo sia i suoni predefiniti inclusi (come `Beep`, `Driveby` o `Cheer`) **sia** qualsiasi file audio personalizzato (`.wav`, `.mp3`, `.ogg`) caricato nella Gestione Risorse o trascinato direttamente sul selettore audio.

### Suoni giro personale {: #personal-lap-sounds }

- **Audio Giro**: Riprodotto al completamento di un giro normale quando non ci sono record prioritari.
- **Miglior Giro Personale**: Riprodotto quando il pilota stabilisce il suo miglior tempo della sessione attuale.

### Suoni giro di gara {: #race-lap-sounds }

- **Miglior Giro di Gara**: Riprodotto quando il pilota ottiene il giro più veloce dell'intera gara attiva.
- **Miglior Giro Corsia Gara**: Riprodotto quando il pilota segna il miglior giro nella sua corsia assegnata.
- **Miglior Giro di Manche**: Riprodotto quando il pilota segna il miglior giro della manche.
- **Nuovo Leader di Gara**: Riprodotto quando questo pilota prende la testa della gara.
- **Nuovo Leader di Manche**: Riprodotto quando questo pilota prende la testa della manche.

### Suoni miglior giro assoluto / pista {: #overall-best-lap-sounds }

- **Miglior Giro Assoluto**: Riprodotto quando il pilota batte il record storico assoluto del tracciato.
- **Miglior Giro Assoluto Corsia**: Riprodotto quando il pilota batte il record storico per una corsia specifica.

### Suoni eventi {: #event-sounds }

- **Ingresso ai Box**: Riprodotto quando il pilota entra nella corsia box per fare rifornimento.
- **Livelli Carburante**: Avvisi vocali o suoni corrispondenti alle soglie carburante (Avviso, Basso, Vuoto, Pieno).
- **Partenza Anticipata / Penalità**: Riprodotto in caso di falsa partenza o penalità.
- **Giro in Derapata**: Riprodotto quando un'auto supera il traguardo per inerzia a corrente staccata entro il tempo di deriva.

## Importazione Piloti

Race Coordinator AI supporta l'importazione in blocco di piloti da file esterni, inclusa la creazione multipla, la risoluzione dei conflitti, la gestione di media personalizzati e l'impostazione predefinita degli slot audio vuoti.

### Formati di File Supportati

- **CSV (`.csv`)**: File di testo delimitati da virgole, punti e virgola o tabulazioni. Le intestazioni di colonna vengono associate in modo flessibile (senza distinzione tra maiuscole/minuscole, spazi e caratteri di sottolineatura).
- **Excel (`.xlsx`, `.xls`)**: Fogli di calcolo Microsoft Excel. Il primo foglio viene elaborato utilizzando i nomi delle colonne.
- **JSON (`.json`)**: Un array di oggetti pilota o un oggetto contenente un array `"drivers"`.
- **Pacchetto ZIP (`.zip`)**: Un archivio ZIP contenente un file dati (`drivers.csv`, `drivers.xlsx` o `drivers.json`) insieme ai file audio (`.wav`, `.mp3`, `.ogg`) e immagini avatar (`.png`, `.jpg`, `.jpeg`) associati.

### Mappatura delle Colonne e dei Campi

Sono riconosciute le seguenti colonne e campi JSON:

| Campo | Alias di Colonna Riconosciuti | Descrizione | Predefinito / Alternativa |
| :--- | :--- | :--- | :--- |
| **Nome** | `Name`, `Driver`, `Driver Name`, `Full Name` | Nome completo del pilota (obbligatorio). | Nessuno (errore riga se vuoto) |
| **Soprannome** | `Nickname`, `Nick`, `Callout`, `Display Name` | Nome breve o fonetico per annunci vocali. | Usa il **Nome** se vuoto. Validato contro i duplicati. |
| **Avatar** | `Avatar`, `Image`, `Avatar URL`, `Photo` | Nome file relativo (es. `john.png`), risorsa o URL. | Nessuno |
| **Audio Predefinito** | `Default Audio`, `Blank Audio`, `Audio Default` | Direttiva per slot audio vuoti: `none` / `muted` o `system` / `default`. | Da direttiva file o selettore modale |
| **Audio Giro** | `Lap Audio`, `Lap Sound`, `Lap`, `Lap Callout` | Audio al completamento del giro standard. | Predefinito in base alla modalità audio |
| **Miglior Giro Personale** | `Personal Best Audio`, `PB Audio`, `Personal Best`, `PB` | Audio al raggiungimento del miglior giro personale. | Predefinito in base alla modalità audio |
| **Record della Pista** | `Track Record Audio`, `Track Record`, `Record Audio` | Audio al superamento del record della pista. | Predefinito in base alla modalità audio |
| **Leader di Gara** | `Race Lead Audio`, `Race Leader`, `Leader Audio` | Audio quando si conquista la testa della corsa. | Predefinito in base alla modalità audio |
| **Tempo Minimo sul Giro** | `Min Lap Time Audio`, `Min Lap`, `Under Min Lap` | Audio se il tempo sul giro scende sotto il minimo. | Predefinito in base alla modalità audio |
| **Giro Drift** | `Drift Lap Audio`, `Drift Audio`, `Drift Sound` | Audio durante un giro drift. | Predefinito in base alla modalità audio |
| **Falsa Partenza** | `False Start Audio`, `False Start`, `Penalty Audio` | Audio su falsa partenza o penalità. | Predefinito in base alla modalità audio |
| **Entrata ai Box** | `Pit In Audio`, `Pit In`, `Pit Stop` | Audio all'ingresso nella corsia dei box. | Predefinito in base alla modalità audio |
| **Avviso Carburante** | `Fuel Warning Audio`, `Fuel Warning`, `Low Fuel` | Audio per riserva di carburante. | Predefinito in base alla modalità audio |
| **Carburante Esaurito** | `Fuel Out Audio`, `Fuel Out`, `Out of Fuel` | Audio quando il carburante si esaurisce. | Predefinito in base alla modalità audio |

### Sintassi degli Slot Audio

I valori audio possono utilizzare i seguenti formati:
- **`none`** o **`off`** / **`mute`**: Lo slot è disattivato (nessun audio).
- **`tts:<testo>`** o **`${nickname} prende il comando`**: Annuncio Text-to-Speech (TTS). Sono supportate le parentesi graffe `{nickname}` e `${driver}`.
- **`preset:<suono>`**: Seleziona qualsiasi file audio dalla Gestione Risorse — inclusi suoni predefiniti o file personalizzati caricati (es. `preset:beep`, `preset:driveby`, `preset:cheer`).
- **Nome file (es. `cheer.wav`, `v8_rev.mp3`)**: File multimediale associato trascinato con l'importazione o all'interno dello ZIP.

### Direttive di File per Audio Vuoto

È possibile specificare come gestire gli slot audio vuoti direttamente nel file:
- In CSV: `# default-audio: none` o `# default-audio: system` nei commenti di intestazione.
- In JSON: `"default_audio": "none"` a livello dell'oggetto principale.
- In Excel/CSV: Colonna `Default Audio` per ogni riga pilota.
- Nell'interfaccia: Menu a discesa **Slot audio vuoti** nella finestra di importazione.

### Importazione Automatica di Risorse e Media

Quando si importano piloti con avatar o effetti sonori personalizzati:
1. **Trascina e rilascia multiplo**: Trascina il file `.csv` o `.xlsx` insieme ai file `.wav`, `.mp3`, `.png` o `.jpg` associati nell'area di rilascio.
2. **Pacchetto ZIP**: Inserisci il file di dati e le risorse multimediali in un archivio `.zip` e caricalo.
3. **Registrazione automatica**: Il server acquisisce i file multimediali nel Gestore Risorse, calcola gli hash SHA-256 e collega automaticamente le risorse create ai rispettivi avatar e slot audio.

### Risoluzione dei Conflitti

Se un pilota nel file coincide con un nome o soprannome già presente nel database, la tabella di anteprima interattiva evidenzia il conflitto e consente di scegliere tra tre modalità:
- **Rinomina automaticamente**: Rinomina il nuovo pilota (es. `Alice Walker (1)`) lasciando inalterati i profili esistenti.
- **Sovrascrivi esistente**: Aggiorna il profilo esistente con i nuovi attributi, avatar e configurazioni audio importati.
- **Salta**: Ignora la riga in conflitto durante l'importazione.

Le risoluzioni possono essere scelte riga per riga, applicate in blocco o risolte modificando direttamente nome e soprannome nella tabella di anteprima.

## Esporta Piloti

Race Coordinator AI ti consente di esportare i tuoi piloti in un archivio ZIP portatile che può essere importato su qualsiasi altro computer su cui sia in esecuzione Race Coordinator AI o utilizzato per la modifica in blocco tramite fogli di calcolo.

### Scelta del Formato di Esportazione

Facendo clic su **Esporta Piloti** sulla barra degli strumenti, puoi scegliere tra tre formati:
- **CSV (`.csv`)**: Formato con valori separati da virgole, ideale per fogli di calcolo o editor di testo.
- **Excel (`.xlsx`)**: Cartella di lavoro Microsoft Excel con intestazioni formattate e righe di dati strutturate.
- **JSON (`.json`)**: Array JSON formattato contenente i profili completi dei piloti e la configurazione audio.

### Ordinamento logico ed esportazione delle etichette

- **Ordinamento logico**: In tutti i formati di esportazione (CSV, Excel e JSON), i piloti sono ordinati logicamente per nome, garantendo un ordinamento naturale delle sequenze numeriche (ad esempio, `Pilota 9` precede `Pilota 10`).
- **Colonne dedicate per ciascuna etichetta**: Ogni etichetta di pilota disponibile nel sistema viene esportata in una colonna dedicata (`Label 1`, `Label 2`, `Label 3`, ecc.), ordinata logicamente in base al nome dell'etichetta. Se un pilota ha assegnata tale etichetta, la cella contiene il nome dell'etichetta; altrimenti rimane vuota.
- **Etichette in JSON**: Nelle esportazioni JSON, ciascun pilota include un array `labels` con le etichette assegnate e proprietà individuali `label1`, `label2`, ecc.
- **Creazione automatica delle etichette durante l'importazione**: Quando si importano piloti da qualsiasi formato, le colonne intitolate `Label 1..N`, `labels` (elenco separato da virgole) o corrispondenti a etichette esistenti vengono riconosciute automaticamente. Le etichette non ancora presenti nel database vengono create e assegnate automaticamente alla conferma dell'importazione, con colori casuali assegnati per distinguerle dalle etichette esistenti e dalle altre nuove etichette importate.

### Raggruppamento di File Audio e Multimediali

- Tutti i file audio e le immagini degli avatar (sia file multimediali personalizzati che suoni predefiniti o caschi di sistema) referenziati dai piloti esportati vengono raccolti automaticamente e inclusi nell'archivio ZIP insieme al file dati (`drivers.csv`, `drivers.xlsx` o `drivers.json`). Gli asset predefiniti vengono inclusi per rendere il pacchetto completamente autonomo, garantendo un'importazione ottimale anche qualora gli asset predefiniti siano stati eliminati o modificati sul computer di destinazione.
- **Deduplicazione**: Se due o più piloti condividono lo stesso effetto sonoro o immagine avatar, il file viene archiviato **una sola volta** all'interno dell'archivio ZIP. I riferimenti nel file dati puntano al nome dell'asset condiviso.
- **Preset e TTS preservati**: Gli slot mutati e gli annunci personalizzati di sintesi vocale (TTS) vengono conservati nel file esportato.
- **Pronto per la reimportazione**: L'archivio ZIP risultante è subito pronto per essere trascinato e rilasciato nella finestra **Importa Piloti** su qualsiasi computer.
