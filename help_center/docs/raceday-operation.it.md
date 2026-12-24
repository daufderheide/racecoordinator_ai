# Operazioni il Giorno di Gara

## Avvio e Sospensione della Gara

Durante la giornata di gara, le operazioni in pista passano attraverso stati automatizzati controllati dal direttore di gara tramite tasti di scelta rapida, pulsanti della barra degli strumenti o pulsanti di emergenza esterni:

### Avvio delle Manche
- **Schieramento e Conto alla Rovescia**: Quando viene avviata una manche, Race Coordinator 2 fa partire un conto alla rovescia automatico (configurabile nell'editor di gara). Toni acustici e semafori visivi preparano i concorrenti.
- **Bandiera Verde**: Raggiunto lo zero, la corrente in pista si attiva e la gara entra nello stato `Racing`.
- **Tempo di Reazione**: Se "Inizia dietro al sensore" è abilitato, il primo passaggio sul traguardo registra il tempo di reazione allo scatto invece di un giro completo.

### Sospensioni e Bandiere Gialle
- **Attivazione di una Pausa**: Premendo la barra spaziatrice, cliccando sull'icona di **Pausa** o azionando un pulsante esterno, viene immediatamente esposta la bandiera gialla (`Paused`).
- **Distacco Immediato della Corrente**: I relè tolgono istantaneamente l'alimentazione per fermare i modelli.
- **Rilevamento Tempi Parziali**: Nello stesso millisecondo, l'interfaccia hardware congela il tempo parziale percorso da ciascuna auto e lo memorizza nel tempo in sospeso. Nelle gare configurate con **Segmenti automatici**, il sistema calcola e visualizza segmenti di pausa temporanei per rispecchiare in classifica live la reale posizione d'arresto delle auto sul tracciato durante la bandiera gialla.
- **Passaggio del Traguardo per Inerzia (Giri in Deriva)**: Se un'auto era prossima al traguardo quando è saltata la corrente, la sua inerzia può portarla oltre il sensore.
    - Se il sensore scatta entro la finestra di **Tempo di deriva** configurata, il passaggio è convalidato come **Giro in Deriva** (`isDrift: true`). Appare il contrassegno **`DRIFT`** sulla corsia, suona l'annuncio audio urgente e il giro viene accreditato al pilota.
    - Se scatta a tempo scaduto, l'impulso viene cestinato per evitare giri involontari causati dai commissari di pista.
    - Per tutti i dettagli, consultare [Editor di Gara: Meccanica di Deriva e Cronometraggio del Drift](race-editor.it.md#drifting-and-drift-timing).

### Riavvio della Corsa
- **Ripartenza con Bandiera Verde**: Togliendo la pausa riparte il conto alla rovescia. Con la bandiera verde, la corrente torna, i segmenti temporanei di pausa vengono azzerati e i cronometri ripartono da zero.
- **Chiusura del Giro (Giri con Deriva Coinvolta)**: Quando un'auto fermata sul circuito riprende la corsa e taglia il traguardo sotto alimentazione, il tempo finale somma il parziale pre-pausa e il tempo post-pausa. Questo è un **Giro con Deriva Coinvolta**. Se è attivo "Escludi giri con derapata dai record", il giro vale per la manche ma viene escluso dai record.

## Gestione manche e conclusione della gara {: #finishing-heats }

Quando una manche raggiunge la conclusione prevista (tempo scaduto o giri completati dal battistrada), lo schermo e l'hardware di pista rispondono in base alla modalità di **Consenti arrivo** configurata:

- **Stacco immediato alimentazione (`None` o `NoneAutoSegments`)**: La corrente cade all'istante. In modalità `NoneAutoSegments`, il server calcola immediatamente l'accredito frazionario ($\text{tempoParziale} / \text{giroMediano}$, max 0,99) per tutte le auto inseguitrici e aggiorna la classifica.
- **Giri di arrivo (`Allow` o `SingleLap`)**: La corrente resta attiva per le corsie in gara. I piloti completano i giri previsti o il loro giro finale. Al transito sul traguardo, la corsia si spegne e mostra la bandiera **Pilota all'arrivo** (Rossa).
- **Giro di arrivo con segmenti automatici (`SingleLapAutoSegments`)**: La corrente rimane accesa mentre il server congela i tempi parziali. I piloti compiono un giro finale di decelerazione. Al passaggio sul sensore, viene applicato il credito di segmenti, la corsia si spegne e l'auto si ferma in sicurezza. Una volta arrivati tutti, l'alimentazione generale cade.
- **Conto alla rovescia DNF consenti arrivo (`allow_finish_dnf_time`)**: Se configurato sopra `0`, il timer di gara mostra il conto alla rovescia DNF con **Consenti arrivo** sotto il timer durante la fase di arrivo. Se il timer DNF scade prima che un'auto ferma termini, la manche si chiude comunque, i piloti DNF non ricevono segmenti automatici e il loro tempo totale aumenta del tempo trascorso dall'ultimo giro.

Per formule complete e dettagli di configurazione, consultare [Editor di gara: Modalità di arrivo e calcolo automatico dei segmenti](race-editor.it.md#allow-finish-options).

## Regolazioni dei Giri e del Tempo

I direttori di gara possono regolare manualmente il conteggio dei giri e i tempi di manche dei piloti direttamente dalla schermata di gara per risolvere problemi sul tracciato, mancate letture dei sensori o penalità:

### Apertura della Finestra di Regolazione
- **Clic sulla cella**: Fare clic sinistro su qualsiasi cella o scheda di **Conteggio Giri** (`lapCount`, `physicalLapCount`) o **Tempo Totale** (`totalTime`, `overallTotalTime`) per quella corsia.
- **Menu Controllo gara**: Aprire il menu **Controllo gara** e selezionare **Regola sezioni di giro/tempo** per modificare qualsiasi pilota in una manche corrente, passata o non ancora iniziata in blocco.
- **Schermate dei Risultati**: Accessibile anche dalle schermate **Risultati Manche** e **Risultati Gara** per modificare le manche registrate a fine gara.

### Scorciatoie Rapide (Giri)
Facendo clic su una cella del conteggio giri interattiva:
- **`Shift + Clic Sinistro`**: Aggiunge immediatamente +0,25 giri (+1/4 di giro) senza aprire la finestra.
- **`Alt + Clic Sinistro`**: Rimuove immediatamente -0,25 giri (-1/4 di giro) senza aprire la finestra.

### Controlli nella Finestra
1. **Settori di Giro**: Inserire i settori di pista (ad es. su 100 settori per giro) per regolare il conteggio dei giri. Un'anteprima mostra la frazione di giro corrispondente (es. 25 settori = 0,25 giri).
2. **Regolazione del Tempo**: Inserire secondi positivi (penalità di tempo, es. `+5.000`) o negativi (compensazione, es. `-2.500`) con precisione al millisecondo (`0.001s`).
3. **Anteprima Tempo Totale in Tempo Reale**: La finestra calcola e mostra il tempo totale regolato del pilota prima dell'applicazione delle modifiche.

### Effetti su Classifiche e Metriche
- **Giri Regolati**: Modifica direttamente la posizione nelle classifiche per **Maggior Numero di Giri** e aggiorna i distacchi in giri (`gapLeader`, `gapPosition`). Non modifica i giri fisici effettivi, il miglior giro, il giro mediano o il passo medio fisico.
- **Tempo Totale Regolato**: Modifica la posizione nelle classifiche per **Tempo Totale Più Veloce**, agisce da spareggio per i piloti a pari giri, e aggiorna il **Tempo Medio sul Giro** ($\text{Tempo Totale Regolato} / \text{Giri Fisici}$) e i distacchi cronometrici.
- **Metriche Protette**: Il **Miglior Giro** e il **Giro Mediano** sono rigorosamente preservati dai rilevamenti fisici dei sensori e non sono mai modificati dalle regolazioni del tempo.

---

## Operazioni Crash and Learn {: #crash-and-learn-operations }

Quando una gara si svolge con **Crash and Learn (CNL)** abilitato, Race Coordinator 2 tiene traccia delle uscite di pista (crash) in tempo reale, impone limiti di uscite, assegna penalità automatiche e gestisce le squalifiche.

### Rilevamento Uscite di Pista & Pulsanti di Chiamata
- **Rilevamento Automatico dei Crash**: Se configurato e il tempo sul giro supera la soglia di **Tempo di Crash Automatico**, il sistema rileva un'uscita di pista e assegna un crash al pilota.
- **Bandiere Gialle Automatiche**: Se **Pausa manche dopo crash** è abilitato, un crash automatico scatena immediatamente una bandiera gialla e toglie corrente alla pista.
- **Crash Multipli per Giro**: Se **Consenti crash multipli per giro** è abilitato, un veicolo fermo fuori pista accumulerà un crash aggiuntivo ogni volta che trascorre la soglia temporale senza tagliare il traguardo.
- **Pulsanti di Chiamata per Corsia**: Sulle piste con pulsanti per corsia, la pressione del pulsante mette in pausa la manche e assegna un crash a quella corsia. Premere altri pulsanti durante la pausa non assegna crash aggiuntivi.

### Meccanica di Squalifica (DQ)
Quando un pilota supera il limite di **Numero Massimo di Crash** (ad esempio 4 crash con limite a 3):
- **Bandiera Nera**: Lo stato della corsia passa immediatamente a bandiera nera (`flag.disqualified`).
- **Interruzione Corrente della Corsia**: Se sono installati relè per singola corsia, l'alimentazione di quella corsia viene interrotta istantaneamente.
- **Giri Bloccati**: I rilevamenti dei sensori e i giri non vengono conteggiati per il pilota squalificato per il resto della manche.
- **Zero segmenti automatici**: Nelle gare con segmenti automatici (`NoneAutoSegments` o `SingleLapAutoSegments`), un pilota squalificato riceve $0$ segmenti automatici. Poiché un incidente o un'uscita di pista automatica ferma il pilota sul tracciato, assegnare segmenti automatici premierebbe artificialmente un pilota squalificato con un massimo di $0.99$ giri.
- **Posizione in Classifica**: Un pilota squalificato non può essere classificato davanti a piloti non squalificati nella manche. In presenza di più piloti squalificati, l'ordine è stabilito dal punteggio ridimensionato in base alla **Percentuale di Punteggio Manche per Squalifica**.

### Revisione e Regolazione di Crash e Penalità
I direttori di gara hanno pieno controllo manuale:
- **Widget Contatore Crash**: Le colonne delle corsie mostrano il conteggio dei crash della manche corrente.
- **Regolazioni Manuali**: Tramite i comandi o la finestra **Regola Settori di Giro / Tempo**, è possibile aggiungere o togliere crash.
- **Revoca della Squalifica**: Riducendo il numero di crash a o sotto il limite, la squalifica viene revocata all'istante: la bandiera torna verde, la corrente viene ripristinata e le penalità vengono ricalcolate.
- **Trasparenza delle Penalità**: I giri e i tempi di penalità accumulati vengono mostrati nella finestra di regolazione a fianco dei campi di modifica.
