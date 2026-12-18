# Assistant IA

L'**Assistant IA** intégré vous aide à comprendre les fonctionnalités de Race Coordinator AI, à localiser les paramètres et à examiner les configurations proposées avant de les appliquer.

## Ouvrir l'assistant {: #opening }

Cliquez sur l'icône **Assistant IA** (`smart_toy`) à droite de la barre d'outils sur n'importe quelle page de configuration. L'assistant détecte automatiquement la page active (comme **Éditeur de Course** ou **Éditeur de Piste**), votre langue et votre version installée.

## Poser des questions et trouver les réglages {: #asking }

- Posez vos questions en langage naturel (par exemple *« Comment fonctionne le temps de dérive ? »*).
- Les réponses s'appuient sur le **Centre d'aide** en ligne, des guides dédiés et des résumés de forums (avec repli hors ligne inclus).
- Cliquez sur **Montre-moi où** pour mettre en évidence le réglage dans l'interface, ou **Ouvrir la page recommandée** si le réglage se trouve dans un autre éditeur.

## Mode d'examen Diff uniquement (Éditeurs Course et Piste) {: #diff-review }

Lorsque vous demandez de configurer des options dans l'**Éditeur de Course** ou l'**Éditeur de Piste**, cliquez sur **Examiner les modifications** :

1. Les sections inchangées sont masquées afin de n'afficher que les champs modifiés avec leur valeur actuelle et proposée.
2. Cliquez sur **Accepter** (`check`) ou **Refuser** (`close`) champ par champ, ou utilisez **Tout accepter** / **Tout refuser**.
3. Cliquez sur **Terminer l'examen** pour revenir à l'éditeur complet avec les modifications acceptées appliquées à l'historique Annuler/Rétablir.

## Fournisseurs, quota quotidien & options gratuites {: #providers }

Ouvrez les **Paramètres de l'assistant** (`tune`) pour actualiser la base de connaissances ou choisir comment l'assistant répond aux questions :

### Relais communautaire gratuit & quota quotidien {: #quota }

- **Mode par défaut sans configuration (`HYBRID`) :** Utilise le relais communautaire gratuit Cloudflare Workers AI (`@cf/meta/llama-3.1-8b-instruct-fast`) avec repli local automatique.
- **Limite quotidienne :** Afin de préserver l'accès gratuit pour tous, chaque installation dispose d'un quota quotidien (par défaut **25 requêtes IA par jour**, comptées de façon anonyme par identifiant d'installation et réinitialisées à **00:00 UTC**).
- **Repli local automatique :** Une fois le quota atteint (ou hors ligne), l'assistant bascule automatiquement en mode **LOCAL** — recherche dans le Centre d'aide, **Montre-moi où**, liens d'articles et pré-configurations restent disponibles sans limite quotidienne.

## Évaluer les réponses et signaler un problème {: #feedback }

Chaque réponse de l'assistant affiche de discrets boutons **Utile** (`thumb_up`) et **Pas utile** (`thumb_down`) en haut à droite du message :

- Cliquer sur **Utile** enregistre un retour anonyme sur la pertinence de la réponse.
- Cliquer sur **Pas utile** ouvre la fenêtre **Signaler un bug** pré-remplie avec votre question exacte, la réponse obtenue, les métadonnées de la base de connaissances et un instantané nettoyé du contexte pour créer en un clic un ticket GitHub complet et reproductible.

### Aide locale & pré-configurations uniquement (Hors ligne) {: #local-only }

- **100 % hors ligne (`LOCAL_ONLY`) :** Utilise uniquement la base locale du Centre d'aide, les pré-configurations et **Montre-moi où**, sans aucune requête réseau.

### Google Gemini (Clé API gratuite) {: #gemini-setup }

Utilisez une clé Gemini personnelle sans frais sur le niveau gratuit Google :

1. Ouvrez [Google AI Studio](https://aistudio.google.com) et connectez-vous avec un compte Google standard.
2. Cliquez sur **Get API key** → **Create API key** dans un projet **sans** carte bancaire ni compte de facturation lié. *(Sans facturation activée, les requêtes s'arrêtent au quota gratuit sans jamais facturer.)*
3. Dans Race Coordinator AI, ouvrez les **Paramètres de l'assistant** (`tune`), sélectionnez **Google Gemini**, collez la clé et cliquez sur **Enregistrer**.
4. **Choix du modèle :** Laissez **Modèle** vide pour utiliser `gemini-3.5-flash-lite` par défaut, ou saisissez un autre modèle compatible (ex. `gemini-2.5-flash-lite`).

### Groq (Clé API gratuite) {: #groq-setup }

Utilisez une clé Groq gratuite pour des modèles Llama rapides :

1. Connectez-vous sur [GroqCloud Console](https://console.groq.com) et ouvrez **API Keys** → **Create API Key** (aucune carte requise pour le niveau gratuit de base).
2. Dans **Paramètres de l'assistant** (`tune`), choisissez **Groq**, collez la clé et enregistrez.
3. **Choix du modèle :** Laissez vide pour `llama-3.1-8b-instant`, ou indiquez un autre modèle Groq tel que `llama-3.3-70b-versatile`.

### Serveur local Ollama {: #ollama-setup }

Exécutez des modèles localement sur votre ordinateur sans quota cloud ni clé API :

1. Installez [Ollama](https://ollama.com) et téléchargez un modèle (ex. `ollama pull llama3.2`).
2. Vérifiez qu'Ollama est démarré (adresse par défaut : `http://localhost:11434`).
3. Dans **Paramètres de l'assistant** (`tune`), sélectionnez **Ollama**, vérifiez l'URL (`http://localhost:11434`), laissez **Modèle** vide pour `llama3.2` (ou indiquez votre modèle) et enregistrez.
