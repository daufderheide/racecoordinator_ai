# Éditeur de Dispositions

L'**Éditeur de Dispositions** offre une interface canevas plein écran dédiée pour personnaliser, organiser et concevoir des dispositions d'écran visuelles pour Race Coordinator 2. Il partage la même barre d'outils unifiée, sélection d'objets, protection en lecture seule et cycle de vie du mode édition utilisés dans les éditeurs de Pilotes, Circuits et Courses.

---

## Vue d'Ensemble & Navigation

L'Éditeur de Dispositions est accessible depuis plusieurs emplacements dans l'application :

- **Barre d'outils Configuration Jour de Course** : Sélectionnez **Personnalisation > Éditeur de mises en page** (`/layout-editor` ou `/layout-manager`).
- **Menu Personnalisation du jour de course** : Sélectionnez **Personnalisation > Éditeur de mises en page** (`/layout-editor`). La navigation pendant une course active préserve la connexion et l'état.
- **Éditeur d'Interface** : Cliquez sur **Ouvrir l'Éditeur de Dispositions** depuis la section Dispositions d'IU dans l'Éditeur d'Interface (`/ui-editor`).

### Cycle de Vie Lecture Seule et Mode Édition

- **Mode Lecture Seule (Par défaut)** : Les propriétés de disposition, widgets de canevas, dimensions et champs de l'inspecteur sont protégés contre les modifications accidentelles.
- **Mode Édition** : Cliquer sur l'icône **Modifier** (crayon) dans la barre d'outils déverrouille le canevas de disposition, les commandes de zoom, le repositionnement/redimensionnement des widgets et l'édition dans l'inspecteur.
- **Enregistrement Automatique et Validation** : En quittant le mode édition, les modifications sont validées (par exemple, vérifier un nom unique et non vide) et enregistrées. Les configurations non valides affichent une alerte et maintiennent l'éditeur en mode édition.
- **Abandonner les Modifications** : Quitter ou naviguer vers une autre page avec des modifications non enregistrées affiche la boîte de dialogue standard de confirmation d'abandon, protégeant contre la perte de données.
- **Annuler / Rétablir** : Entièrement intégré avec les raccourcis standard (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Cmd</kbd>+<kbd>Z</kbd> et <kbd>Ctrl</kbd>+<kbd>Y</kbd> / <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd>).

Pour personnaliser l’écran des résultats de manche, créez une disposition avec le modèle **Résultats de la manche**. Déplacez ou redimensionnez le sélecteur et le classement. Dans **Contenu**, choisissez les colonnes et les couleurs de voie. Enregistrez la disposition, puis sélectionnez-la dans **Disposition des résultats** sur l’écran des résultats. Le choix est enregistré dans votre navigateur et s’applique aussi aux courses de l’historique.

Pour le classement général, utilisez le modèle **Résultats de la course**. Déplacez ou redimensionnez le classement et choisissez les colonnes dans **Contenu**. Enregistrez la disposition et sélectionnez-la dans **Disposition des résultats**, pour une course en direct ou dans l’historique.

Utilisez le modèle **Résultats du pilote** pour disposer les statistiques, le classement et les participations aux manches. Vous pouvez aussi ajouter l’évaluation des prévisions, qui s’affiche si des données sont disponibles. Enregistrez la disposition, ouvrez les résultats d’un pilote, puis sélectionnez-la sous **Disposition des résultats**. Ce choix est indépendant et s’applique aussi aux courses de l’historique.

---

## Actions de la Barre d'Outils

La barre d'outils supérieure fournit des actions de gestion standardisées :

- **Sélecteur de Disposition** : Menu déroulant pour sélectionner n'importe quelle disposition système ou personnalisée, triée naturellement avec les noms par défaut traduits (*IU Jour de Course par Défaut*, *IU Entraînement par Défaut*, *IU Poste de Pilotage par Défaut*).
- **Modifier / Terminer** : Bascule entre le mode lecture seule et le mode édition.
- **Bibliothèque de Widgets (<span class="material-icons">widgets</span>)** : Bascule la visibilité de la boîte à outils flottante.
- **Configuration de Widgets (<span class="material-icons">tune</span>)** : Bascule la visibilité du panneau latéral de configuration.
- **Aperçu du Compte à Rebours (<span class="material-icons">visibility</span>)** : Prévisualise la séquence de feux de départ sur le canevas sans démarrer une vraie course.
- **Ajouter une Disposition (<span class="material-icons">add</span>)** : Ouvre une boîte de dialogue de sélection de modèle vous permettant de créer une nouvelle disposition à partir de n'importe quelle disposition par défaut de Race Coordinator 2 (*Jour de Course (RC2)*, *Entraînement (RC2)*, *Carburant (RC2)*, *Poste de Pilotage (RC2)*) ou de démarrer avec une disposition entièrement vide.
- **Copier la Disposition (<span class="material-icons">content_copy</span>)** : Duplique la disposition actuellement sélectionnée sous un nom unique (par exemple, *Nom de Disposition (Copie)*).
- **Supprimer la Disposition (<span class="material-icons">delete</span>)** : Supprime la disposition personnalisée actuelle après confirmation. Les dispositions système par défaut sont protégées et ne peuvent pas être supprimées.
- **Visite Guidée (<span class="material-icons">help_outline</span>)** : Lance une visite guidée interactive mettant en valeur le sélecteur de disposition, les actions de la barre d'outils, le canevas, la bibliothèque de widgets et l'inspecteur de widgets.

---

## Commandes de Canevas & Résolution {: #layout-controls }

Situées dans la barre de commandes sous la barre d'outils :

### Préréglages de Format d'Image & Résolution
Sélectionnez un préréglage de format d'image (**16:9**, **16:10**, **4:3**, **21:9**, **Personnalisé** ou **Hauteur Dynamique (1920px défilable)**) pour configurer automatiquement les dimensions de base du canevas (par exemple 1920×1080, 1920×1200, 1440×1080). L'option **Hauteur Dynamique** conserve une largeur de base de 1920 px, passe la mise à l'échelle en **Ajuster à la Largeur** et ajuste automatiquement la hauteur de la page selon les widgets et contenus extensibles.

### Modes de Mise à l'Échelle
- **Ajustement Automatique (Échelle Uniforme)** : Préserve les proportions des widgets tout en s'adaptant à l'écran cible.
- **Étirer pour Remplir** : Étire les widgets indépendamment en largeur et hauteur.
- **Fixe / Mappage 1:1 Pixel** : Conserve les coordonnées exactes sans mise à l'échelle.
- **Ajuster à la Largeur (Canevas Défilable)** : Met la largeur à l'échelle de la fenêtre tout en permettant le défilement vertical pour les pages de résultats et graphiques.

### Commandes de Zoom
- Ajustez le zoom en douceur de **25%** à **400%** à l'aide des boutons **-** et **+** ou en saisissant directement un pourcentage.
- Cliquez sur **Réinitialiser le Zoom** pour revenir à 100%.
- Les paramètres de zoom sont conservés dans le stockage local du navigateur par disposition.

### Bibliothèque de widgets & contrôles de configuration {: #widget-panels }

Dans le widget **Liste des manches**, ouvrez **Contenu** et choisissez **Tableau** sous **Disposition** pour afficher une ligne par manche. Choisissez d’afficher l’état, les groupes et les affectations de voie. Les affectations utilisent les noms actuels des pilotes et des équipes. Vous pouvez désactiver les couleurs de voie indépendamment. Choisissez **Cartes** pour afficher les cartes et les résumés des manches. Activez **Détails de manche dépliables** et sélectionnez un numéro pour afficher les affectations, le chronométrage en direct ou les résultats.

Pour créer un panneau de records, ajoutez des libellés et choisissez un détenteur ou une valeur sous **Source du contenu**. Les sources disponibles sont le meilleur tour historique, le meilleur score historique, le meilleur tour de la course en cours et le meilleur tour de la manche en cours. Les nombres acceptent de zéro à trois décimales. En l’absence de données, choisissez des tirets, un champ vide ou votre propre texte. Utilisez des libellés de texte pour les titres et placez chaque widget sur le canevas.

Pour placer l’horloge séparément, choisissez **Chronomètre de course** dans **Source du contenu**. Le libellé suit le chronomètre intégré, y compris les comptes à rebours automatiques. L’éditeur affiche un temps d’exemple pour faciliter le placement. Ajoutez un libellé de texte séparé pour le titre.

Situés sur la barre d'outils principale à gauche de l'icône d'aperçu du compte à rebours :
- **Bibliothèque de widgets (<span class="material-icons">widgets</span>)** : Bascule la visibilité de la boîte à outils flottante. Un clic la restaure également si elle est réduite ou hors de l'écran visible.
- **Configuration de widgets (<span class="material-icons">tune</span>)** : Bascule la visibilité du panneau latéral de configuration des widgets. Lorsqu'il est masqué, le canevas peut s'étendre sur toute la largeur de la page si les proportions de la disposition le permettent (comme en mode lecture seule).
- **Panneau sombre / jaune (<span class="material-icons">dark_mode</span> / <span class="material-icons">light_mode</span>)** : Situé dans l'en-tête de la boîte à outils flottante pour basculer la Bibliothèque de widgets entre le thème jaune classique et le mode sombre (enregistré dans votre navigateur).
- **Réinitialiser la position (<span class="material-icons">restart_alt</span>)** : Situé dans l'en-tête de la boîte à outils flottante pour la replacer instantanément à l'origine `(0, 0)` en haut à gauche.
- **Réduire (<span class="material-icons">keyboard_arrow_up</span> / <span class="material-icons">keyboard_arrow_down</span>)** : Replie la boîte à outils sous forme de barre de titre compacte pour libérer de l'espace sur le canevas.

---

## Canevas de Widgets & Inspecteur {: #canvas-and-widgets }

Le canevas sert d'authentique aperçu en direct de votre disposition exactement telle que les pilotes et spectateurs la verront pendant une course. En **Mode Édition**, vous pouvez ajouter, supprimer, repositionner, redimensionner et configurer les widgets composant la disposition.

### Interactions sur le Canevas
- **Placement & Sélection** : Cliquez sur n'importe quel widget directement sur le canevas ou sélectionnez-le dans la liste déroulante de la barre de commandes supérieure.
- **Repositionnement & Redimensionnement** : Faites glisser librement les widgets dans les limites du canevas. Utilisez l'Inspecteur pour saisir des coordonnées numériques précises en **X**, **Y**, **Largeur** et **Hauteur**.
- **Déplacement au Clavier** :
  - <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> : Déplace le widget sélectionné de 1px.
  - <kbd>Shift</kbd> + Touches fléchées : Déplace le widget sélectionné de 10px.
  - <kbd>Suppr</kbd> ou <kbd>Retour arrière</kbd> : Supprime le widget sélectionné.
- **Dupliquer les Voies** : Duplique une carte de colonne de voie sélectionnée sur toutes les voies actives, positions, classements généraux ou têtes de série.
- **Détection & Réparation des Colonnes Superposées** : L'éditeur détecte automatiquement les colonnes dupliquées ou superposées dans les grilles de voies. Une bannière d'alerte propose une **Correction Rapide** en un clic ou **Examiner les Problèmes** dans une boîte de dialogue interactive.

### Widgets Disponibles & Options de Configuration

Race Coordinator 2 comprend une collection complète de widgets intégrés :

1. **Tableau des Scores / Grille (Leaderboard / Grid)** :
   - **Rôle** : Affiche un classement en direct sous forme de tableau des pilotes, positions, tours, métriques et écarts.
   - **Options de Configuration** : Source des données (**Données de Manche** vs. **Données Générales de Course**), **Étendre pour correspondre au nombre de voies** (pour les grilles de Données de Manche, adapte automatiquement la grille en course au nombre de voies du circuit afin qu'une même mise en page fonctionne sur 2, 4, 6 voies ou plus), ordre et visibilité des colonnes, hauteur des lignes, règles de tri, défilement automatique et typographie.
2. **Colonne de Voie (Lane Column - Cartes Modulaires)** :
   - **Rôle** : Présente les données d'une voie, position, classement général ou (en carte autonome pour **Appels de Piste de Manche** ou **Interruptions Générales**) le total des pauses et appels de piste de la manche ou de la course.
   - **Options de Configuration** : Voie cible (**Voie 1–8**, **Position en Manche**, **Classement Général** ou **Tête de Série** ; masquée lorsque **Portée** est réglée sur **Total** sur les widgets autonomes d'appels de piste), jusqu'à 8 **Emplacements d'Encart (Insets)** pour photos ou badges, barre de titre, couleurs de texte/fond, bordures, alignement et échelle de police.
3. **Chronomètre & Temps Total (Timer & Total Time)** :
   - **Rôle** : Affiche le temps restant ou écoulé de la manche ou la durée totale de l'événement.
   - **Options de Configuration** : Formats d'affichage (**Dynamique**, **Minutes & Secondes**, **Horloge Complète**, **Secondes Totales**), seuils de précision sous la seconde, aperçu de mise en forme, paramètres de **Texte d'état** (interrupteur général **Afficher le texte d'état**, option **Majuscules** et contrôles individuels **Afficher**, texte personnalisé, position **Haut** / **Bas**, **Halo extérieur** [couleur, taille, intensité] et **Pulsation** [cycle, opacité min., échelle] pour **Démarrage automatique**, **Passage automatique**, **Échauffement**, **Refroidissement** et **Autoriser l'arrivée**) et options individuelles de typographie et de taille de police dans le dossier **Texte**.
4. **Feux de Départ (Countdown)** :
   - **Rôle** : Feux de départ visuels avec signaux sonores synchronisés.
   - **Options de Configuration** : Nombre de feux (1 à 10), orientation horizontale ou verticale, fondu d'apparition, flou d'arrière-plan et halos lumineux.
5. **Boutons d'Action (Action Buttons)** :
   - **Rôle** : Commandes tactiles ou cliquables pour la direction de course.
   - **Options de Configuration** : Actions déclenchées (**Départ/Pause**, **Drapeau Jaune**, **Annonce Vocale**, **Réinitialisation**, **Changement de Disposition**), texte, icônes Material Icons et couleurs.
6. **Widget des Records (Records)** :
   - **Rôle** : Affiche les records de la piste et de la session (meilleur tour absolu, record par voie, record de tours) et les exploits des pilotes.
   - **Options de Configuration** : Types de métriques de record, mise en forme des titres, typographie et arrière-plan.
7. **Widget d'Image (Image)** :
   - **Rôle** : Affiche les tracés de circuit, bannières publicitaires, logos de clubs et éléments graphiques.
   - **Options de Configuration** : Emplacement de l'image, mode de mise à l'échelle (**Ajuster**, **Remplir**, **Étirer**), opacité et coins arrondis.
8. **Widgets d'Information Texte (Info Série, Nom de la Course, Événement, Saison, Piste)** :
   - **Rôle** : Affiche des métadonnées de course dynamiques (Nom de la Course, Série Actuelle, Nom de la Piste, Événement et Saison).
   - **Options de Configuration** : **Info Série** et **Nom de la Course** permettent d'afficher ou masquer (**Afficher l'étiquette**) et de personnaliser (**Texte de l'étiquette**) le préfixe dans **Contenu**, ainsi que la police, la taille, le style, l'alignement et les couleurs.
9. **Widget Barre de Menu** :
   - **Rôle** : Barre de menu supérieure du jour de course : **Accueil** (retour à la préparation, enregistrement, export, historique), **Contrôle de course** (commandes de manche, alimentation de la piste, corrections), **Affichage** (fenêtres secondaires), **Personnalisation** (éditeurs), **Paramètres** (langue) et **Aide**. Un badge à droite indique qui est connecté (Spectateur, Directeur de Course ou Admin) ; cliquez dessus pour vous connecter ou vous déconnecter.
   - **Options de Configuration** : Afficher ou masquer **Accueil**, **Contrôle de course**, **Affichage**, **Personnalisation** et **Paramètres** sous **Contenu** (tous activés par défaut ; **Aide** est toujours affiché et ne peut pas être supprimé), ainsi que la typographie du texte du menu, les couleurs, l'arrière-plan, la bordure (y compris **Halo de bordure**) et les options de disposition.
10. **Manches à Venir (Manche Suivante & On Deck)** :
    - **Rôle** : Informe les pilotes de la composition de la prochaine manche et des rotations de voies.
    - **Options de Configuration** : **Manche Suivante** permet d'afficher ou masquer (**Afficher le titre**) et de personnaliser (**Texte du titre**) son en-tête dans **Contenu**, ainsi que le halo du titre, l'ombrage et le contraste des lignes alternées, et la typographie. **Manche Suivante** et **On Deck** prennent tous deux en charge l'**Espacement des lignes** configurable sous **Disposition** (**Auto**, **Compact** ou **Personnalisé** avec **Écart entre lignes** et **Marge de ligne** en pixels).
11. **Widgets Personnalisés (Custom Widgets)** :
    - **Rôle** : Charge dynamiquement des composants web externes et jauges de télémétrie depuis votre dossier de widgets personnalisés.
    - **Options de Configuration** : Propriétés personnalisées (couleurs, seuils, bascules, libellés) définies dans le manifeste.
12. **Widget Indicateur de Drift** :
    - **Rôle** : Affiche un indicateur lorsqu'un pilote réalise un tour de drift pendant la manche. Lorsqu'il est présent sur la disposition (en tant que widget autonome, colonne de tableau ou emplacement d'encadré/inset), il remplace automatiquement le badge "DRIFT" par défaut affiché sous le temps au tour.
    - **Options de Configuration** : Mode d'affichage (**Texte statique** avec texte personnalisable, typographie et couleur de texte, ou **Image de ressource** sélectionnée dans votre bibliothèque d'images), liaison de voie, couleur d'arrière-plan (avec héritage facultatif de la couleur de voie), bordures et disposition en encart (inset).
13. **Widget Indicateur de Tour Minimum** :
    - **Rôle** : Affiche un indicateur lorsqu'un pilote déclenche un événement de temps au tour minimum pendant la manche, et reste visible jusqu'à son prochain tour valide. Prend en charge les widgets autonomes, les colonnes de tableau et les emplacements d'encadré (insets).
    - **Options de Configuration** : Mode d'affichage (**Texte statique** avec texte personnalisable, typographie et couleur de texte, ou **Image de ressource** sélectionnée dans votre bibliothèque d'images), liaison de voie, couleur d'arrière-plan (avec héritage facultatif de la couleur de voie), bordures et disposition en encart (inset).
14. **Widget Indicateur de Faux Départ** :
    - **Rôle** : Affiche un indicateur lorsqu'un pilote déclenche un faux départ, et reste visible jusqu'à ce qu'il termine son prochain tour comptabilisé ou qu'une nouvelle manche commence. Prend en charge les widgets autonomes, les colonnes de tableau et les emplacements d'encadré (insets).
    - **Options de Configuration** : Mode d'affichage (**Texte statique** avec texte personnalisable, typographie et couleur de texte, ou **Image de ressource** sélectionnée dans votre bibliothèque d'images), liaison de voie, couleur d'arrière-plan (avec héritage facultatif de la couleur de voie), bordures et disposition en encart (inset).
15. **Widget Horloge (Clock)** :
    - **Rôle** : Affiche l'heure locale du PC (ou tout fuseau horaire IANA) en mode numérique, analogique ou combiné.
    - **Options de Configuration** : Style d'affichage (**Numérique**, **Analogique** ou **Les deux** empilé, côte à côte ou dans le cadran), format 12/24 heures ou automatique, secondes, zéro initial, AM/PM, séparateur clignotant ou personnalisé, chiffres à largeur fixe, halo numérique, affichage optionnel de la date (dessus, dessous ou en ligne avec préréglages ou modèle personnalisé), fuseau horaire, styles de cadran (*Classique*, *Moderne*, *Chemin de fer suisse*, *Chronographe sport auto*, *Rétro vintage*), forme du cadran, chiffres, graduations, styles d'aiguilles, mouvement sautant ou fluide, et typographie/couleurs indépendantes pour chaque élément.

16. **Graphiques, Analyses et Widgets Élémentaires de Fenêtre** :
    - **Graphique Linéaire (`race-line-graph`)**, **Histogramme des Tours (`lap-bar-chart`)**, **Historique ELO (`elo-history-graph`)**, **Records de Piste (`track-records`)**, **Détails des Voies (`heat-expanders`)**, **Résultats Pilote (`driver-profile`, `driver-stats`, `driver-overall-standing`, `driver-heat-participations`)**, **Sélecteur de Manche (`heat-selector`)**, **Filtres ELO (`elo-filter-bar`)**, **Bannière d'État (`status-banner`)**, **Détail de Saison (`season-race-breakdown`)**, **Confrontations ELO (`elo-matchups`)**, **Tableau ELO (`elo-table`)** et **Tableau des Prédictions (`prediction-table`)** (y compris les records globaux et par voie).
    - Les grilles prennent en charge **Nom de Voiture (`car.name`)**, **Source de Manche**, **Action au Clic** (*Ouvrir Résultats Pilote*) et **Étendre selon le contenu (pousser la page)** pour les grilles verticales et tableaux de résultats (activé sur Résultats, Saison, Prédictions et ELO afin de conserver une seule barre de défilement de page); la **Barre de Menus** offre des **Éléments du menu Affichage** modifiables.

17. **Widget Indicateur de Dernier Tour (Données de Manche & Générales)** :
    - **Objectif** : Affiche une flèche directionnelle verte ou rouge comparant le dernier temps au tour d'un pilote à une métrique de référence configurable (moyenne personnelle, médiane, tour précédent, meilleur tour personnel, temps du leader de manche ou général, records de voie/circuit ou temps cible personnalisé). Disponible dans **Données de Manche** (`lastLapTimeIndicator`) et **Données Générales de Course** (`overallLastLapTimeIndicator`), compatible avec les cartes autonomes, colonnes de grille, `lane-view` et emplacements inset.
    - **Options de configuration** : **Métrique de comparaison**, **Temps cible (s)** (pour cible personnalisée), **Sens de la flèche** (**Vert Haut / Rouge Bas** ou **Vert Bas / Rouge Haut**), liaison, alignement et bordures.

Pour plus de détails sur le style des widgets et la création de widgets personnalisés, consultez le [Guide de l'Éditeur d'Interface](ui-editor.fr.md) et le [Guide des Widgets Personnalisés](custom-widgets.fr.md).

---

## Importation, Exportation & Migration

- **Importer une Disposition** : Importez un fichier JSON de disposition existant via le sélecteur de fichiers.
- **Exporter la Disposition** : Téléchargez la disposition active sous forme de fichier JSON autonome.
- **Sauvegardes Pré-Migration** : Pour les dispositions mises à niveau depuis d'anciennes versions, restaurez les instantanés de sauvegarde pré-migration ou exportez les diagnostics de migration pour le dépannage.
---

## Arrière-plan du canevas {: #canvas-background }

Chaque mise en page gère son propre arrière-plan. En **Mode édition**, cliquez dans une zone vide ou sur **Arrière-plan** (<span class="material-icons">wallpaper</span>) pour ouvrir l'inspecteur correspondant :

- **Préréglages** : Styles prêts à l'emploi (*Bleu RC*, *Stand Carbone*, *Cyber Néon*, *Apex Pourpre*, *Piste Émeraude*, *Damier*, *Nuit noire*, *Transparent*). Par défaut, les écrans de course conservent le dégradé bleu classique et les écrans de résultats conservent leur image par défaut.
- **Remplissage & Image** : Couleur unie (`0–100%` ou **Transparent**), dégradés **Linéaire/Radial/Conique**, ou images de la bibliothèque avec ajustement, opacité, teinte et mode de fusion.
- **Effets visuels** : **Motif superposé** (Grille télémétrie, Fibre carbone, Bandes racing, Damier, Points, Scanlines), **Lueurs**, **Vignette** et filtres **Flou, Luminosité, Contraste, Saturation**.
- **Portée d'affichage** : Choisissez entre **Plein écran** ou **Cadre** uniquement en mode *letterbox*.
---

## Remplacements Audio du Pilote {: #driver-audio }

Par défaut, chaque pilote utilise les sons définis dans l'[Éditeur de pilotes](driver-editor.fr.md). Chaque disposition dispose d'un bouton **Remplacements audio du pilote** (<span class="material-icons">graphic_eq</span>) permettant de remplacer certains sons lorsque cette disposition est affichée (par exemple sur un **Poste Pilote**).

- **Héritage par défaut** : Tous les emplacements non cochés héritent automatiquement des remplacements définis dans l'[Éditeur de course](race-editor.fr.md#media-driver-audio) ou, à défaut, du profil de chaque pilote. Lorsqu'un emplacement est défini sur une disposition, il est prioritaire sur celui de la course.
- **Remplacement ciblé** : En mode édition, activez un emplacement pour choisir un son prédéfini, un fichier audio, une annonce vocale (TTS) ou **Aucun** (muet).
- **Tout régler sur Aucun** : En mode édition, cliquez sur **Tout régler sur Aucun** pour remplacer et couper tous les emplacements audio du pilote de cette disposition en une seule étape. Utilisez **Annuler** pour rétablir les remplacements précédents.
- **Tout réinitialiser** : Réinitialisez tous les emplacements pour revenir aux profils pilotes.
