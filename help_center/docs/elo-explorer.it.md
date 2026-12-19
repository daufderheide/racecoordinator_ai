# Esplora Classifiche ELO

**Esplora ELO** consente di analizzare, verificare, simulare e reimpostare i punteggi ELO **al di fuori di una gara in corso**. È accessibile da **Setup Gara → Home → Esplora ELO**, dalla barra superiore di **Classifiche ELO** o direttamente da **Editor Stagione**, **Risultati Stagione**, **Editor Piloti** ed **Editor Gare**.

---

## Ambiti e Filtri

L'ambito e i filtri si trovano nella colonna di sinistra, sotto **Filtri**. Sotto di essi, l'elenco **Piloti in classifica** mostra ogni pilota e squadra in classifica; fai clic su uno per aprire il suo **Dettaglio Pilota**. Le quattro viste sono schede sulla destra, e ognuna mostra i risultati in riquadri che si aprono e si chiudono. Usa il pulsante **«** in cima alla colonna di sinistra per chiuderla in una barra sottile; **»** la riapre.

- **Generale**: Classifica storica complessiva su tutte le gare valide.
- **Per Gara**: Classifica ELO indipendente calcolata solo per le sessioni di uno specifico formato gara.
- **Stagione**: ELO calcolato esclusivamente sulle gare di una stagione salvata.
- **Reale / Demo e Filtri**: Separa le gare reali da quelle demo, con filtri per Piloti/Squadre, periodo attivo e ricerca.

---

## Quattro Viste di Approfondimento

1. **Classifica e Grafico**: Tabella ordinabile, esportazione CSV e grafico temporale interattivo (clicca un pilota per il **Dettaglio Pilota**, clicca una gara per **Gara per Gara**).
2. **Dettaglio Pilota**: Picco/minimo in carriera, miglior guadagno/peggior perdita, vittorie reali vs attese, grafico comparativo, registro cronologico e **Bilancio Testa a Testa**.
3. **Gara per Gara**: Registro completo delle gare valide ed escluse (Prove, Esclusa, Pre-Reset, <2 Piloti, Duplicato) con interruttore di esclusione e dettagli degli scontri.
4. **Simulatore Sfide**: Crea una griglia ipotetica per calcolare in anticipo probabilità di vittoria e punti ELO in palio.

---

## Reset Non Distruttivo e Regole

- **Reimposta ELO** *(Direttore)*: Imposta un punto di taglio temporale senza eliminare gare, record o statistiche; sempre reversibile tramite **Ripristina**.
- **Regole ELO**: Simula o salva nuovi parametri predefiniti per Fattore K, punteggio iniziale, gare provvisorie e modalità squadre/gruppi.

---

## Sincronizzazione ELO del Club (USB e Cloud) {: #community-rankings }

Per impostazione predefinita Esplora ELO funziona in **modalità PC singolo**. I direttori possono attivare **Sync Club** dall'intestazione per condividere le classifiche tra più piste o pubblicarle online:

- **Identità del club**: Inserisci il **Nome del club** (obbligatorio) e una **Località** opzionale.
- **Piloti riconosciuti per ID**: Ogni pilota ha un ID globale che viaggia con la sincronizzazione, quindi un pilota rinominato mantiene un'unica valutazione e due piloti diversi con lo stesso nome non vengono mai uniti per errore. I piloti non vengono mai uniti solo per nome: un direttore risponde alla domanda «La stessa persona?» oppure li collega incollando l'**ID Club Sync** del pilota nell'[Editor Piloti](driver-editor.it.md#club-sync-id).
- **Domande «La stessa persona?»**: Quando il Nome, il Soprannome o entrambi coincidono con un pilota di un altro PC, la finestra Sync chiede se sono la stessa persona. Fai clic su **Stessa persona** o **Persone diverse**; la risposta arriva a tutti i PC del club con la prossima sincronizzazione o file USB. Il pulsante Sync mostra quante sono in attesa («2 da controllare») e l'elenco **Piloti collegati** permette di **Scollegare** una coppia.
- **Dati di gara per il sito**: Ogni gara sincronizzata indica anche come è stata corsa (a tempo o a giri, manche), la pista e la lunghezza delle corsie, i totali di ogni pilota (giri, giro migliore, medio e mediano, costanza, giri in testa, giri e giro migliore per corsia, punti, partenze anticipate, tempo di reazione) e l'auto usata (nome, marca, classe, scala, motore; niente foto o note). Seleziona **Condividi anche ogni tempo sul giro sul sito del club** per inviare anche ogni giro; è disattivato di default. I tempi sul giro servono solo al sito: gli altri PC non li scaricano mai.
- **Pacchetto USB Offline (`.rcelo.json`)**: Esporta le gare in sospeso su chiavetta USB, importa pacchetti da altri PC o usa un PC connesso per inviare un file USB al Cloud Hub.
- **Hub Cloud / GitHub automatico**: Attiva **Cloud Hub** per inviare automaticamente le gare completate, scaricare gli aggiornamenti delle altre piste e pubblicare la classifica online (mostrata per soprannome, esattamente come calcolata da Esplora ELO):
  - **Hub ufficiale RC AI**: Lascia vuoti **URL Hub Cloud** e **Chiave di accesso** sul primo PC per registrare il club automaticamente e generare la chiave (condividila con gli altri PC del club o fai clic su **Apri sito web**).
  - **Hub personalizzato**: Inserisci il tuo URL Cloudflare Worker (`cloud/elo-sync-hub/`) e la **Chiave di accesso** per usare il tuo repository GitHub.

Vedi [Sito web delle classifiche](elo-website.md) per cosa mostra il sito, cosa condivide il tuo club e come gestire un tuo hub.
