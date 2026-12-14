# Éditeur de Saison

L'**Éditeur de Saison** vous permet de créer, gérer et examiner des saisons de championnat. Une saison suit les classements sur plusieurs courses et événements au fil du temps, cumule les points de championnat pour les pilotes, applique les règles de courses décomptées et calcule les positions en direct.

## Présentation

L'Éditeur de Saison offre une interface complète pour la gestion du championnat :

- **Sélecteur de Saison** : Situé dans l'en-tête supérieur à côté du titre, ce menu déroulant répertorie toutes les saisons enregistrées et permet de basculer rapidement entre elles grâce aux boutons précédent/suivant.
- **Mode Lecture Seule** : Par défaut, l'ouverture de l'éditeur affiche les paramètres, classements et courses en mode lecture seule pour éviter toute altération involontaire.
- **Mode Édition** : Cliquer sur l'icône **Modifier** (crayon) dans la barre d'outils déverrouille les champs et active l'ajout ou la suppression de courses.
- **Enregistrement Automatique Continu** : Les modifications de noms, décomptes et affectations de courses sont enregistrées automatiquement en arrière-plan.
- **Quitter le Mode Édition** : Cliquer sur l'icône **Terminer** (coche) valide la saison, enregistre les modifications et rétablit le mode lecture seule.

### S'y retrouver {: #section-menu }

L'Éditeur de Saison fonctionne comme l'[Éditeur de Course](race-editor.fr.md) : le nom de la saison, les saisons enregistrées et un menu des sections se trouvent dans la colonne de gauche, et la saison s'affiche en cartes à droite, dans le groupe **Saison** : **Paramètres**, **Classement** et **Courses**.

Chaque carte affiche un résumé d'une ligne dans son en-tête ; cliquez sur l'en-tête pour déplier ou replier la carte. Cliquez sur une section du menu pour l'ouvrir et y aller.

La liste **Saisons enregistrées** sous le nom de la saison affiche toutes vos saisons. Cliquez sur une saison pour l'ouvrir ; si vous avez des modifications non enregistrées, une confirmation vous est d'abord demandée. Au-delà de six saisons, une case de filtre apparaît, et la liste se replie sur une ligne comme le menu des sections.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit pour donner toute la largeur aux cartes ; **»** la fait réapparaître. Chaque éditeur doté d'un menu des sections retient ce choix.

---

## Actions de la Barre d'Outils

La barre d'outils supérieure fournit les actions indispensables d'édition et de gestion :

- **Retour** : Revient à l'écran précédent ou à la Configuration du Jour de Course.
- **Ajouter une Saison (+)** : Crée un nouveau modèle de saison avec les paramètres par défaut et passe en Mode Édition.
- **Dupliquer la Saison** : Clone la saison actuelle sous un nouveau nom unique.
- **Modifier / Terminer** : Bascule entre le Mode Lecture Seule et le Mode Édition (raccourci clavier : `Cmd/Ctrl+E`).
- **Supprimer la Saison** : Supprime définitivement la saison de championnat sélectionnée après confirmation.
- **Annuler / Rétablir** : Annule ou réapplique les dernières modifications apportées durant la session.
- **Aide (?)** : Démarre la visite guidée interactive détaillant chaque section de l'éditeur.

---

## Configuration de la Saison {: #season-configuration }

Le nom de la saison se trouve en haut de la colonne de gauche ; la carte **Paramètres** contient les règles de calcul des points :

- **Nom de la Saison** : Un nom unique de championnat affiché dans les classements, rapports et lors du Jour de Course.
- **Courses Décomptées (Drops)** : Le nombre des moins bons résultats de courses retirés du total de points de championnat de chaque pilote.

---

## Infos de Saison et Gestion des Courses {: #season-info-bar }

Le haut de la carte **Classement** affiche l'état de la saison et la commande d'ajout de courses :

- **Courses Disputées** : Affiche le total de courses et événements terminés inclus dans la saison.
- **Indicateur de Courses Démo** : Indique si des courses de démonstration ou d'entraînement font partie de la saison.
- **Ajouter une Course** : En Mode Édition, cliquez sur **+ Ajouter une Course** pour sélectionner des courses terminées dans votre historique et les intégrer à la saison.

---

## Classement de la Saison {: #season-standings }

La carte **Classement** calcule et présente les positions du championnat en temps réel :

- **Rang et Podium** : Les pilotes sont triés par points totaux ; les médailles d'or, d'argent et de bronze mettent en valeur les trois premiers.
- **Nom du Pilote** : Nom complet de chaque pilote participant.
- **Points Nets** : Le score officiel utilisé pour le classement (points bruts moins déductions des courses décomptées).
- **Points Décomptés** : La somme des points retirés selon la règle des courses décomptées.
- **Points Bruts** : Le total des points bruts obtenus sur l'ensemble des courses disputées.
- **Courses Disputées** : Nombre de courses auxquelles le pilote a pris part.
- **Rang ELO** : Classement du pilote basé uniquement sur les cotes ELO calculées à partir des courses incluses dans cette saison.
- **ELO Saison** : Cote ELO du pilote calculée exclusivement à partir des courses classées de cette saison (à partir de `1500.0`).

---

## Détail des Courses {: #race-breakdowns }

La carte **Courses** liste chaque course incluse dans la saison :

- **Cartes de Course Dépliables** : Cliquez sur une carte pour afficher le tableau des résultats par pilote avec points de position et bonus.
- **Retirer des Courses** : En Mode Édition, cliquez sur l'icône corbeille (<span class="material-icons">delete</span>) pour retirer une course de la saison.

---

## Importation de packages de course entre ordinateurs (`.rcpack`) {: #race-package-ingestion }

Pour regrouper les résultats de courses d'autres ordinateurs dans votre saison de championnat :

- **Exporter des courses terminées** : Sur le PC source, ouvrez l'**Historique des courses** (**Accueil → Historique des courses** dans la Configuration du jour de course, ou **Fichier → Historique des courses** sur l'écran de course), choisissez la course terminée et sa session, puis cliquez sur **Exporter le package** (<span class="material-icons">file_download</span>) dans la carte **Partager**. Cela regroupe l'historique, la configuration de course, les temps au tour, les points de saison calculés et les profils de pilotes dans une archive `.rcpack`.
- **Importation directe en saison** : Sur l'ordinateur de destination, ouvrez l'Éditeur de saison, passez en Mode Édition et cliquez sur **+ Ajouter une course**. Dans le dialogue, cliquez sur **Importer un package de course...** (<span class="material-icons">file_upload</span>) et sélectionnez le fichier `.rcpack`.
- **Configuration de course et résolution des pilotes** : Une boîte de dialogue interactive associe les pilotes et résout les conflits de configuration de course (**Renommer automatiquement**, **Écraser** ou **Utiliser existant**).
- **Intégration automatique** : La configuration de course, les résultats et les points sont enregistrés dans la base locale et ajoutés à la saison, recalculant en direct le classement, les courses décomptées et les départages.

