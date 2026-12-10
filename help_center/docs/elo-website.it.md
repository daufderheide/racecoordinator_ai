# Sito web delle classifiche

Il **sito web delle classifiche** mostra le classifiche ELO di tutti i club che le condividono, con grafici, record e risultati delle gare: [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Ogni club ha la sua pagina, e **All drivers** elenca insieme i piloti di tutti i club.

## Portare il tuo club sul sito {: #join }

Il tuo club compare sul sito appena condivide le sue classifiche con **Sync Club**:

1. Apri **Esplora ELO** e fai clic sull'icona di sincronizzazione nella barra degli strumenti.
2. Attiva **Attiva sincronizzazione ELO del club** e **Attiva Hub Cloud**.
3. Inserisci il **Nome del club** e, se vuoi, una **Località**. Lascia vuoti **URL del Hub Cloud** e **Chiave di accesso**.
4. Fai clic su **Salva Impostazioni Sync**. L'app registra il tuo club presso l'hub ufficiale e mostra la **Chiave di accesso** del tuo club. Fai clic su **Apri sito web** per vedere la pagina del tuo club.

Per aggiungere un altro PC dello stesso club, inserisci su quel PC questa **Chiave di accesso** (con **URL del Hub Cloud** vuoto). Da quel momento ogni PC invia le sue gare dopo ogni gara, all'avvio e con **Sincronizza Ora**. Il sito si aggiorna pochi minuti dopo.

Vedi [Sincronizzazione ELO del Club](elo-explorer.md#community-rankings) per tutte le impostazioni, compreso il file USB per un PC senza internet.

## Cosa c'è sul sito {: #whats-on-it }

- **Club**: una scheda per club con il numero di piloti e di gare, e il giro più veloce.
- **La pagina di un club**: la classifica con la valutazione, la forma e la tendenza di ogni pilota, i grafici dell'andamento delle valutazioni, chi è salito e sceso di più, le giornate di gara, i record della pista per corsia, le auto più usate, i piloti più costanti, i giri, i giri in testa e i tempi di reazione, e gli ultimi risultati.
- **La pagina di un pilota**: la sua valutazione nel tempo, le sue gare, i giri migliori e le auto che ha guidato.
- **La pagina di una gara**: i risultati, e un grafico dei giri quando il club condivide i tempi sul giro. Il grafico lascia fuori la partenza da fermo e i giri con uscita di pista, quindi mostra il ritmo reale.
- **All drivers**: i piloti di tutti i club in un unico elenco.

Le valutazioni sono **esattamente quelle che mostra Esplora ELO** sul tuo PC: il sito non le ricalcola mai.

## Cosa condivide il tuo club {: #what-is-shared }

- **I piloti per soprannome**, con valutazione, gare, vittorie, podi e storico della valutazione. Contano solo le gare vere; le gare demo non vengono mai inviate.
- **I dati di gara** di ogni gara: come è stata corsa, la pista e le sue corsie, i giri di ogni pilota, il giro migliore e medio, la costanza, i giri in testa, i punti, le partenze anticipate e il tempo di reazione, e l'auto usata (nome, marca, classe, scala e motore; niente foto o note).
- **I tempi sul giro** solo se selezioni **Condividi anche ogni tempo sul giro sul sito del club** in Sync Club. È disattivato di default.

## Lo stesso pilota su più PC {: #same-driver }

Ogni PC dà ai propri piloti un proprio **ID Club Sync**, quindi la stessa persona inserita su due PC parte come due piloti. Club Sync non li unisce mai per nome. Quando i nomi coincidono, Club Sync chiede «La stessa persona?»; puoi anche collegarli tu incollando l'ID dell'altro PC nell'[Editor Piloti](driver-editor.md#club-sync-id). Una volta collegati, il sito li mostra come un unico pilota.

## Togliere un club dal sito {: #remove }

L'hub ufficiale è gestito dal team di Race Coordinator AI. Per togliere il tuo club dal sito, disattiva **Attiva Hub Cloud** e chiedilo sulla [pagina GitHub di Race Coordinator AI](https://github.com/daufderheide/racecoordinator_ai/issues).

## Un tuo hub {: #own-hub }

Un club o un gruppo di club può anche gestire un proprio hub, gratis, con un repository **GitHub** e un **Cloudflare Worker**. Una persona lo configura una volta sola; i PC di pista hanno bisogno solo dell'indirizzo dell'hub e di una chiave.

1. **Repository dei dati**: crea un repository GitHub e copiaci il contenuto della cartella `cloud/elo-sync-hub/github-repo-template/`. Rendilo **pubblico** e imposta **Settings → Pages → Source** su **GitHub Actions** se vuoi un tuo sito delle classifiche.
2. **Token di accesso**: crea un token GitHub fine-grained con **Contents: Read and write** solo su quel repository.
3. **Worker**: nella dashboard di Cloudflare, crea un Worker, incolla `cloud/elo-sync-hub/worker/index.js` e pubblicalo. Aggiungi le variabili `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (segreta) e `CLUB_KEYS_JSON` (segreta: i club e le loro chiavi di accesso).
4. **PC di pista**: in Sync Club, inserisci l'indirizzo del Worker come **URL del Hub Cloud** e la chiave del tuo club presa da `CLUB_KEYS_JSON` come **Chiave di accesso**.

Tutti i passaggi sono nel [README dell'hub su GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
