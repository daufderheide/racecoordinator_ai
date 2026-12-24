# Editor di Gara

L'**Editor gare** ti consente di creare, personalizzare e gestire le configurazioni di gara. Qui puoi configurare regole di punteggio, rotazioni delle manche, simulazioni di carburante e opzioni di gara.

---

## Panoramica e Salvataggio Automatico

L'Editor di Gara offre un'interfaccia unificata per selezionare, visualizzare, configurare e testare i formati di gara:

- **Selettore di Gara**: Situato nell'intestazione superiore accanto al titolo della pagina, questo menu a discesa elenca tutte le gare configurate e consente di passare rapidamente da una all'altra.
- **Modalità di Sola Lettura**: Per impostazione predefinita, all'apertura dell'editor vengono visualizzate le proprietà della gara, le regole di punteggio e le impostazioni in modalità di sola lettura. I campi modulo sono bloccati per prevenire modifiche accidentali, mentre le sezioni a soffietto e le anteprime delle manche rimangono interattive.
- **Modalità di Modifica**: Facendo clic sull'icona **Modifica** (matita) sulla barra degli strumenti si sbloccano tutti i controlli. Durante la modifica, il selettore di gara è bloccato.
- **Salvataggio Automatico Continuo**: Tutte le modifiche vengono salvate automaticamente in background sul server senza uscire dalla modalità di modifica.
- **Uscita dalla Modalità di Modifica**: Facendo clic sull'icona **Fine** (segno di spunta) vengono convalidate le modifiche e si torna alla modalità di sola lettura.
- **Annullamento Modifiche**: Facendo clic su Annulla vengono ripristinate tutte le modifiche all'ultima versione salvata e si esce dalla modalità di modifica.

Lo spazio di lavoro è suddiviso in due pannelli sincronizzati:

- **Pannello Sinistro (Configurazione Gara)**: Proprietà generali, formato di gara, metodi di punteggio, tipo di rotazione, opzioni di gruppo e simulazione carburante analogico/digitale.
- **Pannello Destro (Anteprima Manche dal Vivo)**: Genera dinamicamente l'elenco completo delle manche in base al tipo di rotazione attivo e al numero di piloti.

---

---

## Configurazione gara {: #race-setup }

Il pannello sinistro configura il formato base e la pista associata per la tua gara:

- **Nome gara**: Nome univoco che identifica il formato della gara nel giorno della corsa e nelle statistiche.
- **Pista**: La pista fisica associata a questa gara. Determina la disponibilità della simulazione di carburante analogico o digitale.
- **Layout**: Il layout dell'interfaccia visualizzato durante questa gara.
- **Formato rotazione manche**: Scegli tra rotazioni standard (**Round Robin**, **Scala**, **Torneo**) o sequenze personalizzate.
- **Passaggi manche**: Quante volte ogni pilota completa l'intera rotazione delle manche (`1` o più).
- **Passaggi infiniti**: Disattivato per impostazione predefinita nelle gare normali e attivato nella gara Practice predefinita. Quando abilitato, le manche si ripetono ciclo dopo ciclo per qualsiasi configurazione finché non termini la gara.
- **Manche invertite**: Inverte l'ordine delle manche per far gareggiare i piloti in sequenza inversa.
- **Anteprima numero piloti**: Mostra in tempo reale l'elenco delle manche generate in base al numero di piloti.

Il pannello destro mostra l'**Anteprima manche in tempo reale**, aggiornando l'elenco completo delle manche, le rotazioni dei piloti e le corsie mentre modifichi le impostazioni.

---

## Menu delle sezioni {: #navigation-tabs }

Il menu nella colonna di sinistra, sotto il nome della gara, elenca le impostazioni della gara in gruppi: **Gara** (Generale, Manche, Gruppi, Squadre, Crash and Learn), **Partenza e punteggio** (Metodo di partenza, Punteggio), **Punti** (Punteggio a punti, Punti stagione), **Carburante** (Carburante analogico, Carburante digitale) ed **Extra** (Ispezione tecnica). Le impostazioni seguono lo stesso ordine, con gli stessi nomi dei gruppi.

- Fai clic su una sezione per aprirla e andarci. La sezione che stai guardando è evidenziata, e la casella **Trova un'opzione** cerca tutte le opzioni di configurazione in ogni sezione per passare direttamente a qualsiasi impostazione corrispondente.
- **Sì** o **No** accanto a Gruppi, Crash and Learn, alle sezioni del carburante e all'Ispezione tecnica indica se la funzione è attiva.
- Il menu si chiude in un'unica barra **Sezioni** con la freccia a destra. La barra continua a indicare la sezione che stai guardando.
- Il pulsante **«** in cima alla colonna di sinistra chiude l'intera colonna in una barra sottile, così le schede occupano tutta la larghezza; **»** la riapre. La scelta viene ricordata per ogni editor con un menu delle sezioni.

## Schede delle sezioni {: #section-cards }

Ogni sezione è una scheda. La sua intestazione riassume le impostazioni principali in una riga, come la rotazione, il numero di manche e il tempo di avvio automatico, così vedi cosa è impostato senza aprirla. All'interno, le impostazioni sono raggruppate sotto piccoli titoli, gli interruttori sono a destra con una breve spiegazione, e giri e secondi mostrano la loro unità.

Gruppi, Crash and Learn, Carburante analogico, Carburante digitale e Ispezione tecnica hanno un interruttore nell'intestazione della scheda. Finché una funzione è spenta, la sua scheda resta chiusa; accenderla la apre. Un interruttore del carburante si può usare solo se la pista ha l'hardware del carburante corrispondente.

## Anteprima manche {: #heat-preview }

L'**Anteprima manche** in fondo alla scheda **Manche** mostra le manche della gara: una riga per manche e una colonna per corsia, nei colori delle corsie. Imposta il numero di piloti con **−** e **+**. Sono piloti di esempio: quelli veri si scelgono nella Configurazione giorno di gara.

---

## Impostazioni generali {: #general-settings }

La sezione Impostazioni generali gestisce presentazione, filtri di cronometraggio e comportamento del direttore di gara:

- **Selezione layout**: Seleziona il layout dell'interfaccia usato in gara.
- **Annunci vocali**: Avvisi vocali automatici per cambi al vertice, giri veloci, pit stop e arrivi.
- **Tempo minimo sul giro (s)**: Tempo minimo consentito per filtrare disturbi elettrici o letture errate.
- **Gialla automatica su giro minimo**: Disattivata per impostazione predefinita. Quando abilitata, un passaggio sotto il tempo minimo sul giro agisce come un pulsante di chiamata su quella corsia, entrando in Racing Yellow (se abilitato) o mettendo in pausa la manche.
- **Tempo di scivolamento (s)**: Finestra di rilevamento per gestire le auto in derapata sul traguardo.
- **Escludi giri con derapata dai record**: Quando abilitato, i giri completati con derapata sono esclusi dai record di gara, manche e pilota.
- **Practice**: Disattivato per impostazione predefinita. Abilita la modalità prove: consente di avviare senza piloti preselezionati (con segnaposto `Lane N`), cambiare pilota e azzerare singole corsie in gara, mantenere classifiche di manche/generali non valide e impostare il **Tempo** a `0` secondi per una sessione aperta. Attivando **Practice**, **Usa per la classifica piloti** viene disattivato per impostazione predefinita.
- **Usa per la classifica piloti**: attivo per impostazione predefinita. Disattivalo per le gare che non devono cambiare la classifica piloti, come qualifiche o gare per divertimento. Attivando **Practice** si disattiva per impostazione predefinita, quindi le gare di prova contano solo se lo riattivi. Cambiarlo in seguito cambia anche le gare già corse con questa gara. Vedi [Classifica ELO Piloti](elo-rankings.it.md) per i dettagli sul calcolo.
- **Regole bandiera gialla**: Sospensioni automatiche o manuali con interruzione della corrente in pista.
- **Opzioni interfaccia personalizzata**: Classifiche e widget di telemetria dedicati.

### Meccanica di Deriva e Cronometraggio del Drift {: #drifting-and-drift-timing }

Nelle gare di slot car, i modelli sono alimentati dalla tensione elettrica erogata tramite le bandelle o rotaie metalliche incorporate nella pista. Quando la corrente viene interrotta – come durante una neutralizzazione con bandiera gialla, alla fine di una manche (**Heat Over**) o al termine della gara (**Race Over**) –, le auto non si arrestano istantaneamente a velocità zero. A causa dell'inerzia fisica, della massa, dell'attrazione magnetica del motore e dell'attrito, le auto continuano a scivolare in avanti per inerzia residua anche dopo il distacco della corrente.

In Race Coordinator 2 e nel gergo dello slot racing, questo moto per inerzia a corrente spenta viene definito **"deriva"** o **"drift"**.

!!! note "Definizione di Drift nelle Slot Car"
    Nello slot racing, il termine "drift" o "deriva" **non** indica sbandate laterali in curva, testacoda o acrobazie. Indica rigorosamente l'avanzamento per inerzia in rettilineo di un'auto spinta dal moto residuo dopo lo spegnimento della corrente di pista.

Quando un'auto si avvicina al traguardo o al ponte sensori proprio nel momento in cui salta la corrente, il suo slancio può farle attraversare il sensore prima che si fermi del tutto. Race Coordinator 2 include algoritmi hardware ad altissima precisione e regole dedicate per gestire queste circostanze con totale equità sportiva.

#### La Distinzione Fondamentale: "Giro in Deriva" vs "Giro con Deriva Coinvolta"

In Race Coordinator 2 esiste una distinzione netta tra un **Giro in Deriva** (`isDrift = true`) e un **Giro con Deriva Coinvolta** (`driftInvolved = true`):

##### 1. Un "Giro in Deriva" (`isDrift = true`)
Un **Giro in Deriva** è un giro registrato fisicamente e conteggiato quando un'auto attraversa la linea del traguardo o il sensore **MENTRE la corrente di pista è SPENTA** (nello specifico durante gli stati `Paused` / bandiera gialla, `HeatOver` o `RaceOver`), entro la finestra di **Tempo di deriva** configurata.

- **Evento Fisico**: L'auto supera il traguardo per sola inerzia a corrente staccata.
- **Indicatore Visivo**: La colonna della corsia sul tabellone principale e la finestra di ispezione dei giri mostrano un contrassegno ben visibile **`DRIFT`** accanto al tempo sul giro.
- **Annuncio Vocale**: Riproduce il **Suono giro in derapata** (`driftLapAudio`) del pilota con priorità urgente (`urgent`) (es. *"Drift lap for {driver.nickname}"*).
- **Accredito del Giro**: Il giro viene conteggiato nel totale dei giri del pilota per la manche e per la classifica generale. Il tempo sul giro memorizzato somma il tempo parziale maturato prima della pausa alla frazione di secondo di scivolamento sul sensore.
- **Statistiche**: Incrementa il contatore dei giri in deriva nelle statistiche di gara (`driftLapCount`). I segmenti parziali automatici vengono azzerati.

##### 2. Un "Giro con Deriva Coinvolta" (`driftInvolved = true`, ma `isDrift = false`)
Un **Giro con Deriva Coinvolta** è un giro completato e registrato in **normali condizioni di BANDIERA VERDE con corrente attiva**, ma la cui durata totale include un intervallo di interruzione o tempo accumulato dovuto a una pausa o al passaggio tra manche.

- **Evento Fisico**: L'auto taglia il traguardo a corrente **ATTIVA** in pieno regime di gara. Tuttavia, nel corso di quel singolo giro, la corrente è stata disattivata e poi riattivata.
- **Scenari Tipici**:
    - **Pausa e Riavvio con Bandiera Gialla a Metà Giro**: Un pilota ha completato 3,2 secondi di un giro da 5,0 secondi quando scatta una bandiera gialla. La corrente viene staccata e l'auto si arresta per inerzia sul rettilineo opposto (senza attraversare il sensore: non è un giro in deriva). Il timer hardware si congela e i 3,2 secondi vengono salvati nel tempo in sospeso del pilota, contrassegnando internamente il tempo di deriva (`markDriftTime()`). Al ritorno della bandiera verde, i timer ripartono da zero. L'auto percorre i restanti 1,8 secondi sotto alimentazione e taglia il traguardo. Il tempo registrato è di 5,0 secondi ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Poiché il traguardo è stato tagliato sotto bandiera verde, **non è un Giro in Deriva** (nessun badge `DRIFT` e audio standard), ma è un **Giro con Deriva Coinvolta** perché la sua durata è stata spezzata da uno stop.
    - **Gara Continua su Più Manche (`Start at Current`)**: Nei formati a distanza progressiva (`start_at_current = true`), dove le auto si fermano dove si trovano al termine della manche e ripartono da quella posizione esatta nella manche successiva, il tempo parziale incompleto della manche precedente viene ereditato. Al completamento del primo giro della nuova manche sotto bandiera verde, quel giro incorpora il tempo della manche precedente: è un **Giro con Deriva Coinvolta**.

---

#### Le Due Opzioni di Configurazione della Gara

Nella sezione **Impostazioni generali**, Race Coordinator 2 fornisce due opzioni dedicate per regolare la deriva e l'ammissibilità ai record:

```
+---------------------------------------------------------------------------------+
| Tempo minimo sul giro (s): [ 2.0 ]   Tempo di deriva (s): [ 0.5 ]               |
|                                                                                 |
| [ ] Modalità prova    [X] Escludi giri con derapata dai record                  |
+---------------------------------------------------------------------------------+
```

##### Opzione 1: Tempo di deriva (`drift_time`)
- **Tipo di Valore**: Numero decimale in secondi (es. `0.0`, `0.5`, `1.0`, `2.0`).
- **Valore Predefinito**: `0.5` secondi.
- **Descrizione**: Definisce la finestra temporale massima immediatamente successiva a un'interruzione di corrente (bandiera gialla, fine manche, fine gara) entro cui il passaggio sul sensore viene accettato come giro valido per inerzia.

!!! warning "Piste senza Relè di Controllo Corrente"
    Se la pista non dispone di relè hardware per interrompere la corrente, la pista rimane alimentata anche durante le pause, a fine manche e a fine gara. Su queste piste, **il Tempo di deriva deve essere impostato su `0` (nessun giro in deriva)**. Altrimenti, i piloti che continuano a premere il pulsante a corsa ferma riceverebbero ingiustamente giri in deriva sotto tensione.

Al distacco della corrente, il sistema memorizza l'esatto timestamp in millisecondi. Se viene rilevato un impulso a pista ferma:

$$\Delta t = \text{Orario di Rilevamento} - \text{Orario di Arresto}$$

$$\begin{aligned}
\text{Se } \Delta t \le \text{Tempo di deriva} &\implies \textbf{Accettato come Giro in Deriva } (\text{isDrift} = \text{true}) \\
\text{Se } \Delta t > \text{Tempo di deriva} &\implies \textbf{Rifiutato e ignorato}
\end{aligned}$$

- **Perché è Indispensabile un Limite di Tempo**:
    - **Equità verso le Auto in Corsa**: Un'auto che si trovava a pochi centimetri dal traguardo al momento dello stop merita il giro se la propria inerzia la porta a tagliare il sensore un istante dopo.
    - **Protezione da Errori dei Commissari**: Senza un limite, un commissario che raccoglie un'auto uscita di pista potrebbe involontariamente farla scorrere sul sensore secondi o minuti dopo la chiamata, attribuendo un giro ingiustificato.
- **Indicazioni di Regolazione**:
    - **Piste senza relè di alimentazione**: Se la pista non include relè per staccare la corrente, **il Tempo di deriva deve essere impostato su `0` (0.0s)** (nessun giro in deriva). La corrente non venendo mai a mancare, i piloti possono continuare a guidare; un valore superiore a zero conterebbe erroneamente questi giri a motore acceso come giri in deriva.
    - **Modelli con Magnete (HO, 1/32 con magnete)**: Il forte freno magnetico contro le bandelle metalliche ferma l'auto in pochissimo spazio. Consigliato: da `0.3` a `0.8` secondi.
    - **Modelli senza Magnete / Categorie Pesanti (1/24, piste in legno)**: L'elevata inerzia e l'assenza di magneti determinano lunghe scivolate. Consigliato: da `1.0` a `2.5` secondi.
    - **Disattivato (`0.0s`)**: Disattiva del tutto i giri in deriva; ogni impulso a corrente spenta viene cestinato.

##### Opzione 2: Escludi giri con derapata dai record (`adjust_drift_laps`)
- **Tipo di Valore**: Casella di spunta (`true` / `false`).
- **Valore Predefinito**: Disattivato (`false`).
- **Descrizione**: Stabilisce se i giri che hanno coinvolto una qualunque forma di deriva siano ammessi a concorrere per record personali, di manche, di gara o di pista.

Al completamento di un giro, il motore di gara valuta:

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Quando è attivato (`true`)**:
    - Qualsiasi giro con deriva coinvolta – sia un **Giro in Deriva** (`isDrift = true`) O un **Giro con Deriva Coinvolta** (per interruzione o passaggio manche) – viene squalificato dai record (`countTowardsRecords = false`).
    - Il giro viene escluso da:
        1. **Miglior Giro Personale del Pilota (`bestLapTime`)**: Non aggiornerà il record personale.
        2. **Miglior Giro della Manche**: Non figurerà come giro più veloce della manche.
        3. **Miglior Giro della Gara**: Non figurerà come giro più veloce della gara.
        4. **Record di Pista e di Corsia**: Non entrerà nell'albo d'oro storico della pista.
        5. **Annunci Audio di Record**: Gli avvisi celebrativi per record e giri veloci vengono tacitati.
    - **Nota Fondamentale**: Il giro **continua a contare al 100% per i giri percorsi dal pilota, la posizione nella manche e la classifica di gara**. Viene negato solo il riconoscimento statistico di record.
- **Quando è disattivato (`false`)**:
    - Qualsiasi giro che soddisfi il tempo minimo può stabilire record, anche se ha attraversato una pausa o è stato completato a motore spento scivolando per inerzia.
- **Perché i Campionati Ufficiali Attivano Questa Opzione**:
    - I giri interrotti alterano le temperature di motori e gomme; ripartire da fermi altera il ritmo rispetto a un giro lanciato a piena velocità sotto bandiera verde.
    - Anche il passaggio a motore spento sul traguardo riflette una dinamica anomala.
    - Questa impostazione garantisce che i record della pista rappresentino esclusivamente giri perfetti, continui e a pieno regime.

---

#### Tabella Comparativa di Riepilogo

| Caratteristica / Comportamento | Giro Regolare con Bandiera Verde | Giro in Deriva (`isDrift = true`) | Giro con Deriva Coinvolta (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Corrente sulla Pista al Traguardo** | **ACCESA** (Bandiera Verde) | **SPENTA** (Gialla, Fine Manche/Gara) | **ACCESA** (Bandiera Verde) |
| **Condizione di Rilevamento Sensore** | A piena potenza di gara | Per inerzia entro il `drift_time` | A potenza dopo una pausa o cambio manche |
| **Flag nei Dati `isDrift`** | `false` | `true` | `false` |
| **Stato Interno `driftInvolved`** | `false` | `true` | `true` |
| **Contrassegno a Schermo** | Nessuno | Badge **`DRIFT`** nella colonna corsia | Nessuno |
| **Notifica Sonora** | Suono giro / record standard | **Suono giro in derapata** (`urgent`) | Suono giro standard (nessun audio deriva) |
| **Valido per Totale Giri e Classifica** | **Sì** (valore pieno) | **Sì** (valore pieno) | **Sì** (valore pieno) |
| **Valido per Record (`adjust_drift_laps` = DISATTIVATO)** | **Sì** | **Sì** (se più rapido del record) | **Sì** (se più rapido del record) |
| **Valido per Record (`adjust_drift_laps` = ATTIVATO)** | **Sì** | **Escluso / Squalificato** | **Escluso / Squalificato** |

---

## Opzioni manche {: #heat-options }

La sezione Opzioni manche definisce la gestione automatica dei tempi, i cicli e la sequenza delle manche:

- **Tempo di avanzamento automatico (s)**: Secondi di attesa al termine di una manche prima di passare automaticamente alla successiva.
- **Tempo di raffreddamento per avanzamento (s)** (`auto_advance_warmup_time`): Durata con pista alimentata alla **fine dell'avanzamento automatico**, subito prima di passare alla manche successiva.
- **Tempo di avvio automatico (s)**: Ritardo del conto alla rovescia prima di avviare automaticamente la manche successiva.
- **Tempo di riscaldamento per avvio (s)** (`auto_start_warmup_time`): Durata con pista alimentata all'**inizio dell'avvio automatico**, prima che la corrente venga tolta per il conto alla rovescia di partenza.
- **Conta giri in riscaldamento/raffreddamento** (`allow_warmup_lap_counting`): Controlla la registrazione dei giri (attivo per impostazione predefinita). Quando attivo, i giri aggiornano solo la schermata della manche e non contano mai per il punteggio di manche, classifica generale o record. Quando disattivato, nessun giro viene registrato durante questo periodo.
- **Passaggi manche**: Quante volte ogni pilota completa l'intera rotazione delle manche (`1` o più).
- **Passaggi infiniti**: Disattivato per impostazione predefinita nelle gare normali e attivato nella gara Practice predefinita. Quando abilitato, le manche si ripetono ciclo dopo ciclo per qualsiasi configurazione finché non termini la gara.
- **Manche invertite**: Inverte la sequenza delle manche per gareggiare in ordine inverso.
- **Le auto restano nella loro corsia (IROC)**: disattivato per impostazione predefinita. Ogni auto resta nella sua corsia per tutta la gara e i piloti ruotano tra le corsie. Scegli l'auto di ogni corsia nella preparazione della giornata di gara, e i risultati mostrano quale pilota ha corso con quale auto. Utile solo quando il [database delle slotcar](car-editor.md) contiene auto. Vedi [Le auto restano nella loro corsia](car-editor.md#cars-in-lanes).
- **Selezione corsia pilota**: Controlla se aprire automaticamente la schermata Modifica Manche (Modify Heats) in modalità Scelta Corsia affinché i piloti possano scegliere le loro corsie:
    - **Attivato**: Apre automaticamente la schermata di modifica in modalità Scelta Corsia ogni volta che è richiesta una selezione (all'inizio della gara per le gare standard e le gare solo a gruppi, e all'inizio di ogni tappa o gruppo per le gare a tappe). Nelle gare solo a gruppi senza tappe, tutti i gruppi completano la scelta delle corsie all'inizio della gara tramite le schede dei gruppi (che mostrano quali gruppi sono completati o ancora da scegliere), evitando così di riaprire la schermata alla prima manche dei gruppi successivi. I piloti scelgono la corsia di partenza (o la posizione di riposo) in ordine di qualificazione/semina, e tutte le manche di quel gruppo vengono generate in base alle loro scelte.
    - **Disattivato** (Predefinito): Le manche procedono secondo la rotazione standard senza aprire la schermata di Scelta Corsia.
    - **Interazione con il timer di avvio automatico**: Con la selezione corsia attiva, l'eventuale timer di avvio automatico continua il conto alla rovescia mentre la schermata è aperta. Se il timer scade mentre la schermata è aperta, l'avvio automatico non si attiva; dopo la chiusura della schermata, l'utente avvia la manche manualmente.

### Tempi di riscaldamento e raffreddamento {: #warmup-cooldown-timing }

Durante **riscaldamento (Warmup)** e **raffreddamento (Cooldown)** la **corrente in pista rimane accesa** affinché i piloti possano provare e allenarsi senza incidere sul punteggio di manche, sulla classifica o sui record:

- Il **raffreddamento** avviene alla **fine dell'avanzamento automatico** (subito prima del passaggio alla manche successiva).
- Il **riscaldamento** avviene all'**inizio dell'avvio automatico** (subito dopo il passaggio, prima che la corrente scenda per il via).
- **Finestra continua di prova:** Usati insieme creano un **periodo continuo con pista alimentata** tra le manche per esercitarsi senza conteggi nel punteggio ufficiale.

---

## Regole di punteggio {: #scoring-rules }

#### Regolazioni dei Giri e del Tempo (Impatto su Classifiche e Metriche)

- **Metodo di classifica manche**: Classifica i piloti in ogni manche per **Maggior numero di giri**, **Giro più veloce** o **Tempo totale più rapido**, con spareggi configurabili.
- **Metodo di arrivo**: Stabilisce come viene determinata la fine di una manche (per **Numero di giri** o **Tempo** trascorso in secondi).
- **Consenti arrivo**: Stabilisce come le auto completano i giri quando il leader taglia il traguardo o scade il tempo (es. fine immediata, consenti a tutti di finire, giro singolo o accredito segmenti automatici). Consultare [Modalità di arrivo e calcolo automatico dei segmenti](#allow-finish-options) qui sotto per dettagli esaustivi.
- **Tempo DNF consenti arrivo (s)** (`allow_finish_dnf_time`): Disponibile per le modalità con arrivo consentito (`Allow`, `SingleLap`, `SingleLapAutoSegments`). Imposta un conto alla rovescia DNF in secondi (`0` = disabilitato) durante la fase di arrivo per evitare che auto ferme blocchino la chiusura della manche. Alla scadenza del timer DNF, la manche termina, i piloti DNF **non ricevono segmenti automatici** e il loro **tempo totale** viene aumentato del tempo trascorso dall'ultimo giro (incrementando la media sul giro per le classifiche `AVERAGE_LAP`).
- **Metodo di classifica generale**: Classifica generale della gara su tutte le manche completate per **Numero di giri**, **Giro più veloce**, **Tempo totale**, **Media sul giro** o **Punti**, con spareggi personalizzabili (incluso **Numero di giri**) e manche scartate.
- **Avanzamento a gradini (Step-Up)**: Configura la gara a scala progressiva. Il valore predefinito è `0` (disattivato). Con valori $S > 0$, le manche vengono suddivise in gradini progressivi dove i piloti dei gradini superiori attendono i qualificati promossi dai gradini inferiori.

### Gare a Scala (Step-Up)

Quando **Avanzamento a gradini (Step-Up)** è configurato con un valore intero positivo ($S > 0$), Race Coordinator 2 riorganizza manche e classifiche secondo una scala progressiva:

- **Gradini della scala**: I piloti vengono inseriti nei gradini in base alla loro testa di serie. I piloti con testa di serie inferiore gareggiano nel Gradino 1 (il gradino più basso).
- **Distribuzione dei piloti**:
  - Il gradino più basso contiene tra 2 e il numero di corsie della pista ($2 \le N_{bottom} \le L$) piloti.
  - Ciascun gradino superiore successivo contiene $L - S$ piloti assegnati e $S$ posizioni di avanzamento riservate ai qualificati del gradino precedente.
  - Il gradino superiore rappresenta la Finale, dove i migliori piloti attendono i qualificati promossi.
- **Rotazioni complete per gradino**: Ogni gradino esegue l'intera rotazione di manche configurata per la gara (es. Round Robin o rotazione personalizzata).
- **Promozione e azzeramento punteggio**: Al termine di un gradino (segnato dalla manche limite di gradino), i migliori $S$ piloti salgono al gradino successivo. Le statistiche generali dei piloti promossi vengono azzerate: solo le manche del gradino più alto raggiunto contano per la classifica generale finale.
- **Classifica generale a livelli**: I piloti dei gradini inferiori non possono mai superare i piloti dei gradini superiori nella classifica generale finale, a prescindere da giri o tempi individuali. Il vincitore del gradino finale vince la gara.
- **Gare a gruppi**: Nelle gare a gruppi con avanzamento attivo, ogni gruppo scala la propria scala in modo indipendente.
- **Supporto in Modifica manche**: Nella schermata Modifica manche, i piloti promossi e le assegnazioni di gruppo possono essere isolati tramite **schede di filtro per gruppo e livello**, le manche limite possono essere esaminate e modificate, e le manche possono essere riassegnate tra gruppi tramite menu a discesa personalizzati.

### Modalità di arrivo e calcolo automatico dei segmenti {: #allow-finish-options }

L'impostazione **Consenti arrivo** definisce il comportamento delle auto al verificarsi della condizione principale di conclusione della manche: quando il pilota di testa completa il numero di giri previsto (in gare **a giri**) o quando il timer raggiunge lo zero (in gare **a tempo**).

Nelle diverse discipline dello slot racing, i regolamenti gestiscono la conclusione delle manche in modi differenti. Alcuni staccano immediatamente l'alimentazione lasciando le auto ferme sul posto. Altri consentono agli inseguitori di completare il giro in corso, oppure assegnano frazioni di giro in base a settori o segmenti fisici tracciati sulla pista (come nelle gare commerciali a segmenti). Race Coordinator 2 supporta cinque distinte modalità di **Consenti arrivo**, incluse due opzioni avanzate che **calcolano automaticamente i segmenti frazionari senza alcuna ispezione manuale della pista**:

```
+---------------------------------------------------------------------------------+
| Consenti arrivo: [ Consenti arrivo (giro singolo) (segmenti automatici)       v]|
|   - Non consentire arrivo                                                       |
|   - Consenti arrivo                                                             |
|   - Consenti arrivo (giro singolo)                                              |
|   - Non consentire arrivo (segmenti automatici)                                 |
|   - Consenti arrivo (giro singolo) (segmenti automatici)                        |
+---------------------------------------------------------------------------------+
```

#### Le cinque modalità di arrivo

##### 1. Non consentire arrivo (`None`)
- **Principio di base**: La manche termina all'istante per tutti i piloti nell'esatto millisecondo in cui si verifica la condizione di arrivo.
- **Manche a giri**: Appena il primo pilota taglia il traguardo completando i giri previsti (`finish_value`), l'alimentazione generale della pista viene interrotta istantaneamente su tutte le corsie. Gli inseguitori mantengono solo i giri completi tagliati prima dell'interruzione.
- **Manche a tempo**: Quando il conto alla rovescia raggiunge lo zero (`raceTime <= 0`), l'alimentazione si interrompe all'istante. Vengono accreditati solo i giri completi tagliati prima dello scadere del tempo (o giri in deriva d'inerzia entro `drift_time`).
- **Alimentazione pista**: Il relè generale toglie corrente a tutte le corsie contemporaneamente.
- **Segmenti automatici**: Nessuno (`0.0`). Nessun accredito per frazioni di giro.

##### 2. Consenti arrivo (`Allow`)
- **Principio di base**: A ogni pilota attivo è consentito completare l'intera distanza o giro previsto.
- **Manche a giri**: Quando il battistrada completa i giri previsti, l'alimentazione della sua singola corsia viene spenta (**OFF**), la corsia mostra la bandiera rossa **Pilota all'arrivo** e un avviso vocale avverte il pilota. L'alimentazione rimane accesa (**ON**) per tutte le altre corsie attive. I piloti inseguitori continuano a gareggiare finché non raggiungono a loro volta il traguardo previsto. Man mano che ciascuno finisce, la rispettiva corsia si spegne. Una volta che tutti i piloti hanno tagliato il traguardo, l'alimentazione generale cade e la manche termina.
- **Manche a tempo**: Allo scadere del tempo, la corrente resta attiva su tutte le corsie. I piloti proseguono fino a tagliare il traguardo per completare il loro giro in corso. Al passaggio sul sensore, il giro viene accreditato come giro pieno, la corsia si spegne e il pilota viene contrassegnato come arrivato.
- **Alimentazione pista**: Richiede relè di corsia individuali per spegnere ogni corsia in modo indipendente.
- **Segmenti automatici**: Nessuno (`0.0`). Tutti i giri accreditati sono giri fisici interi.

##### 3. Consenti arrivo (giro singolo) (`SingleLap`)
- **Principio di base**: Al verificarsi della condizione di arrivo, tutti i piloti attivi rimanenti possono completare **esclusivamente il loro giro attualmente in corso** (un ulteriore passaggio sul sensore) e poi devono fermarsi.
- **Manche a giri**: Il battistrada completa la distanza e si ferma (la corsia si spegne). Gli inseguitori possono completare il loro giro *attuale*. Al successivo passaggio sul traguardo, il giro viene accreditato come **giro intero**, la corsia si spegne e il pilota è all'arrivo.
- **Manche a tempo**: Allo scadere del tempo, la corrente resta attiva. Ogni pilota prosegue fino a tagliare il traguardo una volta per chiudere il giro corrente, conteggiato come giro pieno.
- **Alimentazione pista**: Spegnimento individuale per corsia al passaggio di ciascun pilota sul traguardo.
- **Segmenti automatici**: Nessuno (`0.0`). Il giro finale vale 1.0 giro intero.

##### 4. Non consentire arrivo (segmenti automatici) (`NoneAutoSegments`)
- **Principio di base**: L'alimentazione si stacca immediatamente all'arrivo, ma agli inseguitori viene assegnato **automaticamente un accredito frazionario (segmenti automatici)** proporzionale alla strada percorsa nel loro giro incompleto!
- **Manche a giri**: Appena il leader vince, la corrente stacca per tutti. Il server calcola per ogni inseguitore i segmenti automatici in base al tempo trascorso nell'ultimo giro.
- **Manche a tempo**: Allo scadere del tempo, la corrente cade all'istante. Il server calcola i segmenti automatici di ciascun pilota in base al tempo trascorso prima dello zero del cronometro.
- **Alimentazione pista**: Il relè generale stacca all'istante tutte le corsie.
- **Segmenti durante le bandiere gialle / pause**: Durante una pausa per bandiera gialla in gara, il server calcola e trasmette segmenti temporanei per aggiornare la classifica live, rispecchiando le posizioni fisiche in cui le auto si sono fermate sul tracciato. Alla ripartenza sotto bandiera verde, questi segmenti temporanei vengono rimossi. Se la manche viene saltata durante la pausa, i segmenti vengono preservati per il risultato finale.

##### 5. Consenti arrivo (giro singolo) (segmenti automatici) (`SingleLapAutoSegments`)
- **Principio di base**: La soluzione ideale! Elimina la necessità di camminare lungo la pista consentendo alle auto di rientrare sul traguardo sotto tensione in totale sicurezza:
  1. Nel momento esatto in cui scatta la condizione di arrivo (tempo scaduto o vittoria del battistrada), Race Coordinator 2 **congela e acquisisce il tempo parziale esatto** di ciascun pilota attivo sul tracciato.
  2. L'alimentazione generale della pista **rimane ACCESA (ON)**.
  3. I piloti continuano a girare sotto tensione per **un ultimo giro di arrivo e decelerazione** fino alla linea del traguardo.
  4. Quando ciascun pilota transita sul sensore del traguardo:
     - Il passaggio **NON** viene conteggiato come giro intero (`lapCount` non si incrementa).
     - Il server applica la frazione di giro calcolata automaticamente ($\text{Auto-Calculated Laps}$) basandosi sul tempo parziale congelato.
     - L'alimentazione di quella specifica corsia si spegne (**OFF**), la bandiera passa a **Pilota all'arrivo** (Rossa) e l'auto si ferma in sicurezza oltre il traguardo.
     - Gli inseguitori continuano a girare finché non tagliano anch'essi il traguardo e ricevono i loro segmenti.
  5. Una volta che tutti i piloti hanno tagliato il traguardo, l'alimentazione generale si spegne e la manche termina.
- **Vantaggi per i club**:
  - Le auto non si fermano mai in punti inaccessibili, tunnel o cavalcavia.
  - Nessuno deve percorrere il circuito a piedi con una cartellina per leggere adesivi sui settori.
  - La classifica incorpora frazioni di giro precise senza ritardi né errori umani.
- **Bandera gialla durante il giro di arrivo**: Se si verifica una pausa durante il giro di arrivo, il tempo di gara rimane congelato a `0.0s`, la bandiera a scacchi resta attiva e le corsie già completate rimangono spente. Alla ripresa, l'alimentazione viene ripristinata solo per le corsie ancora in pista.

---

#### Funzionamento del calcolo automatico dei segmenti {: #auto-segments }

Nelle competizioni con punteggio a segmenti, il risultato di un pilota comprende i suoi giri completi più la frazione di pista percorsa nell'ultimo giro (es. $142{,}65\text{ giri}$).

##### Formula matematica

Race Coordinator 2 calcola l'accredito dei segmenti sul server:

$$\text{Auto-Calculated Laps} = \frac{\text{Tempo parziale}}{\text{Tempo sul giro mediano}}$$

Dove:
- **$\text{Tempo parziale}$**:
  - In `NoneAutoSegments`: Il tempo trascorso sul giro incompleto fino al distacco della corrente ($\text{timeSinceLastLap}$, corretto per eventuale superamento del timer: $\max(0, \text{timeSinceLastLap} - \text{overshoot})$).
  - In `SingleLapAutoSegments`: Il tempo esatto congelato al millisecondo in cui è scattata la condizione di arrivo ($\text{capturedPartialLapTime}$).
- **$\text{Tempo sul giro mediano}$**: La mediana matematica di tutti i giri fisici validi registrati da quel pilota su quella corsia nella manche attuale.

##### Perché il tempo mediano? (Immunità dalle anomalie)

Race Coordinator 2 adotta la **mediana** al posto della media o del giro più veloce:
- **Immune da uscite di pista e interruzioni**: Un'uscita di pista da 15 secondi altererebbe pesantemente la media, sottostimando la strada percorsa.
- **Immune da giri record isolati**: Il giro *più veloce* rappresenta un picco isolato che non rispecchia l'andatura costante.
- **Vera andatura di riferimento**: La mediana riflette con esattezza il ritmo tipico del pilota su quella corsia, offrendo una stima precisa della posizione fisica dell'auto sul circuito.

##### Regole di delimitazione e tutele

1. **Limite massimo a `0.99`**:
   $$\text{Auto-Calculated Laps} \le 0{,}99$$
   Anche se un'auto ha girato più a lungo del suo tempo mediano (per un testacoda poco prima dell'arrivo), il valore viene limitato a **`0,99`**. Un giro intero ($1{,}00$) non può mai essere assegnato senza il passaggio fisico sul sensore.
2. **Limite minimo a `0.0`**:
   $$\text{Auto-Calculated Laps} \ge 0{,}0$$
   I valori negativi sono esclusi.
3. **Nessun giro precedente / Mediana $\le 0$**:
   Se non ci sono giri validi registrati ($\text{Mediana} \le 0$), il valore assegnato è `0,0`.
4. **Piloti già all'arrivo**:
   I piloti che hanno completato l'intera distanza ricevono `0,0` segmenti.

##### Conversione in settori di pista

Nell'**Editor pista**, è possibile configurare il **Numero di sezioni pista** (`numTrackSections`, predefinito `100`), che rappresentano i riferimenti fisici segnati sulla pista:

$$\text{Auto Segments} = \text{round}(\text{Auto-Calculated Laps} \times \text{numTrackSections})$$

Su una pista con $100$ sezioni, un valore di $0{,}452$ giri corrisponde a **$45\text{ segmenti}$** (visualizzato come `45 (0,45 giri)`).

##### Totale giri regolati

$$\text{Giri regolati} = \text{Giri fisici} + \text{Giri di penalità} + \text{Giri utente} + \text{Segmenti automatici}$$

---

#### Tabella comparativa delle modalità di arrivo

| Opzione | Enum / Valore | Alimentazione al segnale di arrivo | Azione giro finale | Accredito contatore giri | Segmenti automatici | Utilizzo tipico |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Non consentire arrivo** | `None` | **Stacco immediato** (Generale) | Le auto si fermano per inerzia | Nessuno (solo giri completi) | Nessuno (`0.0`) | Gare sprint, manche a tempo a morte improvvisa |
| **Consenti arrivo** | `Allow` | **Stacco per corsia** al traguardo | Proseguire fino a completare distanza/tempo | Giro intero (+1 giro) | Nessuno (`0.0`) | Manche a pari distanza, qualifiche endurance |
| **Consenti arrivo (giro singolo)** | `SingleLap` | **Stacco per corsia** al passaggio | Completare solo il giro corrente | Giro intero (+1 giro) | Nessuno (`0.0`) | Arrivo stile NASCAR a giro singolo |
| **Non consentire (seg. automatici)** | `NoneAutoSegments` | **Stacco immediato** (Generale) | Le auto si fermano per inerzia | Nessuno (solo giri completi) | **Sì** ($\text{Tempo parziale} / \text{Mediana}$) | Gare a segmenti con stacco immediato corrente |
| **Consenti (giro singolo) (seg. auto)** | `SingleLapAutoSegments` | **Resta ATTIVA**; stacco per corsia | 1 giro di arrivo fino al traguardo | **No** (`lapCount` invariato) | **Sì** ($\text{Tempo congelato} / \text{Mediana}$) | Slot racing moderno a segmenti (senza camminare in pista) |

---

## Punteggio a punti {: #points-scoring }

La sezione Punteggio a punti configura la classifica generale basata sui punti. Quando il metodo di classifica generale è impostato su **Punti**, i piloti guadagnano punti in ogni manche in base alle loro posizioni di arrivo e ai criteri di bonus, e la classifica generale viene ordinata in base ai punti totali.

> [!NOTE]
> Questa sezione è abilitata solo quando il **Metodo di classifica generale** è impostato su **Punti**. Quando viene selezionato un altro metodo, la sezione viene disabilitata con l'indicazione "Non è una gara a punti".

- **Punti posizione manche**: Assegna i punti attribuiti per le posizioni di arrivo (o per corsia) in ciascuna singola manche (ad es. 3 punti per il 1°, 2 per il 2°, 1 per il 3°, 0 per il 4°).
- **Bonus generali**:
    - *Giro più veloce*: Punti bonus assegnati al pilota che registra il giro singolo più veloce dell'intera gara.
    - *Giro più veloce per corsia*: Punti bonus assegnati al pilota più veloce su ciascuna singola corsia.
    - *Giro in testa*: Punti bonus assegnati per aver condotto almeno un giro nel corso della gara.
    - *Maggior numero di giri in testa*: Punti bonus assegnati al pilota che ha condotto più giri in totale.
    - *Limite di un solo bonus*: Limita ciascun pilota a un massimo di un bonus generale (il valore più alto).
- **Bonus manche**:
    - *% di riporto*: Percentuale dei giri della manche aggiunta al punteggio della manche.
    - *Giro più veloce*: Punti bonus per il giro più veloce in una manche.
    - *Giro in testa*: Punti bonus per aver condotto un giro in una manche.
    - *Maggior numero di giri in testa*: Punti bonus per aver condotto più giri in una manche.
    - *Limite di un solo bonus*: Limita ciascun pilota a un massimo di un bonus per manche.
- **Criteri di spareggio**: In caso di parità di punti totali, la classifica viene decisa mediante criteri configurabili, tra cui **Numero di giri**, **Tempo del giro più veloce**, **Tempo mediano sul giro**, **Tempo medio sul giro** e **Tempo totale**.

---

## Gruppi {: #groups-and-stages }

La sezione **Gruppi** divide i piloti in gruppi di gara indipendenti (ad esempio categorie o batterie A/B). I piloti di ogni gruppo disputano le proprie manche in modo autonomo secondo la rotazione configurata e non gareggiano in pista contro piloti di altri gruppi:

- **Abilita gruppi**: Attiva o disattiva la divisione in gruppi per la gara.
- **Gruppi massimi**: Imposta il numero massimo di gruppi consentiti per la gara.
- **Min. Avanzamento**: Posiziona automaticamente i migliori piloti di ogni gruppo ai vertici della classifica generale.
- **Bilancia Teste di Serie**: Distribuisce automaticamente i piloti in modo uniforme tra tutti i gruppi.
- **Consenti corsie vuote**: Consente di disputare manche con corsie libere quando i gruppi non coprono tutte le corsie.
- **Forza multiplo del massimo**: Garantisce che il totale delle manche sia un multiplo della capacità massima del gruppo.
- **Interleave Heats di Gruppo**: Alterna le manche tra i diversi gruppi anziché completare un intero gruppo prima di passare al successivo.
- **Nomi dei gruppi**: Assegna nomi personalizzati a ciascun gruppo (es. Pro, Semi-Pro, Gruppo A/B/C).

---

## Metodi di partenza {: #start-methods }

Attiva **Bandiera gialla in movimento** per iniziare la fase di cautela con il pulsante principale, un pulsante di corsia, il widget Track Call o la barra spaziatrice. Il cronometro e il conteggio dei giri continuano. Usa il pulsante principale, il widget o la barra spaziatrice per tornare al verde. Usa **Pausa** nel menu Controllo gara per interrompere l’alimentazione. La pista resta alimentata durante la cautela e i piloti rallentano da soli.

Alla fine della bandiera gialla, RC2 esegue prima un conto alla rovescia fino al verde. Il banner mostra i secondi rimanenti, le bandiere gialle restano e la manche continua. Imposta la durata in **Conto alla rovescia per il verde (s)**; con `0` si torna subito al verde. Una chiamata pista durante il conto alla rovescia mantiene la gialla.

La sezione Metodi di partenza imposta l'avvio delle manche, il posizionamento in pista e le penalità di partenza:

- **Tempo di partenza / ripartenza (s)**: Durata del conto alla rovescia prima di avviare o riprendere una manche.
- **Ritardo casuale (s)**: Ritardo casuale applicato al conto alla rovescia per impedire partenze anticipate.
- **Partenza dietro il sensore**: Richiede che le auto siano posizionate dietro il traguardo al giro zero.
- **Partenza da posizione attuale**: Consente alle auto di ripartire dalla loro posizione fisica in pista dopo una pausa.
- **Partenze lanciate**: Mantiene la corrente attiva all'avvio per consentire un'accelerazione immediata.
- **Riavvia su falsa partenza**: Arresta e riavvia automaticamente il conto alla rovescia se viene rilevata una falsa partenza.
- **Penalità falsa partenza**: Deduzioni di giri o penalità di tempo per chi anticipa il semaforo verde.
---

## Opzioni gara a squadre {: #team-racing }

La sezione Opzioni gara a squadre abilita formati endurance con più piloti per squadra:

- **Modalità gara a squadre**: Abilita il punteggio a squadre in cui i piloti condividono le manche.
- **Strategia di rotazione piloti**: Alterna automaticamente i piloti a rotazione nel corso delle manche.
- **Cambi pilota a metà manche**: Consente ai piloti di darsi il cambio durante i pit stop o a determinati giri.
- **Limiti di turno (stint)**: Durata minima e massima di guida per pilota.
- **Cambi obbligatori**: Numero minimo di soste e cambi pilota per manche o gara.

---

## Editor gare - Simulazione carburante analogico {: #analog-fuel-simulation }

Il carburante analogico simula il consumo **su base giro**. Poiché le piste analogiche rilevano le vetture al passaggio sulla linea del traguardo, il carburante viene calcolato e detratto al completamento di ogni giro.

#### Opzioni di configurazione

- **Abilita carburante analogico**: Interruttore principale per il monitoraggio analogico. Se deselezionato, la simulazione del carburante è disabilitata e le auto corrono senza restrizioni.
- **Tipo di consumo carburante**: Determina la curva matematica utilizzata per calcolare il consumo in base al ritmo sul giro:
    - **Lineare**: Il consumo scala linearmente con il tempo sul giro. Giri più veloci consumano più carburante, mentre giri due volte più lenti consumano la metà del carburante base.
    - **Quadratico**: Il consumo scala con l'inverso del quadrato del tempo sul giro, penalizzando pesantemente i giri molto veloci.
    - **Cubico**: Il consumo cresce vertiginosamente nei giri veloci, penalizzando drasticamente chi spinge per tempi record.
    - **Curva personalizzata**: Consente di modellare interattivamente la curva punto per punto direttamente sul grafico SVG.
- **Tempo più rapido (s)**: Il tempo sul giro più rapido previsto per la pista e la categoria di vetture (in secondi).
- **Tempo più lento (s)**: Il tempo sul giro più lento (in secondi) per il consumo minimo di carburante.
- **Consumo max di carburante per giro più rapido**: Unità di carburante consumate per giro quando si guida al **Tempo più rapido** o più veloce.
- **Consumo min di carburante per giro più lento**: Unità di carburante consumate per giro quando si guida al **Tempo più lento** o più lento.
    - Per tempi sul giro compresi tra il tempo più rapido e quello più lento, il consumo varia gradualmente in base al **Tipo di consumo** selezionato (Lineare, Quadratico, Cubico o Curva personalizzata).
- **Capacità**: Il volume totale del serbatoio in unità arbitrarie (ad es. 100).
- **Livello iniziale (%)**: Percentuale di carburante disponibile nel serbatoio all'inizio di una manche (ad es. 100% per serbatoio pieno, o meno per gare sprint o con handicap).
- **Velocità di rifornimento (%/s)**: Velocità di immissione del carburante durante una sosta ai box, espressa in percentuale della capacità totale ripristinata al secondo.
- **Ritardo sosta ai box (s)**: Tempo di attesa stazionario obbligatorio in secondi prima che inizi il rifornimento una volta entrati nella pit lane.
- **Reimposta carburante all'avvio della manche**:
    - **Selezionato**: Il livello di carburante di ogni pilota viene reimpostato al **Livello iniziale** configurato all'avvio di ogni manche.
    - **Deselezionato**: Il carburante residuo viene trasferito tra le manche lungo le rotazioni, richiedendo una gestione strategica per l'intera gara.
- **Azione carburante esaurito**: Penalità inflitta al pilota che esaurisce il carburante (livello raggiunge 0):
    - **Non contare giri**: L'auto continua a correre alimentata, ma i giri completati con serbatoio vuoto non vengono accreditati finché non entra ai box per rifornire.
    - **Termina manche**: La manche si conclude immediatamente per quella vettura, l'alimentazione della corsia viene staccata e il pilota viene classificato.
    - **Intermittenza potenza (Power Stutter)**: Simula i sussulti del motore senza carburante accendendo e spegnendo rapidamente la corrente sulla corsia.
        - *Richiede relè di corsia*: Selezionabile solo se l'interfaccia della pista dispone di relè dedicati per il controllo dell'alimentazione per singola corsia.
        - **Tempo acceso (s)**: Durata in cui la corsia resta alimentata in ogni impulso.
        - **Tempo spento (s)**: Durata in cui la corrente viene interrotta in ogni impulso.

#### Soste ai box e tempo di gara nel carburante analogico

Per evitare che il tempo trascorso fermi ai box venga interpretato come un giro eccessivamente lento (il che ridurrebbe erroneamente il consumo), Race Coordinator 2 traccia il **tempo di rifornimento accumulato**. Il tempo trascorso fermi nella corsia box viene sottratto dalla durata totale del giro prima del calcolo del consumo:

$$\text{Tempo di gara} = \text{Tempo sul giro} - \text{Tempo di rifornimento accumulato}$$

#### Anteprime grafiche (Analogico)

- **Confronto multimodello simultaneo**: Tutti e 3 i modelli matematici predefiniti (**Lineare**, **Quadratico** e **Cubico**) vengono tracciati contemporaneamente su entrambi i grafici. Il modello selezionato è evidenziato in grassetto con un bagliore brillante, mentre gli altri modelli rimangono visibili come linee di riferimento attenuate (~40% di opacità).
- **Consumo carburante per giro**: Mostra le unità esatte consumate nello spettro dei tempi sul giro (dal Tempo più rapido al Tempo più lento). In modalità Curva personalizzata, maniglie trascinabili e pulsanti di ripristino consentono modifiche istantanee mentre i 3 modelli base rimangono visibili per il confronto.
- **Tempo prima della sosta**: Stima il tempo totale di gara (o giri) prima dell'esaurimento del carburante a un ritmo costante su tutti i modelli.
- **Legenda interattiva e visibilità**: Fai clic con il tasto sinistro su qualsiasi curva nella legenda per attivarla o disattivarla. Nascondere una curva ricalcola dinamicamente la scala degli assi per esaminare più da vicino le curve rimanenti.
- **Schede comparative al passaggio del mouse**: Il passaggio del mouse su ciascun grafico mostra la telemetria comparativa di tutte le curve visibili nel punto esaminato, con campioni di colore, valori e l'indicatore `(Attivo)` sul modello selezionato.

---

---

## Editor gare - Simulazione carburante digitale {: #digital-fuel-simulation }

Il carburante digitale simula il consumo **continuamente in tempo reale** in base alla telemetria dell'acceleratore trasmessa dai controller e decoder digitali.

#### Consumo continuo guidato dall'acceleratore

A differen

---

## Punteggio di stagione {: #season-scoring }

La sezione Punteggio di stagione stabilisce la distribuzione dei punti per i campionati:

- **Tabella punti per posizione**: Punti assegnati per ciascuna posizione di arrivo (es. 25 al 1°, 18 al 2°, ecc.).
- **Punti manche**: Punti opzionali assegnati per i singoli risultati di manche oltre alla classifica generale.
- **Punti bonus**:
    - *Giro più veloce*: Punti extra al pilota con il giro più veloce della gara.
    - *Pole position*: Punti bonus per il miglior tempo in qualifica.
    - *Più giri in testa*: Punti bonus per chi ha condotto il maggior numero di giri.
    - **Classifica campionato**: Somma automatica dei punti stagionali con supporto per le gare scartate.

---

## Crash and Learn {: #crash-and-learn }

Il pannello **Crash and Learn (CNL)** configura regole e penalità per uscite di pista (crash) durante una gara:

- **Abilita Crash and Learn**: Attiva o disattiva il tracciamento. Se disabilitato, tutte le impostazioni subordinate sono inattive.
- **Tempo di crash automatico (secondi)**: Soglia di tempo sul giro in secondi che attiva il rilevamento automatico di crash. Impostare su `0` per disattivare.
- **Crash massimi**: Numero di crash consentiti prima della squalifica (DQ). Se impostato su `3`, il pilota viene squalificato al 4° crash.
- **Pausa manche in caso di crash**: Attiva automaticamente una bandiera gialla (pausa) al rilevamento di un crash o premendo il pulsante di corsia.
- **Consenti più crash per giro**: Consente più crash consecutivi sullo stesso giro se il tempo limite scade più volte.
- **Azzera crash ad ogni manche**: Azzera i crash di ogni pilota all'inizio di ciascuna manche.
- **Azzera squalifica ad ogni manche**: Rimuove la squalifica all'inizio della manche successiva e azzera i crash a `0`.
- **Penalità giri per crash**: Giri dedotti dal punteggio di manche per ciascun crash.
- **Penalità tempo per crash (secondi)**: Tempo di penalità in secondi aggiunto al tempo totale della manche.
- **Percentuale punteggio per squalifica**: Percentuale del punteggio accreditata al pilota squalificato (predefinito `100%`). I piloti squalificati sono classificati dietro ai non squalificati.

---

## Verifica tecnica {: #tech-inspection-flags }

La sezione **Verifica tecnica** segnala nei risultati i piloti che potrebbero meritare una verifica tecnica, per i club che controllano le auto nelle classi ristrette. Un pilota segnalato riceve una **bandiera tecnica** nell'ultima colonna dei risultati: una bandiera nera con un disco arancione, come quella che nel motorsport richiama un'auto ai box; passa il mouse sopra per vedere quale regola è scattata e di quanto. È disattivata per impostazione predefinita, perché su una pista di casa spesso un pilota è un giro avanti.

- **Segnala i piloti per una verifica tecnica nei risultati**: attiva le segnalazioni. Se disattivato, le regole qui sotto non si applicano.
- **Mostra le segnalazioni anche dopo ogni batteria**: disattivato per impostazione predefinita: le segnalazioni compaiono solo a fine gara, così un pilota non vede arrivare una segnalazione e non rallenta nell'ultima batteria. Attivalo per mostrarle anche dopo ogni batteria, in base alla classifica fino a quel momento.
- **Il leader molto avanti al 2°**: segnala il leader quando il suo distacco dal 2° è almeno questa parte della gara (predefinito `4`%). In una gara di 60 giri, 3 giri sono il 5%, quindi le gare da 40 e 60 giri usano la stessa impostazione. Nello stesso giro, il distacco in tempo viene diviso per il giro medio del 2°. I distacchi più indietro sono lasciati alla regola del grande distacco.
- **Giro migliore molto più veloce degli altri**: segnala il pilota del giro migliore quando batte il secondo miglior giro di almeno il margine. Scegli un **Livello**: **Morbido** (2,0% più veloce), **Medio** (1,5%, predefinito) o **Rigido** (0,75%). Una percentuale più bassa è più severa. Una percentuale funziona allo stesso modo su piste corte e lunghe. Con **% personalizzata** e **Secondi personalizzati** puoi inserire un margine tuo. Un giro più veloce sotto il 60% del giro mediano del pilota viene ignorato: un rilevamento mancato o doppio ha accorciato quel giro.
- **Gruppo di testa staccato dal gruppo**: segnala i primi piloti come gruppo (da 2 fino al **Gruppo più grande**, predefinito `3`) quando l'ultimo di loro è avanti al pilota successivo di almeno questa parte della gara (predefinito `4`%).
- **Grande distacco nelle prime posizioni**: segnala un pilota nelle prime posizioni (fino al **Gruppo più grande**) che è avanti al pilota successivo di almeno questa parte della gara (predefinito `6`%), misurata con il giro medio dei due piloti. Più indietro, un'auto veloce davanti a una lenta non è un motivo per verificarla.
- **Piloti necessari per gruppo di testa e grande distacco**: le regole del gruppo di testa e del grande distacco valgono solo con almeno questo numero di piloti (predefinito `6`). In un gruppo piccolo i distacchi dipendono soprattutto dall'abilità dei piloti.
- **Molto più veloce che nelle sue gare precedenti**: segnala un pilota il cui giro mediano è più veloce almeno di questa percentuale rispetto al suo ritmo abituale (predefinito `8`%). Il suo ritmo abituale è la mediana delle sue ultime 10 partecipazioni a questa gara, e il controllo inizia quando ne ha **Gare precedenti necessarie** (predefinito `3`). Così si distingue un'auto o un motore nuovo da un pilota semplicemente veloce. Se tutto il gruppo è più veloce (pista pulita, più aderenza), si toglie prima il miglioramento abituale degli altri. Le squadre non vengono controllate.

Anche la pagina dei risultati del pilota (clic sul nome nei risultati) mostra la bandiera tecnica. Quando scatta la regola del giro migliore, quel giro riceve la bandiera tecnica nell'elenco dei giri, sulla pagina del pilota e nei risultati della batteria.

La schermata di gara non mostra la bandiera tecnica per impostazione predefinita. Per aggiungerla, metti l'elemento **Bandiera verifica tecnica** in una colonna della corsia con l'Editor UI, per esempio in un angolo del conteggio dei giri. Compare poi a fine gara, così un commissario può ritirare l'auto per la verifica. Con **Mostra le segnalazioni anche dopo ogni batteria** compare anche alla fine di ogni batteria e resta visibile fino all'inizio della successiva. Durante una batteria non viene mai mostrata, perché i distacchi cambiano di continuo mentre i piloti passano la linea.

Le segnalazioni indicano solo numeri che meritano un'occhiata; non cambiano i risultati.

---

## Esportazione e importazione configurazione gara {: #race-config-export-import }

La barra degli strumenti dell'Editor gare consente di esportare e importare configurazioni:

- **Esporta configurazione**: Esporta il modello di configurazione attuale (regole di punteggio, rotazioni, simulazioni carburante, opzioni di partenza e tabelle punti campionato) in un file `.rccfg.zip`.
- **Importa configurazione**: Consente di selezionare un file `.rccfg.zip`. Se esiste già una gara con lo stesso nome, una finestra permette di **Sovrascrivere** il modello esistente o importarlo con un suffisso rinominato automaticamente (`<nome>_1`). Da notare che i pacchetti di gara completati (`.rcpack`) importati dall'Editor stagioni o dalla Cronologia gare importano e riconciliano automaticamente anche la rispettiva configurazione di gara con le medesime opzioni di risoluzione dei conflitti (**Rinomina automaticamente**, **Sovrascrivi** o **Usa esistente**).
---

## Immagini {: #media-images }

La sezione **Immagini** configura tutte le grafiche della gara (bandiere, luci di partenza e indicatore carburante), ereditate automaticamente dalle finestre secondarie aperte durante la gara:

- **Copia e incolla immagini e audio**: Trasferisci immagini e impostazioni audio tra configurazioni di gara diverse.

---

## Audio {: #media-audio }

La sezione **Audio** configura gli effetti sonori di sistema, gli annunci vocali (TTS) e i set audio della gara. In modalità modifica, seleziona **Imposta tutto su Nessuno** per silenziare tutti gli slot audio della gara in una sola volta.

---

## Sostituzioni audio pilota {: #media-driver-audio }

La sezione **Sostituzioni audio pilota** offre le stesse opzioni di sostituzione audio per singolo pilota (giri, record, cambi leader, penalità, carburante, derapata) presenti nell'[Editor di layout](layout-editor.it.md#driver-audio), applicate a questa gara:

- **Ereditarietà predefinita**: Gli slot non impostati ereditano il profilo configurato nell'[Editor piloti](driver-editor.it.md).
- **Precedenza (`Pilota < Gara < Layout`)**: Le sostituzioni di gara si applicano al layout aperto e alle finestre secondarie, a meno che il layout non imposti esplicitamente lo stesso slot (in tal caso il layout prevale per singolo slot).
- **Azioni rapide**: In modalità modifica, seleziona **Imposta tutto su Nessuno** per silenziare tutti gli slot del pilota o **Ripristina tutto** per tornare ai profili individuali.
