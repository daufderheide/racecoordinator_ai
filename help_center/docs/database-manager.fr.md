# Gestionnaire de Bases de Données

Le **Gestionnaire de Bases de Données** permet d'organiser, de sauvegarder, de restaurer et de basculer entre des bases de données SQLite indépendantes dans Race Coordinator 2. Chaque base de données conserve une collection distincte de pilotes, d'équipes, de pistes, de courses, d'événements, de championnats, de configurations d'affichage et de ressources multimédias.

---

## Vue d'ensemble {: #overview }

L'écran du Gestionnaire de Bases de Données est organisé comme les éditeurs :

1. **Colonne de gauche** : Le nom de la base sélectionnée, la liste **Bases de données enregistrées** et un menu des sections. La liste affiche tous les fichiers de bases de données de votre dossier local, la base active étant signalée **Active**. Cliquez sur une base pour afficher ses détails à droite. Au-delà de six bases, une case de filtre apparaît, et la liste se replie sur une ligne comme le menu des sections.
2. **Cartes (côté droit)** : La base sélectionnée en cartes dans le groupe **Base de données** : **État** (si elle est utilisée, et la commande pour en changer), **Contenu** (nombre de pilotes, d'équipes, etc.) et **Stockage** (historique des courses, courses enregistrées et taille du fichier). Chaque carte affiche un résumé d'une ligne dans son en-tête ; cliquez sur l'en-tête pour la déplier ou la replier.
3. **Barre d'Outils du Gestionnaire (En-tête supérieur)** : Propose des actions pour créer, importer, exporter, dupliquer, réinitialiser ou supprimer des bases de données.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit ; **»** la fait réapparaître.

---

## Statistiques de la Base de Données {: #database-statistics }

Lorsqu'une base de données est sélectionnée, les cartes **Contenu** et **Stockage** affichent des statistiques en temps réel et l'utilisation du disque :

| Métrique | Description |
| :--- | :--- |
| **Pilotes** | Nombre total de profils de pilotes configurés. |
| **Équipes** | Nombre total d'équipes de course. |
| **Voitures slot** | Nombre total de voitures slot. |
| **Pistes** | Nombre total de configurations de pistes et d'interfaces matérielles. |
| **Courses** | Nombre total de formats de courses et de rotations de segments. |
| **Événements** | Nombre total d'événements à plusieurs étapes. |
| **Championnats** | Nombre total de championnats de saison et de barèmes de points. |
| **Ressources** | Nombre total d'images, de sons, d'ensembles d'images, d'ensembles audio et de rotations. |
| **Historique des Courses** | Nombre d'enregistrements de résultats de courses terminées et espace disque utilisé (en Mo). |
| **Courses Enregistrées** | Nombre de sessions de courses sauvegardées en cours ou en pause et espace disque utilisé (en Mo). |
| **Taille Totale** | La taille réelle du fichier de base de données SQLite sur le disque (en Mo). |

---

## Changer de Base de Données {: #switching-databases }

Race Coordinator 2 fonctionne avec une seule base de données active à la fois. L'état de la base sélectionnée apparaît dans la carte **État** :

- <span class="material-icons" style="color: #4ade80; vertical-align: middle;">check_circle</span> **Active** : La base de données actuellement utilisée par le système pour le chronométrage en direct, la gestion des courses et le stockage.
- <span class="material-icons" style="color: #94a3b8; vertical-align: middle;">check_circle_outline</span> **Utiliser la base de données** : Affiché pour une base de données qui n'est pas active actuellement.

### Comment changer de base

1. Cliquez sur une base de données inactive dans la liste **Bases de données enregistrées**.
2. Dans la carte **État**, cliquez sur **Utiliser la base de données**.
3. Confirmez le basculement dans la boîte de dialogue.

> [!WARNING]
> Changer de base de données réinitialise immédiatement l'état de la course en cours et recharge toutes les ressources, pilotes et configurations depuis la nouvelle base activée.

---

## Créer une Base de Données {: #creating-a-database }

Pour créer une nouvelle base de données :

1. Cliquez sur le bouton **Ajouter** (<span class="material-icons" style="vertical-align: middle;">add</span>) dans la barre d'outils supérieure.
2. Saisissez un nom unique pour la nouvelle base dans la boîte de dialogue modale.
3. Cliquez sur **OK**. Race Coordinator 2 crée une base SQLite propre initialisée avec le schéma standard et les ressources par défaut.

---

## Copier une Base de Données {: #copying-a-database }

Pour dupliquer une base existante :

1. Sélectionnez la base de données à copier dans la liste **Bases de données enregistrées**.
2. Cliquez sur le bouton **Copier** (<span class="material-icons" style="vertical-align: middle;">content_copy</span>) dans la barre d'outils.
3. Saisissez un nom unique pour le doublon.
4. Cliquez sur **OK**. Tous les pilotes, pistes, courses, championnats, ressources et historiques seront dupliqués dans le nouveau fichier.

---

## Supprimer une Base de Données {: #deleting-a-database }

Pour supprimer définitivement une base de données :

1. Sélectionnez la base de données à supprimer dans la liste **Bases de données enregistrées**.
2. Cliquez sur le bouton **Supprimer** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">delete</span>) dans la barre d'outils.
3. Confirmez la suppression dans la boîte de dialogue.

> [!NOTE]
> La base de données actuellement active ne peut pas être supprimée. Pour la supprimer, activez d'abord une autre base.

---

## Réinitialisation d'Usine & Récupération des Courses par Défaut {: #factory-reset }

Si vous avez supprimé les courses d'usine par défaut (*Lap Based*, *Fuel Race*, *Practice*), les pistes ou les pilotes par défaut, vous pouvez les récupérer dans le **Gestionnaire de Bases de Données** (`Gérer → Bases de données`) :

1. **Réinitialiser la base active** : Sélectionnez la base active, cliquez sur **Réinitialiser** (<span class="material-icons" style="color: #ef4444; vertical-align: middle;">restart_alt</span>) dans la barre d'outils et confirmez l'avertissement. Tous les pilotes, pistes, courses et ressources personnalisés seront remplacés par les valeurs d'usine (exportez d'abord une archive `.zip` si besoin).
2. **Créer une nouvelle base sans effacer la vôtre** : Cliquez sur **Ajouter** (`+`) dans le Gestionnaire de Bases de Données pour créer une base distincte initialisée avec toutes les courses, pistes et ressources d'usine.

> [!TIP]
> Si vous avez uniquement supprimé une **disposition d'écran** par défaut (et non une course), ouvrez l'**Éditeur de Dispositions** (`Gérer → Dispositions`) et cliquez sur **Ajouter une disposition** (`+` / Créer une nouvelle disposition) pour la recréer depuis un modèle sans réinitialiser votre base.

---

## Sauvegarde et Restauration / Importation & Exportation {: #import-and-export }

### Exportation (Sauvegarde)

Pour créer une archive de sauvegarde portable d'une base de données :

1. Sélectionnez la base de données que vous souhaitez exporter.
2. Cliquez sur le bouton **Exporter** (<span class="material-icons" style="vertical-align: middle;">file_download</span>) dans la barre d'outils.
3. Race Coordinator 2 génère une archive `.zip` horodatée contenant le fichier de base SQLite et toutes les ressources binaires associées.

### Importation (Restauration)

Pour importer une archive de base de données exportée précédemment :

1. Cliquez sur le bouton **Importer** (<span class="material-icons" style="vertical-align: middle;">file_upload</span>) dans la barre d'outils.
2. Sélectionnez une archive `.zip` sur votre ordinateur.
3. Saisissez un nom unique pour la base importée.
4. Race Coordinator 2 extrait et enregistre la base de données dans votre installation locale.
