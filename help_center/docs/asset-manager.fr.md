# Gestionnaire de Ressources

## Présentation {: #overview }

Le **Gestionnaire de Ressources** vous permet de téléverser, d'organiser et de gérer l'ensemble de vos fichiers multimédias de course, notamment les fichiers audio, les images personnalisées, les ensembles d'images et les schémas de rotation dans Race Coordinator AI.

Les ressources sont des fichiers personnalisés utilisés pour enrichir l'expérience de course :

- **Fichiers audio :** Annonces vocales personnalisées, bips de départ, signaux de fin de course et commentaires.
- **Ensembles audio :** Ressources audio unifiées dont les entrées (sons ou phrases TTS) sont paramétrées par des variables de déclenchement (secondes restantes/écoulées, tours ou pourcentage de carburant `%`).
- **Images :** Graphismes de véhicules, avatars de pilotes, drapeaux, logos de sponsors et arrière-plans. RC AI contient des drapeaux qui flottent et trois jeux supplémentaires de feux de départ (**Neon**, **Panel**, **Dial**). Choisissez-les pour chaque course dans l'éditeur de course, dans la section des images.
- **Ensembles d'images :** Ressources visuelles multi-images unifiées (telles que les jauges de carburant) dont chaque image est paramétrée de `0%` à `100%`.
- **Ensembles de rotations personnalisées :** Schémas de rotation paramétrés par nombre de pilotes et séquences de manches.

---

## Qu'est-ce qu'un ensemble de ressources (Asset Set) ? {: #asset-sets }

Un **ensemble de ressources (Asset Set)** regroupe des éléments liés (clips audio, annonces TTS, images ou schémas de rotation) en **une ressource unique**. Chaque entrée est **paramétrée** par des variables d'exécution (secondes, tours, `%` carburant, mode ou nombre de pilotes). Vous assignez cet ensemble unique dans la course, le pilote ou la mise en page, et RC AI sélectionne automatiquement le son, l'image ou le planning adapté en course :

*   **Chronomètre (`Ensemble audio`) :**
    *   **Compte à rebours (`Default Countdown`) :** Paramètre 6 clips (`5`–`0`s, `Restant`) joués dans l'ordre pendant le décompte.
    *   **Temps restant (`Default Seconds Left`) :** Paramètre des seuils (`300`–`5`s) en mode `Restant` ou `Écoulé` lus automatiquement au passage du chrono.
*   **Carburant (`Ensemble d'images` & `Ensemble audio`) :**
    *   **Jauge (`Default Fuel Gauge`) :** Paramètre 11 images (`100%`–`0%`). RC AI calcule `carburant / capacité × 100` et affiche `0%` ou l'image la plus proche.
    *   **Alertes (`Default Fuel Level`) :** Paramètre des annonces à `100%` (Plein), `10%` (Bas) et `0%` (Vide) depuis un seul champ pilote.
*   **Rotations personnalisées :** Paramétrées par **nombre de pilotes** pour charger automatiquement la bonne grille.

### S'y retrouver {: #section-menu }

La colonne de gauche contient, de haut en bas :

- La liste **Bibliothèque** : **Tous**, **Images**, **Ensembles d'images**, **Sons**, **Ensembles audio** et **Ensembles de rotations personnalisées**, chacun avec son nombre. Cliquez sur l'un d'eux pour n'afficher que ce type. Comme les listes d'éléments enregistrés des éditeurs, elle se replie sur une ligne.
- L'espace utilisé par la base de données active, par type de ressource.
- La zone de téléversement et les boutons **Nouvel ensemble d'images**, **Nouvel ensemble audio** et **Nouvel ensemble de rotations personnalisées**.

Les ressources du type choisi s'affichent à droite, sous un bandeau indiquant le nom du type et le nombre de ressources qu'il contient.

---

## Ajouter des ressources {: #adding-assets }

Le bas de la colonne de gauche propose quatre commandes pour enrichir votre bibliothèque, individuellement ou par lot :

1. **Zone de téléversement :** Glissez-déposez des fichiers dans la zone en pointillés ou cliquez dessus pour ouvrir l'explorateur de fichiers. Vous pouvez téléverser plusieurs fichiers en une seule opération.
   - Formats d'image acceptés : `.png`, `.jpg`, `.jpeg`, `.svg`, `.gif`, `.webp`.
   - Formats audio acceptés : `.wav`, `.mp3`, `.ogg`.
2. **Nouvel ensemble d'images :** Ouvre l'éditeur d'ensembles d'images pour regrouper plusieurs images séquentielles en animations ou jauges d'état.
3. **Nouvel ensemble audio :** Ouvre l'éditeur d'ensembles audio pour programmer des séquences sonores selon le temps, les tours restants ou le carburant.
4. **Nouvel ensemble de rotations personnalisées :** Ouvre l'éditeur de rotation pour concevoir des alternances de voies personnalisées.

---

## Bibliothèque de ressources & Actions {: #asset-library }

La bibliothèque à droite affiche les ressources visuelles et audio enregistrées dans votre base de données.

Survoler une vignette de ressource fait apparaître des commandes rapides :
- **Lecture audio :** Cliquez sur le bouton de lecture d'une carte audio pour écouter immédiatement le son sans ouvrir d'éditeur.
- **Aperçu d'image :** Affiche l'image en pleine résolution et détaille les étapes d'un ensemble d'images.
- **Renommage direct :** Cliquez sur le nom de l'élément pour le renommer directement dans la grille.
- **Supprimer :** Cliquez sur l'icône de corbeille pour retirer une ressource inutile de la base de données.

Vous pouvez aussi cliquer sur les ressources pour les sélectionner. Avec des éléments sélectionnés, la barre d'outils supérieure permet l'édition et la suppression groupées.

---

## Filtres et modes d'affichage {: #filter-tabs }

Le Gestionnaire de Ressources met à disposition des outils pour retrouver vos éléments facilement :

- **Liste Bibliothèque (colonne de gauche) :** Filtrez la bibliothèque par type de ressource (votre choix est automatiquement mémorisé et restauré lors de vos prochaines visites). Chaque entrée indique combien de ressources de ce type vous avez :
  - **Tous :** Présente l'intégralité des ressources enregistrées.
  - **Images :** Fichiers images statiques (`.png`, `.jpg`, `.svg`, etc.).
  - **Ensembles d'images :** Animations et jauges composées de plusieurs images.
  - **Sons :** Fichiers audio individuels (`.wav`, `.mp3`, `.ogg`).
  - **Ensembles audio :** Collections sonores liées à des seuils numériques.
  - **Ensembles de rotations personnalisées :** Schémas de rotation de voies des manches.
- **Disposition d'affichage (en haut de la bibliothèque) :** Basculez entre **Vue en liste**, **Petites miniatures**, **Miniatures moyennes** et **Grandes miniatures**.
- **Filtrer par nom (en haut de la bibliothèque) :** Champ de recherche en temps réel filtrant instantanément la liste à la saisie.

---

## Ensembles d'images et mappage par pourcentage {: #image-sets }

Un **Ensemble d'images** réunit plusieurs images dans une même ressource où chaque visuel est paramétré par un **Pourcentage (`0%`–`100%`)** :

*   **Sélection dynamique de jauge :** Lorsqu'il est associé à une jauge de carburant, Race Coordinator AI calcule `carburant / capacité × 100` et sélectionne l'image `0%` lorsque le réservoir est vide ou le palier le plus proche.
*   **Recalculer les pourcentages (`sync`) :** Déposez plusieurs images dans l'éditeur et cliquez sur le bouton de recalcul pour trier les fichiers numérotés et attribuer automatiquement les valeurs de `0%` à `100%`.

---

## Ensembles audio et valeurs de déclenchement {: #audio-sets }

Un **Ensemble audio** permet de programmer des sons ou annonces vocales déclenchés à des seuils précis :

*   **Temps en secondes :** Utilisé dans les thèmes pour les comptes à rebours et annonces de temps restant.
*   **Nombre de tours :** Utilisé dans les thèmes pour annoncer les tours restants du leader.
*   **Pourcentage de carburant (%) :** Utilisé dans le profil des pilotes pour les alertes de réserve et de ravitaillement.

### Modes double déclencheur : Restant vs Écoulé

Chaque élément peut être configuré selon deux modes :
*   **Restant (Compte à rebours) :** Se déclenche à l'approche de la fin de manche ou du zéro.
*   **Écoulé (Compte ascendant) :** Se déclenche au fur et à mesure que la course progresse depuis le départ.

---

## Utilisation des ressources dans l'application

Vos ressources créées ou téléversées sont exploitables dans tous les modules :

- Sélectionnez des sons dans l'[Éditeur de course](race-editor.fr.md#media-audio) pour les tours rapides et signaux de départ/arrivée.
- Associez des visuels dans l'[Éditeur de pilotes](driver-editor.fr.md) pour les photos de véhicules et avatars.
- Configurez des widgets graphiques dans l'[Éditeur de mise en page](layout-editor.fr.md).
- Liez des ensembles de rotations personnalisées dans l'[Éditeur de courses](race-editor.fr.md).
