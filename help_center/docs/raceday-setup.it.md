# Configurazione Giorno di Gara

La schermata di **Configurazione Giorno di Gara** è il centro di partenza di tutte le competizioni in Race Coordinator AI. Da qui configuri i piloti, scegli formati di gara e stagioni, verifichi le rotazioni e avvii gare ufficiali o dimostrative.

## Panoramica {: #overview }

L'interfaccia è suddivisa in due aree di lavoro principali:

- **Gruppo Piloti (Pannello Sinistro)**: Diviso in **Piloti Disponibili** (i piloti pronti a gareggiare) e **Piloti in Gara** (i partecipanti attivi con il loro ordine di partenza).
- **Configurazione e Controlli (Pannello Destro)**: Schede Avvio Rapido per gare recenti, selettori di gara e stagione, riepiloghi in tempo reale e pulsanti di avvio.
- **Barra dei Menu Superiore**: Cinque menu (Home, Preparazione gara, Personalizzazione, Impostazioni e Aiuto) danno accesso rapido alle gare salvate, a tutti gli editor e alle impostazioni dell'applicazione.

## Piloti Disponibili {: #available-drivers }

La sezione **Piloti Disponibili** elenca tutti i piloti e i team del database disponibili per correre:

- **Aggiungere Piloti**: Trascina un pilota nella lista di gara oppure fai doppio clic sul nome per inserirlo in fondo alla lista.
- **Ricerca e Filtri**: Filtra i piloti in tempo reale per nome o soprannome. Usa le frecce e premi Invio per aggiungere.
- **Filtri Etichette**: Filtra i partecipanti in base a etichette colorate personalizzate.
- **Gestione Piloti e Team**: Clicca sui pulsanti **Team** o **Piloti** per aprire i relativi gestori. Puoi anche fare **Cmd/Ctrl+Clic** su un pilota o team (oppure premere **Cmd/Ctrl+E** quando è selezionato) per aprirlo direttamente in modalità modifica.
- **Convalida Formazione**: I piloti selezionati non possono essere duplicati. Se un team partecipa, i suoi membri individuali vengono nascosti dall'elenco disponibili.

## Piloti in Gara {: #racing-drivers }

La sezione **Piloti in Gara** mostra i partecipanti scelti per la sessione:

- **Ordine di Partenza (Seeding)**: L'ordine nella lista stabilisce le posizioni di partenza nelle rotazioni. Trascina i piloti per riordinarli.
- **Rimuovere Piloti**: Fai doppio clic su un pilota o trascinalo fuori dalla lista per rimuoverlo dalla gara.
- **Barra delle Azioni**:
    - **Visualizza Formazione Completa**: Apre l'elenco completo del database.
    - **Aggiungi Tutti (+)**: Inserisce tutti i piloti disponibili con un solo clic.
    - **Rimuovi Tutti (-)**: Svuota l'elenco di gara.
    - **Mescola (Shuffle)**: Assegna casualmente le posizioni di partenza.
    - **Ordina per classifica**: ordina i piloti per punteggio ELO, dal più alto, così il pilota meglio classificato parte per primo. Piloti e squadre senza punteggio vanno in fondo, nell'ordine attuale. Contano solo le gare reali, mai le gare demo. Il pulsante resta disattivato finché non ci sono punteggi e almeno due partecipanti.
- **Cerca Piloti in Gara**: Cerca i partecipanti, premi **Invio** per rimuoverli oppure usa **Cmd/Ctrl+Clic** (o **Cmd/Ctrl+E** su un elemento selezionato) per modificarli direttamente.
- **Slotcar**: quando il [database delle slotcar](car-editor.md) contiene auto, ogni partecipante mostra un'icona auto: cliccala per scegliere la sua auto (una squadra può avere un'auto o una per pilota). La scelta viene ricordata per la volta successiva. Con **Le auto restano nella loro corsia** attivo, scegli invece un'auto per corsia. Vedi [Auto slot in gara](car-editor.md#car-in-race) e [Le auto restano nella loro corsia](car-editor.md#cars-in-lanes).

## Selezione Gara e Stagione {: #race-and-season-selection }

Consente di scegliere il formato di gara da disputare:

- **Selettore Gara**: Scegli gare singole o eventi a più gare. Clicca per aprire l'elenco e inizia subito a digitare per filtrare gare ed eventi per nome, usa i tasti freccia Su/Giù e Invio per selezionare, oppure premi Esc per chiudere. Ogni formato definisce rotazioni, punteggi e condizioni di arrivo.
- **Selettore Stagione**: Collega la gara a un campionato per registrare i punteggi, oppure scegli **Nessuna** per una gara singola.
- **Riepilogo Configurazione e Classifica**: Mostra dettagli di punteggio, carburante, modalità vivavoce, pista, tema o classifica del campionato.
- **Classifica ELO**: senza stagione selezionata, la scheda mostra la [classifica ELO](elo-rankings.md) di tutte le gare reali: posizione, punteggio, gare e vittorie, con **PROV** accanto a un punteggio provvisorio. Le gare demo non contano mai. Il pulsante bussola apre ELO Explorer.
- **Proiezioni**: nei layout Passaggi, Griglia e Schede, passa alla scheda **Proiezioni** per visualizzare in anteprima le previsioni pre-gara Monte Carlo (posizione prevista, probabilità di vittoria, probabilità di podio e giri o tempo attesi) per la gara e lo schieramento selezionati in base al passo storico su pista. Quando non esistono ancora gare reali sulla pista, le proiezioni utilizzano automaticamente le gare demo completate (indicate dal badge **DEMO**) ed è possibile passare tra dati reali e demo quando entrambi sono disponibili.
- **Modifica Gara Selezionata**: Clicca sull'icona della matita per modificare i parametri nell'Editor Gare.

## Gare ad Avvio Rapido {: #quick-start-races }

Sopra il selettore gara, due schede ad **Avvio Rapido** mostrano le configurazioni utilizzate più di recente per un accesso istantaneo.

## Avviare una Gara {: #starting-a-race }

Quando la formazione e il formato sono pronti, usa i pulsanti in basso a destra:

- **Avvia Gara**: Inizia l'evento ufficiale con l'hardware di rilevamento attivo (ad es. Arduino, Phidget, Trakmate).
- **Gara Demo**: Avvia una gara simulata senza sensori per collaudare grafica e suoni.
- **Rientra / Termina Gara**: Durante una gara in corso, consente di tornare alla schermata di gara o terminare la sessione.

## Barra dei Menu {: #menu-bar }

La barra dei menu superiore raggruppa tutto in base a ciò che vuoi fare. La schermata di gara usa gli stessi nomi, quindi ciò che impari qui vale anche lì.

- **Home**: Riprendi una gara salvata, apri la Cronologia gare o Esplora ELO, oppure esci dall'applicazione.
- **Preparazione gara**: Tutto ciò che serve per una gara: Piloti, Squadre, Auto slot, Piste, Formati di gara, Eventi e Stagioni, oltre a Configura gara demo.
- **Personalizzazione**: L'aspetto di Race Coordinator: l'Editor dei layout, l'Editor dei temi, Personalizza UI e la libreria degli Asset.
- **Impostazioni**: Lingua, Server, Database, aggiornamenti software, Esporta impostazioni e Importa impostazioni (un backup delle impostazioni in JSON) e i Livelli di log di client e server.
- **Aiuto**: Apri il Centro assistenza o la finestra Informazioni.
