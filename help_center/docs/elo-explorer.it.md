# Esplora Classifiche ELO

**Esplora ELO** consente di analizzare, verificare, simulare e reimpostare i punteggi ELO **al di fuori di una gara in corso**. È accessibile da **Setup Gara → File → Esplora ELO**, dalla barra superiore di **Classifiche ELO** o direttamente da **Editor Stagione**, **Risultati Stagione**, **Editor Piloti** ed **Editor Gare**.

---

## Ambiti e Filtri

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

## Sincronizzazione ELO del Club (USB e Cloud)

Per impostazione predefinita Esplora ELO funziona in **modalità PC singolo**. I direttori possono attivare **Sync Club** dall'intestazione per condividere le classifiche tra più piste:

- **Collegamento automatico `(Nome, Soprannome)`**: Le corrispondenze esatte vengono unite automaticamente; eventuali collisioni parziali sono mostrate nella finestra Sync.
- **Pacchetto USB Offline (`.rcelo.json`)**: Esporta le gare in sospeso su chiavetta USB, importa pacchetti da altri PC o usa un PC connesso per inviare un file USB al Cloud Hub.
- **Hub Cloud / GitHub automatico**: Configura ID Club, nome pista, chiave e URL del Hub per sincronizzare automaticamente o accodare offline.

---

## Classifica della community {: #community-rankings }

Mostra la classifica del tuo club sul sito **Race Coordinator AI Driver Rankings**, accanto agli altri club. Apri la finestra di sincronizzazione con **Club Sync** e usa la scheda **Classifica della community RC AI** in alto:

- Attiva **Condividi la nostra classifica con la community**, inserisci il **Nome del club** (e, se vuoi, una località) e fai clic su **Salva**. Il club si registra da solo; nessun account né configurazione.
- Il sito mostra i punteggi **esattamente come l'ELO Explorer**: lì non viene ricalcolato nulla. I piloti compaiono con il loro soprannome.
- L'app invia la classifica all'avvio e dopo ogni gara. **Invia ora** la invia subito e **Apri il sito** apre la pagina del tuo club.
- Disattivala per smettere di inviare. Finché il sito non è online, la scheda mostra **In arrivo**.
