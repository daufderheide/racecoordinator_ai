# Formats de Course

## Systèmes de pointage

Race Coordinator AI propose des règles de score flexibles pour les courses sprint, les manches au temps et les courses au segment :

- **Méthodes de classement de manche** : Classement par **Plus de tours**, **Meilleur tour** ou **Temps total le plus rapide** avec bris d'égalité configurables.
- **Méthodes de fin** : Fin de manche par **Nombre de tours** (distance fixe) ou **Temps de compte à rebours** (durée fixe).
- **Modes d'autorisation d'arrivée et segments automatiques** : Déterminent comment les voitures terminent leur manche. Prise en charge de la coupure immédiate (`None`), achèvement de la distance cible (`Allow`), tour unique d'arrivée (`SingleLap`) et le puissant **calcul automatique des segments** (`NoneAutoSegments` et `SingleLapAutoSegments`), qui attribue des fractions de tour à partir de la télémétrie sans inspection manuelle du circuit. Consultez [Éditeur de course : Modes d'autorisation d'arrivée et calcul automatique des segments](race-editor.fr.md#allow-finish-options).
- **Classement général de course** : Consolidation des résultats des pilotes sur l'ensemble des manches disputées.
