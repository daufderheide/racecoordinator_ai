# Configuration du Jour de Course

L'écran de **Configuration du Jour de Course** est le centre de lancement de toutes les épreuves dans Race Coordinator 2. Vous y composez la liste des pilotes, choisissez courses simples ou événements multi-courses et saisons, reprenez des courses sauvegardées, gérez mises à jour ou connexion serveur, et lancez des courses officielles ou démo.

## Aperçu {: #overview }

L'écran est divisé en trois zones :

- **Zone des Pilotes (Gauche)** : Répartie en **Pilotes Disponibles** (l'effectif prêt à courir) et **Pilotes en Course** (les participants sélectionnés et leur ordre de départ).
- **Configuration & Contrôles (Droite)** : Cartes de démarrage rapide pour les courses récentes, sélecteurs de course et de saison, résumés de configuration et boutons de lancement.
- **Barre de Menu Supérieure** : Cinq menus (Accueil, Préparation de course, Personnalisation, Paramètres et Aide) donnent un accès rapide aux courses enregistrées, à tous les éditeurs et aux paramètres de l'application.

## Pilotes Disponibles {: #available-drivers }

- **Ajouter des Pilotes** : Glissez-déposez un pilote ou une équipe vers **Pilotes en Course**, ou double-cliquez pour l'ajouter en bas de liste.
- **Recherche & Raccourcis Clavier** : Filtrez en temps réel par nom ou surnom. Utilisez **Haut/Bas** pour naviguer, **Entrée** pour ajouter le pilote actif, **Maj+Entrée** (ou **Ctrl+Entrée**) pour ajouter **tous** les résultats filtrés, et **Échap** pour effacer la recherche.
- **Filtres d'Étiquettes** : Filtrez via le menu multi-sélection par étiquettes colorées. Dès que plusieurs étiquettes sont choisies, le bouton **Tout / Au moins un** apparaît pour exiger toutes ou n'importe laquelle des étiquettes.
- **Gestion Pilotes & Équipes** : Les boutons **Équipes** et **Pilotes** affichent les totaux de la base et ouvrent les gestionnaires dédiés. Utilisez **Cmd/Ctrl+Clic** (ou **Cmd/Ctrl+E** sur un élément sélectionné) pour l'ouvrir directement en édition.
- **Validation de l'Effectif** : Un pilote ne peut pas courir deux fois. Ajouter une **équipe** masque ses membres dans la liste disponible, et inversement.

## Pilotes en Course {: #racing-drivers }

- **Ordre de Départ (Seeding)** : L'ordre de haut en bas fixe le placement initial dans les manches. Glissez les lignes pour réordonner.
- **Retirer des Pilotes** : Double-cliquez sur un participant ou glissez-le hors de la liste.
- **Barre d'Actions** :
    - **Voir l'Effectif Complet (`visibility`)** : Ouvre une fenêtre récapitulative de toute la grille engagée.
    - **Ajouter Tout (`+`)** : Ajoute tous les pilotes/équipes éligibles disponibles.
    - **Retirer Tout (`-`)** : Vide la liste des participants.
    - **Aléatoire (`shuffle`)** : Mélange aléatoirement l'ordre de départ.
    - **Trier par classement (`leaderboard`)** : Trie par **score ELO** décroissant (sans score en fin de liste). Seules les vraies courses comptent, jamais les démos ; actif à partir de deux participants classés.
- **Recherche & Étiquettes en Course** : Filtrez en direct par nom ou étiquettes (**Tout / Au moins un**). **Entrée** retire le résultat sélectionné, **Maj+Entrée** retire tous les résultats filtrés, **Échap** efface la recherche, et **Cmd/Ctrl+Clic** / **Cmd/Ctrl+E** ouvre l'édition.
- **Slotcars & Voitures par Voie** : Si la [base des slotcars](car-editor.md) contient des voitures, chaque participant dispose d'un bouton voiture (`directions_car`) pour choisir son véhicule (ou un par équipier). Avec **Les voitures restent dans leur voie** actif, une barre inférieure permet de choisir une voiture par voie. Voir [Voitures slot en course](car-editor.md#car-in-race) et [Les voitures restent dans leur voie](car-editor.md#cars-in-lanes).

## Sélection de Course et de Saison {: #race-and-season-selection }

Permet de choisir l'épreuve à disputer :

- **Sélecteur de Course** : Choisissez parmi les courses simples ou événements multi-courses. Cliquez pour ouvrir la liste et tapez directement pour filtrer les courses et événements par nom, utilisez les flèches Haut/Bas et Entrée pour sélectionner, ou appuyez sur Échap pour fermer. Chaque format définit rotations, classement et fin d'épreuve.
- **Sélecteur de Saison** : Associez la course à un championnat ou choisissez **Aucune** pour une course isolée.
- **Résumé de Configuration & Classement** : Présente les détails (règles, carburant, mode mains libres, piste, thème) ou le classement du championnat.
- **Classement ELO** : sans saison sélectionnée, la carte affiche le [classement ELO](elo-rankings.md) de toutes les vraies courses : position, score, courses et victoires, avec **PROV** à côté d'un score provisoire. Les courses de démo ne comptent jamais. Le bouton boussole ouvre ELO Explorer.
- **Projections** : dans les dispositions Étapes, Grille et Cartes, passez à l'onglet **Projections** pour afficher un aperçu des prédictions Monte-Carlo d'avant-course (classement projeté, probabilité de victoire, probabilité de podium et tours ou temps attendus) pour la course et la grille sélectionnées. Comme le classement ELO sur la page de configuration, les projections utilisent uniquement l'historique des courses réelles et excluent les courses démo.
- **Modifier la Course** : Cliquez sur l'icône de crayon pour ajuster les paramètres dans l'Éditeur de Course.

## Démarrage Rapide {: #quick-start-races }

Au-dessus du sélecteur, deux cartes **Démarrage Rapide** proposent un accès direct en un clic à vos deux courses les plus récentes.

## Démarrer une Course {: #starting-a-race }

- **Démarrer Course** : Lance l'épreuve officielle avec le matériel de piste actif (Arduino, Trackmate, Phidget ou DS).
- **Course Démo** : Simule une course sans capteurs physiques (réglable dans **Options → Configuration Démo**).
- **Rejoindre / Terminer Course** : Lorsqu'une course est déjà active sur le serveur, ces boutons remplacent Démarrer et Démo (avec confirmation avant arrêt).

## Courses Sauvegardées, Sauvegarde Auto & Historique {: #saved-races }

- **Reprise Automatique** : Après une interruption imprévue pendant une course, Race Day Setup propose automatiquement de charger la **sauvegarde automatique** au démarrage (supprimée après une fin normale).
- **Charger Course (`Fichier → Charger une course`)** : Affiche les sauvegardes avec badges **Démo** et **Corrompue**, et permet de **Renommer** (`edit`), **Supprimer** (`delete`) ou **Charger**.
- **Historique des Courses (`Fichier → Historique`)** : Consulte les résultats enregistrés des courses terminées.
- **Exporter / Importer les Paramètres (`Fichier`)** : Sauvegarde ou restaure les préférences client au format `racecoordinator_settings.json`.

## Mises à Jour, Connexion Serveur & Accès {: #updates-and-connection }

- **Écran d'Accueil & Perte de Connexion** : Affiche les versions client/serveur, l'adresse et le bouton **Serveur** en cas d'attente ou de coupure.
- **Serveur & Mot de Passe Directeur (`Options → Serveur`)** : Modifiez IP/Port ou saisissez le **Mot de passe Directeur** lorsque l'authentification serveur est activée.
- **Mises à Jour & Canaux (`Options → Rechercher les mises à jour`)** : Changez de canal (**Alpha**, **Beta**, **Officiel**) ou vérifiez manuellement. La bannière supérieure offre **Installer maintenant**, **Plus tard**, **Ignorer cette version**, suivi d'avancement, **Réessayer/Annuler** et confirmation de rétrogradation.

## Barre de Menu {: #menu-bar }

La barre de menu supérieure regroupe tout selon ce que vous voulez faire. L'écran de course utilise les mêmes noms : ce que vous apprenez ici s'applique aussi là-bas.

- **Accueil** : Reprendre une course enregistrée, ouvrir l'Historique des courses ou l'Explorateur ELO, ou quitter l'application.
- **Préparation de course** : Tout ce qui compose une course : Pilotes, Équipes, Voitures slot, Pistes, Course, Événements et Saisons, ainsi que Configurer la course démo.
- **Personnalisation** : L'apparence de Race Coordinator 2 : l'Éditeur de mises en page, l'Éditeur de thèmes, Personnaliser l'UI et la bibliothèque d'Assets.
- **Paramètres** : Langue, Serveur, Bases de données, mises à jour du logiciel, Exporter les paramètres et Importer les paramètres (une sauvegarde de vos paramètres au format JSON), et les Niveaux de log du client et du serveur.
- **Aide** : Ouvrir le Centre d'aide ou la boîte de dialogue À propos.
