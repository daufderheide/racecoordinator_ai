# Ensembles de Rotations Personnalisées

## Aperçu {: #overview }

L'**Éditeur d'Ensembles de Rotations Personnalisées** vous permet de concevoir, modifier et organiser des schémas de rotation de manches sur mesure pour votre circuit. Alors que Race Coordinator AI propose des rotations algorithmiques standard telles que **Round Robin**, **Round Robin Européen**, **Manche Unique** et **Courses Step Up**, les ensembles de rotations personnalisées offrent aux directeurs de course un contrôle manuel intégral, voie par voie, sur la planification des pilotes, l'ordre des manches et l'attribution des voies.

Un **Actif d'Ensemble de Rotations Personnalisées** représente une collection (ou un ensemble) de configurations de rotation individuelles spécifiquement adaptées au nombre de voies physiques d'un circuit (par exemple 2, 4, 6 ou 8 voies). Au sein d'un même actif d'ensemble de rotations personnalisées, vous pouvez définir plusieurs modèles de rotation optimisés pour différents nombres de participants.

Les ensembles de rotations personnalisées sont idéaux pour :

- **Configurations de Circuits Particulières :** Pistes avec des caractéristiques de voie spécifiques, des configurations à handicap ou des exigences de voie des stands.
- **Formats de Club et Règles Locales :** Calendriers de rotation traditionnels de clubs où certains appariements de pilotes ou certaines séquences de voies doivent être scrupuleusement respectés.
- **Séquences d'Étapes et de Relais Fixes :** Courses d'exhibition spéciales, derbys ou formats d'équipe où les séquences algorithmiques Round Robin ne correspondent pas au règlement de l'épreuve.

---

## Fonctionnement des Ensembles de Rotations Personnalisées {: #how-custom-rotations-work }

### Capacité Maximale de Pilotes par Rotation {: #maximum-driver-capacity }

Un actif d'ensemble de rotations personnalisées ne définit pas un calendrier statique unique ; il contient un **ensemble de rotations**, où **chaque rotation spécifie une rotation pour un nombre maximal de pilotes** (`numDrivers`).

Au sein de chaque rotation :

- **Têtes de Série Virtuelles :** Les pilotes sont identifiés par des numéros de tête de série : `Pilote 1`, `Pilote 2`, ... jusqu'à `Pilote N` (où `N` est la capacité maximale de pilotes de la rotation).
- **Attributions de Voies :** Pour chaque manche, chaque voie physique se voit attribuer une tête de série virtuelle spécifique (par exemple Voie 1 : Pilote 1, Voie 2 : Pilote 2), ou reste vide/non attribuée.
- **Placement des Participants :** Au début d'une course, les pilotes inscrits sont affectés aux têtes de série 1 à $M$ selon leur ordre de qualification dans la course (ou un tirage au sort).

Par exemple, un actif « Sprint de Club 4 Voies » peut contenir :

- Une **Rotation à 4 Pilotes :** Un calendrier de 4 manches où 4 pilotes courent chacun une fois sur chacune des 4 voies.
- Une **Rotation à 5 Pilotes :** Un calendrier de 5 manches où 5 pilotes tournent sur les 4 voies, un pilote étant au repos lors de chaque manche.
- Une **Rotation à 6 Pilotes :** Un calendrier de 6 manches assurant un temps de piste équilibré.
- Une **Rotation à 8 Pilotes :** Un calendrier de 8 manches adapté aux pelotons plus nombreux.

---

### Algorithme de Sélection de Rotation {: #rotation-selection-algorithm }

Lorsqu'une course configurée avec un format de rotation personnalisée démarre (ou lors de la génération de l'aperçu en direct des manches dans l'éditeur de course), Race Coordinator AI détermine automatiquement quelle rotation de l'actif utiliser.

Le système compte le nombre de pilotes actifs et participants (`driverCount`) et sélectionne la rotation optimale selon une **stratégie de priorisation stricte à trois niveaux** :

#### 1. Niveau 1 : Correspondance Exacte {: #selection-tier-1 }
Le système recherche d'abord une rotation dont le nombre maximal de pilotes configuré (`numDrivers`) **correspond exactement** au nombre de pilotes actifs (`numDrivers == driverCount`).

- **Résultat :** La rotation exacte est sélectionnée.
- **Mappage des Voies :** Chaque pilote participant correspond 1:1 à sa tête de série virtuelle (le Pilote 1 court en tant que Tête de série 1, le Pilote 2 en tant que Tête de série 2, etc.). Il n'y a aucune voie vide, sauf si la rotation a été explicitement conçue avec des voies inoccupées.

#### 2. Niveau 2 : La Plus Proche au-dessus (Plus Petite Rotation Supérieure au Nombre de Pilotes) {: #selection-tier-2 }
Si aucune rotation ne correspond au nombre exact de pilotes, le système recherche toutes les rotations de l'ensemble dont la capacité est **supérieure** au nombre de pilotes actifs (`numDrivers > driverCount`). Parmi celles-ci, il sélectionne la rotation ayant la **plus petite différence** :

$$\min(\text{numDrivers} - \text{driverCount})$$

- **Résultat :** La rotation supérieure la plus proche est sélectionnée pour garantir que tous les pilotes participants puissent courir.
- **Gestion des Voies Vides :** Comme il y a moins de pilotes présents que prévu lors de la conception de la rotation, tout créneau de voie attribué à une tête de série virtuelle supérieure au nombre de pilotes actifs (`Tête de série > driverCount`) est automatiquement pourvu d'un **emplacement de pilote vide** (`Driver.EMPTY_DRIVER`). Cette voie restera inoccupée pour cette manche, tandis que tous les pilotes participants courront à leurs positions prévues.

#### 3. Niveau 3 : La Plus Proche au-dessous (Plus Grande Rotation Inférieure au Nombre de Pilotes) {: #selection-tier-3 }
Si le nombre de pilotes actifs dépasse la capacité maximale de **toutes** les rotations définies dans l'ensemble (par exemple si 9 pilotes s'inscrivent alors que la plus grande rotation de l'actif n'en accueille que 8), le système utilise la rotation ayant la **plus grande capacité inférieure au nombre de pilotes actifs** :

$$\min(\text{driverCount} - \text{numDrivers})$$

- **Résultat :** La rotation inférieure la plus proche est sélectionnée.
- **Limite de Capacité :** Seuls les pilotes dont la tête de série entre dans la capacité de la rotation choisie (Pilotes 1 à `numDrivers`) seront programmés dans les manches. Les pilotes ayant un indice de tête de série supérieur à `numDrivers` ne recevront aucune affectation de manche.

!!! tip "Conseil de Conception : Couvrez Toutes les Tailles de Peloton"
    Pour vous assurer que tous les pilotes courent sans participants non programmés ni voies vides imprévues, créez une rotation pour chaque taille de peloton attendue (par exemple 4, 5, 6, 7 et 8 pilotes) au sein du même actif d'ensemble de rotations personnalisées.

---

### Exemples Pratiques de Sélection {: #selection-examples }

Supposons que votre actif contienne trois rotations définies : **4 Pilotes**, **6 Pilotes** et **8 Pilotes**. Le tableau ci-dessous illustre la rotation choisie par Race Coordinator AI selon le nombre d'inscrits :

| Pilotes Inscrits | Disponibles dans l'Ensemble | Rotation Sélectionnée | Règle de Sélection | Comportement en Piste et Voies Vides |
| :---: | :---: | :---: | :---: | :--- |
| **4 Pilotes** | 4, 6, 8 | **Rotation 4 Pilotes** | **Niveau 1 (Correspondance Exacte)** | Ajustement parfait. Toutes les voies occupées ; les 4 pilotes courent. |
| **5 Pilotes** | 4, 6, 8 | **Rotation 6 Pilotes** | **Niveau 2 (Plus Proche au-dessus)** | Les créneaux de tête de série 6 sont vides. Les pilotes 1 à 5 courent. |
| **6 Pilotes** | 4, 6, 8 | **Rotation 6 Pilotes** | **Niveau 1 (Correspondance Exacte)** | Ajustement parfait. Toutes les voies occupées ; les 6 pilotes courent. |
| **7 Pilotes** | 4, 6, 8 | **Rotation 8 Pilotes** | **Niveau 2 (Plus Proche au-dessus)** | Les créneaux de tête de série 8 sont vides. Les pilotes 1 à 7 courent. |
| **8 Pilotes** | 4, 6, 8 | **Rotation 8 Pilotes** | **Niveau 1 (Correspondance Exacte)** | Ajustement parfait. Toutes les voies occupées ; les 8 pilotes courent. |
| **9 Pilotes** | 4, 6, 8 | **Rotation 8 Pilotes** | **Niveau 3 (Plus Proche au-dessous)** | Les pilotes 1 à 8 courent. Le pilote 9 n'est pas programmé. |

---

## Création d'un Ensemble de Rotations Personnalisées {: #creating-custom-rotations }

Pour créer un nouvel actif d'ensemble de rotations personnalisées :

1. Ouvrez le **Gestionnaire d'Actifs** depuis le menu principal ou l'écran d'accueil.
2. Dans la colonne de gauche, cliquez sur le bouton **Nouvel ensemble de rotations personnalisées** (ou choisissez **Ensembles de rotations personnalisées** dans la liste **Bibliothèque** et cliquez sur une carte existante pour la modifier).
3. L'**Éditeur de rotation** s'ouvre :
   - Un nouvel ensemble est vide au départ, avec un court message d'aide et un lien **En savoir plus sur les ensembles de rotations personnalisées** vers cette page.
   - Saisissez un **Nom de l'ensemble** unique en haut de la colonne de gauche.
   - Choisissez juste en dessous votre **Circuit**. Il fixe le nombre de voies de toutes les rotations de l'ensemble.
4. Cliquez sur **+ Rotation** pour ajouter votre première rotation (voir [Ajout de Rotations à l'Ensemble](#adding-rotations)).

### S'y retrouver {: #section-menu }

L'Éditeur de rotation comporte trois colonnes :

- **À gauche :** le **Nom de l'ensemble**, le **Circuit**, la liste **Ensembles de rotations enregistrés** et la palette **Pilotes** de la rotation ouverte.
- **Au centre :** un onglet par rotation, la barre de la rotation ouverte et sa **grille des manches**.
- **À droite :** les contrôles en direct de la rotation ouverte : **Équilibre des pistes**, **Repos entre les manches** et **Tailles de plateau**.

La liste **Ensembles de rotations enregistrés** affiche tous vos ensembles. Cliquez sur un ensemble pour l'ouvrir ; si vous avez des modifications non enregistrées, une confirmation vous est d'abord demandée. Au-delà de six ensembles, un champ de filtre apparaît, et la liste peut être repliée sur une ligne.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit pour donner plus de place à la grille ; **»** la fait revenir.

---

## Conception des Manches et des Voies {: #designing-heats }

### Ajout de Rotations à l'Ensemble {: #adding-rotations }

Chaque rotation a son propre onglet au-dessus de la grille, nommé d'après son nombre de pilotes (par exemple **6 pilotes**). Cliquez sur un onglet pour ouvrir cette rotation.

1. Cliquez sur **+ Rotation** après le dernier onglet (ou sur `+` dans la barre de titre). La nouvelle rotation reçoit le plus petit nombre de pilotes, à partir du nombre de voies, qui n'existe pas encore dans l'ensemble, et une manche vide.
2. Réglez **Pilotes** dans la barre sous les onglets. C'est la capacité maximale de pilotes de la rotation ; la palette **Pilotes** suit cette valeur.
3. Saisissez éventuellement une **Description** pour reconnaître la rotation (par ex. `EURO D18 G3-666 X>1`, `Format Sprint` ou `Exhibition`). Une nouvelle rotation commence vide ; une rotation importée reçoit le nom du fichier.
4. Cliquez sur **Remplir en round robin** pour remplacer les manches par un round robin : une manche par pilote, chaque pilote avançant d'une voie à chaque manche. Avec au moins autant de pilotes que de voies, chaque pilote court une fois sur chaque voie.

La barre affiche aussi le nombre de manches et contient les boutons **+ Série**, **Exporter**, **Égalité des voies** et **Supprimer la rotation**.

### Ajout et Réorganisation des Manches {: #adding-heats }

La **grille des manches** comporte une ligne par manche et une colonne par voie dans la couleur de la voie. Lorsqu'un ou plusieurs pilotes ne courent pas une manche, ils sont affichés dans une ligne **Au repos** directement sous les voies de cette manche et peuvent être cliqués pour être mis en surbrillance ou glissés sur n'importe quelle voie.

- **Ajouter une manche :** cliquez sur **+ Série** dans la barre de la rotation.
- **Libellé de la manche :** chaque ligne affiche **Série k**, son groupe (et son palier, si la rotation utilise des paliers) et `#n`, le numéro de manche d'origine. Le `#n` reste attaché à la manche quand vous la déplacez ; les nouvelles manches affichent `#--`.
- **Réorganiser les manches :** faites glisser une ligne par sa poignée (`drag_indicator`) à droite.
- **Supprimer une manche :** cliquez sur la corbeille en bout de ligne.

### Attribution des Pilotes aux Voies {: #assigning-drivers }

La palette **Pilotes** de la colonne de gauche contient une puce par pilote de la rotation ouverte (1 à N). Le petit **×k** sur une puce indique le nombre de manches que court ce pilote. Sous les puces, la ligne **Montée** contient les puces de montée (voir [Réserve de Pilotes de Montée](#step-up-driver-pool)).

- **Glisser-déposer :** faites glisser une puce sur une voie.
- **Clavier :** cliquez sur une voie et tapez 1 à 9 pour y placer ce pilote, ou `s` puis un numéro pour un pilote de montée. Après un numéro, la sélection passe à la voie suivante. Suppr ou Retour arrière vide la voie, les flèches déplacent la sélection et Échap l'annule. Les numéros supérieurs au nombre de pilotes de la rotation sont ignorés.
- **Échanger :** si vous tapez ou déposez un pilote qui court déjà dans cette manche, les deux échangent leurs voies. Faites glisser un pilote d'une voie à une autre pour les échanger, y compris entre manches.
- **Vider une voie :** double-cliquez sur une voie pour la vider.
- **Mise en évidence :** cliquez sur une puce (ou sur un nom de pilote dans les contrôles à droite) pour mettre ce pilote en évidence dans toutes les manches. Les manches sans ce pilote sont atténuées, et les manches avec un pilote en évidence affichent un point de couleur. Vous pouvez mettre en évidence plusieurs pilotes, chacun dans sa couleur ; cliquez à nouveau sur un pilote pour retirer la mise en évidence.

### Affectation des Groupes {: #group-assignments }

Chaque ligne de manche comporte, à côté de la poignée, un champ numérique pour le **Groupe** :

- Attribuez des manches à différents numéros de groupe (par exemple Groupe 1, Groupe 2) lors de courses par groupes.
- Les pilotes de groupes distincts courent indépendamment, et les classements peuvent être séparés par groupe dans la configuration de course.
- Si la rotation utilise des groupes ou des paliers, une barre de filtre au-dessus de la grille permet d'afficher un groupe ou un palier à la fois.

### Validation de l'Équité des Voies {: #lane-equality-validation }

L'équité est primordiale en slot racing. Race Coordinator AI vérifie la répartition des voies de chaque rotation pendant que vous la modifiez :

- **Icône d'onglet :** chaque onglet de rotation affiche une coche verte quand chaque pilote court autant de fois sur chaque voie, et un avertissement orange sinon.
- **Équilibre des pistes :** le panneau en haut à droite indique combien de fois chaque pilote court sur chaque voie. Vert : part égale ; orange : trop peu (souvent 0) ; rouge : trop (2 ou plus). Au-dessus du tableau, un message indique si chaque pilote court autant sur chaque voie, ou combien de pilotes ne le font pas.
- **Rapport d'égalité :** cliquez sur **Égalité des voies** dans la barre de la rotation pour ouvrir le **Rapport d'égalité des voies**, qui indique voie par voie quels pilotes y courent plus ou moins souvent que les autres.

### Repos entre les manches {: #rest-between-heats }

Le panneau **Repos entre les manches** affiche pour chaque pilote une bande avec un bloc par manche ; les blocs pleins sont les manches que ce pilote court. Les trous montrent combien de temps un pilote attend, et le survol d'une bande affiche la plus longue attente. Vous repérez ainsi les pilotes qui enchaînent les manches ou attendent trop longtemps.

### Tailles de plateau {: #field-sizes }

Le panneau **Tailles de plateau** indique, pour chaque nombre de pilotes, quelle rotation de l'ensemble une course utiliserait :

- **exact :** l'ensemble a une rotation pour exactement ce nombre de pilotes.
- **k vide(s) :** la rotation plus grande la plus proche est utilisée, et ses k places de pilote en trop courent comme voies vides.
- **k ne courent pas :** il n'existe que des rotations plus petites ; la plus proche est utilisée et k pilotes ne courent pas.

C'est la même règle que l'[Algorithme de Sélection des Rotations](#rotation-selection-algorithm). Les lignes qui utilisent la rotation ouverte sont mises en évidence.

### Tri et Organisation des Rotations {: #sorting-rotations }

- **Trier les rotations :** cliquez sur le bouton **Trier les rotations par nombre de pilotes** (`swap_vert`) dans la barre de titre pour classer les onglets de rotation par nombre de pilotes croissant (par ex. 4 pilotes, puis 5, puis 6).

---

## Courses Step Up & Paliers de Progression {: #step-up-races }

Race Coordinator AI prend pleinement en charge les **courses Step Up** (également appelées courses à échelle, progression par finales ou bump-up) au sein des ensembles de rotations personnalisées. Dans un format step up, l'événement est divisé en plusieurs paliers ou tours ascendants—tels que **Finale D $\rightarrow$ Finale C $\rightarrow$ Finale B $\rightarrow$ Finale A**. Les concurrents les moins bien classés s'affrontent lors des premiers paliers, et les meilleurs pilotes sont promus ("Step Up") vers les paliers suivants pour y défier les têtes de série directement qualifiées dans ces niveaux supérieurs.

### Réserve de Pilotes de Montée {: #step-up-driver-pool }

La palette **Pilotes** contient, sous les puces de pilotes, une ligne **Montée** :

- **Nombre de pilotes de montée :** le champ numérique de la ligne **Montée** définit le nombre de puces de montée. Il prend par défaut le numéro de montée le plus élevé présent dans l'ensemble de rotations, ou `2` s'il n'en utilise aucun, et peut aller de 1 à 99.
- **Puces de montée :** les pilotes de montée affichent une flèche vers le haut (`arrow_upward`) et un numéro (`Montée 1`, `Montée 2`, etc.).
- **Attribution aux voies :** faites glisser une puce de montée sur une voie du Palier 2 ou au-delà, ou cliquez sur la voie et tapez `s` puis le numéro. Pendant la course, ces places sont occupées par les pilotes qui montent du palier précédent.

### Frontières de Montée et Paliers {: #step-up-boundaries }

La progression entre les niveaux est encadrée par des **Frontières de Montée** :

- **Terminer un palier :** survolez l'espace entre deux manches et cliquez sur **+ terminer le palier ici**. Une ligne violette apparaît, par exemple *« Le palier 1 se termine ici · les meilleurs montent au palier 2 »*. La manche au-dessus est la dernière de ce palier.
- **Retirer une frontière :** cliquez sur **Retirer** dans la ligne violette.
- **Calcul automatique des paliers :** chaque manche après une frontière dans ce groupe passe au palier suivant (Palier 1, puis **Palier 2**, **Palier 3**, etc.). Le palier figure dans le libellé de chaque manche (`Palier N`), et la barre de filtre permet d'afficher un palier à la fois.
- **Promotion Dynamique le Jour de la Course :** Dès que la manche frontière se termine lors de la journée de course, le moteur calcule le classement cumulé du palier et place instantanément les pilotes les mieux classés sur les positions `Montée 1`, `Montée 2`, etc. du palier suivant.

### Nombre Variable de Montées par Palier {: #variable-step-ups }

Contrairement aux courses step up algorithmiques standard qui imposent un nombre fixe et uniforme de montées à chaque niveau (par exemple, 2 pilotes promus à chaque étape), les ensembles de rotations personnalisées autorisent des **montées variables par palier** :

- **Schémas de Progression Personnalisés :** Vous pouvez déterminer des quotas de montée distincts pour chaque palier. Par exemple :
  - **Palier 1 (Finale D) :** Les 2 meilleurs pilotes montent au Palier 2 (`Montée 1` et `Montée 2`).
  - **Palier 2 (Finale C) :** Les 3 meilleurs pilotes montent au Palier 3 (`Montée 1`, `Montée 2` et `Montée 3`).
  - **Palier 3 (Finale B) :** Seul le 1 meilleur pilote monte en Finale A (`Montée 1`).
- Le moteur de course examine les jetons de montée assignés dans chaque palier et qualifie avec exactitude le nombre de pilotes requis.

### Règles et Validation des Montées {: #step-up-validation }

L'éditeur applique des règles de contrôle fondamentales :

- **Aucun Pilote de Montée au Palier 1 :** Le Palier 1 est la manche inaugurale où tous les concurrents doivent être des pilotes réguliers inscrits. Assigner un pilote de montée au Palier 1 est interdit puisqu'aucun tour préalable n'existe pour générer des qualifiés. L'éditeur affiche une icône d'avertissement (`warning`) précisant *"Le palier 1 ne peut pas contenir de pilotes de montée."*, et le serveur refusera l'enregistrement de configurations non conformes au palier 1.
- **Groupes Indépendants :** Lorsque plusieurs groupes sont configurés (par exemple Groupe 1 et Groupe 2), les échelles de progression et les montées sont calculées de façon totalement indépendante au sein de chaque groupe.
- **Protection de l'Ordre Séquentiel :** Les courses step up requièrent un déroulement chronologique rigoureux afin d'établir les qualifiés avant d'engager le palier suivant. De ce fait, les options telles que **Tours de Manches Complets** ($> 1$) et **Inverser les Manches** sont automatiquement désactivées pour les courses comportant des montées afin de préserver la hiérarchie.

---

## Importation et Exportation de Rotations {: #importing-exporting }

Vous pouvez partager des rotations entre différents systèmes ou les archiver :

- **Exporter l'Actif Complet :** Cliquez sur le bouton **Exporter** dans la barre d'outils supérieure pour télécharger l'ensemble de l'actif d'ensemble de rotations personnalisées au format `.json`.
- **Exporter une Rotation Individuelle :** cliquez sur **Exporter** dans la barre de la rotation pour exporter uniquement la rotation ouverte.
- **Importer des Rotations :** Cliquez sur **Importer** pour charger des fichiers `.json` ou d'anciens fichiers Race Coordinator (`.txt` au format RC1) dans votre actif. La description de la rotation reprend automatiquement par défaut le nom du fichier importé.

---

## Utilisation des Ensembles de Rotations Personnalisées en Course {: #using-in-races }

Une fois votre actif d'ensemble de rotations personnalisées enregistré :

1. Ouvrez l'[Éditeur de Course](race-editor.md).
2. Dans la section **Configuration de Course** du panneau de gauche, réglez le **Format de Rotation des Manches** sur **Ensemble de rotations personnalisées**.
3. Sélectionnez votre actif d'ensemble de rotations personnalisées dans le menu déroulant **Ensemble de rotations personnalisées**.
4. Ajustez les paramètres de course selon vos besoins :
   - **Tours de Manches Complets :** Répète la séquence complète de rotation personnalisée $N$ fois (désactivé si des montées sont présentes).
   - **Inverser les Manches :** Inverse l'ordre des manches pour courir la séquence à l'envers (désactivé si des montées sont présentes).
5. **Intégration Step Up :** Si votre rotation personnalisée comporte des frontières et des pilotes de montée, Race Coordinator AI gère automatiquement la promotion des pilotes tout au long de la compétition. Dans l'**Aperçu des Manches en Direct**, les paliers initiaux affichent les pilotes assignés tandis que les paliers supérieurs présentent des jetons d'attente qui se complèteront le jour de la course.
6. Utilisez le curseur d'**Aperçu du Nombre de Pilotes** et examinez l'**Aperçu des Manches en Direct** dans le panneau de droite pour vérifier les affectations avant le jour de course.
