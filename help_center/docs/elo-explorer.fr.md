# Explorateur de Classement ELO

L'**Explorateur ELO** permet d'analyser, auditer, simuler et réinitialiser les classements ELO **en dehors d'une course en direct**. Ouvrez-le depuis **Configuration → Fichier → Explorateur ELO**, depuis **Classement ELO**, ou directement depuis **Éditeur de Saison**, **Résultats de Saison**, **Éditeur de Pilotes** et **Éditeur de Courses**.

---

## Portées et Filtres

La portée et les filtres se trouvent dans la colonne de gauche, sous **Filtres**. En dessous, la liste **Pilotes classés** affiche chaque pilote et équipe classés ; cliquez sur l'un d'eux pour ouvrir son **Détail par Pilote**. Les quatre vues sont des onglets à droite, et chacune présente ses résultats en cartes qui se déplient et se replient. Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit ; **»** la fait réapparaître.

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

## Synchronisation ELO du Club (USB et Cloud) {: #community-rankings }

Par défaut, l'Explorateur fonctionne en **mode PC unique**. Les directeurs peuvent activer **Sync Club** depuis l'icône d'en-tête pour partager les classements entre pistes ou les publier en ligne :

- **Identité du club** : Saisissez le **Nom du club** (obligatoire) et un **Lieu** facultatif.
- **Pilotes reconnus par ID** : Chaque pilote a un ID global qui voyage avec la synchro ; un pilote renommé garde donc un seul classement, et deux pilotes différents portant le même nom ne sont jamais fusionnés par erreur. Les pilotes ne sont jamais réunis par leur seul nom : un directeur répond à la question « La même personne ? », ou les lie en collant l'**ID Club Sync** du pilote dans l'[Éditeur de Pilotes](driver-editor.fr.md#club-sync-id).
- **Questions « La même personne ? »** : Quand le Nom, le Surnom ou les deux correspondent à un pilote d'un autre PC, la fenêtre de synchronisation demande s'il s'agit de la même personne. Cliquez **Même personne** ou **Personnes différentes** ; la réponse va à tous les PC du club à la prochaine synchro ou au prochain fichier USB. Le bouton de synchro indique combien attendent (« 2 à vérifier »), et la liste **Pilotes liés** permet de **Délier** une paire.
- **Données de course pour le site** : Chaque course synchronisée indique aussi comment elle s'est courue (au temps ou aux tours, manches), la piste et la longueur de ses voies, les totaux de chaque pilote (tours, meilleur tour, tour moyen et médian, régularité, tours en tête, tours et meilleur tour par voie, points, faux départs, temps de réaction) et la voiture utilisée (nom, marque, classe, échelle, moteur ; ni photo ni notes). Cochez **Partager aussi chaque temps au tour sur le site du club** pour envoyer aussi chaque tour ; c'est désactivé par défaut. Les temps au tour servent uniquement au site : les autres PC ne les téléchargent jamais.
- **Paquet USB hors-ligne (`.rcelo.json`)** : Exportez les courses en attente sur clé USB, importez un paquet d'une autre piste ou relayez un fichier USB vers le Cloud depuis un PC connecté.
- **Hub Cloud / GitHub automatique** : Activez **Cloud Hub** pour synchroniser automatiquement vos courses, récupérer celles des autres PC du club et publier votre classement en ligne (affiché par surnom, tel que calculé par ELO Explorer) :
  - **Hub officiel RC AI** : Laissez **URL du Hub Cloud** et **Clé d'accès** vides sur le premier PC pour enregistrer le club et obtenir une clé (partagez-la avec les autres PC du club ou cliquez sur **Ouvrir le site**).
  - **Hub personnalisé** : Renseignez votre propre URL de Worker Cloudflare (`cloud/elo-sync-hub/`) et votre **Clé d'accès** pour utiliser votre propre dépôt GitHub.

Voir [Site web des classements](elo-website.md) pour ce que montre le site, ce que votre club partage et comment gérer votre propre hub.
