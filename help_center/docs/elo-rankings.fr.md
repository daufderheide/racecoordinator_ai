# Classement ELO des Pilotes

Race Coordinator AI suit le niveau de chaque pilote et équipe grâce à un **système de classement ELO**. Ouvrez la fenêtre **Classement ELO** depuis l'écran de course via **Fenêtres → Classement ELO** (ou via un bouton d'action personnalisé) pour consulter le classement général, voir les enjeux de la course en cours et suivre les variations en temps réel à mesure que les pilotes terminent.

Les courses de démo et les vraies courses ont chacune leur propre classement. Pendant une course de démo, vous voyez le **classement de démo**, sous un bandeau rayé **Données de démo**, pour essayer l'ELO sans toucher à votre vrai classement. **Trier par classement** dans la préparation du jour de course, Club Sync et le site des classements n'utilisent jamais que le vrai classement. Pendant une course avec **Utiliser pour le classement des pilotes** désactivé, une note en haut indique que cette course ne change aucun score : vous voyez ses changements possibles en aperçu.

---

## Cartes de synthèse

Quatre cartes en haut de la fenêtre résument l'état actuel :

- **Leader ELO** : Le pilote ou l'équipe ayant le score ELO le plus élevé (incluant la projection en direct pendant une course).
- **Progression** : Nombre de participants de la course en cours ayant terminé toutes leurs manches (ex. `2 / 6 Terminés`).
- **Meilleure progression** : Le participant qui gagne actuellement le plus de points ELO dans la course.
- **Système ELO** : Rappelle les paramètres actifs (`K=32 · Départ 1500`).

---

## Filtres et duels

- **Onglets ELO général et par course** : Lorsqu'une course est chargée, quatre onglets permettent de choisir l'historique et les pilotes affichés :
  - **Général : Tous les pilotes** : ELO global calculé sur toutes les courses classées pour tous les pilotes et équipes.
  - **Général : Course actuelle** : ELO global filtré sur les seuls participants de la course en cours.
  - **Cette course : Tous les pilotes** : ELO propre à cette course calculé uniquement à partir des éditions précédentes de celle-ci (à partir de `1500`) avec projections en direct.
  - **Cette course : Course actuelle** : ELO propre à cette course filtré sur les participants de la course en cours.
- **Développer tous les duels** : Affiche ou masque les duels directs pour tous les participants de la course. Vous pouvez aussi cliquer sur n'importe quelle ligne participante.
- **Course non classée** : Si **Utiliser pour le classement des pilotes** est désactivé (par défaut pour Practice), un bandeau d'information s'affiche. **Gain / Perte** et **Chances de gain** restent visibles en aperçu tandis que **Évolution** reste à `0.0`.

---

## Colonnes du tableau

Cliquez sur un en-tête de colonne pour trier par ordre croissant ou décroissant :

| Colonne | Valeur principale | Sous-texte / Badges |
| :--- | :--- | :--- |
| **Rang** | Position ELO globale (`#1`, `#2`, …) | **`▲N` / `▼N`** indique les places gagnées ou perdues par rapport au rang d'avant-course. |
| **Pilote** | Nom du pilote ou de l'équipe | **`ÉQUIPE`** pour les équipes ; **`PROV`** si provisoire (`< 5` courses classées) ; statut **`Engagé`**, **`En course (manches/total)`** ou **`Terminé`**. |
| **Score ELO** | Score ELO en direct (`1512.3`) | **`Avant → Direct`** (`1521.8 → 1512.3`) pendant les courses classées. |
| **Évolution** | Variation ELO en direct (`+3.3`, `-9.5`) | **`Course #N`** indique la position actuelle dans la course. |
| **Gain / Perte** | Gain maximal (1er) / perte maximale (dernier) (`+14.8 / -17.2`) | **`Att. #N`** correspond au rang final attendu d'après les probabilités ELO. |
| **Bilan** | Courses classées et victoires passées | **`Préc. : +/-X.X`** montre la variation ELO de la dernière course terminée. |

---

## Duels directs

Développer un participant affiche une carte de duel face à chaque adversaire :

- **Adversaire et rang** : Nom de l'adversaire, ELO d'avant-course et position actuelle (`#N`).
- **Chances de gain** : Probabilité de victoire issue des scores ELO d'avant-course.
- **Bat / Perd** : Points ELO gagnés en devançant cet adversaire ou perdus en terminant derrière lui.
- **Impact et statut** : Contribution en direct du duel (`En attente`, `Devant`, `Derrière`, `Ex æquo`, puis `Gagné`, `Perdu`, `Égalité` une fois les deux pilotes arrivés). La somme des impacts correspond à l'**Évolution**.

---

## Graphique d'évolution ELO

Sous le tableau, le graphique **Évolution ELO dans le temps** trace la progression de chaque pilote selon l'onglet actif :

- **Axes** : L'axe Y affiche le score **ELO** (avec ligne de référence de départ) et l'axe X indique le **nom de la course** ainsi que la **date / heure** de chaque manche classée (y compris la course en direct).
- **Légende interactive** : Mêmes commandes que sur les pages de résultats :
  - **Survol** : Met en valeur (ou prévisualise) la courbe du pilote et estompe les autres.
  - **Clic** : Affiche ou masque un pilote.
  - **Double-clic** : Isole un seul pilote (un second double-clic réaffiche tous les pilotes).
- **Infobulle** : Survolez le graphique pour consulter le détail exact de chaque course.

---

## Calcul du classement ELO

Les calculs sont effectués sur le serveur à partir de l'historique des courses (voir [Utiliser pour le classement des pilotes](race-editor.md#general-settings)) :

1. **Score de départ & facteur K** : Tout nouveau pilote ou équipe démarre à **`1500.0`**. Le poids d'une course est **`K = 32`**, réparti entre les `(N - 1)` adversaires ($k = \frac{32}{N - 1}$).
2. **Probabilité attendue** : $E_{A,B} = \frac{1}{1 + 10^{(R_B - R_A) / 400}}$.
3. **Variation** : $S_{A,B} \in \{1.0, 0.5, 0.0\}$ selon le classement ; $\Delta_A = \sum_{B \neq A} k \cdot (S_{A,B} - E_{A,B})$.
4. **Multiplicateur provisoire (`PROV`)** : Les **5** premières courses classées appliquent un coefficient **`2×`**.
5. **Groupes, équipes et mode Démo** : Chaque groupe est évalué séparément ; les équipes ont leur propre score ; les courses Démo et réelles restent séparées.
