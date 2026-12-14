[简体中文](README.zh-CN.md) / [繁體中文](README.zh-TW.md) / English / [Español](README.es.md) / [日本語](README.ja.md) / [Français](README.fr.md)

<h1 align="center">Plan to Day</h1>

<p align="center">
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/releases"><img src="https://img.shields.io/github/v/release/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Release"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/blob/main/LICENSE"><img src="https://img.shields.io/github/license/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="License"></a>
  <a href="https://github.com/SiliconNomadLucas/Plan-To-Day/stargazers"><img src="https://img.shields.io/github/stars/SiliconNomadLucas/Plan-To-Day?style=flat-square" alt="Stars"></a>
</p>

<p align="center">
  <strong>Un planificateur de tâches et d’objectifs local-first pour Obsidian</strong><br />
  <em>Transformez vos objectifs à long terme en plans annuels, trimestriels, mensuels et hebdomadaires, puis les objectifs de cette semaine en tâches du jour.</em>
</p>

## Aperçu

Plan to Day réunit la planification et l’exécution au même endroit. Vous décrivez les objectifs de vie que vous souhaitez atteindre à différents âges, vous les décomposez en objectifs annuels, trimestriels et mensuels, puis en tâches d’une semaine ordinaire. Au début de la semaine, les tâches qui comptent sont regroupées dans **Ma journée**, où elles peuvent être planifiées heure par heure, relues sur une chronologie et cochées une à une.

Le plugin fonctionne entièrement dans votre coffre. Les tâches, listes, étiquettes, groupes et sauvegardes sont stockés sous forme de fichiers locaux, et les suggestions de tâches de Ma journée sont générées par des règles intégrées plutôt que par un service d’IA distant. Aucun compte, aucune clé d’API et aucune connexion réseau ne sont nécessaires.

## Fonctionnalités

### Des objectifs de vie aux tâches hebdomadaires

Les vues de planification partagent une même hiérarchie : objectif de vie → objectif annuel → objectif trimestriel → objectif mensuel → tâche hebdomadaire. Chaque niveau peut être modifié indépendamment, et les relations sont conservées lorsqu’un objectif est déplacé.

<p align="center"><img src="docs/images/readme/en/plan-life-goals-by-age.png" alt="Objectifs de vie définis pour chaque tranche d’âge" width="424"></p>

Dans la vue Plan de vie, vous définissez un objectif de vie pour chaque tranche d’âge. Ces objectifs de vie constituent le point de départ du plan annuel et peuvent être glissés directement sur une année.

<p align="center"><img src="docs/images/readme/en/plan-year-list-quarter-goals.png" alt="Vue annuelle en mode liste" width="424"></p>

La vue annuelle bascule entre une disposition en cartes et une disposition en liste. En mode liste, chaque ligne correspond à un trimestre, ce qui permet de parcourir toute l’année d’un coup d’œil.

<p align="center"><img src="docs/images/readme/en/plan-year-split-goal-into-quarters.png" alt="Découper un objectif annuel en objectifs trimestriels" width="424"></p>

Un objectif annuel peut être découpé en objectifs trimestriels sans le ressaisir. Les objectifs trimestriels héritent de l’objectif parent, et la progression remonte jusqu’à l’année.

<p align="center"><img src="docs/images/readme/en/plan-year-drag-life-goal.png" alt="Glisser un objectif de vie pour créer un objectif annuel" width="424"></p>

Glisser un objectif de vie sur une année crée un objectif annuel, ou relie l’année à un objectif existant lorsque celui-ci existe déjà.

<p align="center"><img src="docs/images/readme/en/plan-month-list-weekly-tasks.png" alt="Vue mensuelle en mode liste" width="424"></p>

La vue mensuelle fonctionne de la même manière : un mode liste affiche chaque semaine du mois et les tâches qui y sont prévues.

<p align="center"><img src="docs/images/readme/en/plan-month-split-goal-into-weeks.png" alt="Découper un objectif mensuel en tâches hebdomadaires" width="424"></p>

Un objectif mensuel peut être découpé en tâches hebdomadaires. Ces tâches deviennent les candidates que Ma journée suggère au début de la semaine.

<p align="center"><img src="docs/images/readme/en/plan-month-drag-quarter-goal.png" alt="Glisser un objectif trimestriel pour créer un objectif mensuel" width="424"></p>

Glisser un objectif trimestriel sur un mois crée ou relie l’objectif mensuel de ce mois, afin que la chaîne entre l’objectif de vie et la semaine reste connectée.

### Ma journée

Ma journée est l’espace de travail du jour. Elle affiche les tâches planifiées pour la journée en cours et permet d’en ajouter d’autres sans quitter la vue.

<p align="center"><img src="docs/images/readme/en/my-day-hourly-tasks.png" alt="Ma journée avec des tâches réparties par heure" width="424"></p>

Les tâches sont regroupées par heure : la journée se lit comme un agenda plutôt que comme une liste en désordre. Les tâches inachevées peuvent être reportées, replanifiées ou terminées sur place.

<p align="center"><img src="docs/images/readme/en/my-day-add-weekly-tasks.png" alt="Ajouter les tâches de la semaine à Ma journée" width="424"></p>

Le bouton de suggestion propose des tâches issues des objectifs de la semaine, en se fondant sur le travail inachevé et sur des règles locales. Les suggestions sont des aperçus : rien n’est créé tant que vous ne les ajoutez pas, et chaque suggestion ajoutée devient une tâche normale liée à son objectif hebdomadaire.

### Planning

La vue Planning affiche les tâches sur une chronologie pour une journée, la semaine en cours ou le mois en cours.

<p align="center"><img src="docs/images/readme/en/schedule-day-timeline.png" alt="Chronologie du jour" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-week-timeline.png" alt="Chronologie de la semaine" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-month-timeline.png" alt="Chronologie du mois" width="424"></p>

Les blocs de temps peuvent être glissés vers un autre horaire ou étirés pour modifier leur durée. Ces deux actions mettent à jour l’horaire de la tâche au lieu de créer une copie.

<p align="center"><img src="docs/images/readme/en/schedule-drag-time-blocks.png" alt="Glisser un bloc de temps pour le replanifier" width="424"></p>

<p align="center"><img src="docs/images/readme/en/schedule-resize-time-blocks.png" alt="Étirer un bloc de temps pour modifier sa durée" width="424"></p>

Lorsqu’une tâche récurrente remplit la chronologie de doublons, un paramètre permet de masquer les occurrences répétées afin que le planning reste lisible.

<p align="center"><img src="docs/images/readme/en/schedule-hide-duplicate-tasks.png" alt="Masquer les tâches récurrentes en double" width="424"></p>

### Statistiques

Des bilans sont disponibles pour un jour, une semaine, un mois et une année. Chaque vue combine le nombre de tâches terminées, les tendances et la répartition des étiquettes.

<p align="center"><img src="docs/images/readme/en/statistics-day.png" alt="Statistiques quotidiennes" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-week.png" alt="Statistiques hebdomadaires" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-month.png" alt="Statistiques mensuelles" width="424"></p>

<p align="center"><img src="docs/images/readme/en/statistics-year.png" alt="Statistiques annuelles" width="424"></p>

Les mêmes données peuvent être lues sous forme de carte de chaleur, de graphique en courbes ou de répartition par étiquette, ce qui permet de voir facilement si la semaine a été conforme au plan.

### Listes et étiquettes

Les tâches sont stockées dans des listes personnalisées. Une liste peut être renommée, dotée d’une icône et étiquetée ; les tâches créées à l’intérieur héritent automatiquement de ces étiquettes.

<p align="center"><img src="docs/images/readme/en/custom-list-edit-name-icon-tags.png" alt="Modifier le nom, l’icône et les étiquettes d’une liste" width="424"></p>

<p align="center"><img src="docs/images/readme/en/custom-list-inherit-tags.png" alt="Les tâches héritent des étiquettes de la liste" width="424"></p>

Les étiquettes sont également modifiables directement sur la tâche : une même tâche peut ainsi appartenir à la fois à un projet, à un contexte et à une priorité.

<p align="center"><img src="docs/images/readme/en/tags-edit-task-tags.png" alt="Modifier les étiquettes d’une tâche" width="424"></p>

### Actions rapides et corbeille

Un clic droit sur une tâche ouvre les actions les plus fréquentes : planifier, prioriser, dupliquer, déplacer ou terminer sans ouvrir la tâche.

<p align="center"><img src="docs/images/readme/en/context-menu-quick-actions.png" alt="Menu contextuel avec les actions rapides" width="424"></p>

Les tâches supprimées passent d’abord par la corbeille. Elles peuvent y être restaurées ou supprimées définitivement lorsqu’elles ne sont plus nécessaires.

<p align="center"><img src="docs/images/readme/en/trash-restore-or-delete-tasks.png" alt="Corbeille pour restaurer ou supprimer définitivement des tâches" width="424"></p>

## Installation

Installez **Plan to Day** depuis le répertoire des plugins communautaires d’Obsidian lorsqu’il y figure, ou installez-le manuellement :

1. Téléchargez `main.js`, `manifest.json` et `styles.css` depuis une version GitHub dont le tag correspond exactement à la version indiquée dans `manifest.json` (sans préfixe `v`).
2. Placez les trois fichiers dans le dossier `.obsidian/plugins/plan-to-day/` de votre coffre.
3. Activez **Plan to Day** dans les plugins communautaires.

Si le plugin a été installé auparavant sous le nom `obsidian-todo`, désactivez l’ancien plugin avant d’activer Plan to Day. Au premier lancement, le nouveau plugin copie les paramètres de l’ancien uniquement s’il n’a pas encore les siens ; il ne supprime jamais les fichiers de l’ancien plugin. Vérifiez vos tâches et vos paramètres avant de supprimer le dossier de l’ancien plugin.

## Premiers pas

Le premier lancement affiche un court guide. Ensuite, le plugin crée son dossier de données, par défaut `todo/` dans le coffre. Ce dossier peut être modifié dans les paramètres, et les données sont migrées immédiatement lorsque c’est le cas.

Une configuration typique se présente ainsi :

1. Ouvrez **Mes plans** et définissez quelques objectifs de vie avec leurs tranches d’âge.
2. Ajoutez des objectifs annuels à l’année en cours, puis découpez-les en trimestres et en mois selon vos besoins.
3. Ouvrez **Ma journée** chaque matin et ajoutez les tâches suggérées à partir des objectifs de la semaine.
4. Utilisez **Planning** pour placer le travail du jour sur la chronologie, et **Statistiques** en fin de semaine pour en faire le bilan.

La disposition s’adapte au bureau et au mobile. Sur mobile, les détails des tâches et des objectifs s’ouvrent dans une barre latérale au lieu d’une fenêtre séparée.

## Confidentialité et données

Tout est stocké localement dans le coffre. Les sauvegardes sont conservées pendant 30 jours au maximum et restent dans le même dossier que les données. Le plugin ne nécessite ni compte, ni clé d’API, ni connexion réseau ; les recommandations de Ma journée reposent sur des règles locales.

Les tâches, listes, étiquettes, groupes et séries récurrentes sont enregistrés sous forme de notes Markdown dans le dossier de données. Chaque tâche possède sa note : les propriétés YAML stockent la planification, l’état et les relations, tandis que le corps conserve les notes Markdown modifiables. Les autres types de données ont aussi une note par élément. La recherche d’Obsidian et les agents peuvent lire ces fichiers directement. Le plugin synchronise les changements externes et conserve la version sur disque en cas de conflit d’écriture. Les noms associent un titre abrégé à un ID stable ; renommer ou déplacer une note ne change pas son ID. Les propriétés inconnues et le corps sont conservés lors de la mise à jour des champs gérés. Les préférences restent dans le stockage standard d’Obsidian. Les anciens fichiers JSON restent intacts et ne sont ni lus ni convertis. Les instantanés des tâches sont conservés dans `backups/` pendant 30 jours au maximum.

## Compatibilité

- Version minimale d’Obsidian : **1.7.2**.
- Bureau et mobile ; interfaces en chinois simplifié, chinois traditionnel, anglais, espagnol, japonais et français ; thèmes clair et sombre.
- Certaines interactions mobiles complexes doivent encore être testées sur un appareil physique ; il n’existe pas encore de suite de tests d’interface automatisés de bout en bout.

## Compiler depuis les sources

```bash
npm install
npm run release:check
```

`npm run release:check` exécute la compilation TypeScript, la compilation de production, les tests, le lint de soumission et la validation des métadonnées de version. La compilation génère `main.js` à la racine du dépôt. Utilisez `npm run dev` pour une compilation en mode veille.

Organisation des sources : `src/models/` pour les modèles de données, `src/services/` pour la persistance et les opérations métier, `src/views/` pour les vues, `src/ui/` pour les boîtes de dialogue, `src/utils/` pour les utilitaires et `src/i18n/` pour les traductions de l’interface.

## Crédits

- Interface espagnole : [@jabreto](https://github.com/jabreto) dans [#2](https://github.com/SiliconNomadLucas/Plan-To-Day/pull/2). Merci pour ce travail de localisation minutieux.
- Merci à toutes les personnes qui ont signalé des bogues et proposé des fonctionnalités via les [issues](https://github.com/SiliconNomadLucas/Plan-To-Day/issues).

## Licence

[MIT](LICENSE). Maintenu par [SiliconNomadLucas](https://github.com/SiliconNomadLucas).
