# Formati di Gara

!!! note "Traduzione in sospeso"
    Questa pagina non è ancora stata tradotta in italiano. Il contenuto sarà disponibile a breve.

## Sistemi di punteggio

Race Coordinator AI mette a disposizione regole di punteggio flessibili per gare sprint, manche a tempo e gare a segmenti:

- **Metodi di classifica manche**: Classifica per **Maggior numero di giri**, **Giro più veloce** o **Tempo totale più rapido** con spareggi personalizzabili.
- **Metodi di arrivo**: Conclusione per **Numero di giri** (distanza prefissata) o **Tempo di conto alla rovescia** (durata prefissata).
- **Modalità di arrivo e segmenti automatici**: Stabiliscono come le auto concludono la manche. Include stacco immediato della corrente (`None`), completamento della distanza prevista (`Allow`), giro singolo finale (`SingleLap`) e l'evoluto **calcolo automatico dei segmenti** (`NoneAutoSegments` e `SingleLapAutoSegments`), che assegna frazioni di giro dalla telemetria senza alcuna ispezione a piedi. Consultare [Editor di gara: Modalità di arrivo e calcolo automatico dei segmenti](race-editor.it.md#allow-finish-options).
- **Classifica generale di gara**: Aggregazione dei risultati dei piloti su tutte le manche in programma.

---

## Crash and Learn (CNL) {: #crash-and-learn }

**Crash and Learn (CNL)** è un modificatore di formato di gara che penalizza le uscite di pista (crash) e incoraggia una guida disciplinata. Può essere applicato a qualsiasi formato standard (come Round Robin, Step Up, a tempo o a giri).

Quando abilitato:
- **Limiti di Crash & Squalifica**: I piloti hanno a disposizione un numero massimo di crash prima di essere squalificati (DQ) dalla manche. Ai piloti squalificati viene interrotta la corrente, mostrata la bandiera nera e assegnata una posizione inferiore ai concorrenti non squalificati.
- **Rilevamento Automatico**: Il sistema rileva automaticamente i crash in base a una soglia temporale o tramite pulsanti di chiamata per corsia.
- **Penalità Configurabili**: È possibile impostare penalità in giri, penalità in tempo o percentuali di punteggio mantenute alla squalifica.
- **Opzioni di Ripristino**: Gli organizzatori possono scegliere se ripristinare il conteggio dei crash e lo stato di squalifica all'inizio di ogni manche o mantenerli per tutta la gara.

Per tutte le opzioni di configurazione, consultare [Editor di Gara: Crash and Learn](race-editor.it.md#crash-and-learn). Per i dettagli durante la gara, consultare [Operazioni del Giorno di Gara: Operazioni Crash and Learn](raceday-operation.it.md#crash-and-learn-operations).
