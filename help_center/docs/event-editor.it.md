# Editor Eventi

L'**Editor Eventi** consente di progettare, configurare e gestire eventi multi-gara. In Race Coordinator AI, un evento collega molteplici configurazioni di gara distinte in una progressione sequenziale, come turni di qualificazione seguiti da semifinali e finali, o tornei a fasi.

## Panoramica

L'Editor Eventi riunisce la selezione e la modifica degli eventi in un'unica schermata:

- **Selettore Evento**: Situato nell'intestazione in alto accanto al titolo della pagina, questo menu a discesa elenca tutti gli eventi salvati e consente di passare rapidamente dall'uno all'altro tramite i pulsanti precedente/successivo.
- **Modalità Sola Lettura**: Di default, l'editor si apre in modalità sola lettura per impedire modifiche accidentali alle sequenze delle gare.
- **Modalità Modifica**: Facendo clic sull'icona **Modifica** (matita) nella barra degli strumenti, si sbloccano i campi di inserimento e i comandi della sequenza gare.
- **Salvataggio Automatico Continuo**: Le modifiche al nome dell'evento, alla descrizione, al tempo di avanzamento automatico e alla sequenza vengono salvate automaticamente in background.
- **Uscita dalla Modalità Modifica**: Facendo clic sull'icona **Fine Modifica** (segno di spunta), l'evento viene convalidato, i dati persistiti e la modalità di sola lettura ripristinata.

### Orientarsi {: #section-menu }

L'Editor Eventi funziona come l'[Editor di Gara](race-editor.md): il nome dell'evento, gli eventi salvati e un menu delle sezioni si trovano nella colonna di sinistra, e le impostazioni sono schede sulla destra, nel gruppo **Evento**: **Generale** e **Sequenza Gare**.

Ogni scheda mostra un riepilogo di una riga nell'intestazione; fai clic sull'intestazione per aprire o chiudere la scheda. Fai clic su una sezione del menu per aprirla e andarci.

L'elenco **Eventi salvati** sotto il nome dell'evento mostra tutti i tuoi eventi. Fai clic su un evento per aprirlo; se ci sono modifiche non salvate, ti viene chiesto prima. Con più di sei eventi compare una casella di filtro, e l'elenco si chiude su una riga come il menu delle sezioni.

Usa il pulsante **«** in cima alla colonna di sinistra per chiuderla in una barra sottile e dare alle schede tutta la larghezza; **»** la riapre. Ogni editor con un menu delle sezioni ricorda questa scelta.

---

## Azioni della Barra degli Strumenti

La barra degli strumenti superiore offre azioni indispensabili per la gestione:

- **Indietro**: Torna alla schermata precedente o a Configurazione Giorno di Gara.
- **Aggiungi Evento (+)**: Crea un nuovo modello di evento con impostazioni predefinite ed entra in modalità modifica.
- **Duplica Evento**: Clona l'evento corrente con un nuovo nome univoco.
- **Modifica / Fine Modifica**: Alterna tra Modalità Sola Lettura e Modalità Modifica (scorciatoia da tastiera: `Cmd/Ctrl+E`).
- **Elimina Evento**: Elimina definitivamente l'evento selezionato previa conferma.
- **Annulla / Ripristina**: Annulla o riapplica le ultime modifiche apportate durante la sessione.
- **Aiuto (?)**: Avvia il tour guidato interattivo che illustra ogni sezione dell'editor.

---

## Configurazione Evento {: #event-configuration }

Il nome dell'evento si trova in cima alla colonna di sinistra; la scheda **Generale** contiene la descrizione e il tempo di avanzamento automatico:

- **Nome Evento**: Un nome univoco che identifica l'evento in tutta l'applicazione e nelle classifiche.
- **Descrizione**: Un'area di testo opzionale per note, regolamenti di fase, riepiloghi o indicazioni per il torneo.
- **Tempo di Avanzamento Automatico**: Il conto alla rovescia (in secondi) da attendere dopo la fine di una gara prima di caricare e avviare automaticamente la gara successiva. Impostando questo valore a `0` si disattiva l'avanzamento automatico.

---

## Sequenza Gare {: #race-sequence }

La scheda **Sequenza Gare** gestisce l'ordine sequenziale delle gare che compongono l'evento:

- **Aggiungi Gara**: In Modalità Modifica, fai clic sul pulsante **+ Aggiungi Gara** per selezionare configurazioni salvate e aggiungerle alla sequenza.
- **Ordine di Progressione**: Le gare si svolgono in successione dall'alto verso il basso (Fase #1, Fase #2, ecc.). In Modalità Modifica, trascina l'indicatore (<span class="material-icons">drag_indicator</span>) su ciascuna scheda per riordinare le fasi.
- **Limiti di Piloti**: Ciascuna fase può limitare il numero di concorrenti ammessi:
  - **Illimitato (Tutti i Piloti)**: Tutti i piloti qualificati della fase precedente partecipano alla gara.
  - **Limite Numerico**: Specifica il numero esatto dei migliori piloti ammessi alla fase (ad es. i migliori 8 alle semifinali). Fai clic su **Illimitato** per alternare tra limite numerico e tutti i piloti.
- **Rimuovi Gara**: In Modalità Modifica, fai clic sull'icona del cestino (<span class="material-icons">delete</span>) per rimuovere una fase. Ciascun evento deve contenere almeno una gara.

