# Formats de Course

!!! note "Traduction en attente"
    Cette page n'a pas encore été traduite en français. Le contenu sera disponible prochainement.

## Systèmes de pointage

Race Coordinator AI propose des règles de score flexibles pour les courses sprint, les manches au temps et les courses au segment :

- **Méthodes de classement de manche** : Classement par **Plus de tours**, **Meilleur tour** ou **Temps total le plus rapide** avec bris d'égalité configurables.
- **Méthodes de fin** : Fin de manche par **Nombre de tours** (distance fixe) ou **Temps de compte à rebours** (durée fixe).
- **Modes d'autorisation d'arrivée et segments automatiques** : Déterminent comment les voitures terminent leur manche. Prise en charge de la coupure immédiate (`None`), achèvement de la distance cible (`Allow`), tour unique d'arrivée (`SingleLap`) et le puissant **calcul automatique des segments** (`NoneAutoSegments` et `SingleLapAutoSegments`), qui attribue des fractions de tour à partir de la télémétrie sans inspection manuelle du circuit. Consultez [Éditeur de course : Modes d'autorisation d'arrivée et calcul automatique des segments](race-editor.fr.md#allow-finish-options).
- **Classement général de course** : Consolidation des résultats des pilotes sur l'ensemble des manches disputées.

---

## Crash and Learn (CNL) {: #crash-and-learn }

**Crash and Learn (CNL)** est un modificateur de format d'épreuve qui pénalise les sorties de piste (crashs) et encourage un pilotage rigoureux. Il peut être appliqué à n'importe quel format standard (Round Robin, Step Up, au temps ou au nombre de tours).

Lorsqu'il est activé :
- **Limites de Crashs & Disqualification** : Les pilotes disposent d'un nombre maximum de crashs autorisés avant d'être disqualifiés (DQ) de la manche. Les pilotes disqualifiés subissent une coupure d'alimentation, affichent le drapeau noir et sont classés derrière les pilotes non disqualifiés.
- **Détection Automatique** : Le système détecte automatiquement les crashs à partir d'un seuil de temps au tour ou via les boutons d'appel par voie.
- **Pénalités Configurables** : Pénalités en tours, pénalités de temps ou pourcentage de score conservé lors d'une disqualification.
- **Options de Réinitialisation** : Possibilité de réinitialiser les compteurs de crashs et les disqualifications au début de chaque manche ou de les conserver sur l'ensemble de la course.

Pour la configuration complète, voir [Éditeur de Course : Crash and Learn](race-editor.fr.md#crash-and-learn). Pour les détails en course, voir [Déroulement de Course : Opérations Crash and Learn](raceday-operation.fr.md#crash-and-learn-operations).
