# Classifica ELO Piloti

Race Coordinator AI monitora il livello di ogni pilota e team tramite un **sistema di valutazione ELO**. Apri la finestra **Classifica ELO** dalla schermata di gara tramite **Finestre → Classifica ELO** (o con un pulsante personalizzato) per consultare la classifica generale, vedere la posta in gioco nella gara in corso e seguire gli aggiornamenti in tempo reale man mano che i piloti tagliano il traguardo.

Le gare demo e quelle reali hanno ciascuna la propria classifica. Durante una gara demo vedi la **classifica demo**, sotto un avviso a strisce **Dati demo**, così puoi provare l'ELO senza toccare la tua classifica reale. **Ordina per classifica** nella configurazione del giorno di gara, Club Sync e il sito delle classifiche usano sempre e solo la classifica reale. Durante una gara con **Usa per la classifica piloti** disattivato, una nota in alto indica che quella gara non cambia alcun punteggio: vedi le possibili variazioni in anteprima.

---

## Schede riepilogative

In alto vengono mostrate quattro schede informative:

- **Primo in classifica**: Il pilota o team con il punteggio ELO più alto (inclusa la proiezione live durante una gara).
- **Avanzamento gara**: Quanti partecipanti alla gara corrente hanno completato tutte le batterie previste (es. `2 / 6 Arrivati`).
- **Migliore scalata**: Il concorrente che sta guadagnando più punti ELO in base alla classifica attuale.
- **Sistema ELO**: Mostra i parametri attivi (`K=32 · Inizio 1500`).

---

## Filtri e controlli degli scontri

- **Schede ELO generale e per gara**: Con una gara attiva sono disponibili quattro schede:
  - **Generale: Tutti i piloti**: ELO globale calcolato su tutte le gare valide per tutti i piloti e team.
  - **Generale: Gara attuale**: ELO globale filtrato ai soli partecipanti della gara in corso.
  - **Questa gara: Tutti i piloti**: ELO specifico della gara calcolato esclusivamente dalle edizioni precedenti della stessa gara (a partire da `1500`) con proiezioni live.
  - **Questa gara: Gara attuale**: ELO specifico della gara filtrato ai soli iscritti alla gara attuale.
- **Espandi tutti gli scontri**: Espande o comprime gli scontri diretti per tutti i concorrenti in gara. È anche possibile fare clic su una singola riga.
- **Gara non valida per la classifica**: Se **Usa per la classifica piloti** è disattivato (predefinito per Practice), viene mostrato un avviso. **Guadagno / Perdita** e **Prob. vittoria** restano visibili come anteprima, mentre **Variazione gara** resta `0.0`.

---

## Colonne della tabella

Fai clic su un'intestazione per ordinare in modo crescente o decrescente:

| Colonna | Valore principale | Sottotesto / Badge |
| :--- | :--- | :--- |
| **Pos.** | Posizione ELO globale (`#1`, `#2`, …) | **`▲N` / `▼N`** indica le posizioni guadagnate o perse rispetto al pre-gara. |
| **Pilota** | Nome del pilota o team | **`TEAM`** per le squadre; **`PROV`** se provvisorio (`< 5` gare valide); stato **`Iscritto`**, **`In gara (batterie/totale)`** o **`Arrivato`**. |
| **Punteggio ELO** | Punteggio ELO live (`1512.3`) | **`Pre-gara → Live`** (`1521.8 → 1512.3`) durante una gara valida. |
| **Variazione gara** | Variazione ELO live (`+3.3`, `-9.5`) | **`Gara #N`** indica la posizione generale attuale nella gara. |
| **Guadagno / Perdita** | Massimo guadagno (1°) / massima perdita (ultimo) (`+14.8 / -17.2`) | **`Prev. #N`** è la posizione attesa in base alle probabilità ELO pre-gara. |
| **Storico** | Gare valide e vittorie precedenti | **`Prec.: +/-X.X`** mostra la variazione ELO dell'ultima gara completata. |

---

## Scontri diretti

Espandendo un concorrente in gara si visualizza una scheda per ciascun avversario:

- **Avversario e posizione**: Nome dell'avversario, ELO pre-gara e posizione attuale in gara (`#N`).
- **Prob. vittoria**: Probabilità di successo stimata dai punteggi ELO pre-gara.
- **Vince / Perde**: Punti ELO guadagnati battendo l'avversario o persi arrivando dietro.
- **Impatto e stato**: Contributo live del singolo confronto (`In attesa`, `Avanti`, `Dietro`, `Pari`, poi `Vinto`, `Perso`, `Pareggio` al termine di entrambi). La somma di tutti gli impatti corrisponde alla **Variazione gara**.

---

## Grafico Andamento ELO nel tempo

Sotto la tabella, il grafico mostra l'evoluzione del punteggio ELO per la scheda attiva:

- **Assi**: L'asse Y mostra il punteggio **ELO** (con linea tratteggiata di partenza) e l'asse X riporta **nome della gara** e **data / ora** di ogni gara conteggiata (inclusa la gara live).
- **Legenda interattiva**: Gli stessi controlli dei grafici dei risultati di gara/batteria:
  - **Passaggio del mouse**: Evidenzia (o visualizza in anteprima) la linea di un pilota attenuando le altre.
  - **Clic**: Attiva o disattiva la visibilità di un pilota.
  - **Doppio clic**: Isola un singolo pilota (un altro doppio clic ripristina tutti).
- **Tooltip**: Passa il puntatore sul grafico per leggere nome della gara, data/ora e variazione ELO.

---

## Calcolo ELO

I punteggi vengono calcolati sul server dallo storico delle gare (vedi [Usa per la classifica piloti](race-editor.md#general-settings)):

1. **Valore iniziale e fattore K**: Ogni nuovo pilota o team parte da **`1500.0`**. Il peso base di ogni gara è **`K = 32`**, diviso tra gli `(N - 1)` avversari ($k = \frac{32}{N - 1}$).
2. **Probabilità attesa**: $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Aggiornamento**: $S_{A,B} \in \{1.0, 0.5, 0.0\}$ per vittoria, pareggio o sconfitta; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Moltiplicatore provvisorio (`PROV`)**: Le prime **5** gare valide applicano un moltiplicatore **`2×`**.
5. **Gruppi, team e modalità Demo**: Ogni gruppo è valutato separatamente; i team hanno un proprio punteggio; le gare Demo e reali non si mescolano mai.
