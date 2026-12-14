# Éditeur d'Événements

L'**Éditeur d'Événements** vous permet de concevoir, configurer et gérer des événements multi-courses. Dans Race Coordinator AI, un événement relie plusieurs configurations de courses distinctes au sein d'une progression séquentielle (telles que des manches qualificatives menant aux demi-finales et à la finale, ou des tournois à élimination directe).

## Présentation

L'Éditeur d'Événements propose une interface claire à deux volets pour structurer les compétitions par étapes :

- **Sélecteur d'Événement** : Situé dans l'en-tête supérieur à côté du titre, ce menu déroulant répertorie tous les événements enregistrés et permet de basculer rapidement entre eux grâce aux boutons précédent/suivant.
- **Mode Lecture Seule** : Par défaut, l'ouverture de l'éditeur affiche les paramètres et séquences de courses en mode lecture seule afin d'éviter toute modification involontaire.
- **Mode Édition** : Cliquer sur l'icône **Modifier** (crayon) dans la barre d'outils déverrouille les champs et les commandes de la séquence.
- **Enregistrement Automatique Continu** : Les modifications du nom, de la description, du délai d'avance automatique et de la progression sont enregistrées automatiquement en arrière-plan.
- **Quitter le Mode Édition** : Cliquer sur l'icône **Terminer** (coche) valide l'événement, s'assure de l'enregistrement de toutes les modifications et rétablit le mode lecture seule.

### S'y retrouver {: #section-menu }

L'Éditeur d'Événements fonctionne comme l'[Éditeur de Course](race-editor.fr.md) : le nom de l'événement, les événements enregistrés et un menu des sections se trouvent dans la colonne de gauche, et les réglages sont des cartes à droite, dans le groupe **Événement** : **Général** et **Séquence de Courses**.

Chaque carte affiche un résumé d'une ligne dans son en-tête ; cliquez sur l'en-tête pour déplier ou replier la carte. Cliquez sur une section du menu pour l'ouvrir et y aller.

La liste **Événements enregistrés** sous le nom de l'événement affiche tous vos événements. Cliquez sur un événement pour l'ouvrir ; si vous avez des modifications non enregistrées, une confirmation vous est d'abord demandée. Au-delà de six événements, une case de filtre apparaît, et la liste se replie sur une ligne comme le menu des sections.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit pour donner toute la largeur aux cartes ; **»** la fait réapparaître. Chaque éditeur doté d'un menu des sections retient ce choix.

---

## Actions de la Barre d'Outils

La barre d'outils supérieure fournit les actions indispensables d'édition et de gestion :

- **Retour** : Revient à l'écran précédent ou à la Configuration du Jour de Course.
- **Ajouter un Événement (+)** : Crée un nouveau modèle d'événement avec les paramètres par défaut et passe en Mode Édition.
- **Dupliquer l'Événement** : Clone l'événement actuel sous un nouveau nom unique.
- **Modifier / Terminer** : Bascule entre le Mode Lecture Seule et le Mode Édition (raccourci clavier : `Cmd/Ctrl+E`).
- **Supprimer l'Événement** : Supprime définitivement l'événement sélectionné après confirmation.
- **Annuler / Rétablir** : Annule ou réapplique les dernières modifications apportées durant la session.
- **Aide (?)** : Démarre la visite guidée interactive détaillant chaque section de l'éditeur.

---

## Configuration de l'Événement {: #event-configuration }

Le nom de l'événement se trouve en haut de la colonne de gauche ; la carte **Général** contient la description et le délai d'avance automatique :

- **Nom de l'Événement** : Un nom d'affichage unique identifiant l'événement dans toute l'application et les classements.
- **Description** : Une zone de texte facultative pour des remarques, des règles particulières ou des consignes de tournoi.
- **Temps d'Avance Automatique** : Le délai de compte à rebours (en secondes) après la fin d'une course avant de charger et lancer automatiquement la course suivante. Définir cette valeur sur `0` désactive l'avance automatique.

---

## Séquence de Courses {: #race-sequence }

La carte **Séquence de Courses** gère la progression ordonnée des courses constituant l'événement :

- **Ajouter une Course** : En Mode Édition, cliquez sur le bouton **+ Ajouter une Course** pour ouvrir la boîte de dialogue et ajouter des courses enregistrées à la séquence.
- **Ordre de Progression** : Les courses se déroulent dans l'ordre de haut en bas (Étape #1, Étape #2, etc.). En Mode Édition, utilisez la poignée de glissement (<span class="material-icons">drag_indicator</span>) pour réordonner les étapes.
- **Limites de Pilotes** : Chaque étape peut restreindre le nombre de participants :
  - **Illimité (Tous les Pilotes)** : Tous les pilotes qualifiés de l'étape précédente participent à cette course.
  - **Limite Numérique** : Spécifiez un nombre précis de meilleurs pilotes autorisés à accéder à cette étape (par exemple, les 8 premiers en demi-finales). Cliquez sur **Illimité** pour basculer entre une limite numérique et tous les pilotes.
- **Supprimer une Course** : En Mode Édition, cliquez sur l'icône corbeille (<span class="material-icons">delete</span>) pour retirer une étape. Chaque événement doit conserver au moins une course.

