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
2. Nella colonna di sinistra, fare clic sul pulsante **Nuovo set di rotazioni personalizzate** (oppure scegliere **Set di rotazioni personalizzate** nell'elenco **Libreria** e selezionare una scheda esistente per modificarla).
3. Si aprirà l'**Editor rotazione**:
   - Un nuovo set parte vuoto, con un breve messaggio di aiuto e il collegamento **Ulteriori informazioni sui set di rotazioni personalizzate** a questa pagina.
   - Digitare un **Nome del set** univoco in cima alla colonna di sinistra.
   - Scegliere subito sotto la **Pista**. La pista stabilisce il numero di corsie di tutte le rotazioni del set.
4. Fare clic su **+ Rotazione** per aggiungere la prima rotazione (vedere [Aggiunta di Rotazioni all'Insieme](#adding-rotations)).

### Orientarsi {: #section-menu }

L'Editor rotazione ha tre colonne:

- **Sinistra:** il **Nome del set**, la **Pista**, l'elenco **Set di rotazioni salvati** e la tavolozza **Piloti** della rotazione aperta.
- **Centro:** una scheda per rotazione, la barra della rotazione aperta e la sua **griglia delle manche**.
- **Destra:** i controlli in tempo reale della rotazione aperta: **Equilibrio corsie**, **Riposo tra le manche** e **Dimensioni del campo**.

L'elenco **Set di rotazioni salvati** mostra tutti i set di rotazioni. Fare clic su un set per aprirlo; in presenza di modifiche non salvate viene chiesta prima una conferma. Con più di sei set compare una casella di filtro, e l'elenco può essere ripiegato su una sola riga.

Il pulsante **«** in cima alla colonna di sinistra la riduce a una barra sottile per lasciare più spazio alla griglia; **»** la ripristina.

---

## Progettazione delle Manche e delle Corsie {: #designing-heats }

### Aggiunta di Rotazioni all'Insieme {: #adding-rotations }

Ogni rotazione ha una propria scheda sopra la griglia, che porta il numero di piloti (ad esempio **6 piloti**). Fare clic su una scheda per aprire quella rotazione.

1. Fare clic su **+ Rotazione** dopo l'ultima scheda (oppure su `+` nella barra del titolo). La nuova rotazione riceve il numero di piloti più basso, a partire dal numero di corsie, non ancora presente nel set, e una manche vuota.
2. Impostare **Piloti** nella barra sotto le schede. È la capacità massima di piloti della rotazione; la tavolozza **Piloti** segue questo valore.
3. Facoltativamente, inserire una **Descrizione** per riconoscere la rotazione (ad es. `EURO D18 G3-666 X>1`, `Formato Sprint` o `Esibizione`). Una nuova rotazione parte vuota; una rotazione importata riceve il nome del file.
4. Fare clic su **Riempi come round robin** per sostituire le manche con un round robin: una manche per pilota, e ogni pilota avanza di una corsia a ogni manche. Con almeno tanti piloti quante corsie, ogni pilota corre una volta su ogni corsia.

La barra mostra anche il numero di manche e contiene i pulsanti **+ Manche**, **Esporta**, **Uguaglianza corsie** ed **Elimina rotazione**.

### Aggiunta e Riordino delle Manche {: #adding-heats }

La **griglia delle manche** ha una riga per manche e una colonna per corsia nel colore della corsia. Quando uno o più piloti non corrono una manche, vengono mostrati in una riga **A riposo** direttamente sotto le corsie di quella manche e possono essere cliccati per evidenziarli o trascinati su qualsiasi corsia.

- **Aggiungi manche:** fare clic su **+ Manche** nella barra della rotazione.
- **Etichetta della manche:** ogni riga mostra **Manche k**, il gruppo (e il gradino, se la rotazione usa gradini) e `#n`, il numero originale della manche. Il `#n` resta legato alla manche quando la si sposta; le nuove manche mostrano `#--`.
- **Riordina manche:** trascinare una riga tramite la maniglia (`drag_indicator`) a destra.
- **Elimina manche:** fare clic sul cestino in fondo alla riga.

### Assegnazione dei Piloti alle Corsie {: #assigning-drivers }

La tavolozza **Piloti** nella colonna di sinistra ha un gettone per ogni pilota della rotazione aperta (da 1 a N). Il piccolo **×k** su un gettone è il numero di manche che quel pilota corre. Sotto i gettoni, la riga **Avanzamento** contiene i gettoni di avanzamento (vedere [Pool dei Piloti di Avanzamento](#step-up-driver-pool)).

- **Trascina e rilascia:** trascinare un gettone su una corsia.
- **Tastiera:** fare clic su una corsia e digitare 1–9 per inserire quel pilota, oppure `s` e poi un numero per un pilota di avanzamento. Dopo un numero la selezione passa alla corsia successiva. Canc o Backspace svuota la corsia, i tasti freccia spostano la selezione ed Esc la annulla. I numeri superiori al numero di piloti della rotazione vengono ignorati.
- **Scambio:** digitando o rilasciando un pilota già presente in quella manche, i due si scambiano la corsia. Trascinare un pilota da una corsia a un'altra per scambiarli, anche tra manche diverse.
- **Svuota corsia:** fare doppio clic su una corsia per svuotarla.
- **Evidenziazione:** fare clic su un gettone (o sul nome di un pilota nei controlli a destra) per evidenziare quel pilota in tutte le manche. Le manche senza quel pilota vengono attenuate, e le manche con un pilota evidenziato mostrano un punto colorato. Si possono evidenziare più piloti, ciascuno con il proprio colore; un nuovo clic su un pilota toglie l'evidenziazione.

### Assegnazione dei Gruppi {: #group-assignments }

Ogni riga di manche ha, accanto alla maniglia, una casella numerica per il **Gruppo**:

- Assegnare manche a numeri di gruppo differenti (ad es. Gruppo 1, Gruppo 2) quando si disputano gare a gruppi.
- I piloti di gruppi distinti gareggiano separatamente e le classifiche possono essere suddivise per gruppo nelle impostazioni di gara.
- Se la rotazione usa gruppi o gradini, una barra di filtro sopra la griglia permette di mostrare un gruppo o un gradino alla volta.

### Verifica dell'Equità delle Corsie {: #lane-equality-validation }

L'equità è essenziale nello slot car racing. Race Coordinator AI verifica la distribuzione delle corsie di ogni rotazione mentre la si modifica:

- **Icona della scheda:** ogni scheda di rotazione mostra un segno di spunta verde quando ogni pilota corre ogni corsia lo stesso numero di volte, altrimenti un avviso arancione.
- **Equilibrio corsie:** il pannello in alto a destra mostra quante volte ogni pilota corre su ogni corsia. Verde è una quota uguale, arancione troppo poco (spesso 0), rosso troppo (2 o più). Sopra la tabella si legge se ogni pilota corre ugualmente su ogni corsia, oppure quanti piloti no.
- **Rapporto di uguaglianza:** fare clic su **Uguaglianza corsie** nella barra della rotazione per aprire il **Rapporto uguaglianza corsie**, che indica corsia per corsia quali piloti la corrono più o meno spesso degli altri.

### Riposo tra le manche {: #rest-between-heats }

Il pannello **Riposo tra le manche** ha una striscia per pilota con un blocco per manche; i blocchi pieni sono le manche che quel pilota corre. I vuoti mostrano quanto attende un pilota, e passando il mouse su una striscia si vede l'attesa più lunga. Così si individuano i piloti che corrono manche consecutive o attendono troppo.

### Dimensioni del campo {: #field-sizes }

Il pannello **Dimensioni del campo** indica, per ogni numero di piloti, quale rotazione del set userebbe una gara:

- **esatta:** il set ha una rotazione per esattamente quel numero di piloti.
- **k vuota/e:** si usa la rotazione più grande più vicina, e i suoi k posti pilota in eccesso corrono come corsie vuote.
- **k non corrono:** esistono solo rotazioni più piccole; si usa la più vicina e k piloti non corrono.

È la stessa regola dell'[Algoritmo di Selezione della Rotazione](#rotation-selection-algorithm). Le righe che usano la rotazione aperta sono evidenziate.

### Ordinamento e Organizzazione delle Rotazioni {: #sorting-rotations }

- **Ordina rotazioni:** fare clic sul pulsante **Ordina rotazioni per numero di piloti** (`swap_vert`) nella barra del titolo per ordinare le schede di rotazione per numero di piloti crescente (ad es. 4 piloti, poi 5, poi 6).

---

## Gare Step Up e Gradini di Progressione {: #step-up-races }

Race Coordinator AI supporta pienamente le **gare Step Up** (note anche come gare a scala, progressione a finali principali o bump-up) nei set di rotazioni personalizzate. In questo formato, la manifestazione è suddivisa in livelli o turni ascendenti—quali **Finale D $\rightarrow$ Finale C $\rightarrow$ Finale B $\rightarrow$ Finale A**. I piloti con teste di serie inferiori gareggiano nei primi gradini e i migliori avanzano ("Step Up") ai gradini successivi per sfidare i piloti direttamente inseriti in tali categorie superiori.

### Pool dei Piloti di Avanzamento {: #step-up-driver-pool }

La tavolozza **Piloti** ha, sotto i gettoni dei piloti, una riga **Avanzamento**:

- **Numero di piloti di avanzamento:** la casella numerica sulla riga **Avanzamento** stabilisce quanti gettoni di avanzamento ci sono. È impostata in modo predefinito sul numero di avanzamento più alto presente nel set di rotazioni, oppure su `2` se non ne viene usato nessuno, e può andare da 1 a 99.
- **Gettoni di avanzamento:** i piloti di avanzamento mostrano una freccia verso l'alto (`arrow_upward`) e un numero (`Avanzamento 1`, `Avanzamento 2`, ecc.).
- **Assegnazione alle corsie:** trascinare un gettone di avanzamento su una corsia del Gradino 2 o superiore, oppure fare clic sulla corsia e digitare `s` e poi il numero. Durante la gara questi posti vengono occupati dai piloti che avanzano dal gradino precedente.

### Limiti di Avanzamento e Gradini {: #step-up-boundaries }

La transizione tra i vari livelli è regolata dai **Limiti di Avanzamento**:

- **Chiudere un gradino:** passare il mouse tra due manche e fare clic su **+ termina il gradino qui**. Compare una riga viola, ad esempio *"Il gradino 1 finisce qui · i migliori salgono al gradino 2"*. La manche sopra è l'ultima di quel gradino.
- **Rimuovere un limite:** fare clic su **Rimuovi** nella riga viola.
- **Calcolo automatico dei gradini:** ogni manche dopo un limite in quel gruppo passa al gradino successivo (Gradino 1, poi **Gradino 2**, **Gradino 3**, ecc.). Il gradino compare nell'etichetta di ogni manche (`Gradino N`), e la barra di filtro permette di mostrare un gradino alla volta.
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
- **Esporta Singola Rotazione:** fare clic su **Esporta** nella barra della rotazione per esportare soltanto la rotazione aperta.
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
