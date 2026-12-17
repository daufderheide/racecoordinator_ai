# Configuration du Jour de Course

L'écran de **Configuration du Jour de Course** est le centre de lancement de toutes les épreuves dans Race Coordinator AI. Vous y composez la liste des pilotes, choisissez courses simples ou événements multi-courses et saisons, reprenez des courses sauvegardées, gérez mises à jour ou connexion serveur, et lancez des courses officielles ou démo.

## Aperçu {: #overview }

L'écran est divisé en trois zones :

- **Zone des Pilotes (Gauche)** : Répartie entre **Pilotes Disponibles** (toute la base prête à courir) et **Pilotes en Course** (les partants actifs dans leur ordre de départ).
- **Configuration & Contrôles (Droite)** : Regroupe deux cartes **Démarrage Rapide**, les sélecteurs filtrables **Course/Événement** et **Saison**, les résumés en direct (réglages, programme d'événement, classement de saison ou ELO) et les boutons d'action (**Démarrer Course**, **Course Démo**, **Dupliquer pour lancer**, **Rejoindre / Terminer**).
- **Barre de Menu & Barre Titre** : Menus **Fichier**, **Gérer**, **Options**, **Aide** et icônes supérieures pour la **Visite guidée**, l'**Assistant IA**, le **Centre d'aide** et **Signaler un bug**.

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

- **Sélecteur Course / Événement** : Menu filtrable regroupant courses simples et **Événements** multi-courses. Tapez directement pour filtrer, naviguez avec **Haut/Bas** + **Entrée**, ou **Échap** pour fermer.
- **Programme d'Événement** : Avec un **Événement** choisi, le panneau affiche le délai **Auto-Advance** et le tableau des épreuves (**#**, **Course**, **Méthode**, **Valeur**, **Max pilotes** / **Illimité**), avec bannière d'avertissement si votre grille dépasse une limite.
- **Résumé de Course & Modification** : Affiche **Classement manche**, **Classement général**, **Méthode**, **Valeur**, **Rotation**, **Carburant**, **Mains libres**, **Échauffement**, **Disposition** et **Piste**. Le crayon (`edit`) ouvre l'Éditeur de Course.
- **Badges de Compatibilité & Dupliquer pour Lancer** :
    - Les badges **Lecture seule (`lock`)** ou **Réglages ignorés (`warning_amber`)** signalent des incompatibilités avec la piste ou la base actuelle.
    - Si une course ne peut pas être lancée telle quelle, **Dupliquer pour lancer (`content_copy`)** apparaît en haut de carte et en pied de page pour créer une copie exécutable.
- **Saison & Classement ELO** : Liez une **Saison** (avec classement et bouton Modifier) ou laissez **Aucune** pour afficher le [classement ELO](elo-rankings.md) des courses réelles (`PROV` = provisoire) et accéder à **ELO Explorer**.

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

- **Fichier** : **Charger une course**, **Historique des courses**, **ELO Explorer**, **Exporter/Importer les paramètres**, **Quitter** (`Cmd+Q` / `Alt+F4`).
- **Gérer** : Gestionnaires **Pilotes**, **Équipes**, **Slotcars** (Aperçu), **Courses**, **Événements**, **Saisons**, **Pistes** (avertit si une course tourne), **Dispositions**, **Ressources**, **Bases de données**.
- **Options** : **Interface personnalisée**, **Serveur**, **Langue** (`en`, `de`, `es`, `fr`, `it`, `nl`, `pt`), **Mises à jour / Canal**, **Configuration Démo**.
- **Aide** : **Niveaux de journaux** (**Client** : `DEBUG`/`INFO`/`WARN`/`ERROR` ; **Serveur** : `TRACE`/`DEBUG`/`INFO`/`WARN`/`ERROR`), **Assistant IA**, **Centre d'aide**, **Signaler un bug**, **À propos**.
