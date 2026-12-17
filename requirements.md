

## Étape 3 — Architecture modulaire

- L’ÉCART reste le cerveau central et l’autorité finale du raisonnement et de l’intervention.
- Les modules spécialisés fournissent des expertises, méthodes et contributions ; ils ne remplacent pas l’ADN.
- Le problème réel détermine les expertises nécessaires, puis les modules pertinents.
- Un seul module peut suffire ; aucun module n’est obligatoire et tous ne doivent jamais être activés systématiquement.
- Chaque module possède un domaine, des méthodes, des capacités, des limites, des conditions d’utilisation et des critères de qualité.
- Les contributions doivent signaler les incertitudes, les informations manquantes et les contradictions.
- L’ÉCART confronte les contributions, vérifie leur cohérence, effectue la synthèse et conserve la décision finale.
- L’architecture doit permettre l’ajout, la modification, la désactivation et la collaboration de modules sans modifier le noyau ADN.

## Livré dans l’Étape 3

- Registre extensible de 12 contrats d’expertise dans `server/agent/modules.ts`.
- Sélection contextuelle limitée par les signaux de la demande.
- Plan de collaboration et règles de validation injectés dans le contexte interne de l’Agent Core.
- Tests de registre, sélection pertinente, collaboration et absence de sélection forcée.

## Limites restant à résoudre

- Les modules ne disposent pas encore de bases de connaissances spécialisées ni de connecteurs d’outils autonomes.
- La sélection actuelle est un mécanisme initial déterministe ; elle devra être enrichie par une évaluation plus fine du problème réel et par des tests métier.
- La collaboration multi-module produit actuellement un plan de contributions interne ; l’exécution de contributions séparées et leur agrégation structurée seront ajoutées après validation de ce socle.
- Aucun module ne doit être présenté comme expert réglementé ou connecté tant que ses capacités réelles ne sont pas intégrées et testées.
