# Site web des classements

Le **site web des classements** montre les classements ELO de tous les clubs qui les partagent, avec des graphiques, des records et des résultats de courses : [daufderheide.github.io/racecoordinator_elo_data](https://daufderheide.github.io/racecoordinator_elo_data/). Chaque club a sa propre page, et **All drivers** réunit les pilotes de tous les clubs dans une même liste.

## Mettre votre club sur le site {: #join }

Votre club apparaît sur le site dès qu'il partage ses classements avec **Sync Club** :

1. Ouvrez l'**Explorateur ELO** et cliquez sur l'icône de synchro dans la barre d'outils.
2. Activez **Activer la synchronisation ELO du club** et **Activer Hub Cloud**.
3. Saisissez le **Nom du club** et, si vous le souhaitez, un **Lieu**. Laissez **URL du Hub Cloud** et **Clé d'accès** vides.
4. Cliquez sur **Enregistrer Sync**. L'application enregistre votre club auprès du hub officiel et affiche la **Clé d'accès** de votre club. Cliquez sur **Ouvrir le site** pour voir la page de votre club.

Pour ajouter un autre PC du même club, saisissez-y cette **Clé d'accès** (avec **URL du Hub Cloud** vide). Ensuite, chaque PC envoie ses courses après chaque course, au démarrage et avec **Synchroniser**. Le site se met à jour quelques minutes plus tard.

Voir [Synchronisation ELO du Club](elo-explorer.md#community-rankings) pour tous les réglages, y compris le fichier USB pour un PC sans internet.

## Ce que montre le site {: #whats-on-it }

- **Clubs** : une carte par club avec son nombre de pilotes et de courses, et son meilleur tour.
- **La page d'un club** : le classement avec la note, la forme et la tendance de chaque pilote, des graphiques de l'évolution des notes, les plus fortes progressions et baisses, les journées de course, les records de piste par voie, les voitures les plus utilisées, les pilotes les plus réguliers, les tours, les tours en tête et les temps de réaction, et les derniers résultats.
- **La page d'un pilote** : sa note au fil du temps, ses courses, ses meilleurs tours et les voitures qu'il a pilotées.
- **La page d'une course** : les résultats, et un graphique des tours quand le club partage les temps au tour. Ce graphique laisse de côté le départ arrêté et les tours avec sortie de piste, il montre donc le vrai rythme.
- **All drivers** : les pilotes de tous les clubs dans une seule liste.

Les notes sont **exactement celles que montre l'Explorateur ELO** sur votre PC : le site ne les recalcule jamais.

## Ce que votre club partage {: #what-is-shared }

- **Les pilotes par surnom**, avec leur note, leurs courses, victoires, podiums et l'historique de leur note. Seules les vraies courses comptent ; les courses de démo ne sont jamais envoyées.
- **Les données de course** de chaque course : comment elle s'est courue, la piste et ses voies, les tours de chaque pilote, le meilleur tour et le tour moyen, la régularité, les tours en tête, les points, les faux départs et le temps de réaction, et la voiture utilisée (nom, marque, classe, échelle et moteur ; ni photo ni notes).
- **Les temps au tour** seulement si vous cochez **Partager aussi chaque temps au tour sur le site du club** dans Sync Club. C'est désactivé par défaut.

## Le même pilote sur plusieurs PC {: #same-driver }

Chaque PC donne son propre **ID Club Sync** à ses pilotes : la même personne saisie sur deux PC commence donc comme deux pilotes. Club Sync ne les réunit jamais par le nom. Quand les noms correspondent, Club Sync demande « La même personne ? » ; vous pouvez aussi les lier vous-même en collant l'ID de l'autre PC dans l'[Éditeur de Pilotes](driver-editor.md#club-sync-id). Une fois liés, le site les montre comme un seul pilote.

## Retirer un club du site {: #remove }

Le hub officiel est géré par l'équipe Race Coordinator AI. Pour retirer votre club du site, désactivez **Activer Hub Cloud** et faites la demande sur la [page GitHub de Race Coordinator AI](https://github.com/daufderheide/racecoordinator_ai/issues).

## Votre propre hub {: #own-hub }

Un club ou un groupe de clubs peut aussi gérer son propre hub, gratuitement, avec un dépôt **GitHub** et un **Cloudflare Worker**. Une personne le met en place une seule fois ; les PC de piste n'ont besoin que de l'adresse du hub et d'une clé.

1. **Dépôt de données** : créez un dépôt GitHub et copiez-y le contenu du dossier `cloud/elo-sync-hub/github-repo-template/`. Rendez-le **public** et réglez **Settings → Pages → Source** sur **GitHub Actions** si vous voulez votre propre site de classements.
2. **Jeton d'accès** : créez un jeton GitHub fine-grained avec **Contents: Read and write** sur ce dépôt uniquement.
3. **Worker** : dans le tableau de bord Cloudflare, créez un Worker, collez-y `cloud/elo-sync-hub/worker/index.js` et déployez-le. Ajoutez les variables `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_TOKEN` (secret) et `CLUB_KEYS_JSON` (secret : les clubs et leurs clés d'accès).
4. **PC de piste** : dans Sync Club, saisissez l'adresse du Worker comme **URL du Hub Cloud** et la clé de votre club tirée de `CLUB_KEYS_JSON` comme **Clé d'accès**.

Toutes les étapes sont dans le [README du hub sur GitHub](https://github.com/daufderheide/racecoordinator_ai/tree/develop/cloud/elo-sync-hub#readme).
