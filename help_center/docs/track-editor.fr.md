# Éditeur de Circuits

L'**Éditeur de Circuits** est l'interface centrale de configuration permettant de modéliser votre piste de slot car physique, de personnaliser les dimensions et couleurs des voies et d'établir la communication avec votre matériel de chronométrage, relais d'alimentation, capteurs et systèmes d'éclairage.

Race Coordinator AI propose une architecture multi-interface avancée permettant d'exploiter simultanément plusieurs contrôleurs de chronométrage et de gestion (**Arduino**, **Trackmate**, **Phidget** et **DS**) sur un même circuit.

---

## Vue d'Ensemble & Sauvegarde Automatique

L'Éditeur de Circuits propose une interface unifiée pour sélectionner, afficher, configurer et tester vos circuits de slot car :

- **Sélecteur de Circuit** : Situé dans l'en-tête supérieur à côté du titre de la page, ce menu déroulant répertorie tous les circuits configurés et permet de basculer rapidement entre eux.
- **Mode Lecture Seule** : Par défaut, à l'ouverture de l'éditeur, les propriétés du circuit, la disposition des voies et les interfaces matérielles s'affichent en lecture seule. Les champs de formulaire, la gestion des voies et les actions d'interface sont verrouillés afin d'éviter toute modification accidentelle.
- **Mode Édition** : Cliquez sur l'icône **Modifier** (crayon) de la barre d'outils pour déverrouiller tous les contrôles de configuration, la réorganisation des voies et le paramétrage matériel. En mode édition, le sélecteur de circuit est verrouillé pour éviter de quitter la page avec des modifications non enregistrées.
- **Sauvegarde Automatique Continue** : À mesure que vous apportez des modifications (renommage, dimensions des voies, réorganisation ou ajustement des broches), vos changements sont automatiquement enregistrés en arrière-plan sur le serveur sans quitter le mode édition.
- **Terminer l'Édition** : Cliquez sur l'icône **Terminer l'édition** (coche) pour valider vos modifications, garantir leur persistance sur le serveur et revenir au mode lecture seule.
- **Abandonner les Modifications** : Si vous tentez de quitter l'éditeur avec des modifications non enregistrées ou invalides, une boîte de dialogue vous demande confirmation. L'abandon rétablit la dernière version enregistrée et restaure le mode lecture seule.

### S'y retrouver {: #section-menu }

L'Éditeur de Circuits fonctionne comme l'[Éditeur de Course](race-editor.fr.md) : le nom du circuit, les circuits enregistrés et un menu des sections se trouvent dans la colonne de gauche, et les réglages sont des cartes à droite, en deux groupes :

- **Circuit :** Général (sections et échelle) et Voies.
- **Matériel :** Ajouter une interface, puis une carte pour chaque interface du circuit, par exemple **Arduino 1**. Vous y associez les broches et canaux aux fonctions de la piste, paramétrez les bandeaux LED RGB adressables et testez capteurs et relais en temps réel.

Chaque carte affiche un résumé d'une ligne dans son en-tête ; cliquez sur l'en-tête pour déplier ou replier la carte. Cliquez sur une section du menu pour l'ouvrir et y aller ; chaque interface a sa propre entrée dans le menu.

La liste **Circuits enregistrés** sous le nom du circuit affiche tous vos circuits. Cliquez sur un circuit pour l'ouvrir ; si vous avez des modifications non enregistrées, une confirmation vous est d'abord demandée. Au-delà de six circuits, une case de filtre apparaît, et la liste se replie sur une ligne comme le menu des sections.

Le bouton **«** en haut de la colonne de gauche la replie en un rail étroit pour donner toute la largeur aux cartes ; **»** la fait réapparaître. Chaque éditeur doté d'un menu des sections retient ce choix.

Toutes les modifications effectuées dans l'Éditeur de Circuits sont **automatiquement validées et enregistrées en direct**. Si une configuration invalide est détectée (par exemple un nom vide ou déjà utilisé, ou une broche requise non assignée), l'enregistrement est suspendu et des alertes visuelles mettent en évidence les champs à corriger.

---

## Configuration Générale du Circuit {: #track-settings }

Le nom du circuit en haut de la colonne de gauche et la carte **Général** définissent les propriétés fondamentales de votre circuit :

### Nom du Circuit (Track Name)
L'identifiant unique de votre circuit dans la base de données de Race Coordinator AI. Chaque circuit doit posséder un nom distinct.

### Nombre de Sections de Piste (Number of Track Sections)
Définit le nombre de segments qui découpent votre piste. Ce paramètre remplit deux fonctions essentielles :

1. **Attribution des Tours Partiels en Fin de Manche** :
   - La valeur par défaut **100** représente un découpage en pourcentage, permettant aux directeurs de course d'attribuer des tours partiels avec deux décimales de précision (ex. $14{,}65$ tours) selon l'endroit où s'arrête la voiture au signal de fin de manche.
   - Si vous disposez de repères physiques ou de lignes tracées le long de la piste, réglez ce nombre sur le nombre total de repères (ex. 20 repères sur une piste de 18 mètres). Les commissaires notent alors le numéro du dernier repère franchi.
2. **Chronométrage des Temps Intermédiaires / Secteurs** :
   - Lorsque des capteurs intermédiaires sont installés, cette valeur détermine la répartition logique des secteurs du tracé.

### Échelle du Circuit (Track Scale)
Sélectionnez l'échelle de votre circuit dans le menu déroulant :

- **1:1 (Échelle Réelle)**
- **Échelle 1:24** (Grandes voitures de slot car commerciales / carrosseries dures)
- **Échelle 1:32** (Standard des clubs et circuits domestiques, Carrera, Scalextric, Policar)
- **Échelle 1:43** (Circuits compacts analogiques et numériques)
- **Échelle 1:64 (HO)** (Voitures de slot car HO, AFX, Auto World, Tyco)

!!! info "Télémétrie de Vitesse à l'Échelle"
    Race Coordinator AI combine l'**Échelle du Circuit** et la **Longueur de chaque Voie** pour calculer des vitesses authentiques à l'échelle (en km/h ou mph) affichées sur les écrans de classement, les postes de pilotage et les exports XLS.

---

## Configuration des Voies (Lane Configuration) {: #lane-configuration }

La carte **Voies** permet d'ajuster la géométrie, l'ordre sur la grille de départ et l'apparence visuelle de chaque voie. Les voies sont placées côte à côte ; chacune affiche son numéro et sa longueur dans ses propres couleurs, avec les deux sélecteurs de couleur en dessous.

### Ajouter et Supprimer des Voies
- **Ajouter une Voie (`+`)** : Cliquez sur le bouton **`+`** dans l'en-tête de la carte **Voies** pour ajouter une voie. Des couleurs de contraste adaptées sont assignées automatiquement.
- **Supprimer une Voie** : Cliquez sur le bouton rouge de suppression (<span class="material-icons">delete</span>) de la voie à retirer. Les interfaces matérielles réajustent automatiquement leurs broches.

### Réorganisation par Glisser-Déposer
En mode édition, saisissez la poignée (<span class="material-icons">drag_indicator</span>) d'une voie et faites-la glisser à sa nouvelle place. L'ordre des voies est répercuté immédiatement sur les grilles de rotation, les postes de pilotage et les tableaux d'affichage.

### Longueur de Voie (Pieds / Mètres)
Indiquez la longueur physique au centre de chaque voie en **pieds (ft)**.

Sur les circuits sans pont de compensation, les voies intérieures sont plus courtes que les voies extérieures. Renseigner des longueurs précises garantit :
- L'exactitude des vitesses à l'échelle (km/h) pour chaque voie.
- La justesse des distances parcourues et du calcul de consommation de carburant.

!!! tip "Conversion Mètres en Pieds"
    Si votre circuit a été mesuré en mètres, convertissez en pieds :
    
    $$\text{Longueur (pieds)} = \text{Longueur (mètres)} \times 3{,}28084$$
    
    $$(1\text{ pied} = 0{,}3048\text{ mètre})$$

### Couleurs de Voie (Fond & Texte)
Chaque voie dispose de deux sélecteurs de couleur :

- **Couleur de Fond** : Couleur d'identification principale de la voie (ex. Rouge, Blanc, Bleu, Jaune, Orange, Vert, Violet, Noir).
- **Couleur de Texte / Premier Plan** : Couleur de contraste pour les numéros et textes affichés sur la voie.

!!! note "Synchronisation Matérielle des Couleurs"
    Modifier la couleur de fond d'une voie s'applique instantanément aux bandeaux LED FastLED Arduino configurés, accordant les feux de voie et jauges de ravitaillement aux couleurs réelles de votre piste.

---

## Architecture des Interfaces Matérielles {: #hardware-interfaces }

Race Coordinator AI permet d'associer plusieurs équipements de chronométrage en parallèle.

### Prise en Charge Multi-Interface
Vous pouvez combiner différents contrôleurs sur un même circuit :
- Utiliser une carte **Trackmate** pour le comptage optique des tours et la coupure d'alimentation générale.
- Raccorder en même temps un **Arduino** avec le sketch Race Coordinator AI pour piloter une rampe de départ FastLED RGB, des barres de ravitaillement et les feux de drapeau jaune.
- Connecter un boîtier **Phidget** pour les boutons d'interruption (chaos) ou les capteurs de secteurs.

### Ajout d'Interfaces & Navigation Rapide
En mode édition, la carte **Ajouter une interface** en haut du groupe **Matériel** propose un bouton par type d'interface : **+ Arduino**, **+ DS**, **+ Phidget** et **+ Trackmate**. Chaque interface ajoutée a sa propre carte en dessous, par exemple **Arduino 1**, avec un bouton de suppression dans son en-tête. Chaque interface a aussi sa propre entrée dans le menu des sections ; cliquez dessus pour aller directement à la carte de ce contrôleur.

### Indicateurs d'État de Connexion en Direct
Chaque carte d'interface affiche son statut en temps réel :

| Statut | Signification | Action |
| :--- | :--- | :--- |
| **Connecté** (Vert) | Communication active et flux de données bidirectionnel établi. | Prêt pour la course et les tests interactifs. |
| **Aucune Donnée** (Ambre) | Périphérique détecté sur le port mais aucun signal ni heartbeat. | Vérifier la vitesse en bauds, le câble USB ou le sketch. |
| **Déconnecté** (Gris / Rouge) | Matériel introuvable, port fermé ou absence d'alimentation. | Vérifier le port COM, le câble USB et l'alimentation. |

---

## Interfaces Matérielles Prises en Charge

Dans **Éditeur de Circuits → Interfaces**, Race Coordinator AI prend en charge quatre interfaces matérielles de piste principales (utilisables seules ou combinées sur un même circuit) :

- **Arduino** (montages DIY sur Uno/Mega ou cartes commerciales via [Viasue](https://viasue.com/))
- **Trackmate** (cartes de chronométrage série RS-232 ou USB)
- **Phidget** (modules USB/VINT Phidgets d'entrées/sorties et relais)
- **DS** (boîtiers de chronométrage `DS-030`, `DS-200`, `DS-200B`, `DS-300` et `DS-300RC`)

Les périphériques et capteurs pris en charge incluent les capteurs IR/optiques, interrupteurs reed, pistes mortes (dead strips), boutons d'arrêt généraux et par voie, relais d'alimentation général et par voie, LED analogiques et bandeaux LED RGB adressables FastLED.

### 1. Interface Arduino {: #arduino-interface }

L'interface **Arduino** est la solution la plus adaptable de Race Coordinator AI (`115200` bauds). Avec une carte Arduino Uno, Mega ou compatible, vous gérez le comptage des tours, les relais d'alimentation, les boutons de pause, les temps intermédiaires, la télémétrie de poignée et les LED RGB adressables FastLED.

- **Compatibilité des Sketches** : Le **Sketch Race Coordinator AI (`v2.1.0.x`)** active FastLED RGB, les ponts diviseurs et la télémétrie en direct ; l'ancien **Sketch 1.0 (`v1.0.0.x`)** conserve tours, relais et boutons (options RGB désactivées).

### Arduino — Configuration Principale (Main Configuration) {: #arduino-main-config }

La section **Configuration Principale** d'Arduino regroupe la carte, le port série, l'antirebond, le comportement stand et la polarité électrique :

- **Type de Carte (Board Type)** : **Arduino Uno** (14 broches numériques 2–13, 6 analogiques A0–A5 ; 2–4 voies) ou **Arduino Mega** (54 numériques 2–53, 16 analogiques A0–A15 ; 6–8 voies ou montages avancés).
- **Port COM** : Port série USB attribué à l'Arduino, accompagné de son voyant de connexion en direct.
- **Antirebond / Debounce ($\mu\text{s}$)** : Durée de filtrage en microsecondes ($1\text{ ms} = 1000\,\mu\text{s}$) : **100–500 $\mu\text{s}$** pour capteurs optiques/IR et **1000–5000 $\mu\text{s}$** pour interrupteurs mécaniques ou dead strips.
- **Comportement Stand sur Broche de Tour** : Permet aux capteurs de ligne de déclencher le ravitaillement (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Capteurs Normalement Fermés** : Activer lorsque les capteurs optiques/IR restent au niveau HAUT au repos et passent à BAS au passage ; désactiver sur dead strips ou reeds.
- **Relais Normalement Fermés** : Activer si les relais s'excitent pour couper l'alimentation et reposent en laissant la piste alimentée.
- **LEDs Analogiques Actives Basses** : Activer si les LEDs analogiques (anode commune) s'allument à l'état BAS (`0V`) au lieu de HAUT (`5V`).

### Arduino — Broches Numériques & Analogiques

- **Affectation des Broches** : Assignez chaque broche physique (`Lap Sensor`, `Master Relay`, `Lane Relay`, `Track Call Button`, `Lane Call Button`, `Sector / Split`, `Pit In / Pit Out`, `RGB LED String` ou `Unused`), avec voyants d'activité en direct et test manuel des relais par clic.

### Arduino — Ponts Diviseurs & LEDs FastLED RGB

- **Ponts Diviseurs** : Lecture brute en direct ($0\text{--}1023$), calibrage **Max Voltage**, **Régler Max sur Indicateur**, **Réinitialiser Max** et **Lier les Voies**.
- **Éclairage LED RGB (FastLED)** : Configurez le nombre de LEDs, la luminosité ($0\text{--}255$), le clignotement, le type (`WS2812B`, `WS2811`, `SK6812`), l'ordre des couleurs (`GRB`, `RGB`, `BGR`) et les rôles (**Feux de Départ**, **Drapeau**, **Voie**, **Jauge Stand**, **Leader**, **Flash de Tour**).

---

### 2. Interface Trackmate {: #trackmate-interface }

Gestion native des cartes Trackmate branchées via port série COM (USB ou RS-232).

### Trackmate — Configuration Principale (Main Configuration) {: #trackmate-main-config }

- **Port COM** : Port série attribué au contrôleur Trackmate avec voyant d'état en direct.
- **Filtre Antirebond (Niveaux 1–4)** : Filtrage matériel contre les doubles détections (niveau `2` ou `3` recommandé en 1:32 et 1:24).
- **Comportement Stand sur Broche de Tour** : Active le ravitaillement sur le capteur de ligne (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).
- **Capteurs Normalement Fermés** : Inverse la polarité des capteurs infrarouges par rapport aux dead strips.
- **Relais Normalement Fermés** : Inverse la logique d'activation des relais de coupure.
- **Relais par Voie (Per-Lane Relays)** : À activer si vous utilisez une carte relais 4 ou 8 canaux par voie plutôt qu'un unique relais principal.

### Trackmate — Configuration Lecture / Écriture (Read / Write)

- **8 Canaux, Relais & Arrêt** : Associez les 8 canaux capteurs aux voies ou stands, testez manuellement le relais principal et les relais par voie, et affectez le bouton d'arrêt de course.

---

### 3. Interface Phidget {: #phidget-interface }

Prise en charge des boîtiers d'E/S USB et VINT Phidgets (InterfaceKit 0/16/16, 8/8/8, relais 1014). Nécessite les pilotes **Phidget22**.

### Phidget — Configuration Principale (Main Configuration) {: #phidget-main-config }

- **Périphérique (Device)** : Sélection du module Phidget détecté par nom, numéro de série et port de hub VINT (avec voyant de connexion).
- **Comportement Stand sur Broche de Tour** : Paramètre de ravitaillement via le capteur de tour (`None`, `Pit In`, `Pit Out`, `Pit In/Out`) lorsque des entrées numériques existent.
- **Capteurs Normalement Fermés** : Inverse la logique des entrées numériques optiques/IR.
- **Relais Normalement Fermés** : Inverse la polarité des sorties numériques et relais.
- **LEDs Analogiques Actives Basses** : Commande les LEDs analogiques à anode commune à l'état BAS (`0V`).

### Phidget — Entrées, Sorties Numériques & Capteurs Analogiques

- **Canaux Numériques & Analogiques** : Affectation des entrées opto-isolées (tours, chaos, secteurs), des relais/sirènes et des capteurs de tension analogiques.

---

### 4. Interface BART (Chronomètre Bluetooth Policar) {: #bart-interface }

Liaison sans fil Bluetooth Low Energy (BLE) avec les ponts de chronométrage Policar BART.

### BART — Configuration Principale (Main Configuration) {: #bart-main-config }

- **Nom du Périphérique (Device Name)** : Sélection de votre boîtier BART BLE détecté à proximité sans port COM (avec voyant d'état).
- **Temps de Tour Minimal (Min Lap Time ms)** : Seuil matériel remonté par l'unité pour ignorer les impulsions parasites.
- **Comportement Stand sur Broche de Tour** : Définit si le passage BART déclenche le ravitaillement (`None`, `Pit In`, `Pit Out`, `Pit In/Out`).

### BART — Canaux de Capteurs

- **Jusqu'à 32 Canaux** : Associe chaque canal du pont BART aux voies et aux stands avec indicateur vert en direct.

---

### 5. Interface DS {: #ds-interface }

Intégration native des boîtiers de chronométrage DS (`DS-030`, `DS-200`, `DS-200B`, `DS-300` et `DS-300RC`) via port série COM.

### DS — Configuration Principale (Main Configuration) {: #ds-main-config }

- **Port COM** : Port série relié à la console DS avec indicateur de connexion.
- **Type de Modèle DS** : Choix entre `DS-030` (`4800` bauds), `DS-200` (`4800` bauds), `DS-200B` (`57600` bauds), `DS-300` (par défaut, `57600` bauds) et `DS-300RC` (`57600` bauds) avec reconnexion automatique.
- **Contrôle Matériel Prioritaire** : Les boîtiers DS pilotent départ, pause, réinitialisation et fin de manche depuis leurs boutons physiques et verrouillent les commandes logicielles manuelles.

### DS — État des Voies & Configuration de Course Recommandée

- **Grille à 8 Voies** : Le voyant correspondant s'allume 1 seconde en vert à chaque passage.
- **Temps Infini** : Configurez la manche **Au Temps** avec durée `0` (**Infini**) pour que le signal `END_HEAT` du boîtier DS termine la manche, puis utilisez **START**, **STOP** et **RESET** sur la console DS.

---

### 6. Interface Démo / Simulation

Permet de tester vos formats de course, rotations, thèmes visuels, annonces vocales et classements sans aucun matériel raccordé.

- **Simulation Réaliste** : Génère des chronos plausibles, des écarts de course et des arrêts aux stands virtuels selon la configuration de vos voies.
- **Prêt à l'Emploi** : Fonctionne immédiatement sur tout circuit.

---

## Utilisation de l'Éditeur & Barre d'Outils

La barre d'outils supérieure de l'Éditeur de Circuits propose les outils de gestion essentiels :

- **Retour** : Retourne à la vue précédente ou à la Configuration du Jour de Course.
- **Ajouter un Circuit (+)** : Crée un nouveau modèle de circuit et active le mode édition.
- **Dupliquer le Circuit** : Crée une copie conforme sous un nouveau nom unique, idéal pour tester des variantes sans altérer le circuit principal.
- **Modifier / Terminer l'Édition (`Cmd/Ctrl+E`)** : Bascule entre le mode lecture seule et le mode édition. En quittant le mode édition, les modifications sont validées et enregistrées.
- **Tout développer / réduire** : Déplie ou replie toutes les cartes, y compris celles des interfaces matérielles, en une seule fois.
- **Supprimer le Circuit** : Supprime le circuit sélectionné après confirmation.
- **Annuler (`Ctrl+Z`) / Rétablir (`Ctrl+Y`)** : Historique complet pour rétablir facilement tout changement.
- **Aide (`?`)** : Lance une visite interactive guidée de chaque élément à l'écran.

---

## Dépannage Matériel Fréquent

### Alimentation Inversée (Relais à l'Envers)
- **Symptôme** : La piste est alimentée sous drapeau jaune et se coupe sous drapeau vert.
- **Solution** : Cochez ou décochez la case **Relais Normalement Fermés (Normally Closed Relays)**.

### Ravitaillement Sans Fin
- **Symptôme** : Les voitures se mettent à ravitailler sans arrêt dès qu'elles sont sur la piste.
- **Solution** : Changez l'état de la case **Capteurs de Voie Normalement Fermés (Normally Closed Lane Sensors)**.

### LEDs Analogiques Inversées (Allumées au lieu d'être éteintes)
- **Symptôme** : Les feux de départ, drapeaux ou témoins de leader sont allumés au repos et s'éteignent lors des phases actives.
- **Solution** : Cochez la case **LEDs analogiques actives basses (Active Low Analog LEDs)** dans la configuration de votre interface (Arduino ou Phidget).

### Tours Doubles ou Passages Manqués
- **Solution** : Augmentez l'antirebond (Debounce) en cas de doubles comptages ; diminuez-le si des voitures très rapides ne sont pas détectées, et vérifiez l'alignement des cellules optiques.

### Bandeaux LED FastLED Éteints
- **Solution** : Vérifiez que l'Arduino utilise le **sketch officiel `v2.1.0.x`**, que le type de LED et l'ordre des couleurs sont exacts, et que la masse (GND) de l'alimentation 5V externe est reliée à la masse de l'Arduino.

### Déconnexion de l'Interface Entre les Manches (Mise en Veille USB / Économie d'Énergie)
- **Symptôme** : L'interface (Arduino, Phidget ou Trackmate) se déconnecte pendant les pauses entre les manches ou après une période d'inactivité, puis se reconnecte dès le départ avec le message *"La connexion avec l'interface a été rétablie."*
- **Solution** : Windows, Linux et macOS coupent l'alimentation des ports USB et des contrôleurs HID inactifs même lorsque le PC est allumé. Consultez la section [Mise en Veille de l'Interface USB et Déconnexions](troubleshooting.fr.md#usb-sleep-prevention) dans le guide de dépannage pour désactiver l'économie d'énergie dans le Gestionnaire de périphériques.

