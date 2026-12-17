# Configurazione Giorno di Gara

La schermata **Configurazione Giorno di Gara** è il punto di partenza per ogni competizione in Race Coordinator AI. Da qui gestisci i piloti partecipanti, scegli gare singole o eventi multi-gara e stagioni, carichi o recuperi gare salvate, gestisci aggiornamenti o connessione al server e avvii gare ufficiali o demo.

## Panoramica {: #overview }

La schermata è divisa in tre zone:

- **Gruppo Piloti (Pannello Sinistro)**: Diviso tra **Piloti Disponibili** (elenco completo dal database pronto a correre) e **Piloti in Gara** (partecipanti attivi nel loro ordine di partenza).
- **Configurazione e Controlli (Pannello Destro)**: Include due schede **Avvio Rapido**, selettori ricercabili per **Gara/Evento** e **Stagione**, riepiloghi in tempo reale di impostazioni, programma evento, classifica stagione o ELO, più i pulsanti di avvio (**Avvia Gara**, **Gara Demo**, **Duplica per avviare**, **Rientra / Termina**).
- **Barra dei Menu e Barra Titolo**: Menu **File**, **Gestisci**, **Opzioni**, **Aiuto** e icone in alto per **Tour guidato**, **Assistente IA**, **Centro Assistenza** e **Segnala bug**.

## Piloti Disponibili {: #available-drivers }

- **Aggiungere Piloti**: Trascina un pilota o team in **Piloti in Gara**, oppure fai doppio clic per aggiungerlo in fondo alla lista.
- **Ricerca e Scorciatoie**: Filtra in tempo reale per nome o soprannome. Usa **Freccia Su/Giù** per scorrere, **Invio** per aggiungere il pilota evidenziato, **Maiusc+Invio** (o **Ctrl+Invio**) per aggiungere **tutti** i risultati filtrati, oppure **Esc** per azzerare la ricerca.
- **Filtri Etichette**: Filtra tramite menu multi-selezione per etichette colorate. Con più etichette selezionate, il pulsante **Tutte / Qualsiasi** commuta la logica di filtro (e il tasto cancella reimposta).
- **Gestione Piloti e Team**: I pulsanti **Team** e **Piloti** mostrano i conteggi totali del database e aprono i gestori dedicati. Usa **Cmd/Ctrl+Clic** (o **Cmd/Ctrl+E** su un elemento selezionato) per modificarlo subito.
- **Convalida Formazione**: I piloti non possono essere aggiunti due volte. Se gareggia un **team**, i suoi componenti individuali vengono nascosti tra i disponibili (e viceversa).

## Piloti in Gara {: #racing-drivers }

- **Ordine di Partenza (Seeding)**: L'ordine dall'alto in basso stabilisce la partenza nelle batterie. Trascina le righe per riordinare.
- **Rimuovere Piloti**: Fai doppio clic su un partecipante o trascinalo verso **Piloti Disponibili**.
- **Barra delle Azioni**:
    - **Visualizza Formazione Completa (`visibility`)**: Apre il riepilogo della griglia selezionata.
    - **Aggiungi Tutti (`+`)**: Aggiunge tutti i piloti/team disponibili compatibili.
    - **Rimuovi Tutti (`-`)**: Svuota la formazione di gara.
    - **Mescola (`shuffle`)**: Mescola casualmente l'ordine di partenza.
    - **Ordina per classifica (`leaderboard`)**: Ordina per **punteggio ELO** decrescente (non classificati in fondo). Contano solo gare reali, mai demo; attivo con almeno due partecipanti valutati.
- **Ricerca ed Etichette in Gara**: Filtra i piloti in gara per nome o etichette (**Tutte / Qualsiasi**). Premi **Invio** per rimuovere l'elemento attivo, **Maiusc+Invio** per rimuovere tutti i filtrati, **Esc** per azzerare, o **Cmd/Ctrl+Clic** / **Cmd/Ctrl+E** per modificare.
- **Slotcar e Auto per Corsia**: Con il [database slotcar](car-editor.md), ogni iscritto mostra un pulsante auto (`directions_car`) per scegliere la vettura (o una per membro del team). Con **Le auto restano nella loro corsia** attivo, una barra inferiore permette di assegnare un'auto per corsia. Vedi [Auto slot in gara](car-editor.md#car-in-race) e [Le auto restano nella loro corsia](car-editor.md#cars-in-lanes).

## Selezione Gara e Stagione {: #race-and-season-selection }

- **Selettore Gara / Evento**: Menu ricercabile per gare singole o **Eventi** multi-gara. Digita subito per filtrare per nome, seleziona con **Su/Giù** + **Invio**, o chiudi con **Esc**.
- **Programma Evento**: Selezionando un **Evento**, appaiono il conto alla rovescia **Auto-Advance** e la tabella tappe (**#**, **Nome Gara**, **Metodo**, **Valore**, **Max Piloti** / **Illimitato**), più un avviso se la lista iscritti supera il limite.
- **Riepilogo Gara e Modifica**: Mostra **Classifica Manche**, **Classifica Generale**, **Metodo**, **Valore**, **Rotazione**, **Carburante**, **Vivavoce**, **Riscaldamento**, **Layout** e **Pista**. L'icona matita (`edit`) apre l'Editor Gare.
- **Badge di Compatibilità e Duplica per Avviare**:
    - I badge **Sola Lettura (`lock`)** o **Impostazioni Ignorate (`warning_amber`)** segnalano formati incompatibili con la pista o database attuale.
    - Se una gara non è avviabile direttamente, il pulsante **Duplica per avviare (`content_copy`)** nell'intestazione e in basso crea una copia modificabile e compatibile.
- **Stagione e Classifica ELO**: Seleziona una **Stagione** (con classifica e pulsante Modifica) oppure **Nessuna** per mostrare la [classifica ELO](elo-rankings.md) delle gare reali (`PROV` = provvisorio) e il pulsante bussola per **ELO Explorer**.

## Gare ad Avvio Rapido {: #quick-start-races }

Sopra il selettore gare, due schede **Avvio Rapido** offrono l'accesso immediato ai due formati utilizzati più di recente.

## Avviare una Gara {: #starting-a-race }

- **Avvia Gara**: Avvia la competizione ufficiale con hardware di rilevamento attivo (Arduino, Trackmate, Phidget o DS).
- **Gara Demo**: Simula una gara senza sensori fisici (configurabile in **Opzioni → Configurazione Demo**).
- **Rientra / Termina Gara**: Se una gara è già in corso sul server, sostituiscono Avvia e Demo (con conferma per terminare).

## Gare Salvate, Salvataggio Automatico e Storico {: #saved-races }

- **Ripristino Automatico**: Dopo un'interruzione imprevista durante una gara, all'avvio viene chiesto se caricare il **salvataggio automatico** (eliminato al termine regolare).
- **Carica Gara (`File → Carica Gara`)**: Elenca i file salvati con badge **Demo** e **Corrotto**, consentendo **Rinomina** (`edit`), **Elimina** (`delete`) e **Carica**.
- **Storico Gare (`File → Storico Gare`)**: Consulta i risultati delle gare concluse.
- **Esporta / Importa Impostazioni (`File`)**: Salva o ripristina le preferenze client in `racecoordinator_settings.json`.

## Aggiornamenti, Connessione Server e Accesso {: #updates-and-connection }

- **Schermata Iniziale e Disconnessione**: Mostra versioni client/server, indirizzo e il pulsante **Server** in attesa o perdita di connessione.
- **Server e Password Direttore (`Opzioni → Server`)**: Imposta IP/Porta o inserisci la **Password Direttore** quando l'autenticazione server è attiva.
- **Aggiornamenti e Canali (`Opzioni → Controlla aggiornamenti`)**: Passa tra **Alpha**, **Beta** e **Ufficiale** o verifica manualmente. Il banner in alto offre **Installa ora**, **Più tardi**, **Salta versione**, barra avanzamento con **Riprova/Annulla** e conferma downgrade.

## Barra dei Menu {: #menu-bar }

- **File**: **Carica Gara**, **Storico Gare**, **ELO Explorer**, **Esporta/Importa Impostazioni**, **Esci** (`Cmd+Q` / `Alt+F4`).
- **Gestisci**: Gestori per **Piloti**, **Team**, **Slotcar** (Anteprima), **Gare**, **Eventi**, **Stagioni**, **Piste** (avvisa se una gara è in corso), **Layout**, **Risorse** e **Database**.
- **Opzioni**: **UI Personalizzata**, **Server**, **Lingua** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Aggiornamenti / Canale**, **Configurazione Demo**.
- **Aiuto**: **Livelli di Log** (**Client**: `DEBUG`/`INFO`/`WARN`/`ERROR`; **Server**: `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **Assistente IA**, **Centro Assistenza**, **Segnala bug**, **Informazioni**.
