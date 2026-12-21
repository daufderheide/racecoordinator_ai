# Editor dei Tracciati

L'**Editor dei Tracciati** è l'interfaccia centrale di configurazione per modellare la tua pista di slot car fisica, personalizzare le dimensioni e i colori delle corsie e stabilire la comunicazione con l'hardware di cronometraggio, i relè di alimentazione, i sensori e i sistemi di illuminazione visiva.

Race Coordinator AI include un'architettura multi-interfaccia avanzata che consente a più controller di cronometraggio e gestione (**Arduino**, **Trackmate**, **Phidget** e **DS**) di funzionare contemporaneamente su una singola pista.

---

## Panoramica e Salvataggio Automatico

L'Editor dei Tracciati fornisce un'interfaccia unificata per selezionare, visualizzare, configurare e testare i tracciati delle piste per slot car:

- **Selettore Tracciato**: Situato nell'intestazione superiore accanto al titolo della pagina, questo menu a discesa elenca tutti i tracciati configurati e consente di passare rapidamente da uno all'altro.
- **Modalità Sola Lettura**: Per impostazione predefinita, all'apertura dell'editor vengono visualizzate le proprietà del tracciato, la disposizione delle corsie e le interfacce hardware in modalità sola lettura. I campi di input, la gestione delle corsie e le azioni sull'interfaccia sono bloccati per evitare modifiche accidentali.
- **Modalità Modifica**: Facendo clic sull'icona **Modifica** (matita) sulla barra degli strumenti, si sbloccano tutti i controlli di configurazione, il riordino delle corsie e l'impostazione dell'hardware. In modalità modifica, il selettore del tracciato rimane bloccato per evitare di abbandonare modifiche non salvate.
- **Salvataggio Automatico Continuo**: Man mano che apporti modifiche (rinomina, lunghezza corsie, riordino o assegnazione pin), le modifiche vengono salvate automaticamente in background sul server senza uscire dalla modalità modifica.
- **Fine Modifica**: Facendo clic sull'icona **Fine Modifica** (segno di spunta), le modifiche vengono convalidate, rese persistenti sul server e l'editor torna in modalità sola lettura.
- **Annulla Modifiche**: Se si tenta di uscire dall'editor con modifiche non salvate o non valide, una finestra di dialogo richiede conferma. L'annullamento ripristina tutte le modifiche all'ultima versione salvata e ripristina la modalità sola lettura.

### Orientarsi {: #section-menu }

L'Editor dei Tracciati funziona come l'[Editor di Gara](race-editor.md): il nome della pista, le piste salvate e un menu delle sezioni si trovano nella colonna di sinistra, e le impostazioni sono schede sulla destra, in due gruppi:

- **Pista:** Generale (sezioni e scala) e Corsie.
- **Hardware:** Aggiungi interfaccia, poi una scheda per ogni interfaccia della pista, ad esempio **Arduino 1**. Qui assegni pin e canali alle funzioni di pista, imposti le strisce LED RGB indirizzabili e testi sensori e relè in tempo reale.

Ogni scheda mostra un riepilogo di una riga nell'intestazione; fai clic sull'intestazione per aprire o chiudere la scheda. Fai clic su una sezione del menu per aprirla e andarci; ogni interfaccia ha la sua voce nel menu.

L'elenco **Piste salvate** sotto il nome della pista mostra tutte le tue piste. Fai clic su una pista per aprirla; se ci sono modifiche non salvate, ti viene chiesto prima. Con più di sei piste compare una casella di filtro, e l'elenco si chiude su una riga come il menu delle sezioni.

Usa il pulsante **«** in cima alla colonna di sinistra per chiuderla in una barra sottile e dare alle schede tutta la larghezza; **»** la riapre. Ogni editor con un menu delle sezioni ricorda questa scelta.

Tutte le modifiche apportate nell'Editor dei Tracciati vengono **validate e salvate automaticamente in tempo reale**. Se viene rilevata una configurazione non valida (come un nome vuoto o duplicato, o un pin obbligatorio non assegnato), il salvataggio viene temporaneamente sospeso e avvisi visivi evidenziano i campi da correggere.

---

## Configurazione Generale del Tracciato {: #track-settings }

Il nome della pista in cima alla colonna di sinistra e la scheda **Generale** definiscono le proprietà fondamentali del tracciato:

### Nome del Tracciato (Track Name)
L'identificatore univoco della tua pista nel database di Race Coordinator AI. Ogni tracciato deve avere un nome distinto.

### Numero di Sezioni del Tracciato (Number of Track Sections)
Definisce il numero di segmenti in cui è suddivisa la pista. Svolge due funzioni essenziali:

1. **Punteggio Giri Parziali a Fine Manche**:
   - Il valore predefinito **100** rappresenta una suddivisione percentuale, consentendo ai direttori di gara di assegnare giri parziali con precisione a due cifre decimali (es. $14{,}65$ giri) in base alla posizione in cui si ferma la vettura al termine della manche a tempo.
   - Se utilizzi picchetti o tacche fisiche lungo la pista, imposta questo numero sul conteggio esatto dei riferimenti (es. 20 riferimenti su una pista di 18 metri). Al termine della manche, i commissari annotano l'ultimo riferimento superato da ogni vettura.
2. **Cronometraggio dei Settori / Tempi Intermedi**:
   - Quando vengono configurati sensori di settore, questo valore definisce la ripartizione logica dei settori del tracciato.

### Scala del Tracciato (Track Scale)
Seleziona la scala fisica della pista dal menu a discesa:

- **1:1 (Scala Reale)**
- **Scala 1:24** (Grandi slot car commerciali / carrozzerie rigide)
- **Scala 1:32** (Standard per club e piste casalinghe, Carrera, Scalextric, Policar)
- **Scala 1:43** (Tracciati compatti analogici e digitali)
- **Scala 1:64 (HO)** (Slot car scala HO, AFX, Auto World, Tyco)

!!! info "Telemetria di Velocità in Scala"
    Race Coordinator AI combina la **Scala del Tracciato** con la **Lunghezza di Ciascuna Corsia** per calcolare velocità in scala realistiche (in km/h o mph) visualizzate nelle classifiche, sui monitor dei piloti e nelle esportazioni XLS.

---

## Configurazione delle Corsie (Lane Configuration) {: #lane-configuration }

La scheda **Corsie** consente di personalizzare la geometria, l'ordine di partenza in griglia e l'aspetto visivo di ogni corsia. Le corsie sono affiancate; ognuna mostra il proprio numero e la lunghezza sui colori della corsia, con i due selettori di colore sotto.

### Aggiunta ed Eliminazione delle Corsie
- **Aggiungi Corsia (`+`)**: Clicca sul pulsante **`+`** nell'intestazione della scheda **Corsie** per inserire una nuova corsia. Vengono assegnati automaticamente colori di contrasto predefiniti.
- **Elimina Corsia**: Clicca sul pulsante rosso di eliminazione (<span class="material-icons">delete</span>) di una corsia per rimuoverla. Le interfacce hardware aggiornano automaticamente le assegnazioni.

### Riordinamento tramite Trascinamento (Drag-and-Drop)
In modalità modifica, afferra la maniglia di trascinamento (<span class="material-icons">drag_indicator</span>) di una corsia e trascinala in una nuova posizione. Il riordinamento aggiorna all'istante le rotazioni delle manche, le postazioni dei piloti e i tabelloni.

### Lunghezza della Corsia (Piedi / Metri)
Inserisci la lunghezza fisica lungo la linea centrale di ciascuna corsia in **piedi (ft)**.

Nei circuiti senza ponti di compensazione, le corsie interne sono più corte di quelle esterne. Inserire lunghezze precise assicura che:
- I calcoli della velocità in scala (km/h) siano corretti per ciascuna corsia.
- Le distanze percorse e il consumo di carburante riflettano la distanza reale.

!!! tip "Riferimento Conversione Metri in Piedi"
    Se hai misurato la pista in metri, converti in piedi moltiplicando:
    
    $$\text{Lunghezza (piedi)} = \text{Lunghezza (metri)} \times 3{,}28084$$
    
    $$(1\text{ piede} = 0{,}3048\text{ metri})$$

### Colori della Corsia (Sfondo e Testo)
Ciascuna corsia dispone di due selettori di colore:

- **Colore di Sfondo**: Colore primario identificativo della corsia (es. Rosso, Bianco, Blu, Giallo, Arancione, Verde, Viola, Nero).
- **Colore del Testo / Primo Piano**: Colore di contrasto per numeri e testi mostrati sulla corsia.

!!! note "Sincronizzazione Colori Hardware"
    La modifica del colore di sfondo di una corsia si sincronizza automaticamente con le strisce LED RGB FastLED configurate su Arduino, aggiornando le luci di stato e gli indicatori di rifornimento ai colori reali della tua pista.

---

## Architettura delle Interfacce Hardware {: #hardware-interfaces }

Race Coordinator AI supporta la connessione simultanea di più sistemi di cronometraggio e controllo.

### Funzionalità Multi-Interfaccia
Puoi combinare diversi controller sulla stessa pista:
- Utilizzare una scheda **Trackmate** per il cronometraggio ottico dei giri e l'interruzione generale dell'alimentazione.
- Collegare contemporaneamente un **Arduino** con lo sketch di Race Coordinator AI per pilotare semafori di partenza FastLED RGB, barre di rifornimento e luci di bandiera gialla.
- Aggiungere un modulo digitale **Phidget** per pulsanti di interruzione di gara (chaos) o sensori di intertempo.

### Aggiunta delle Interfacce e Navigazione Rapida
In modalità modifica, la scheda **Aggiungi interfaccia** in cima al gruppo **Hardware** ha un pulsante per ogni tipo di interfaccia: **+ Arduino**, **+ DS**, **+ Phidget** e **+ Trackmate**. Ogni interfaccia aggiunta ottiene una propria scheda sotto, ad esempio **Arduino 1**, con un pulsante di eliminazione nell'intestazione. Ogni interfaccia ha anche una propria voce nel menu delle sezioni; fai clic su di essa per andare direttamente alla scheda di quel controller.

### Indicatori di Connessione in Tempo Reale
Ogni scheda di interfaccia include un badge di stato ben visibile:

| Badge | Significato | Azione |
| :--- | :--- | :--- |
| **Connesso** (Verde) | Comunicazione attiva stabilita; dati trasmessi in entrambe le direzioni. | Pronto per le gare e i test interattivi. |
| **Nessun Dato** (Ambra) | Dispositivo rilevato ma nessun flusso di dati o segnale di heartbeat. | Verificare baud rate, cavo USB o versione dello sketch. |
| **Disconnesso** (Grigio / Rosso) | Hardware non trovato, porta chiusa o alimentazione assente. | Verificare la porta COM, il cavo USB e l'alimentazione. |

---

## Interfacce Hardware Supportate

In **Editor dei Tracciati → Interfacce**, Race Coordinator AI supporta quattro interfacce hardware principali per la pista (singolarmente o combinate sullo stesso tracciato):

- **Arduino** (schede Uno/Mega fai-da-te o soluzioni commerciali come [Viasue](https://viasue.com/))
- **Trackmate** (schede di cronometraggio USB e seriali RS-232)
- **Phidget** (moduli USB/VINT Phidgets I/O digitali/analogici e relè)
- **DS** (centraline di cronometraggio `DS-030`, `DS-200`, `DS-200B`, `DS-300` e `DS-300RC`)

Tra le periferiche e i sensori supportati rientrano sensori ottici/IR, contatti reed, dead strip, pulsanti di chiamata pista e corsia, relè di alimentazione master e per corsia, LED analogici e strisce LED RGB indirizzabili FastLED.

### 1. Interfaccia Arduino {: #arduino-interface }

L'interfaccia **Arduino** è la soluzione più versatile di Race Coordinator AI (`115200` baud). Con Arduino Uno, Mega o compatibile gestisci giri, relè, pulsanti di chiamata, settori, telemetria acceleratore e strisce LED RGB FastLED.

- **Compatibilità Sketch**: **Sketch Race Coordinator AI (`v2.1.0.x`)** abilita FastLED RGB, partitori di tensione e telemetria live; **Sketch 1.0 (`v1.0.0.x`)** mantiene giri, relè e pulsanti (opzioni RGB disabilitate).

### Arduino — Configurazione Principale (Main Configuration) {: #arduino-main-config }

La sezione **Configurazione Principale** di Arduino controlla scheda, porta seriale, antirimbalzo, comportamento box e polarità elettriche:

- **Tipo Scheda (Board Type)**: **Arduino Uno** (14 pin digitali 2–13, 6 analogici A0–A5; 2–4 corsie) o **Arduino Mega** (54 digitali 2–53, 16 analogici A0–A15; 6–8 corsie o impianti avanzati).
- **Porta COM**: Seleziona la porta seriale USB dell'Arduino con il relativo indicatore di stato in tempo reale (verde se connesso).
- **Filtro Antirimbalzo / Debounce ($\mu\text{s}$)**: Tempo di filtro in microsecondi ($1\text{ ms} = 1000\,\mu\text{s}$): **100–500 $\mu\text{s}$** per sensori ottici/IR e **1000–5000 $\mu\text{s}$** per contatti meccanici o dead strip.
- **Comportamento Box su Pin Giri**: Consente ai sensori di traguardo di avviare/terminare il rifornimento (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensori Normalmente Chiusi**: Attivare se i sensori ottici/IR restano ALTI a riposo e scendono a BASSO al passaggio; disattivare su dead strip o reed.
- **Relè Normalmente Chiusi**: Attivare se il relè si eccita per togliere corrente e rimane a riposo per alimentare la pista.
- **LED Analogici Attivi Bassi**: Attivare se i LED analogici (anodo comune) si accendono a livello BASSO (`0V`) anziché ALTO (`5V`).

### Arduino — Pin Digitali e Analogici

- **Assegnazione Pin**: Configura ogni pin fisico (`Lap Sensor`, `Master Relay`, `Lane Relay`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` o `Unused`), con badge di stato live e test manuale dei relè al clic.

### Arduino — Partitori di Tensione e LED FastLED RGB

- **Partitori di Tensione**: Lettura live ($0\text{--}1023$) del gas, calibrazione **Max Voltage**, **Imposta Max su Indicatore**, **Azzera Max** e **Collega Corsie**.
- **LED RGB (FastLED)**: Configura numero di LED, luminosità ($0\text{--}255$), frequenza lampeggio, chipset (`WS2812B`, `WS2811`, `SK6812`), ordine colori (`GRB`, `RGB`, `BGR`) e ruoli (**Semaforo**, **Bandiera**, **Corsia**, **Rifornimento**, **Leader**, **Lampeggio Giro**).

---

### 2. Interfaccia Trackmate {: #trackmate-interface }

Integrazione nativa per schede commerciali Trackmate tramite porta seriale COM (USB o RS-232).

### Trackmate — Configurazione Principale (Main Configuration) {: #trackmate-main-config }

- **Porta COM**: Porta seriale assegnata alla scheda Trackmate con badge di connessione live.
- **Antirimbalzo (Livelli 1–4)**: Filtraggio hardware contro doppi conteggi (livello `2` o `3` consigliato per 1:32 e 1:24).
- **Comportamento Box su Pin Giri**: Abilita il rifornimento tramite il sensore di traguardo (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Sensori Normalmente Chiusi**: Inverte la polarità dei sensori per fotocellule IR rispetto alle dead strip.
- **Relè Normalmente Chiusi**: Inverte la logica di comando dei relè di potenza.
- **Relè per Singola Corsia (Per-Lane Relays)**: Attivare se è installata una scheda relè a 4 o 8 canali per corsia anziché un solo relè generale.

### Trackmate — Configurazione Lettura / Scrittura (Read / Write)

- **8 Canali, Relè e Chiamata**: Mappa gli 8 canali sensore a corsie o box, attiva manualmente i relè per verifica e assegna il pulsante di chiamata.

---

### 3. Interfaccia Phidget {: #phidget-interface }

Supporto per moduli USB e VINT Phidgets (InterfaceKit 0/16/16, 8/8/8, relè 1014). Richiede i driver **Phidget22**.

### Phidget — Configurazione Principale (Main Configuration) {: #phidget-main-config }

- **Dispositivo (Device)**: Seleziona il modulo Phidget rilevato per nome, numero di serie e porta hub VINT (con indicatore di stato).
- **Comportamento Box su Pin Giri**: Imposta il comportamento box sul sensore giri (`None`, `Pit In`, `Pit Out`, `Pit In/Out`) se sono presenti ingressi digitali.
- **Sensori Normalmente Chiusi**: Inverte la logica degli ingressi digitali ottici/IR.
- **Relè Normalmente Chiusi**: Inverte la polarità delle uscite digitali e dei relè.
- **LED Analogici Attivi Bassi**: Pilota i LED analogici ad anodo comune a livello BASSO (`0V`).

### Phidget — Ingressi, Uscite Digitali e Sensori Analogici

- **Canali Digitali e Analogici**: Assegnazione ingressi optoisolati (giri, chiamata, settori), uscite relè o sirene e ingressi analogici per acceleratore.

---

### 4. Interfaccia BART (Cronometro Bluetooth Policar) {: #bart-interface }

Connessione wireless Bluetooth Low Energy (BLE) a ponti di cronometraggio e transponder Policar BART.

### BART — Configurazione Principale (Main Configuration) {: #bart-main-config }

- **Nome Dispositivo (Device Name)**: Seleziona il ponte BART BLE rilevato automaticamente senza porte COM (con badge di stato).
- **Tempo Giro Minimo (Min Lap Time ms)**: Soglia hardware riportata dall'unità per filtrare impulsi spuri.
- **Comportamento Box su Pin Giri**: Imposta se i passaggi BART attivano il rifornimento (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Canali Sensore

- **Fino a 32 Canali**: Mappa ogni canale rilevato a corsie o box con conferma luminosa verde dal vivo.

---

### 5. Interfaccia DS {: #ds-interface }

Integrazione nativa per centraline DS (`DS-030`, `DS-200`, `DS-200B`, `DS-300` e `DS-300RC`) tramite porta seriale COM.

### DS — Configurazione Principale (Main Configuration) {: #ds-main-config }

- **Porta COM**: Porta seriale collegata alla centralina DS con badge di stato.
- **Modello DS**: Seleziona `DS-030` (`4800` baud), `DS-200` (`4800` baud), `DS-200B` (`57600` baud), `DS-300` (predefinito, `57600` baud) o `DS-300RC` (`57600` baud) con riconnessione automatica.
- **Controllo Hardware Prioritario**: Le centraline DS gestiscono avvio, pausa, azzeramento e fine manche dai propri pulsanti fisici e bloccano i comandi manuali software.

### DS — Stato Corsie e Configurazione di Gara Consigliata

- **Griglia a 8 Corsie**: Illumina di verde per 1 secondo ogni rilevamento.
- **Tempo Infinito**: Imposta manche **A Tempo** con durata `0` (**Infinito**) affinché `END_HEAT` chiuda la manche e usa **START**, **STOP** e **RESET** sulla console DS.

---

### 6. Interfaccia Demo / Simulazione

Ideale per collaudare formati di gara, rotazioni, temi, annunci audio e tabelloni senza collegare alcun hardware fisico.

- **Simulazione Realistica**: Genera tempi sul giro plausibili, distacchi di gara e soste ai box simulate.
- **Pronta all'Uso**: Funziona immediatamente su qualsiasi tracciato.

---

## Strumenti e Barra Superiore dell'Editor

La barra degli strumenti superiore dell'Editor dei Tracciati fornisce strumenti essenziali di gestione:

- **Indietro**: Ritorna alla vista precedente o alla Configurazione del Giorno di Gara.
- **Aggiungi Tracciato (+)**: Crea un nuovo modello di tracciato ed entra in modalità modifica.
- **Duplica Tracciato**: Crea una copia esatta con un nuovo nome univoco, perfetta per testare configurazioni alternative senza ripartire da zero.
- **Modifica / Fine Modifica (`Cmd/Ctrl+E`)**: Passa dalla modalità sola lettura alla modalità modifica e viceversa. Uscendo dalla modalità modifica, le modifiche vengono convalidate e salvate.
- **Espandi / Comprimi tutto**: Apre o chiude tutte le schede, comprese quelle delle interfacce hardware, contemporaneamente.
- **Elimina Tracciato**: Elimina il tracciato selezionato previa conferma.
- **Annulla (`Ctrl+Z`) / Ripristina (`Ctrl+Y`)**: Ripristina con facilità qualsiasi modifica a corsie, colori o pin.
- **Guida (`?`)**: Avvia un tour guidato interattivo a video su tutti i comandi.

---

## Risoluzione dei Problemi Hardware Comuni

### Alimentazione Invertita (Relè Funziona al Contrario)
- **Sintomo**: La pista ha corrente durante la bandiera gialla ma si interrompe con la bandiera verde.
- **Soluzione**: Modifica lo stato della casella **Relè Normalmente Chiusi (Normally Closed Relays)**.

### Rifornimento Continuo nelle Gare con Carburante
- **Sintomo**: I modelli iniziano a rifornire senza sosta non appena poggiano sulla pista.
- **Soluzione**: Modifica lo stato della casella **Sensori di Corsia Normalmente Chiusi (Normally Closed Lane Sensors)**.

### LED Analogici Invertiti (Accesi quando dovrebbero essere spenti)
- **Sintomo**: I LED del semaforo, bandiere o indicatori di leader sono accesi a riposo e si spengono durante le fasi attive.
- **Soluzione**: Attiva la casella **LED analogici attivi bassi (Active Low Analog LEDs)** nella configurazione dell'interfaccia (Arduino o Phidget).

### Doppi Giri o Giri Persi
- **Soluzione**: Aumenta l'antirimbalzo (Debounce) se vengono contati doppi giri; riducilo se i modelli più veloci non vengono rilevati, e verifica l'allineamento delle fotocellule.

### Strisce LED FastLED Non Si Accendono
- **Soluzione**: Assicurati che su Arduino sia installato lo **sketch ufficiale `v2.1.0.x`**, che il modello di LED e l'ordine dei colori siano corretti e che la massa (GND) dell'alimentatore a 5V sia collegata alla massa di Arduino.

### Disconnessione dell'Interfaccia tra le Manche (Sospensione USB / Risparmio Energetico)
- **Sintomo**: L'interfaccia (Arduino, Phidget o Trackmate) si disconnette durante le pause tra le manche o dopo periodi di inattività, e si riconnette all'avvio della gara con il messaggio *"La connessione all'interfaccia è stata ripristinata."*
- **Soluzione**: Windows, Linux e macOS disattivano porte USB e dispositivi HID inattivi anche con il PC acceso. Consulta la sezione [Sospensione dell'Interfaccia USB e Disconnessioni](troubleshooting.it.md#usb-sleep-prevention) nella Risoluzione dei Problemi per disattivare il risparmio energetico in Gestione dispositivi.

