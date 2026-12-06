# Set di Rotazioni Personalizzate

## Panoramica {: #overview }

L'**Editor dei Set di Rotazioni Personalizzate** consente di progettare, modificare e organizzare schemi di rotazione delle manche su misura per la propria pista. Mentre Race Coordinator AI fornisce rotazioni algoritmiche standard come **Round Robin**, **Round Robin Europeo**, **Manche Singola** e **Gare Step Up**, i set di rotazioni personalizzate offrono ai direttori di gara un controllo manuale completo, corsia per corsia, sulla pianificazione dei piloti, sull'ordine delle manche e sull'assegnazione delle corsie.

Un'**Entità Set di Rotazioni Personalizzate** rappresenta una raccolta (o insieme) di singole configurazioni di rotazione specificamente adattate al numero di corsie fisiche di una pista (ad esempio 2, 4, 6 o 8 corsie). All'interno di una singola entità di set di rotazioni personalizzate, è possibile definire molteplici modelli di rotazione ottimizzati per differenti numeri di partecipanti.

I set di rotazioni personalizzate sono ideali per:

- **Configurazioni di Pista Particolari:** Piste con caratteristiche di corsia specifiche, configurazioni con handicap o requisiti di corsia box.
- **Formati di Club e Regole Interne:** Programmi di rotazione tradizionali di club in cui determinati abbinamenti di piloti o sequenze di corsie devono essere rigorosamente mantenuti.
- **Sequenze di Fasi e Turni Fissi:** Gare speciali di esibizione, derby o formati a squadre in cui le sequenze algoritmiche Round Robin non rispecchiano il regolamento della manifestazione.

---

## Come Funzionano i Set di Rotazioni Personalizzate {: #how-custom-rotations-work }

### Capacità Massima di Piloti per Rotazione {: #maximum-driver-capacity }

Un'entità di set di rotazioni personalizzate non definisce unicamente un singolo programma statico; contiene un **insieme di rotazioni**, in cui **ciascuna rotazione specifica una rotazione per un numero massimo di piloti** (`numDrivers`).

All'interno di ciascuna rotazione:

- **Teste di Serie Virtuali:** I piloti sono identificati da numeri di testa di serie: `Pilota 1`, `Pilota 2`, ... fino a `Pilota N` (dove `N` è la capacità massima di piloti della rotazione).
- **Assegnazioni di Corsia:** Per ciascuna manche, a ciascuna corsia fisica viene assegnata una testa di serie virtuale specifica (ad es. Corsia 1: Pilota 1, Corsia 2: Pilota 2), oppure viene lasciata vuota/non assegnata.
- **Piazzamento dei Partecipanti:** All'inizio di una gara, i piloti registrati vengono assegnati alle teste di serie da 1 a $M$ secondo il loro ordine di qualificazione (o sorteggio).

Ad esempio, un'entità "Sprint di Club a 4 Corsie" può contenere:

- Una **Rotazione per 4 Piloti:** Un programma di 4 manche in cui 4 piloti gareggiano una volta su ciascuna delle 4 corsie.
- Una **Rotazione per 5 Piloti:** Un programma di 5 manche in cui 5 piloti ruotano sulle 4 corsie, con un pilota a riposo in ciascuna manche.
- Una **Rotazione per 6 Piloti:** Un programma di 6 manche che garantisce un tempo di pista equilibrato.
- Una **Rotazione per 8 Piloti:** Un programma di 8 manche adatto a griglie di partenza più numerose.

---

### Algoritmo di Selezione della Rotazione {: #rotation-selection-algorithm }

Quando inizia una gara configurata con un formato di rotazione personalizzata (o durante la generazione dell'anteprima in tempo reale delle manche nell'editor di gara), Race Coordinator AI determina automaticamente quale rotazione dell'insieme utilizzare.

Il sistema conta il numero di piloti attivi partecipanti (`driverCount`) e seleziona la rotazione ottimale adottando una rigorosa **strategia di priorità a tre livelli**:

#### 1. Livello 1: Corrispondenza Esatta {: #selection-tier-1 }
Il sistema cerca innanzitutto una rotazione il cui numero massimo di piloti configurato (`numDrivers`) **corrisponda esattamente** al numero di piloti attivi (`numDrivers == driverCount`).

- **Risultato:** Viene selezionata la rotazione con corrispondenza esatta.
- **Mappatura delle Corsie:** Ciascun pilota partecipante corrisponde 1:1 alla rispettiva testa di serie virtuale (il Pilota 1 corre come Testa di serie 1, il Pilota 2 come Testa di serie 2, ecc.). Non vi sono corsie vuote a meno che la rotazione non sia stata esplicitamente progettata con corsie libere.

#### 2. Livello 2: La Più Vicina Superiore (Rotazione Minore Maggiore del Numero di Piloti) {: #selection-tier-2 }
Qualora nessuna rotazione corrisponda al numero esatto, il sistema cerca tutte le rotazioni dell'insieme la cui capacità massima di piloti sia **maggiore** del numero di piloti attivi (`numDrivers > driverCount`). Tra queste, seleziona la rotazione con la **differenza minore**:

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Risultato:** Viene selezionata la rotazione superiore più vicina per garantire a tutti i piloti presenti di gareggiare.
- **Gestione delle Corsie Vuote:** Poiché i piloti presenti sono meno rispetto a quelli per cui la rotazione è stata progettata, qualsiasi posizione assegnata a una testa di serie virtuale superiore al numero di piloti attivi (`Testa di serie > driverCount`) viene automaticamente occupata da una **posizione pilota vuota** (`Driver.EMPTY_DRIVER`). Tale corsia resterà vuota per quella manche, mentre tutti i partecipanti gareggeranno nelle posizioni programmate.

#### 3. Livello 3: La Più Vicina Inferiore (Rotazione Maggiore Minore del Numero di Piloti) {: #selection-tier-3 }
Se il numero di piloti attivi supera la capacità massima di **qualsiasi** rotazione definita nell'insieme (ad esempio se partecipano 9 piloti, ma la rotazione più grande ne supporta solo 8), il sistema ripiega sulla rotazione con la **capacità maggiore inferiore al numero di piloti attivi**:

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Risultato:** Viene selezionata la rotazione inferiore più vicina.
- **Limitazione della Capacità:** Solo i piloti la cui testa di serie rientra nella capacità della rotazione selezionata (Piloti da 1 a `numDrivers`) saranno inseriti nelle manche. I piloti con indice di testa di serie superiore a `numDrivers` non riceveranno assegnazioni di manche.

!!! tip "Consiglio di Progettazione: Coprire Tutte le Dimensioni della Griglia"
    Per garantire che tutti i piloti gareggino senza partecipanti esclusi né corsie vuote impreviste, create una rotazione per ciascuna dimensione della griglia prevista (ad es. 4, 5, 6, 7 e 8 piloti) all'interno della stessa entità di set di rotazioni personalizzate.

---

### Esempi Pratici di Selezione {: #selection-examples }

Ipotizzando un'entità di set di rotazioni personalizzate con tre rotazioni definite: **4 Piloti**, **6 Piloti** e **8 Piloti**. La tabella seguente mostra la rotazione selezionata da Race Coordinator AI in base al numero di partecipanti:

| Piloti Registrati | Disponibili nell'Insieme | Rotazione Selezionata | Regola di Selezione | Comportamento in Pista e Corsie Vuote |
| :---: | :---: | :---: | :---: | :--- |
| **4 Piloti** | 4, 6, 8 | **Rotazione per 4 Piloti** | **Livello 1 (Corrispondenza Esatta)** | Perfetta aderenza. Tutte le corsie occupate; gareggiano tutti i 4 piloti. |
| **5 Pilotos** | 4, 6, 8 | **Rotazione per 6 Piloti** | **Livello 2 (Più Vicina Superiore)** | I posti di testa di serie 6 sono vuoti. Gareggiano i piloti 1–5. |
| **6 Piloti** | 4, 6, 8 | **Rotazione per 6 Piloti** | **Livello 1 (Corrispondenza Esatta)** | Perfetta aderenza. Tutte le corsie occupate; gareggiano tutti i 6 piloti. |
| **7 Piloti** | 4, 6, 8 | **Rotazione per 8 Piloti** | **Livello 2 (Più Vicina Superiore)** | I posti di testa di serie 8 sono vuoti. Gareggiano i piloti 1–7. |
| **8 Piloti** | 4, 6, 8 | **Rotazione per 8 Piloti** | **Livello 1 (Corrispondenza Esatta)** | Perfetta aderenza. Tutte le corsie occupate; gareggiano tutti gli 8 piloti. |
| **9 Piloti** | 4, 6, 8 | **Rotazione per 8 Piloti** | **Livello 3 (Più Vicina Inferiore)** | Gareggiano i piloti 1–8. Il pilota 9 non viene programmato. |

---

## Creazione di un Set di Rotazioni Personalizzate {: #creating-custom-rotations }

Per creare una nuova entità di set di rotazioni personalizzate:

1. Aprire il **Gestore Risorse** dal menu principale o dalla schermata di configurazione.
2. Nel pannello di sinistra, fare clic sul pulsante **Nuovo Set di Rotazioni Personalizzate** (o filtrare per **Set di Rotazioni Personalizzate** e selezionare una scheda esistente per modificarla).
3. Si aprirà l'**Editor delle Rotazioni**:
   - Durante la creazione di un nuovo set di rotazioni, l'editor mostra inizialmente una scheda di stato vuoto con istruzioni e il collegamento **Ulteriori informazioni sui set di rotazioni personalizzate** che rinvia a questa guida.
   - Digitare un **Nome Risorsa** univoco nel pannello di configurazione.
   - Selezionare la **Pista** di destinazione. La pista configura automaticamente il numero di corsie per tutte le rotazioni dell'insieme.

---

## Progettazione delle Manche e delle Corsie {: #designing-heats }

### Aggiunta di Rotazioni all'Insieme {: #adding-rotations }

1. Fare clic sul pulsante **Aggiungi Rotazione** (`+`) nella barra degli strumenti in alto per creare la prima scheda di rotazione.
2. Impostare il campo **Numero di Piloti** nell'intestazione della scheda. Questo valore stabilisce la capacità massima di piloti per quella specifica rotazione.
3. È possibile inserire facoltativamente una **Descrizione** (etichetta) nell'intestazione per identificare la rotazione (es. `EURO D18 G3-666 X>1`, `Formato Sprint` o `Esibizione`). Quando si crea una nuova rotazione, questo campo è vuoto; quando si importa un file, assume automaticamente come valore predefinito il nome del file importato.
4. La scheda conterrà automaticamente una prima manche con le corsie previste per la vostra pista.

### Aggiunta e Riordino delle Manche {: #adding-heats }

- **Aggiungi Manche:** Fare clic sull'icona `+` nell'intestazione della rotazione per inserire ulteriori manche.
- **Numero Originale della Manche:** Il sottotitolo di ogni manche mostra un contrassegno **Manche originale** indicante la sua posizione iniziale (`Manche originale: 1`, `Manche originale: 2`). Quando le manche vengono riordinate o spostate tramite trascinamento, il contrassegno originale rimane fisso per tracciarne la cronologia, mentre le nuove manche mostrano `--`.
- **Riordina Manche:** Trascinare e rilasciare le schede delle manche nella griglia per modificare la sequenza di gara.
- **Elimina Manche:** Fare clic sull'icona del cestino di una manche per rimuoverla.

### Assegnazione dei Piloti alle Corsie {: #assigning-drivers }

- **Gruppo Piloti Virtuali:** Il pannello di sinistra mette a disposizione un gruppo di piloti virtuali (`Pilota 1`, `Pilota 2`, ecc.). È possibile regolare il numero di piloti nel gruppo per generare tutte le teste di serie necessarie.
- **Pool dei Piloti di Avanzamento:** Posizionato subito sotto il gruppo dei piloti virtuali; fornisce pedine di promozione dinamica per le gare Step Up (vedere [Gare Step Up e Gradini di Progressione](#step-up-races) di seguito).
- **Evidenziazione Pilota:** Fare clic sul nome di un pilota nel gruppo piloti, nel pool di avanzamento o nella corsia di una manche per attivare/disattivare l'evidenziazione visiva. I piloti evidenziati ricevono colori distintivi da una palette animata, badge a punto e indicatori (pip) nelle intestazioni delle manche partecipanti. Le manche non partecipanti e gli altri piloti vengono attenuati per verificare a colpo d'occhio i tempi di riposo e la cadenza dei turni. È possibile evidenziare più piloti contemporaneamente; fare clic nuovamente o premere **Azzera evidenziazioni** ripristina la visualizzazione normale.
- **Trascina e Rilascia:** Trascinare le pedine dei piloti dal gruppo direttamente nelle caselle delle corsie di qualsiasi manche.
- **Scambio di Corsia:** Trascinare la pedina di un pilota da una corsia all'altra per scambiarne le posizioni.
- **Svuota Corsia:** Fare doppio clic su un pilota presente in una corsia per rimuoverlo all'istante e liberare lo slot. È inoltre possibile trascinare il pilota fuori dalla corsia per lasciarla libera.

### Assegnazione dei Gruppi {: #group-assignments }

Ciascuna scheda della manche presenta una casella di testo per il **Gruppo**:

- Assegnare manche a numeri di gruppo differenti (ad es. Gruppo 1, Gruppo 2) quando si disputano gare a gironi o per categorie.
- I piloti di gruppi distinti gareggiano separatamente e le classifiche possono essere suddivise per gruppo nelle impostazioni di gara.

### Verifica dell'Equità delle Corsie {: #lane-equality-validation }

L'equità è essenziale nello slot car racing. Race Coordinator AI verifica continuamente la distribuzione delle corsie in ciascuna rotazione:

- **Contrassegno Verde:** Indica che ciascun pilota gareggia lo stesso numero di volte su ciascuna corsia nell'arco della rotazione.
- **Contrassegno Arancione:** Indica uno squilibrio nell'assegnazione delle corsie (ad esempio, il Pilota 1 corre due volte sulla Corsia 1, ma mai sulla Corsia 4).
- **Rapporto di Equità:** Fare clic sul contrassegno di equità per visualizzare il **Rapporto Dettagliato di Equità delle Corsie**, che illustra una matrice con il numero esatto di passaggi di ciascun pilota su ciascuna corsia.

### Ordinamento e Organizzazione delle Rotazioni {: #sorting-rotations }

- **Ordina Rotazioni:** Fare clic sul pulsante **Ordina Rotazioni** (`swap_vert`) nella barra del titolo per disporre automaticamente tutte le schede di rotazione in ordine crescente secondo il numero massimo di piloti.
- **Espandi / Comprimi Tutto:** All'apertura di un set di rotazioni esistente, tutte le schede di rotazione sono inizialmente compresse per vedere facilmente cosa contiene il set. Fare clic sull'intestazione di una rotazione per aprirla o chiuderla singolarmente, oppure fare clic sul pulsante **Espandi / Comprimi Tutto** (`unfold_more` / `unfold_less`, scorciatoia `X`) nella barra degli strumenti per aprirle o chiuderle tutte insieme.

---

## Gare Step Up e Gradini di Progressione {: #step-up-races }

Race Coordinator AI supporta pienamente le **gare Step Up** (note anche come gare a scala, progressione a finali principali o bump-up) nei set di rotazioni personalizzate. In questo formato, la manifestazione è suddivisa in livelli o turni ascendenti—quali **Finale D $\rightarrow$ Finale C $\rightarrow$ Finale B $\rightarrow$ Finale A**. I piloti con teste di serie inferiori gareggiano nei primi gradini e i migliori avanzano ("Step Up") ai gradini successivi per sfidare i piloti direttamente inseriti in tali categorie superiori.

### Pool dei Piloti di Avanzamento {: #step-up-driver-pool }

La barra laterale sinistra comprende un pool dedicato all'**Avanzamento** posizionato subito sotto l'elenco dei piloti virtuali:

- **Configurazione del Numero di Avanzamenti:** Digitare il numero di posti di avanzamento desiderati nella casella **Numero di piloti**. Di base, questo valore corrisponde al numero di corsie del tracciato meno uno ($\text{numLanes} - 1$), ma può essere impostato liberamente tra 1 e 99.
- **Pedine di Avanzamento:** I piloti virtuali di avanzamento sono contraddistinti da un'icona freccia verso l'alto (`arrow_upward`) e da diciture numerate (`Avanzamento 1`, `Avanzamento 2`, ecc.).
- **Assegnazione alle Corsie:** Trascinare e rilasciare le pedine di avanzamento nelle corsie delle manche appartenenti al Gradino 2 o superiore. Nel corso della gara, tali caselle provvisorie verranno occupate automaticamente dai piloti promossi dal gradino precedente.

### Limiti di Avanzamento e Gradini {: #step-up-boundaries }

La transizione tra i vari livelli è regolata dai **Limiti di Avanzamento**:

- **Attivazione del Limite:** Ciascuna scheda di manche include un pulsante **Limite di avanzamento**. Fare clic su questo pulsante per stabilire che la manche rappresenta la manche decisiva di chiusura di quel gradino.
- **Stile Grafico:** Le manche limite vengono evidenziate tramite un apposito contrassegno attivo e un bordo colorato distintivo, facilitando l'individuazione dei punti cardine del programma.
- **Calcolo Automatico dei Gradini:** Contrassegnare una manche come limite fa scattare automaticamente tutte le manche successive di quel gruppo al gradino successivo (ad esempio, le manche del Gradino 1 avanzano a **Gradino 2**, quindi a **Gradino 3**, ecc.). Il gradino corrente viene indicato nel contrassegno del titolo della manche (`- Gradino N`).
- **Promozione Dinamica il Giorno della Gara:** Al termine della manche limite designata durante l'evento, il motore di gara elabora la classifica cumulativa del gradino e promuove all'istante i primi classificati nelle caselle `Avanzamento 1`, `Avanzamento 2`, ecc. del gradino successivo.

### Avanzamenti Variabili per Gradino {: #variable-step-ups }

Mentre le gare step up algoritmiche standard impongono un numero fisso di promozioni identico per tutte le manche (ad esempio, avanzano sempre esattamente 2 piloti), i set di rotazioni personalizzate consentono **avanzamenti variabili per gradino**:

- **Schemi di Avanzamento Personalizzati:** È possibile definire un numero differente di piloti promossi per ciascun gradino. Ad esempio:
  - **Gradino 1 (Finale D):** I migliori 2 piloti avanzano al Gradino 2 (`Avanzamento 1` e `Avanzamento 2`).
  - **Gradino 2 (Finale C):** I migliori 3 piloti avanzano al Gradino 3 (`Avanzamento 1`, `Avanzamento 2` e `Avanzamento 3`).
  - **Gradino 3 (Finale B):** Soltanto il miglior 1 pilota avanza alla Finale A (`Avanzamento 1`).
- Il motore analizza le pedine di avanzamento posizionate in ciascun gradino e promuove esattamente il numero previsto di partecipanti.

### Regole e Convalida degli Avanzamenti {: #step-up-validation }

L'editor applica verifiche rigorose per garantire la regolarità sportiva:

- **Nessun Pilota di Avanzamento nel Gradino 1:** Il Gradino 1 costituisce il turno inaugurale in cui tutti i partecipanti devono essere piloti iscritti regolarmente. Inserire un pilota di avanzamento nel Gradino 1 non è consentito poiché non esiste alcun turno precedente da cui qualificarsi. L'editor mostra un'icona di avviso (`warning`) con l'indicazione *"Il gradino 1 non può contenere piloti di avanzamento."*, e il server impedirà il salvataggio di impostazioni non conformi per il gradino 1.
- **Gruppi Indipendenti:** In presenza di più gruppi (ad esempio Gruppo 1 e Gruppo 2), le progressioni dei gradini e le promozioni dei limiti avvengono in modo totalmente autonomo all'interno di ciascun gruppo.
- **Rispetto dell'Ordine Cronologico:** Le gare step up esigono il completamento sequenziale rigoroso delle manche affinché i piloti promossi siano definiti prima dell'avvio del gradino successivo. Di conseguenza, impostazioni quali **Giri Completi di Manche** ($> 1$) e **Inverti Manche** vengono disattivate automaticamente nelle gare con promozioni per preservare l'integrità della scala.

---

## Importazione ed Esportazione delle Rotazioni {: #importing-exporting }

È possibile condividere rotazioni tra postazioni o archiviarle:

- **Esporta Intera Risorsa:** Fare clic su **Esporta** nella barra degli strumenti superiore per scaricare l'intera entità di set di rotazioni personalizzate in formato `.json`.
- **Esporta Singola Rotazione:** Fare clic sull'icona di esportazione (`upload`) nella scheda di una rotazione per esportare soltanto quella configurazione.
- **Importa Rotazioni:** Fare clic su **Importa** per caricare file `.json` o file cronologici di Race Coordinator (`.txt` in formato RC1) nella propria risorsa. La descrizione della rotazione assume automaticamente per impostazione predefinita il nome del file importato.

---

## Utilizzo dei Set di Rotazioni Personalizzate nelle Gare {: #using-in-races }

Dopo aver salvato la risorsa di set di rotazioni personalizzate:

1. Aprire l'[Editor di Gara](race-editor.md).
2. Nella sezione **Configurazione Gara** del pannello di sinistra, impostare **Formato di Rotazione Manche** su **Set di rotazioni personalizzate**.
3. Selezionare l'entità di set di rotazioni personalizzate dal menu a discesa **Set di rotazioni personalizzate**.
4. Regolare i parametri di gara:
   - **Giri Completi di Manche:** Ripete l'intera sequenza di rotazione personalizzata $N$ volte (disattivato in presenza di avanzamenti).
   - **Inverti Manche:** Inverte l'ordine delle manche per disputare la sequenza al contrario (disattivato in presenza di avanzamenti).
5. **Integrazione Step Up:** Se la rotazione personalizzata contiene limiti e piloti di avanzamento, Race Coordinator AI coordina in modo del tutto autonomo la progressione dei partecipanti tra i vari gradini. Nell'**Anteprima Manche in Tempo Reale**, i primi gradini presentano i piloti assegnati, mentre i gradini successivi mostrano pedine provvisorie destinate a popolarsi durante la gara.
6. Utilizzare il dispositivo di scorrimento **Anteprima Numero Piloti** ed esaminare l'**Anteprima Manche in Tempo Reale** nel pannello di destra per verificare le assegnazioni prima dell'evento.
