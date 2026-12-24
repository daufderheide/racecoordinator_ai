# Gestione Database

Il pannello **Gestione Database** consente di organizzare, eseguire il backup, ripristinare e passare da un database SQLite indipendente all'altro in Race Coordinator 2. Ciascun database mantiene una raccolta autonoma di piloti, scuderie, piste, gare, eventi, campionati, layout dell'interfaccia e risorse multimediali.

---

## Panoramica {: #overview }

La schermata Gestione Database è organizzata come gli editor:

1. **Colonna di sinistra**: Il nome del database selezionato, l'elenco **Database salvati** e un menu delle sezioni. L'elenco mostra tutti i file di database salvati nella cartella locale dell'applicazione, con quello attivo contrassegnato come **Attivo**. Fai clic su un database per mostrarne i dettagli sulla destra. Con più di sei database compare una casella di filtro, e l'elenco si chiude su una riga come il menu delle sezioni.
2. **Schede (lato destro)**: Il database selezionato come schede nel gruppo **Database**: **Stato** (se è in uso, e il comando per passare a esso), **Contenuto** (numero di piloti, scuderie e altro) e **Archiviazione** (record di gara, gare salvate e dimensione del file). Ogni scheda mostra un riepilogo di una riga nell'intestazione; fai clic sull'intestazione per aprirla o chiuderla.
3. **Barra degli Strumenti (Intestazione superiore)**: Fornisce azioni per creare, importare, esportare, duplicare, ripristinare o eliminare i database.

Usa il pulsante **«** in cima alla colonna di sinistra per chiuderla in una barra sottile; **»** la riapre.

---

## Statistiche del Database {: #database-statistics }

Quando si seleziona un database dall'elenco, le schede **Contenuto** e **Archiviazione** mostrano le statistiche in tempo reale e l'occupazione del disco:

| Metrica | Descrizione |
| :--- | :--- |
| **Piloti** | Numero totale di profili pilota configurati. |
| **Scuderie** | Numero totale di scuderie da corsa. |
| **Auto slot** | Numero totale di auto slot. |
| **Piste** | Numero totale di configurazioni di pista e interfacce hardware. |
| **Gare** | Numero totale di formati di gara e rotazioni delle manche. |
| **Eventi** | Numero totale di eventi multi-round. |
| **Campionati** | Numero totale di campionati stagionali e schemi di punteggio. |
| **Risorse** | Numero totale di immagini, clip audio, set di immagini, set audio e rotazioni. |
| **Record di Gara** | Numero di registrazioni dei risultati delle gare completate e relativo spazio su disco (in MB). |
| **Gare Salvate** | Numero di sessioni di gara salvate in corso o in pausa e relativo spazio su disco (in MB). |
| **Dimensione Totale** | La dimensione effettiva del file di database SQLite su disco (in MB). |

---

## Cambio di Database {: #switching-databases }

Race Coordinator 2 opera con un solo database attivo alla volta. Lo stato del database selezionato è mostrato nella scheda **Stato**:

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Attivo**: Il database attualmente utilizzato dal sistema per il cronometraggio in tempo reale, la gestione delle corse e l'archiviazione dei dati.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Usa Database**: Compare per un database attualmente non attivo.

### Come cambiare database

1. Fai clic su un database inattivo nell'elenco **Database salvati**.
2. Nella scheda **Stato**, fai clic su **Usa Database**.
3. Conferma il cambio nella finestra di dialogo.

> [!WARNING]
> Il cambio del database azzera immediatamente lo stato della sessione di gara attiva e ricarica tutte le risorse, i piloti e le impostazioni delle piste dal nuovo database attivato.

---

## Creazione di un Database {: #creating-a-database }

Per creare un nuovo database da zero:

1. Fai clic sul pulsante **Aggiungi** (<span class="material-icons" style="vertical-align: middle;">add</span>) nella barra degli strumenti in alto.
2. Inserisci un nome univoco per il nuovo database nella finestra modale.
3. Fai clic su **OK**. Race Coordinator 2 creerà un database SQLite pulito inizializzato con lo schema standard e le risorse predefinite.

---

## Copia di un Database {: #copying-a-database }

Per duplicare un database esistente:

1. Seleziona il database da copiare nell'elenco **Database salvati**.
2. Fai clic sul pulsante **Copia** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) sulla barra degli strumenti.
3. Inserisci un nome univoco per la copia.
4. Fai clic su **OK**. Tutti i piloti, le piste, le gare, i campionati, le risorse e la cronologia verranno clonati nel nuovo file.

---

## Eliminazione di un Database {: #deleting-a-database }

Per rimuovere definitivamente un database:

1. Seleziona il database da eliminare nell'elenco **Database salvati**.
2. Fai clic sul pulsante **Elimina** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) sulla barra degli strumenti.
3. Conferma l'eliminazione nella finestra di dialogo.

> [!NOTE]
> Il database attualmente attivo non può essere eliminato. Per eliminarlo, passa prima a un altro database.

---

## Ripristino di Fabbrica & Recupero Gare Predefinite {: #factory-reset }

Se hai eliminato le gare predefinite di fabbrica (*Lap Based*, *Fuel Race*, *Practice*), piste o piloti iniziali, puoi ripristinarli in **Gestione Database** (`Gestisci → Database`):

1. **Ripristina il database attivo**: Seleziona il database attivo, fai clic su **Ripristina** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) nella barra degli strumenti e conferma gli avvisi. Tutti i piloti, le piste, le gare e le risorse personalizzate verranno sostituiti con i valori predefiniti di fabbrica (esporta prima un backup `.zip` se vuoi conservarli).
2. **Crea un nuovo database senza cancellare quello attuale**: Fai clic su **Aggiungi** (`+`) in Gestione Database per creare un database separato inizializzato con tutte le gare, piste e piloti di fabbrica.

> [!TIP]
> Se hai eliminato solo un **layout schermata** predefinito (invece di una gara), apri l'**Editor Layout** (`Gestisci → Layout`) e fai clic su **Aggiungi Layout** (`+` / Crea nuovo layout) per ricrearlo dai modelli predefiniti senza azzerare il database.

---

## Backup e Ripristino / Importazione ed Esportazione {: #import-and-export }

### Esportazione (Backup)

Per creare un archivio di backup portatile di un database:

1. Seleziona il database che desideri esportare.
2. Fai clic sul pulsante **Esporta** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) sulla barra degli strumenti.
3. Race Coordinator 2 genera un archivio `.zip` con indicazione della data e dell'ora contenente il file SQLite e tutte le risorse binarie memorizzate.

### Importazione (Ripristino)

Per importare un archivio di database esportato in precedenza:

1. Fai clic sul pulsante **Importa** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) sulla barra degli strumenti.
2. Seleziona un archivio `.zip` dal tuo computer.
3. Inserisci un nome univoco per il database importato.
4. Race Coordinator 2 decomprime e registra il database nella tua installazione locale.
