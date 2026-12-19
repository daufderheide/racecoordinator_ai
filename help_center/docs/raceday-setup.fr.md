# Configuration du Jour de Course

L'écran de **Configuration du Jour de Course** est le centre de lancement de toutes les épreuves dans Race Coordinator AI. Vous y configurez les pilotes, choisissez formats et saisons, vérifiez les rotations et lancez les courses officielles ou de démonstration.

## Aperçu {: #overview }

L'écran s'organise en deux zones principales :

- **Zone des Pilotes (Gauche)** : Répartie en **Pilotes Disponibles** (l'effectif prêt à courir) et **Pilotes en Course** (les participants sélectionnés et leur ordre de départ).
- **Configuration & Contrôles (Droite)** : Cartes de démarrage rapide pour les courses récentes, sélecteurs de course et de saison, résumés de configuration et boutons de lancement.
- **Barre de Menu Supérieure** : Cinq menus (Accueil, Préparation de course, Personnalisation, Paramètres et Aide) donnent un accès rapide aux courses enregistrées, à tous les éditeurs et aux paramètres de l'application.

## Pilotes Disponibles {: #available-drivers }

La section **Pilotes Disponibles** liste tous les pilotes et équipes éligibles de votre base de données :

- **Ajouter des Pilotes** : Glissez-déposez un pilote vers la liste de course ou double-cliquez pour l'ajouter en fin de liste.
- **Recherche & Filtres** : Filtrez en temps réel par nom ou surnom. Naviguez au clavier et appuyez sur Entrée pour ajouter.
- **Filtres d'Étiquettes** : Filtrez les pilotes par étiquettes colorées.
- **Gestion des Pilotes et Équipes** : Cliquez sur **Équipes** ou **Pilotes** pour ouvrir les gestionnaires dédiés. Vous pouvez également effectuer un **Cmd/Ctrl+Clic** sur un pilote ou une équipe (ou appuyer sur **Cmd/Ctrl+E** lorsqu'un participant est sélectionné) pour l'ouvrir directement en mode édition.
- **Validation de l'Effectif** : Les pilotes sélectionnés ne peuvent être ajoutés en double. Si une équipe court, ses membres individuels sont masqués de la liste disponible.

## Pilotes en Course {: #racing-drivers }

La section **Pilotes en Course** rassemble les compétiteurs sélectionnés :

- **Ordre de Départ (Seeding)** : L'ordre dans cette liste détermine les positions de départ des rotations. Glissez les pilotes pour ajuster l'ordre.
- **Retirer des Pilotes** : Double-cliquez sur un pilote ou glissez-le hors de la liste pour le retirer.
- **Barre d'Actions** :
    - **Voir l'Effectif Complet** : Affiche la liste complète de la base de données.
    - **Ajouter Tout (+)** : Ajoute tous les pilotes disponibles en un clic.
    - **Retirer Tout (-)** : Vide la liste de course.
    - **Aléatoire (Shuffle)** : Mélange aléatoirement les positions de départ.
    - **Trier par classement** : trie les pilotes par leur score ELO, du plus élevé au plus bas, pour que le pilote le mieux classé parte en tête. Les pilotes et équipes sans score passent en dernier, dans leur ordre actuel. Seules les vraies courses comptent, jamais les courses de démo. Le bouton reste inactif tant qu'il n'y a pas de scores et au moins deux participants.
- **Recherche en Course** : Filtrez les participants, appuyez sur **Entrée** pour les retirer, ou utilisez **Cmd/Ctrl+Clic** (ou **Cmd/Ctrl+E** sur un participant sélectionné) pour les modifier directement.
- **Slotcars** : quand la [base de données des slotcars](car-editor.md) contient des voitures, chaque participant affiche une icône de voiture : cliquez dessus pour choisir sa voiture (une équipe peut avoir une voiture, ou une par pilote). Le choix est mémorisé pour la prochaine fois. Avec **Les voitures restent dans leur voie**, vous choisissez plutôt une voiture par voie. Voir [Voitures slot en course](car-editor.md#car-in-race) et [Les voitures restent dans leur voie](car-editor.md#cars-in-lanes).

## Sélection de Course et de Saison {: #race-and-season-selection }

Permet de choisir l'épreuve à disputer :

- **Sélecteur de Course** : Choisissez parmi les courses simples ou événements multi-courses. Cliquez pour ouvrir la liste et tapez directement pour filtrer les courses et événements par nom, utilisez les flèches Haut/Bas et Entrée pour sélectionner, ou appuyez sur Échap pour fermer. Chaque format définit rotations, classement et fin d'épreuve.
- **Sélecteur de Saison** : Associez la course à un championnat ou choisissez **Aucune** pour une course isolée.
- **Résumé de Configuration & Classement** : Présente les détails (règles, carburant, mode mains libres, piste, thème) ou le classement du championnat.
- **Classement ELO** : sans saison sélectionnée, la carte affiche le [classement ELO](elo-rankings.md) de toutes les vraies courses : position, score, courses et victoires, avec **PROV** à côté d'un score provisoire. Les courses de démo ne comptent jamais. Le bouton boussole ouvre ELO Explorer.
- **Projections** : dans les dispositions Étapes, Grille et Cartes, passez à l'onglet **Projections** pour afficher un aperçu des prédictions Monte-Carlo d'avant-course (classement projeté, probabilité de victoire, probabilité de podium et tours ou temps attendus) pour la course et la grille sélectionnées à partir du rythme historique sur piste. Lorsqu'aucune course réelle n'existe encore sur la piste, les projections utilisent automatiquement les courses démo terminées (indiquées par un badge **DÉMO**), et vous pouvez basculer entre données réelles et démo lorsque les deux existent.
- **Modifier la Course** : Cliquez sur l'icône de crayon pour ajuster les paramètres dans l'Éditeur de Course.

## Démarrage Rapide {: #quick-start-races }

Deux grandes cartes de **Démarrage Rapide** présentent les deux courses les plus récentes. Un clic sélectionne immédiatement la configuration.

## Démarrer une Course {: #starting-a-race }

Quand la liste des partants et le format sont prêts, utilisez les boutons d'action :

- **Démarrer Course** : Lance l'épreuve officielle avec le matériel de détection de piste actif.
- **Course Démo** : Simule une course sans capteurs pour tester les affichages et annonces.
- **Rejoindre / Terminer** : Permet de réintégrer une course active ou de la clore proprement.

## Barre de Menu {: #menu-bar }

La barre de menu supérieure regroupe tout selon ce que vous voulez faire. L'écran de course utilise les mêmes noms : ce que vous apprenez ici s'applique aussi là-bas.

- **Accueil** : Reprendre une course enregistrée, ouvrir l'Historique des courses ou l'Explorateur ELO, ou quitter l'application.
- **Préparation de course** : Tout ce qui compose une course : Pilotes, Équipes, Voitures slot, Pistes, Formats de course, Événements et Saisons, ainsi que Configurer la course démo.
- **Personnalisation** : L'apparence de Race Coordinator : l'Éditeur de mises en page, l'Éditeur de thèmes, Personnaliser l'UI et la bibliothèque d'Assets.
- **Paramètres** : Langue, Serveur, Bases de données, mises à jour du logiciel, Exporter les paramètres et Importer les paramètres (une sauvegarde de vos paramètres au format JSON), et les Niveaux de log du client et du serveur.
- **Aide** : Ouvrir le Centre d'aide ou la boîte de dialogue À propos.
