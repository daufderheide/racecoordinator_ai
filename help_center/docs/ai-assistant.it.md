# Assistente IA

L'**Assistente IA** integrato ti aiuta a comprendere le funzionalità di Race Coordinator AI, individuare le impostazioni nell'interfaccia ed esaminare le modifiche proposte prima di applicarle.

## Aprire l'assistente {: #opening }

Fai clic sull'icona **Assistente IA** (`smart_toy`) sul lato destro della barra degli strumenti in qualsiasi pagina di configurazione. L'assistente riconosce automaticamente la pagina corrente (come **Editor Gara** o **Editor Pista**), la lingua attiva e la versione installata.

## Fare domande e trovare i controlli {: #asking }

- Fai domande in linguaggio naturale (ad esempio *«Come funziona il tempo di deriva?»*).
- Le risposte utilizzano il **Centro Assistenza** online, guide curate e sintesi dai forum (con copia offline integrata).
- Fai clic su **Mostrami dove** per evidenziare il controllo nell'interfaccia oppure **Apri pagina consigliata** se l'opzione si trova in un altro editor.

## Modalità revisione solo diff (Editor Gara e Pista) {: #diff-review }

Quando chiedi di configurare impostazioni in **Editor Gara** o **Editor Pista**, fai clic su **Esamina modifiche**:

1. Le sezioni invariate vengono nascoste, mostrando solo i campi modificati con valore attuale e proposto.
2. Premi **Accetta** (`check`) o **Rifiuta** (`close`) su ogni campo, oppure **Accetta tutto** / **Rifiuta tutto**.
3. Premi **Termina revisione** per tornare all'editor completo con le modifiche accettate applicate alla cronologia Annulla/Ripeti.

## Provider, quota giornaliera e opzioni gratuite {: #providers }

Apri **Impostazioni assistente** (`tune`) per aggiornare la base di conoscenza o scegliere come risponde l'assistente:

### Relay community gratuito e quota giornaliera {: #quota }

- **Predefinito senza configurazione (`HYBRID`):** Usa il relay gratuito condiviso Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`) con fallback locale automatico.
- **Limite giornaliero:** Per mantenere disponibile a tutti il servizio gratuito, ogni installazione dispone di una quota giornaliera (predefinita **25 richieste IA al giorno**, conteggiate in modo anonimo tramite ID installazione con azzeramento alle **00:00 UTC**).
- **Fallback locale automatico:** Raggiunto il limite (o offline), l'assistente passa automaticamente alla modalità **LOCAL**, mantenendo ricerca nel Centro Assistenza, **Mostrami dove**, collegamenti e preimpostazioni senza limiti giornalieri.

## Valutare le risposte e segnalare problemi {: #feedback }

Ogni risposta dell'assistente mostra in alto a destra i pulsanti discreti **Utile** (`thumb_up`) e **Non utile** (`thumb_down`):

- Fare clic su **Utile** registra un feedback anonimo sulla qualità della risposta.
- Fare clic su **Non utile** apre la finestra **Segnala un bug** già precompilata con domanda esatta, risposta ricevuta, dettagli della base di conoscenza e stato ripulito della pagina, permettendo di aprire una segnalazione GitHub riproducibile con un clic.

### Solo guida locale e preimpostazioni (Offline) {: #local-only }

- **100 % offline (`LOCAL_ONLY`):** Usa solo il Centro Assistenza locale, le preimpostazioni e **Mostrami dove** senza alcuna chiamata IA in rete.

### Google Gemini (Chiave API gratuita) {: #gemini-setup }

Usa una chiave Gemini personale sul piano gratuito Google senza alcun addebito:

1. Apri [Google AI Studio](https://aistudio.google.com) e accedi con un normale account Google.
2. Fai clic su **Get API key** → **Create API key** in un progetto **senza** carta di credito né account di fatturazione collegato. *(Senza fatturazione attiva, le richieste si fermano al limite gratuito senza costi.)*
3. In Race Coordinator AI, apri **Impostazioni assistente** (`tune`), imposta **Google Gemini**, incolla la chiave e salva.
4. **Selezione modello:** Lascia vuoto **Modello** per usare `gemini-3.5-flash-lite`, oppure inserisci un altro modello gratuito supportato (es. `gemini-2.5-flash-lite`).

### Groq (Chiave API gratuita) {: #groq-setup }

Usa una chiave gratuita Groq per modelli Llama veloci:

1. Accedi a [GroqCloud Console](https://console.groq.com) e apri **API Keys** → **Create API Key** (nessuna carta richiesta per i limiti gratuiti di base).
2. In **Impostazioni assistente** (`tune`), scegli **Groq**, incolla la chiave e salva.
3. **Selezione modello:** Lascia vuoto per `llama-3.1-8b-instant` oppure specifica un altro modello Groq come `llama-3.3-70b-versatile`.

### Server locale Ollama {: #ollama-setup }

Esegui modelli in locale sul tuo computer senza quote cloud o chiavi API:

1. Installa [Ollama](https://ollama.com) e scarica un modello (es. `ollama pull llama3.2`).
2. Assicurati che Ollama sia in esecuzione (endpoint predefinito: `http://localhost:11434`).
3. In **Impostazioni assistente** (`tune`), scegli **Ollama**, conferma `http://localhost:11434`, lascia vuoto **Modello** per `llama3.2` (o inserisci il modello scelto) e salva.
