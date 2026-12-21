# Éditeur de Pilotes

L'**Éditeur de Pilotes** vous permet de créer, afficher et personnaliser les profils de pilotes, surnoms, avatars et annonces audio personnalisées.

## Vue d'ensemble

L'Éditeur de Pilotes regroupe la sélection et la modification des pilotes dans une interface unifiée :

- **Sélecteur de Pilote** : Situé dans l'en-tête supérieur à côté du titre, ce menu déroulant répertorie tous les pilotes existants et permet d'alterner rapidement entre eux.
- **Mode Lecture Seule** : Par défaut, l'éditeur affiche les détails en mode lecture seule. Les champs sont verrouillés pour empêcher toute modification accidentelle, tout en permettant d'écouter les fichiers audio.
- **Mode Édition** : En cliquant sur l'icône **Modifier** (crayon) de la barre d'outils, les champs deviennent modifiables. En mode édition, le sélecteur de pilote est verrouillé pour éviter de perdre les données non enregistrées.
- **Enregistrer les modifications** : En cliquant sur l'icône **Fin de modification** (coche), les modifications sont validées, enregistrées sur le serveur et l'éditeur repasse en mode lecture seule.
- **Abandonner les modifications** : Si vous tentez de quitter l'éditeur avec des modifications non enregistrées, une boîte de dialogue vous demande confirmation. En cas d'abandon, toutes les modifications reviennent à la version précédente.

### S'y retrouver {: #section-menu }

L'Éditeur de Pilotes fonctionne comme l'[Éditeur de Course](race-editor.fr.md) : le nom du pilote, les pilotes enregistrés et un menu des sections se trouvent dans la colonne de gauche, et les réglages sont des cartes à droite, en deux groupes :

- **Pilote :** Profil, Étiquettes et Synchro club.
- **Sons :** Sons de tour personnel, Sons de tour de course, Sons du record général / piste et Sons d'événements.

Chaque carte affiche un résumé d'une ligne dans son en-tête, par exemple le nombre de ses sons activés (« 3 sur 5 activés »). Cliquez sur l'en-tête d'une carte pour la déplier ou la replier. Cliquez sur une section du menu pour l'ouvrir et y aller ; la case **Trouver une section** filtre le menu.

La liste **Pilotes enregistrés** sous le nom affiche tous vos pilotes. Cliquez sur un pilote pour l'ouvrir ; si vous avez des modifications non enregistrées, une confirmation vous est d'abord demandée. Au-delà de six pilotes, une case de filtre apparaît, et la liste se replie sur une ligne comme le menu des sections.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit pour donner toute la largeur aux cartes ; **»** la fait réapparaître. Chaque éditeur doté d'un menu des sections retient ce choix.

## Actions de la barre d'outils

La barre d'outils supérieure offre les actions suivantes :

- **Retour** : Revient à la vue précédente ou à la configuration de la journée de course.
- **Ajouter un pilote (+)** : Crée un nouveau profil et bascule en mode édition.
- **Copier le pilote** : Duplique le profil du pilote sélectionné.
- **Modifier / Terminer** : Alterne entre le mode lecture seule et le mode édition (raccourci clavier : Cmd/Ctrl+E).
- **Importer des pilotes** : Ouvre la boîte de dialogue pour importer des profils de pilotes, des avatars et des configurations audio à partir de fichiers externes.
- **Exporter des pilotes** : Ouvre la boîte de dialogue pour exporter les pilotes et leurs fichiers audio et avatars associés dans une archive ZIP téléchargeable au format CSV, Excel ou JSON.
- **Tout développer / réduire** : Déplie ou replie toutes les cartes en une seule fois.
- **Supprimer le pilote** : Supprime le profil après confirmation.
- **Aide (?)** : Ouvre le guide interactif présentant les différentes sections.

## Profil du pilote {: #driver-profile }

Le nom du pilote se trouve en haut de la colonne de gauche ; la carte **Profil** contient l'avatar et le surnom, et la carte **Étiquettes** les étiquettes du pilote :

- **Avatar** : Choisissez une image ou une icône personnalisée pour le pilote. En mode Édition, cliquez sur le sélecteur pour importer une image ou choisir un média existant.
- **Nom** : Le nom complet officiel du pilote affiché sur les classements et rapports.
- **Surnom** : Un nom court ou phonétique utilisé pour la synthèse vocale (TTS).
- **Lier Nom et Surnom** : Lorsque cette option est activée, la saisie du nom se répercute automatiquement sur le surnom.
- **Étiquettes de pilote** : Attribuez des étiquettes de couleur (similaires aux étiquettes d'issues GitHub) pour organiser les pilotes en groupes personnalisés (par exemple "Pro", "Rookie" ou "Classe A"). Les pilotes peuvent appartenir à plusieurs groupes. En mode Édition, cliquez sur **Gérer les étiquettes** pour créer, modifier, recolorer, supprimer ou attribuer des étiquettes. Sur l'écran de configuration du jour de course, vous pouvez filtrer les participants disponibles par étiquette pour composer rapidement vos plateaux.

## ID Club Sync {: #club-sync-id }

La carte **Synchro club** affiche l'**ID Club Sync** du pilote. Chaque pilote enregistré en a un : un ID global qui accompagne ses courses quand votre club synchronise ses classements ELO. Chaque PC donne son propre ID à ses pilotes : la même personne sur deux PC a donc deux IDs, et Club Sync ne les réunit jamais par le seul nom.

- **Copier** : copie l'ID pour le coller sur un autre PC de votre club.
- **Lier un pilote d'un autre PC** (directeurs, avec Club Sync activé) : collez l'ID du même pilote de l'autre PC et cliquez **Vérifier**. RC AI montre à qui appartient cet ID ; cliquez **Lier** pour n'en faire qu'un seul pilote. Le lien va à tous les PC du club à la prochaine synchro ou au prochain fichier USB.
- **Délier** : sépare de nouveau un pilote lié.

L'ID n'est pas un mot de passe : il figure aussi dans les fichiers de courses synchronisés. Seul un directeur peut lier des pilotes, et seulement pour son propre club.

## Annonces audio et sons {: #audio-callouts-sounds }

Configurez des effets sonores ou des annonces vocales personnalisés pour ce pilote. Le groupe **Sons** comporte quatre cartes ; chaque en-tête indique combien de ses sons sont activés. En mode édition, sélectionnez **Tout régler sur Aucun** pour couper tous les emplacements audio du pilote en une seule fois, et utilisez **Annuler** pour rétablir les réglages précédents en une seule étape :

### Qu'est-ce qu'un son prédéfini (Preset Sound) ? {: #preset-sound }

**Son prédéfini (Preset Sound)** joue **n'importe quel fichier audio enregistré dans le Gestionnaire de Ressources** — y compris les sons fournis par défaut (`Beep`, `Driveby`, `Cheer`, etc.) **ainsi que** tous les fichiers audio personnalisés (`.wav`, `.mp3`, `.ogg`) que vous avez importés dans le Gestionnaire de Ressources ou déposés directement sur le sélecteur audio.

### Sons de tour personnel {: #personal-lap-sounds }

- **Audio de tour** : Joué lors de la réalisation d'un tour standard lorsqu'aucun son de priorité supérieure n'est déclenché.
- **Meilleur tour personnel** : Joué lorsque le pilote réalise son meilleur tour de la session en cours.

### Sons de tour de course {: #race-lap-sounds }

- **Meilleur tour de course** : Joué lorsque le pilote réalise le tour le plus rapide de la course active.
- **Meilleur tour en piste de course** : Joué lorsque le pilote réalise le meilleur tour sur sa piste assignée.
- **Meilleur tour de manche** : Joué lorsque le pilote réalise le meilleur tour de la manche.
- **Nouveau leader de course** : Joué lorsque ce pilote prend la tête du classement général de la course.
- **Nouveau leader de manche** : Joué lorsque ce pilote prend la tête de la manche.

### Sons du record général / piste {: #overall-best-lap-sounds }

- **Meilleur tour absolu** : Joué lorsque le pilote bat le record historique absolu du circuit.
- **Meilleur tour absolu en piste** : Joué lorsque le pilote bat le record historique sur une piste spécifique.

### Sons d'événements et pénalités {: #event-sounds }

- **Entrée aux stands** : Joué lorsque le pilote entre dans la voie des stands pour ravitailler.
- **Niveaux de carburant** : Alertes vocales ou sons correspondant aux seuils de carburant (Alerte, Bas, Vide, Plein).
- **Faux départ / Pénalité** : Joué lorsqu'une pénalité ou un faux départ est détecté.
- **Tour en drift** : Joué lorsqu'une voiture franchit la ligne en roue libre hors tension dans la fenêtre de temps de dérive.

## Importer des pilotes

Race Coordinator AI prend en charge l'importation par lot de pilotes à partir de fichiers externes, comprenant la création en bloc, la résolution des conflits, la gestion des médias personnalisés et la définition des valeurs par défaut pour les emplacements audio vides.

### Formats de fichiers pris en charge

- **CSV (`.csv`)** : Fichiers texte délimités par des virgules, points-virgules ou tabulations. Les en-têtes de colonnes sont mis en correspondance de manière flexible (insensible à la casse, aux espaces et aux traits de soulignement).
- **Excel (`.xlsx`, `.xls`)** : Feuilles de calcul Microsoft Excel. La première feuille est traitée à l'aide des noms de colonnes.
- **JSON (`.json`)** : Un tableau d'objets pilote ou un objet contenant un tableau `"drivers"`.
- **Archive ZIP (`.zip`)** : Une archive ZIP contenant un fichier de données (`drivers.csv`, `drivers.xlsx` ou `drivers.json`) ainsi que les fichiers audio (`.wav`, `.mp3`, `.ogg`) et d'images d'avatars (`.png`, `.jpg`, `.jpeg`) référencés.

### Mappage des colonnes et des champs

Les colonnes et champs JSON suivants sont reconnus :

| Champ | Alias de colonnes reconnus | Description | Valeur par défaut / Secours |
| :--- | :--- | :--- | :--- |
| **Nom** | `Name`, `Driver`, `Driver Name`, `Full Name` | Nom complet du pilote (obligatoire). | Aucun (erreur si vide) |
| **Surnom** | `Nickname`, `Nick`, `Callout`, `Display Name` | Surnom ou nom d'annonce vocale. | Prend le **Nom** si vide. Validé contre les doublons. |
| **Avatar** | `Avatar`, `Image`, `Avatar URL`, `Photo` | Nom de fichier relatif (ex. `john.png`), ressource ou URL. | Aucun |
| **Audio par défaut** | `Default Audio`, `Blank Audio`, `Audio Default` | Directive pour emplacements vides : `none` / `muted` ou `system` / `default`. | Directive du fichier ou sélecteur modal |
| **Audio de tour** | `Lap Audio`, `Lap Sound`, `Lap`, `Lap Callout` | Son joué lors d'un tour standard. | Selon le mode audio |
| **Meilleur tour personnel** | `Personal Best Audio`, `PB Audio`, `Personal Best`, `PB` | Son joué lors d'un record personnel. | Selon le mode audio |
| **Record de piste** | `Track Record Audio`, `Track Record`, `Record Audio` | Son joué lors du battement du record de piste. | Selon le mode audio |
| **En tête de course** | `Race Lead Audio`, `Race Leader`, `Leader Audio` | Son joué lors de la prise de tête de la course. | Selon le mode audio |
| **Temps au tour minimal** | `Min Lap Time Audio`, `Min Lap`, `Under Min Lap` | Son joué sous le temps au tour minimal. | Selon le mode audio |
| **Tour de drift** | `Drift Lap Audio`, `Drift Audio`, `Drift Sound` | Son joué pendant un tour de drift. | Selon le mode audio |
| **Faux départ** | `False Start Audio`, `False Start`, `Penalty Audio` | Son joué lors d'un faux départ ou d'une pénalité. | Selon le mode audio |
| **Entrée aux stands** | `Pit In Audio`, `Pit In`, `Pit Stop` | Son joué lors de l'entrée dans la voie des stands. | Selon le mode audio |
| **Alerte carburant** | `Fuel Warning Audio`, `Fuel Warning`, `Low Fuel` | Son joué lors du niveau de carburant bas. | Selon le mode audio |
| **Panne de carburant** | `Fuel Out Audio`, `Fuel Out`, `Out of Fuel` | Son joué lors d'une panne de carburant. | Selon le mode audio |

### Syntaxe des emplacements audio

Les valeurs audio acceptent les formats suivants :
- **`none`** ou **`off`** / **`mute`** : L'emplacement est muet (aucun son).
- **`tts:<texte>`** ou **`${nickname} prend la tête`** : Annonce Text-to-Speech (TTS). Les accolades `{nickname}` et `${driver}` sont prises en charge.
- **`preset:<son>`** : Sélectionne n'importe quel fichier audio du Gestionnaire de Ressources — sons par défaut ou fichiers personnalisés importés (ex. `preset:beep`, `preset:driveby`, `preset:cheer`).
- **Nom de fichier (ex. `cheer.wav`, `v8_rev.mp3`)** : Fichier média compagnon inclus lors de l'importation ou dans l'archive ZIP.

### Directives de fichier pour l'audio vide

Vous pouvez déclarer la gestion des emplacements vides directement dans le fichier :
- En CSV : `# default-audio: none` ou `# default-audio: system` dans les lignes d'en-tête de commentaire.
- En JSON : `"default_audio": "none"` au niveau de l'objet racine.
- En Excel/CSV : Spécifiez une colonne `Default Audio` par ligne de pilote.
- Dans l'interface : Utilisez la liste déroulante **Emplacements audio vides** dans la boîte de dialogue d'importation.

### Importation automatique des médias et ressources

Lors de l'importation de pilotes avec des avatars ou des sons personnalisés :
1. **Glisser-déposer multiple** : Déposez votre fichier `.csv` ou `.xlsx` en même temps que vos fichiers `.wav`, `.mp3`, `.png` ou `.jpg` dans la zone de dépôt.
2. **Archive ZIP** : Regroupez votre fichier de données et vos fichiers médias dans une archive `.zip` et téléversez-la.
3. **Enregistrement automatique** : Le serveur intègre les médias dans le Gestionnaire de Ressources, calcule les empreintes SHA-256 et lie automatiquement les ressources créées aux avatars et emplacements audio respectifs.

### Résolution des conflits

Lorsqu'un pilote du fichier correspond à un nom ou surnom existant dans la base de données, la table de prévisualisation interactive détecte le conflit et propose trois options :
- **Renommer automatiquement** : Renomme le pilote entrant (ex. `Alice Walker (1)`) pour laisser le profil existant intact.
- **Écraser l'existant** : Met à jour le profil existant avec les nouveaux attributs, avatars et configurations audio importés.
- **Ignorer** : Ignore la ligne en conflit lors de l'importation.

Vous pouvez définir la résolution individuellement par ligne, l'appliquer à tous les conflits en bloc ou modifier directement le nom et le surnom dans le tableau.

## Exporter des pilotes

Race Coordinator AI vous permet d'exporter vos pilotes dans un package ZIP portable pouvant être importé sur tout autre ordinateur exécutant Race Coordinator AI ou utilisé pour l'édition en masse dans un tableur.

### Choix du format d'exportation

Lorsque vous cliquez sur **Exporter des pilotes** dans la barre d'outils, vous pouvez choisir parmi trois formats de données :
- **CSV (`.csv`)** : Format avec valeurs séparées par des virgules, idéal pour les tableurs ou les éditeurs de texte.
- **Excel (`.xlsx`)** : Format de classeur Microsoft Excel avec en-têtes stylisés et lignes de données formatées.
- **JSON (`.json`)** : Tableau JSON structuré contenant les objets complets de profil de pilote et de configuration audio.

### Tri logique et exportation des étiquettes

- **Tri logique** : Dans tous les formats d'exportation (CSV, Excel et JSON), les pilotes sont triés logiquement par nom afin que les valeurs numériques suivent un ordre naturel (par exemple, `Pilote 9` précède `Pilote 10`).
- **Colonnes dédiées pour chaque étiquette** : Chaque étiquette de pilote existante dans le système est exportée dans sa propre colonne (`Label 1`, `Label 2`, `Label 3`, etc.), triée logiquement par nom d'étiquette. Si un pilote possède cette étiquette, la cellule contient son nom ; sinon, elle reste vide.
- **Étiquettes en JSON** : Lors de l'exportation JSON, chaque pilote contient un tableau `labels` répertoriant les étiquettes assignées ainsi que des propriétés `label1`, `label2`, etc.
- **Création automatique d'étiquettes à l'importation** : Lors de l'importation depuis n'importe quel format, les colonnes `Label 1..N`, `labels` (liste séparée par des virgules) ou correspondant au nom d'une étiquette existante sont reconnues automatiquement. Toute étiquette inexistante en base de données est créée et assignée automatiquement lors de la validation de l'importation, avec des couleurs aléatoires attribuées pour la distinguer des étiquettes existantes et des autres nouvelles étiquettes importées.

### Regroupement des fichiers audio et multimédias

- Tous les fichiers audio et images d'avatars (aussi bien les médias personnalisés que les sons et casques par défaut du système) référencés par les pilotes exportés sont automatiquement collectés et intégrés dans l'archive ZIP aux côtés du fichier de données (`drivers.csv`, `drivers.xlsx` ou `drivers.json`). Les ressources par défaut sont incluses afin de rendre l'archive totalement autonome, garantissant une importation sans accroc même si les ressources par défaut ont été supprimées ou modifiées sur le système cible.
- **Déduplication** : Si deux pilotes ou plus partagent le même effet sonore ou la même image d'avatar, le fichier n'est intégré **qu'une seule fois** dans l'archive ZIP. Les références relatives dans le fichier de données pointent vers le nom de ressource partagé.
- **Préservation des préréglages et du TTS** : Les emplacements désactivés et les annonces de synthèse vocale (TTS) personnalisées sont conservés dans le fichier exporté.
- **Prêt pour la réimportation** : Le package ZIP obtenu est immédiatement prêt à être glissé-déposé dans la fenêtre **Importer des pilotes** sur n'importe quel ordinateur.
