# Explorateur de Classement ELO

L'**Explorateur ELO** permet d'analyser, auditer, simuler et réinitialiser les classements ELO **en dehors d'une course en direct**. Ouvrez-le depuis **Configuration → Fichier → Explorateur ELO**, depuis **Classement ELO**, ou directement depuis **Éditeur de Saison**, **Résultats de Saison**, **Éditeur de Pilotes** et **Éditeur de Courses**.

---

## Portées et Filtres

- **Général** : Classement global historique sur toutes les courses comptabilisées.
- **Par Course** : Série ELO dédiée aux manches d'un format de course précis.
- **Saison** : Classement ELO calculé uniquement sur les courses d'une saison enregistrée.
- **Réel / Démo et Filtres** : Sépare l'historique réel et démo, et filtre par Pilotes/Équipes, fenêtre d'activité ou recherche.

---

## Quatre Vues d'Analyse

1. **Classement et Graphique** : Tableau triable, export CSV et courbe **ELO dans le temps** (cliquer un pilote ouvre son analyse ; cliquer une course ouvre le journal correspondant).
2. **Détail par Pilote** : Sommets/creux de carrière, meilleur gain/pire perte, duels gagnés réels vs attendus, comparaison graphique, journal chronologique et **Bilan Face-à-Face**.
3. **Course par Course** : Audit complet de toutes les courses (Comptée, Essais, Exclue, Avant Réinit., <2 Pilotes, Doublon) avec bascule d'exclusion pour les Directeurs et détail des duels.
4. **Simulateur de Duel** : Composez n'importe quelle grille fictive pour prévisualiser les cotes et enjeux ELO.

---

## Réinitialisation Non Destructive et Règles

- **Réinitialiser ELO** *(Directeur)* : Définit une date de coupure sans jamais supprimer vos courses ni records, et reste entièrement réversible via **Restaurer**.
- **Règles ELO** : Prévisualisez ou enregistrez par défaut le facteur K, la note initiale, les courses provisoires et les règles d'équipe/groupe.

---

## Synchronisation ELO du Club (USB et Cloud)

Par défaut, l'Explorateur fonctionne en **mode PC unique**. Les directeurs peuvent activer **Sync Club** depuis l'icône d'en-tête pour partager les classements entre pistes :

- **Liaison automatique par `(Nom, Surnom)`** : Les paires exactes relient les pilotes entre PC sans manipulation, et les collisions partielles sont signalées dans la fenêtre de synchronisation.
- **Paquet USB hors-ligne (`.rcelo.json`)** : Exportez les courses en attente sur clé USB, importez un paquet d'une autre piste ou relayez un fichier USB vers le Cloud depuis un PC connecté.
- **Hub Cloud / GitHub automatique** : Renseignez l'ID du club, la piste, la clé d'accès et l'URL du Hub pour synchroniser automatiquement lorsque vous êtes en ligne.

---

## Classement de la communauté {: #community-rankings }

Affichez le classement de votre club sur le site **Race Coordinator AI Driver Rankings**, à côté des autres clubs. Ouvrez la fenêtre de synchronisation avec **Club Sync** et utilisez la carte **Classement de la communauté RC AI** en haut :

- Activez **Partager notre classement avec la communauté**, saisissez le **Nom du club** (et un lieu si vous le souhaitez), puis cliquez sur **Enregistrer**. Le club s'inscrit tout seul ; pas de compte ni de configuration.
- Le site montre les cotes **exactement comme l'ELO Explorer** : rien n'y est recalculé. Les pilotes apparaissent sous leur surnom.
- L'appli envoie le classement au démarrage et après chaque course. **Envoyer maintenant** l'envoie tout de suite, et **Ouvrir le site** ouvre la page de votre club.
- Désactivez-le pour arrêter l'envoi. Tant que le site n'est pas en ligne, la carte affiche **Bientôt**.
