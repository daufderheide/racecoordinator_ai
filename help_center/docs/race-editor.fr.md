# Éditeur de Course

L'**Éditeur de course** vous permet de créer, personnaliser et gérer les configurations de course. Vous pouvez y configurer les règles de pointage, les rotations de manches, les simulations de carburant et les options de course.

---

## Vue d'Ensemble & Sauvegarde Automatique

L'Éditeur de Course propose une interface unifiée pour sélectionner, afficher, configurer et tester vos formats de course :

- **Sélecteur de Course** : Situé dans l'en-tête supérieur à côté du titre de la page, ce menu déroulant liste toutes les courses configurées et vous permet de passer rapidement de l'une à l'autre.
- **Mode Lecture Seule** : Par défaut, l'éditeur affiche les propriétés de la course, les règles de score et la configuration en mode lecture seule. Les champs de saisie sont verrouillés pour éviter toute modification accidentelle, tandis que les sections accordéon et aperçus de manches restent interactifs.
- **Mode Édition** : Cliquer sur l'icône **Éditer** (crayon) de la barre d'outils déverrouille tous les contrôles. Durant l'édition, le sélecteur de course est verrouillé.
- **Sauvegarde Automatique Continue** : Toutes vos modifications sont enregistrées automatiquement en arrière-plan sur le serveur sans quitter le mode édition.
- **Quitter le Mode Édition** : Cliquer sur l'icône **Terminé** (coche) valide vos modifications et revient en mode lecture seule.
- **Abandonner les Modifications** : Cliquer sur Abandonner rétablit la dernière version enregistrée et quitte le mode édition.

L'espace de travail est divisé en deux panneaux synchronisés :

- **Panneau Gauche (Configuration de la Course)** : Propriétés générales, format de course, méthodes de score, type de rotation, options de groupe et simulation de carburant analogique/numérique.
- **Panneau Droit (Aperçu des Manches en Direct)** : Génère dynamiquement la liste complète des manches selon le type de rotation actif et le nombre de pilotes.

---

---

## Configuration de la course {: #race-setup }

Le panneau gauche configure le format de base et la piste associée pour votre course :

- **Nom de la course** : Nom unique identifiant le format lors du jour de course et dans les statistiques.
- **Piste** : La piste physique associée à cette course. Détermine si la simulation analogique ou numérique est disponible.
- **Thème** : Thème visuel appliqué à l'affichage le jour de la course.
- **Format de rotation des manches** : Choisissez entre rotations standard (**Round Robin**, **Échelle**, **Tournoi**) ou séquences personnalisées.
- **Passages de manche** : Nombre de fois où chaque pilote effectue la rotation complète des manches.
- **Manches inversées** : Inverse l'ordre des manches pour que les pilotes concourent dans l'ordre inverse.
- **Aperçu du nombre de pilotes** : Prévisualise dynamiquement la liste des manches selon le nombre de pilotes configuré.

Le panneau droit affiche l'**Aperçu des manches en direct**, générant dynamiquement la liste complète des manches, rotations de pilotes et attributions de voies en temps réel.

---

## Onglets de navigation {: #navigation-tabs }

La barre d'onglets supérieure fournit des raccourcis en un clic pour accéder directement à chaque section :

- **Général** : Thèmes, annonces vocales, filtres de temps au tour et préférences d'interface.
- **Manches** : Durée de manche, conditions d'arrivée, rotation des voies et fenêtres de ravitaillement.
- **Pointage** : Méthodes de classement, bris d'égalité, manches éliminées et ajustements manuels.
- **Groupes** : Étapes de tournoi, qualifications et qualification des pilotes.
- **Méthode de départ** : Départs automatiques/manuels, départs échelonnés et règles de faux départ.
- **Options d'équipe** : Endurance par équipe, changements de pilotes et limites de relais.
- **Carburant analogique** : Consommation par tour, capacité du réservoir et débits de ravitaillement.
- **Carburant numérique** : Consommation continue selon l'accélérateur et courbes personnalisées.
- **Points de saison** : Barème de points du championnat, points par manche et points bonus.

Cliquer sur un onglet fait défiler immédiatement l'accordéon jusqu'à cette section et la développe.

---

## Paramètres généraux {: #general-settings }

L'accordéon Paramètres généraux contrôle la présentation, les filtres de temps et le comportement de direction de course :

- **Sélection du thème** : Schémas de couleurs et dispositions de tableau d'affichage personnalisés.
- **Annonces vocales** : Annonces audio pour changements de meneur, tours rapides, arrêts aux stands et arrivées.
- **Temps au tour minimum (s)** : Temps au tour minimum pour éliminer les déclenchements parasites du capteur.
- **Temps de glisse (s)** : Fenêtre de détection pour gérer les voitures en dérapage sur la ligne d'arrivée.
- **Exclure les tours avec dérive des records** : Lorsqu'activé, les tours effectués avec dérive sont exclus des records de course, de manche et de pilote.
- **Utiliser pour le classement des pilotes** : activé par défaut. Désactivez-le pour les courses qui ne doivent pas changer le classement des pilotes, comme les qualifications ou les courses pour le plaisir. Cocher **Practice** le désactive : les courses d'entraînement ne comptent donc que si vous le réactivez. Le changer plus tard change aussi les courses déjà disputées avec cette course.
- **Règles de drapeau jaune** : Pauses automatiques ou manuelles sous drapeau jaune avec coupure d'alimentation.
- **Options d'interface personnalisée** : Classements spécialisés et widgets de télémétrie.

### Mécanique de Dérive et Chronométrage du Drift {: #drifting-and-drift-timing }

En slot racing, les voitures sont propulsées par la tension électrique fournie par des rails conducteurs insérés dans la piste. Lorsque l'alimentation de la piste est coupée (lors d'une interruption sous drapeau jaune, à la fin d'une manche ou à la conclusion de la course), les voitures ne s'immobilisent pas instantanément à vitesse zéro. En raison de l'inertie mécanique, de la masse, des aimants du moteur et de la friction, les voitures continuent de rouler vers l'avant sur leur élan résiduel après la coupure de courant.

Dans Race Coordinator AI et dans le jargon du slot racing, ce roulement en roue libre sans alimentation électrique est appelé **« dérive »** ou **« drift »**.

!!! note "Définition de la Dérive en Slot Racing"
    En slot racing, le terme « drift » ou « dérive » ne désigne **pas** un dérapage latéral, une glissade en virage ou des cascades. Il désigne exclusivement le roulement en roue libre vers l'avant d'une voiture sur son élan résiduel après coupure du courant de piste.

Lorsqu'une voiture s'approche de la ligne de départ/arrivée ou du portique de détection juste au moment où le courant est coupé, son élan peut la faire franchir le capteur avant l'arrêt complet. Race Coordinator AI intègre un chronométrage matériel de haute précision et des règles de course dédiées pour gérer ces situations de façon rigoureusement équitable.

#### La Distinction Fondamentale : « Tour de Dérive » vs « Tour avec Dérive »

Une distinction essentielle existe dans Race Coordinator AI entre un **Tour de Dérive** (`isDrift = true`) et un **Tour avec Dérive** (`driftInvolved = true`) :

##### 1. Un « Tour de Dérive » (`isDrift = true`)
Un **Tour de Dérive** est un tour physiquement enregistré et comptabilisé lorsqu'une voiture franchit la ligne d'arrivée ou le capteur de détection **ALORS QUE l'alimentation de la piste est COUPÉE** (précisément pendant les états `Paused` / drapeau jaune, `HeatOver` ou `RaceOver`), dans la limite de la fenêtre de **Temps de dérive** configurée.

- **Événement physique** : La voiture franchit la ligne en roue libre sans courant sur la piste.
- **Indicateur visuel** : La colonne de voie sur l'écran principal de course et la boîte de dialogue d'inspection des tours affichent un badge distinctif **`DRIFT`** à côté du temps au tour.
- **Annonce vocale** : Déclenche le **Son de tour de drift** (`driftLapAudio`) configuré pour le pilote sous forme d'annonce vocale de priorité urgente (`urgent`) (ex. *"Drift lap for {driver.nickname}"*).
- **Attribution du tour** : Le tour est crédité au total de tours du pilote pour la manche et le classement général. Le temps au tour enregistré combine le temps partiel accumulé avant la coupure avec la fraction de seconde passée en roue libre jusqu'au capteur.
- **Statistiques** : Incrémente le compteur de tours de dérive des statistiques de course (`driftLapCount`). Les segments partiels automatiques sont réinitialisés.

##### 2. Un « Tour avec Dérive » (`driftInvolved = true`, mais `isDrift = false`)
Un **Tour avec Dérive** est un tour franchi et enregistré dans des **conditions normales de DRAPEAU VERT sous alimentation électrique**, mais dont la durée totale comprend une interruption ou un temps reporté résultant d'une pause ou d'un changement de manche.

- **Événement physique** : La voiture franchit la ligne d'arrivée avec le courant **ACTIVÉ** en pleine course sous drapeau vert. Cependant, au cours de ce même tour, l'alimentation a été interrompue puis rétablie.
- **Scénarios classiques** :
    - **Pause et reprise sous drapeau jaune en cours de tour** : Un pilote a parcouru 3,2 secondes d'un tour de 5,0 secondes lorsqu'un drapeau jaune est déployé. Le courant se coupe et la voiture s'immobilise en roue libre sur la ligne droite opposée (elle ne franchit pas le capteur, ce n'est donc pas un tour de dérive). Le chronomètre matériel s'arrête et ces 3,2 secondes sont stockées dans le temps en attente du pilote, avec un marquage interne de temps de dérive (`markDriftTime()`). À la reprise sous drapeau vert, les chronomètres redémarrent à zéro. La voiture parcourt les 1,8 seconde restantes sous tension et franchit la ligne d'arrivée. Le temps au tour final est de 5,0 secondes ($3{,}2\,\text{s} + 1{,}8\,\text{s}$). Comme la ligne a été franchie sous drapeau vert, ce n'est **pas un Tour de Dérive** (aucun badge `DRIFT` n'apparaît, le son habituel retentit), mais c'est un **Tour avec Dérive** car sa durée a été scindée par une neutralisation.
    - **Départ à la position actuelle (`Start at Current`)** : Dans les formats continus où les voitures s'arrêtent là où elles se trouvent à la fin d'une manche et repartent de cet emplacement exact lors de leur manche suivante (`start_at_current = true`), le temps partiel non achevé de la manche précédente est reporté. Lorsque le pilote effectue son premier tour sous drapeau vert dans la nouvelle manche, ce tour incorpore le temps de la manche précédente : il s'agit d'un **Tour avec Dérive**.

---

#### Les Deux Options de Configuration de Course

Dans l'accordéon **Paramètres généraux**, Race Coordinator AI propose deux paramètres dédiés au contrôle de la dérive et à l'éligibilité aux records :

```
+---------------------------------------------------------------------------------+
| Temps au tour minimum (s) : [ 2.0 ]   Temps de dérive (s) : [ 0.5 ]             |
|                                                                                 |
| [ ] Mode entraînement   [X] Exclure les tours avec dérive des records           |
+---------------------------------------------------------------------------------+
```

##### Option 1 : Temps de dérive (`drift_time`)
- **Type de paramètre** : Valeur décimale en secondes (ex. `0.0`, `0.5`, `1.0`, `2.0`).
- **Valeur par défaut** : `0.5` seconde.
- **Description** : Définit la fenêtre temporelle maximale suivant immédiatement une coupure d'alimentation (drapeau jaune, fin de manche, fin de course) pendant laquelle le passage sur le capteur est accepté comme un tour valide en roue libre.

!!! warning "Pistes sans Relais de Contrôle d'Alimentation"
    Si votre piste n'est pas équipée de relais pour couper l'alimentation, la piste reste sous tension lors des pauses, des fins de manche et de l'arrivée. Sur ces pistes, **le Temps de dérive doit être réglé sur `0` (aucun tour de dérive)**. Sinon, les pilotes continuant à accélérer pendant une pause se verraient indûment attribuer des tours de dérive sous tension.

À la coupure du courant, le système enregistre l'horodatage précis à la milliseconde près. Lorsqu'un passage est détecté piste arrêtée :

$$\Delta t = \text{Heure de Détection} - \text{Heure d'Arrêt}$$

$$\begin{aligned}
\text{Si } \Delta t \le \text{Temps de dérive} &\implies \textbf{Accepté comme Tour de Dérive } (\text{isDrift} = \text{true}) \\
\text{Si } \Delta t > \text{Temps de dérive} &\implies \textbf{Rejeté et ignoré}
\end{aligned}$$

- **Pourquoi une limite est indispensable** :
    - **Équité sportive** : Une voiture qui se trouvait à quelques centimètres de la ligne au moment de la coupure mérite que son tour soit validé si son élan la propulse au-delà du capteur un court instant plus tard.
    - **Prévention des faux tours causés par les ramasseurs** : Sans limite de temps, un commissaire de piste replaçant une voiture sortie pourrait la faire glisser involontairement sur le capteur plusieurs secondes ou minutes plus tard, lui accordant indûment un tour gratuit.
- **Conseils de réglage** :
    - **Pistes sans relais d'alimentation** : Si votre piste ne comporte pas de relais de coupure, **le Temps de dérive doit être réglé sur `0` (0.0s)** (aucun tour de dérive). L'alimentation ne chutant jamais, les pilotes peuvent continuer à rouler ; une fenêtre de dérive non nulle compterait à tort ces tours motorisés comme de la dérive.
    - **Voitures avec aimant (HO, 1/32 aimantée)** : Le freinage magnétique puissant contre les rails métalliques immobilise très vite les voitures. Recommandé : `0.3` à `0.8` seconde.
    - **Voitures sans aimant / Catégories lourdes (1/24, pistes bois)** : L'inertie élevée et l'absence de freinage magnétique permettent de longs roulements en roue libre. Recommandé : `1.0` à `2.5` secondes.
    - **Désactivé (`0.0s`)** : Désactive totalement l'acceptation des tours de dérive. Tout passage détecté hors tension est immédiatement ignoré.

##### Option 2 : Exclure les tours avec dérive des records (`adjust_drift_laps`)
- **Type de paramètre** : Case à cocher (`true` / `false`).
- **Valeur par défaut** : Désactivé (`false`).
- **Description** : Détermine si les tours ayant impliqué une quelconque forme de dérive sont autorisés à figurer parmi les records personnels, de manche, de course ou de piste.

Lorsqu'un tour est complété, le système évalue :

$$\text{driftInvolved} = \text{isDrift} \lor \text{hasDriftTime}$$

$$\text{countTowardsRecords} = \neg(\text{adjust\_drift\_laps} \land \text{driftInvolved})$$

- **Lorsque l'option est activée (`true`)** :
    - Tout tour ayant impliqué une dérive – qu'il s'agisse d'un **Tour de Dérive** (`isDrift = true`) OU d'un **Tour avec Dérive** (interruption par pause ou report inter-manches) – est disqualifié pour les records (`countTowardsRecords = false`).
    - Le tour est exclu des éléments suivants :
        1. **Meilleur tour personnel du pilote (`bestLapTime`)** : Le meilleur temps personnel n'est pas mis à jour.
        2. **Meilleur tour de la manche** : Ne sera pas retenu comme tour le plus rapide de la manche.
        3. **Meilleur tour de la course** : Ne sera pas retenu comme tour le plus rapide de la course.
        4. **Records de piste et de voie** : N'intégrera pas les tableaux de records historiques.
        5. **Annonces audio de record** : Les annonces vocales festives de meilleur tour sont masquées.
    - **Principe fondamental** : Le tour **compte à 100 % pour le total de tours du pilote, sa position dans la manche et le classement général**. Seule l'attribution de records lui est refusée.
- **Lorsque l'option est désactivée (`false`)** :
    - Tout tour respectant le filtre de temps au tour minimum peut prétendre aux records, même s'il a été entrecoupé d'une pause ou complété en roue libre sans alimentation.
- **Pourquoi les championnats activent cette option** :
    - Les tours scindés par une pause altèrent la dynamique des pneumatiques et le refroidissement des moteurs ; repartir de l'arrêt complet ne reflète pas le rythme d'un tour lancé à pleine vitesse.
    - Franchir la ligne en roue libre ne correspond pas non plus à une vitesse normale de compétition.
    - Cette option garantit la pureté et la légitimité des records tout en restant parfaitement équitable au classement.

---

#### Tableau Comparatif de Synthèse

| Critère / Comportement | Tour Régulier sous Drapeau Vert | Tour de Dérive (`isDrift = true`) | Tour avec Dérive (`hasDriftTime = true`, `isDrift = false`) |
| :--- | :--- | :--- | :--- |
| **Alimentation au Capteur d'Arrivée** | **ACTIVÉE** (Drapeau Vert) | **COUPÉE** (Drapeau Jaune, Fin Manche/Course) | **ACTIVÉE** (Drapeau Vert) |
| **Condition de Déclenchement** | À pleine vitesse sous alimentation | En roue libre dans la fenêtre `drift_time` | Sous alimentation après pause ou report |
| **Indicateur de Données `isDrift`** | `false` | `true` | `false` |
| **État Interne `driftInvolved`** | `false` | `true` | `true` |
| **Badge à l'Écran de Course** | Aucun | Badge **`DRIFT`** dans la colonne de voie | Aucun |
| **Notification Audio** | Son régulier de tour / record | **Son de tour de drift** (`urgent`) | Son régulier (pas de son de dérive) |
| **Comptabilisé au Total de Tours & Classement** | **Oui** (crédit total) | **Oui** (crédit total) | **Oui** (crédit total) |
| **Éligible aux Records (`adjust_drift_laps` = DÉSACTIVÉ)** | **Oui** | **Oui** (si plus rapide) | **Oui** (si plus rapide) |
| **Éligible aux Records (`adjust_drift_laps` = ACTIVÉ)** | **Oui** | **Exclu / Disqualifié** | **Exclu / Disqualifié** |

---

## Options de manche {: #heat-options }

L'accordéon Options de manche configure le rythme automatisé, les cycles et la séquence des manches :

- **Délai d'avancement automatique (s)** : Secondes d'attente après la fin d'une manche avant de passer automatiquement à la suivante.
- **Délai d'échauffement avant avancement (s)** : Intervalle d'attente avant l'avancement automatique.
- **Délai de départ automatique (s)** : Compte à rebours avant de démarrer automatiquement la manche suivante.
- **Délai d'échauffement avant départ (s)** : Durée d'échauffement avant le début du compte à rebours automatique.
- **Passages de manche** : Nombre de fois où chaque pilote effectue la rotation complète des manches.
- **Manches inversées** : Inverse l'ordre prévu des manches pour concourir dans l'ordre inverse.
- **Sélection de voie du pilote** : Contrôle si l'écran Modifier les séries (Modify Heats) s'ouvre automatiquement en mode Choix de voie pour permettre aux pilotes de choisir leurs voies :
    - **Activé** : Ouvre automatiquement l'écran de modification en mode Choix de voie dès qu'une sélection de voie est requise (au début de la course pour les courses standards, avant la première manche de chaque groupe pour les courses par groupes et au début de chaque étape pour les courses par étapes). Les pilotes sélectionnent leur voie de départ (ou position d'attente) selon leur ordre de qualification, et toutes les séries de cette manche sont générées à partir de leurs choix.
    - **Désactivé** (Par défaut) : Les séries se déroulent selon la rotation normale sans ouvrir l'écran de Choix de voie.
    - **Interaction avec le compte à rebours de démarrage automatique** : Lorsqu'activé, le décompte de démarrage automatique continue normalement pendant que l'écran est ouvert. S'il expire pendant que l'écran est ouvert, le départ automatique n'est pas déclenché ; après la fermeture de l'écran, le lancement se fait manuellement.
---

## Règles de pointage {: #scoring-rules }

#### Ajustements de Tours et de Temps (Impact sur les Classements et Métriques)

- **Méthode de classement de manche** : Classement des pilotes dans chaque manche par **Plus de tours**, **Meilleur tour** ou **Temps total le plus rapide**, avec bris d'égalité configurables.
- **Méthode de fin** : Détermine comment la fin d'une manche est établie (par **Nombre de tours** ou **Temps** écoulé en secondes).
- **Autoriser l'arrivée** : Détermine comment les voitures finissent leurs tours lorsque le leader termine ou le temps expire (ex. fin immédiate, autoriser tous à finir, tour unique ou crédit de segments automatiques).
- **Méthode de classement général** : Classement général sur l'ensemble des manches par **Nombre de tours**, **Meilleur tour**, **Temps total**, **Moyenne au tour** ou **Points**, avec bris d'égalité personnalisables (y compris **Nombre de tours**) et manches éliminées.
- **Progression (Step-Up)** : Configure une course progressive en échelle. Valeur par défaut : `0` (désactivé). Avec une valeur $S > 0$, les manches sont découpées en échelons progressifs où les pilotes des échelons supérieurs attendent les qualifiés promus des échelons inférieurs.

### Courses en Échelle (Step-Up)

Lorsque l'option **Progression (Step-Up)** est configurée avec un entier positif ($S > 0$), Race Coordinator AI réorganise les manches et les classements en échelle progressive :

- **Échelons de l'échelle** : Les pilotes sont placés dans des échelons progressifs selon leur tête de série. Les pilotes les moins bien classés courent dans l'Échelon 1 (l'échelon inférieur).
- **Répartition des pilotes** :
  - L'échelon inférieur contient entre 2 et le nombre de voies de la piste ($2 \le N_{bottom} \le L$) pilotes.
  - Chaque échelon supérieur subséquent contient $L - S$ pilotes désignés et $S$ places de progression réservées aux pilotes qualifiés de l'échelon précédent.
  - L'échelon supérieur représente la Finale, où les meilleurs pilotes attendent les qualifiés promus.
- **Rotations complètes par échelon** : Chaque échelon exécute l'intégralité de la rotation configurée pour la course (ex. Round Robin ou rotation personnalisée).
- **Promotion et réinitialisation des scores** : Lorsqu'un échelon se termine (marqué par la manche frontière d'échelon), les $S$ meilleurs pilotes sont promus à l'échelon suivant. Leurs statistiques cumulées sont réinitialisées : seules les manches de l'échelon le plus élevé atteint comptent pour le classement général.
- **Classement général hiérarchisé** : Les pilotes des échelons inférieurs ne peuvent pas devancer les pilotes des échelons supérieurs au classement général, quels que soient leurs tours ou temps bruts. Le vainqueur de l'échelon final remporte la course.
- **Courses par groupes** : Dans les courses par groupes avec progression, chaque groupe suit sa propre échelle de manière indépendante.
- **Support dans Modifier les manches** : Dans l'écran Modifier les manches, les pilotes promus et les attributions de groupe peuvent être isolés à l'aide d'**onglets de filtre de groupe et d'étape**, les frontières d'échelon peuvent être examinées et modifiées, et les manches peuvent être réassignées entre groupes à l'aide de listes déroulantes de sélection personnalisée.

---

## Attribution des points {: #points-scoring }

L'accordéon Attribution des points configure le classement général basé sur les points. Lorsque la méthode de classement général est définie sur **Points**, les pilotes gagnent des points dans chaque manche selon leur position d'arrivée et les critères de bonus, et le classement général est ordonné par le total des points.

> [!NOTE]
> Cet accordéon est uniquement activé lorsque la **Méthode de classement général** est définie sur **Points**. Lorsqu'une autre méthode est sélectionnée, l'accordéon est désactivé avec la mention « Pas une course aux points ».

- **Points de position en manche** : Définissez les points attribués pour les positions d'arrivée (ou par voie) dans chaque manche individuelle (par ex. 3 points pour le 1er, 2 pour le 2e, 1 pour le 3e, 0 pour le 4e).
- **Bonus généraux** :
    - *Meilleur tour* : Points bonus attribués au pilote ayant réalisé le meilleur tour individuel de l'ensemble de la course.
    - *Meilleur tour par voie* : Points bonus attribués au pilote le plus rapide sur chaque voie individuelle.
    - *Tour mené* : Points bonus pour avoir mené au moins un tour au cours de la course.
    - *Plus grand nombre de tours menés* : Points bonus attribués au pilote ayant mené le plus grand nombre de tours au total.
    - *Limite d'un seul bonus* : Limite chaque pilote à un maximum d'un bonus général (la valeur la plus élevée).
- **Bonus de manche** :
    - *% de report* : Pourcentage des tours de manche ajouté au score de points de la manche.
    - *Meilleur tour* : Points bonus pour le meilleur tour d'une manche.
    - *Tour mené* : Points bonus pour avoir mené un tour dans une manche.
    - *Plus grand nombre de tours menés* : Points bonus pour avoir mené le plus grand nombre de tours dans une manche.
    - *Limite d'un seul bonus* : Limite chaque pilote à un maximum d'un bonus par manche.
- **Bris d'égalité** : En cas d'égalité de points totaux, le départage s'effectue via des critères configurables tels que le **Nombre de tours**, le **Temps du meilleur tour**, le **Temps de tour médian**, le **Temps moyen au tour** et le **Temps total**.

---

## Groupes et étapes {: #groups-and-stages }

L'accordéon Groupes et étapes sépare les pilotes en groupes distincts qui ne s'affrontent pas directement sur la piste :

- **Séparation des groupes** : Les pilotes sont organisés en groupes isolés et disputent leurs manches de manière autonome selon la rotation configurée.
- **Groupes maximaux** : Définit le nombre maximal de groupes autorisés pour la course.
- **Équilibrer les groupes** : Répartit automatiquement le nombre de pilotes de façon équitable entre tous les groupes.
- **Autoriser les voies vides** : Permet aux manches de se dérouler avec des voies libres lorsque les groupes ne correspondent pas exactement au nombre de voies.
- **Forcer un multiple du maximum** : Assure que le total des manches se déroule en multiples de la capacité maximale du groupe.
- **Alterner les manches de groupe** : Alterne les manches entre différents groupes au lieu de terminer entièrement un groupe avant d'entamer le suivant.
- **Qualifiés minimum** : Place automatiquement les meilleurs pilotes de chaque groupe au sommet du classement général.
- **Noms des groupes** : Attribue des noms personnalisés à chaque groupe (ex. Pro, Semi-Pro, Groupe A/B/C).
---

## Méthodes de départ {: #start-methods }

Activez **Neutralisation en piste** pour lancer une neutralisation avec le bouton principal, un bouton de voie, le widget Track Call ou la barre d’espace. Le chronomètre et le comptage des tours continuent. Utilisez le bouton principal, le widget ou la barre d’espace pour revenir au vert. Choisissez **Pause** dans le menu de direction de course pour couper l’alimentation. La piste reste alimentée pendant la neutralisation, les pilotes ralentissent d’eux-mêmes.

À la fin de la neutralisation, RC AI fait d'abord un compte à rebours jusqu'au vert. Le bandeau affiche les secondes restantes, les drapeaux jaunes restent et la manche continue. Réglez la durée dans **Compte à rebours avant le vert (s)** ; avec `0`, on repasse directement au vert. Un appel de piste pendant le compte à rebours maintient la neutralisation.

L'accordéon Méthodes de départ configure le début des manches, le positionnement sur la piste et les pénalités de départ :

- **Délai de départ / redémarrage (s)** : Durée du compte à rebours avant de démarrer ou relancer une manche.
- **Délai aléatoire (s)** : Intervalle aléatoire ajouté au compte à rebours pour éviter les départs anticipés.
- **Départ derrière le capteur** : Exige que les voitures soient placées derrière la ligne de détection au tour zéro.
- **Départ à la position actuelle** : Permet aux voitures de repartir de leur position physique après une pause.
- **Départs lancés** : Maintient l'alimentation de piste active au départ pour accélérer dès la fin du décompte.
- **Redémarrer en cas de faux départ** : Interrompt et redémarre automatiquement le décompte lors d'un faux départ.
- **Pénalités de faux départ** : Déductions de tours ou pénalités de temps appliquées en cas d'anticipation.
---

## Options de course en équipe {: #team-racing }

L'accordéon Options de course en équipe active les formats d'endurance avec plusieurs pilotes par équipe :

- **Mode course en équipe** : Active le classement par équipes où les pilotes partagent les manches.
- **Stratégie de relais** : Rotation automatique des pilotes en round-robin au fil des manches.
- **Relais en cours de manche** : Permet aux pilotes de se relayer aux stands ou à des tours clés.
- **Limites de relais** : Temps de conduite minimum et maximum par pilote.
- **Changements obligatoires** : Nombre minimum d'arrêts et de changements de pilote par manche ou course.

---

## Éditeur de course - Simulation de carburant analogique {: #analog-fuel-simulation }

Le carburant analogique simule la consommation **au tour**. Les pistes analogiques détectant les voitures lors du franchissement de la ligne de chronométrage départ/arrivée, le carburant est calculé et déduit à chaque tour complété.

#### Options de configuration

- **Activer le carburant analogique** : Interrupteur principal du suivi analogique. Lorsqu'il est décoché, la simulation de carburant est désactivée et les voitures roulent sans contrainte.
- **Type d'utilisation du carburant** : Détermine la courbe mathématique utilisée pour calculer la consommation en fonction du rythme au tour :
    - **Linéaire** : La consommation évolue proportionnellement au temps au tour. Les tours plus rapides consomment davantage, tandis que les tours deux fois plus lents consomment la moitié du carburant de base.
    - **Quadratique** : La consommation augmente avec l'inverse du carré du temps au tour, pénalisant fortement les tours très rapides.
    - **Cubique** : La consommation grimpe en flèche pour les tours ultra-rapides, sanctionnant sévèrement la recherche effrénée de records au tour.
    - **Courbe personnalisée** : Permet de modeler interactivement la courbe point par point directement sur le graphique SVG.
- **Temps le plus rapide (s)** : Temps au tour le plus rapide attendu pour la piste et la catégorie de voiture (en secondes).
- **Temps le plus lent (s)** : Temps au tour le plus lent (en secondes) pour la consommation minimale de carburant.
- **Consommation max. de carburant par tour le plus rapide** : Unités de carburant consommées par tour lors d'un tour égal ou plus rapide que le **Temps le plus rapide**.
- **Consommation min. de carburant par tour le plus lent** : Unités de carburant consommées par tour lors d'un tour égal ou plus lent que le **Temps le plus lent**.
    - Pour les temps au tour compris entre le temps le plus rapide et le plus lent, la consommation évolue de manière fluide selon le **Type d'utilisation** sélectionné (Linéaire, Quadratique, Cubique ou Courbe personnalisée).
- **Capacité** : Volume total du réservoir de carburant en unités arbitraires (par exemple, 100).
- **Niveau initial (%)** : Pourcentage de capacité de carburant disponible au début d'une manche (par exemple, 100 % pour un plein complet, ou moins pour les manches sprint/handicap).
- **Taux de ravitaillement (%/s)** : Vitesse de remplissage lors d'un arrêt aux stands, exprimée en pourcentage de la capacité totale du réservoir rechargé par seconde.
- **Délai d'arrêt aux stands (s)** : Temps d'attente stationnaire obligatoire en secondes avant le début du ravitaillement une fois la voiture dans la voie des stands.
- **Réinitialiser le carburant au début de la manche** :
    - **Coché** : Le niveau de carburant de chaque pilote est réinitialisé au **Niveau initial** configuré au départ de chaque manche.
    - **Décoché** : Le carburant restant est conservé d'une manche à l'autre tout au long des rotations, imposant une gestion stratégique globale.
- **Action en cas de panne sèche** : Pénalité infligée lorsqu'un pilote tombe à 0 unité de carburant :
    - **Ne pas compter les tours** : La voiture continue de rouler sous tension, mais aucun tour complété réservoir vide n'est comptabilisé jusqu'au ravitaillement aux stands.
    - **Terminer la manche** : La manche s'arrête immédiatement pour cette voiture, l'alimentation de la voie est coupée et le pilote est classé.
    - **Bégaiement de puissance (Power Stutter)** : Simule les ratés d'un moteur à sec en coupant et rétablissant rapidement le courant de la voie.
        - *Nécessite des relais de voie* : Disponible uniquement si l'interface de piste possède des relais de coupure indépendants par voie.
        - **Temps allumé (s)** : Durée de maintien du courant lors de chaque impulsion.
        - **Temps éteint (s)** : Durée de coupure du courant lors de chaque impulsion.

#### Arrêts aux stands et temps de course en analogique

Pour éviter que le temps d'arrêt aux stands ne soit assimilé à un tour anormalement lent (ce qui réduirait indûment la consommation calculée), Race Coordinator AI enregistre le **temps de ravitaillement accumulé**. Le temps passé à l'arrêt aux stands est soustrait de la durée totale du tour avant de calculer le carburant consommé :

$$\text{Temps de course} = \text{Temps au tour} - \text{Temps de ravitaillement accumulé}$$

#### Aperçus graphiques (Analogique)

- **Comparaison multi-modèles simultanée** : Les 3 modèles mathématiques prédéfinis (**Linéaire**, **Quadratique** et **Cubique**) sont tracés simultanément sur les deux graphiques. Le modèle sélectionné est mis en valeur en gras avec une lueur distinctive, tandis que les autres modèles restent visibles sous forme de courbes de référence atténuées (~40 % d'opacité).
- **Utilisation de carburant par tour** : Affiche les unités exactes consommées sur le spectre des temps au tour (du Temps le plus rapide au Temps le plus lent). En mode Courbe personnalisée, les poignées déplaçables et les boutons de réinitialisation permettent un remodelage instantané pendant que les 3 modèles de base restent visibles comme repères.
- **Temps avant arrêt au stand** : Estime le temps total de course (ou nombre de tours) avant la panne sèche à un rythme de tour régulier pour tous les modèles.
- **Légende interactive et visibilité** : Cliquez avec le bouton gauche sur n'importe quelle courbe dans la légende pour l'activer ou la masquer. Masquer une courbe réajuste automatiquement l'échelle des axes pour inspecter plus précisément les courbes restantes.
- **Cartes de survol comparatives** : Le survol de chaque graphique affiche la télémétrie comparative de toutes les courbes visibles au point pointé par le curseur, avec pastilles colorées, valeurs et indicateur `(Actif)` sur le modèle sélectionné.

---

---

## Éditeur de course - Simulation de carburant numérique {: #digital-fuel-simulation }

Le carburant numérique simule la consommation **en continu et en temps réel** à partir de la télémétrie d'accélération transmise par les poignées et décodeurs numériques.

#### Consommation continue selon l'accélérateur

Contrairement à l'analogique (qui déduit le carburant sur la ligne d'arrivée), le numérique recalcule la consommation à chaque paquet de télémétrie reçu :

$$\text{Carburant consommé} = \text{Consommation par seconde} \times \Delta t$$

Les pilotes souples qui relâchent l'accélérateur en virage consomment nettement moins que ceux qui restent plein ga

---

## Pointage de la saison {: #season-scoring }

L'accordéon Pointage de la saison définit l'attribution des points pour les championnats :

- **Tableau des points par position** : Points attribués à chaque place (ex. : 25 pour le 1er, 18 pour le 2e, etc.).
- **Points par manche** : Points supplémentaires accordés pour les résultats des manches individuelles.
- **Points bonus** :
    - *Meilleur tour* : Points additionnels accordés au pilote ayant réalisé le meilleur tour.
    - *Pole position* : Points bonus pour la première place aux qualifications.
    - *Plus de tours en tête* : Points bonus pour le pilote ayant mené le plus grand nombre de tours.
- **Cumul du championnat** : Cumul automatique des points de la saison avec prise en compte des manches décomptées.

---

## Crash and Learn {: #crash-and-learn }

La section **Crash and Learn (CNL)** configure les règles et pénalités relatives aux sorties de piste (crashs) pendant une course :

- **Activer Crash and Learn**: Active ou désactive le suivi. Lorsqu'il est désactivé, tous les paramètres subordonnés sont inactifs.
- **Temps de crash automatique (secondes)**: Seuil de temps au tour en secondes déclenchant une détection automatique de crash. Définir sur `0` pour désactiver.
- **Crashs maximum**: Nombre de crashs autorisés avant disqualification (DQ). Par exemple, réglé sur `3`, le pilote est disqualifié au 4e crash.
- **Mettre en pause lors d'un crash**: Déclenche automatiquement un drapeau jaune (pause) lors d'un crash automatique ou d'un appui sur le bouton d'appel de voie.
- **Autoriser plusieurs crashs par tour**: Permet de comptabiliser plusieurs crashs sur le même tour si le temps automatique s'écoule à nouveau.
- **Réinitialiser les crashs à chaque manche**: Réinitialise le compteur de crashs de chaque pilote à `0` au début de chaque manche.
- **Réinitialiser la disqualification à chaque manche**: Supprime la disqualification au début de la manche suivante et réinitialise les crashs à `0`.
- **Pénalité de tours par crash**: Nombre de tours déduits du score de la manche pour chaque crash.
- **Pénalité de temps par crash (secondes)**: Temps de pénalité en secondes ajouté au temps total de la manche.
- **Pourcentage du score en disqualification**: Pourcentage du score attribué au pilote disqualifié (par défaut `100%`). Les pilotes disqualifiés sont classés derrière les pilotes non disqualifiés.

---

## Contrôle technique {: #tech-inspection-flags }

La section **Contrôle technique** signale dans les résultats les pilotes qui méritent peut-être un contrôle technique, pour les clubs qui vérifient les voitures dans des classes restreintes. Un pilote signalé reçoit un **drapeau technique** dans la dernière colonne des résultats : un drapeau noir avec un disque orange, comme celui qui appelle une voiture aux stands en sport automobile ; survolez-le pour voir quelle règle s'est déclenchée et de combien. C'est désactivé par défaut, car sur une piste à la maison un pilote a souvent un tour d'avance.

- **Signaler les pilotes pour un contrôle technique dans les résultats** : active les signalements. Désactivé, les règles ci-dessous sont inactives.
- **Afficher aussi les signalements après chaque manche** : désactivé par défaut : les signalements n'apparaissent qu'à la fin de la course, pour qu'un pilote ne voie pas venir un signalement et ne lève pas le pied dans la dernière manche. Activez-le pour les afficher aussi après chaque manche, selon le classement du moment.
- **Le leader loin devant le 2e** : signale le leader quand son écart avec le 2e atteint au moins cette part de la course (par défaut `4` %). Dans une course de 60 tours, 3 tours font 5 %, donc les courses de 40 et 60 tours utilisent le même réglage. Dans le même tour, l'écart en temps est divisé par le tour moyen du 2e. Les écarts plus loin dans le peloton relèvent de la règle du grand écart.
- **Meilleur tour bien plus rapide que les autres** : signale le pilote du meilleur tour quand il bat le deuxième meilleur tour d'au moins la marge. Choisissez un **Niveau** : **Souple** (2,0 % plus rapide), **Moyen** (1,5 %, par défaut) ou **Strict** (0,75 %). Un pourcentage plus bas est plus strict. Un pourcentage fonctionne de la même façon sur les pistes courtes et longues. **% personnalisé** et **Secondes personnalisées** permettent de saisir votre propre marge. Choisissez un **Niveau** : **Souple** (2,0 % plus rapide), **Moyen** (1,5 %, par défaut) ou **Strict** (0,75 %). Un pourcentage plus bas est plus strict. Un pourcentage fonctionne de la même façon sur les pistes courtes et longues. **% personnalisé** et **Secondes personnalisées** permettent de saisir votre propre marge. Un meilleur tour sous 60 % du tour médian du pilote est ignoré : une détection manquée ou double a raccourci ce tour.
- **Groupe de tête détaché du peloton** : signale les premiers pilotes comme un groupe (de 2 jusqu'au **Plus grand groupe**, par défaut `3`) quand le dernier d'entre eux a au moins cette part de la course d'avance sur le pilote suivant (par défaut `4` %).
- **Grand écart dans les premières places** : signale un pilote dans les premières places (jusqu'au **Plus grand groupe**) qui a au moins cette part de la course d'avance sur le pilote suivant (par défaut `6` %), mesurée avec le tour moyen des deux pilotes. Plus loin dans le peloton, une voiture rapide devant une lente n'est pas une raison de la contrôler.
- **Pilotes nécessaires pour groupe de tête et grand écart** : les règles du groupe de tête et du grand écart ne s'appliquent qu'à partir de ce nombre de pilotes (par défaut `6`). Dans un petit plateau, les écarts viennent surtout du niveau des pilotes.
- **Bien plus rapide que dans ses courses précédentes** : signale un pilote dont le tour médian est plus rapide d'au moins ce pourcentage que son rythme habituel (par défaut `8` %). Son rythme habituel est la médiane de ses 10 dernières participations à cette course, et le contrôle commence dès qu'il en a **Courses précédentes nécessaires** (par défaut `3`). Cela distingue une nouvelle voiture ou un nouveau moteur d'un pilote simplement rapide. Si tout le plateau est plus rapide (piste nettoyée, plus d'adhérence), l'amélioration habituelle des autres est d'abord retirée. Les équipes ne sont pas vérifiées.

La page de résultats du pilote (cliquez sur son nom dans les résultats) affiche aussi le drapeau technique. Quand la règle du meilleur tour se déclenche, ce tour reçoit lui-même le drapeau technique dans la liste des tours, sur la page du pilote et dans les résultats de la manche.

L'écran de course n'affiche pas le drapeau technique par défaut. Pour l'ajouter, placez l'élément **Drapeau contrôle technique** dans une colonne de couloir avec l'éditeur d'interface, par exemple dans un coin du compteur de tours. Il apparaît alors à la fin de la course, pour qu'un commissaire puisse retirer la voiture pour un contrôle. Avec **Afficher aussi les signalements après chaque manche**, il apparaît aussi à la fin de chaque manche et reste affiché jusqu'au départ de la suivante. Pendant une manche il n'est jamais affiché, car les écarts sautent pendant que les pilotes franchissent la ligne.

Les signalements montrent seulement des chiffres qui méritent un coup d'œil ; ils ne changent pas les résultats.

---

## Exportation et importation de configuration de course {: #race-config-export-import }

La barre d'outils de l'éditeur de course permet d'exporter et d'importer des configurations :

- **Exporter la configuration**: Exporte le modèle de configuration actuel (règles de score, formats de rotation, simulations de carburant, options de départ et barèmes de points) vers un fichier `.rccfg.json`.
- **Importer une configuration**: Permet de sélectionner un fichier `.rccfg.json`. Si une course avec le même nom existe déjà, une boîte de dialogue vous permet d'**Écraser** le modèle existant ou de l'importer avec un suffixe de renommage automatique (`<nom>_1`). Notez que les packages de course terminés (`.rcpack`) importés depuis l'Éditeur de saison ou l'Historique des courses importent et réconcilient également automatiquement leur configuration de course avec les mêmes options de résolution de conflit (**Renommer automatiquement**, **Écraser** ou **Utiliser existant**).
