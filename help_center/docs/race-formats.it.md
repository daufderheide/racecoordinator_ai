# Formati di Gara

## Sistemi di punteggio

Race Coordinator AI mette a disposizione regole di punteggio flessibili per gare sprint, manche a tempo e gare a segmenti:

- **Metodi di classifica manche**: Classifica per **Maggior numero di giri**, **Giro più veloce** o **Tempo totale più rapido** con spareggi personalizzabili.
- **Metodi di arrivo**: Conclusione per **Numero di giri** (distanza prefissata) o **Tempo di conto alla rovescia** (durata prefissata).
- **Modalità di arrivo e segmenti automatici**: Stabiliscono come le auto concludono la manche. Include stacco immediato della corrente (`None`), completamento della distanza prevista (`Allow`), giro singolo finale (`SingleLap`) e l'evoluto **calcolo automatico dei segmenti** (`NoneAutoSegments` e `SingleLapAutoSegments`), che assegna frazioni di giro dalla telemetria senza alcuna ispezione a piedi. Consultare [Editor di gara: Modalità di arrivo e calcolo automatico dei segmenti](race-editor.it.md#allow-finish-options).
- **Classifica generale di gara**: Aggregazione dei risultati dei piloti su tutte le manche in programma.
