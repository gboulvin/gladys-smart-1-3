# smart #1 / #3

Suivez votre smart #1 / #3 électrique dans Gladys : batterie, autonomie, charge, portes, verrouillage et kilométrage.

## Installation

Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes. Cherchez **smart #1 / #3** et cliquez sur **Installer**. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe de votre compte smart (celui de l'application smart). Choisissez un intervalle de rafraîchissement (5 minutes par défaut ; un intervalle plus court peut empêcher la voiture de dormir et décharger sa batterie 12 V). Enregistrez, puis cliquez sur **Tester la connexion**. L'intégration ne passe que par le cloud smart : il n'y a pas de connexion locale.

## Utilisation

Ouvrez l'onglet **Découverte** : chaque véhicule du compte est proposé comme appareil, avec sa batterie, son autonomie, la charge, le branchement, le verrouillage, les portes, le kilométrage et la température intérieure. Les valeurs sont en lecture seule.

## Scènes et tableaux de bord

**Déclencheurs** : _Charge démarrée_, _Charge terminée_, _Batterie faible (sous 20 %)_, avec un filtre sur le véhicule et les variables `battery_level` et `range_km`. **Action** : _Rafraîchir un véhicule_ lit la voiture tout de suite et renvoie sa batterie, son autonomie et l'état de charge. **Widget** : _Véhicules_ montre la batterie et l'autonomie en direct, la charge, le branchement et le verrouillage, avec un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-smart-1-3/issues). Cette intégration n'est pas affiliée à smart Automobile.
