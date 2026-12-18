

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


## Étape 4 — Mobilisation des modules

- Chaque module peut recevoir un contexte structuré contenant situation, problème, informations, faits vérifiés, hypothèses, objectifs, questions et résultat attendu.
- Chaque demande de module identifie la contribution attendue, les méthodes autorisées, les sources de connaissances et les outils réellement disponibles.
- Le retour d’un module doit contenir analyse, conclusions, recommandations, éléments de soutien, incertitudes, limites et informations manquantes.
- Une contribution est examinée avant sa prise en compte dans la synthèse de L’ÉCART.
- La configuration initiale privilégie un modèle partagé via le gateway afin de limiter les coûts et les appels inutiles.
- L’architecture accepte ultérieurement un modèle spécialisé lorsque la complexité, la qualité, le coût ou la disponibilité le justifie.
- Les sources de connaissances doivent être identifiables et porter un niveau de fiabilité.
- Les outils externes doivent déclarer leur état de connexion, leurs capacités et leurs limites ; un outil non connecté ne peut pas être présenté comme utilisé.
- Le noyau ADN ne dépend pas d’une knowledge base, d’un modèle ou d’un connecteur particulier.

## Livré dans l’Étape 4

- Contrats d’orchestration dans `server/agent/orchestration.ts`.
- Transmission structurée du contexte aux modules sélectionnés.
- Profil initial `shared_model` compatible avec le gateway du projet.
- Contrats de sources de connaissances et d’outils externes.
- Format de retour et validation des contributions spécialisées.
- Prompt de synthèse gouverné par L’ÉCART.
- Tests de contexte, modèle partagé, sources, outils, validation et synthèse.

## Limites restant à résoudre après l’Étape 4

- Aucun connecteur CRM, marketing, recherche, data ou API externe n’est déclaré opérationnel par cette étape.
- Les knowledge sources ne sont pas encore persistées dans une base dédiée et ne sont pas automatiquement ingérées.
- Les contributions sont préparées et gouvernées dans le flux Agent Core ; l’exécution de plusieurs appels LLM indépendants puis leur agrégation automatique viendra après les tests d’intégration et la définition des coûts.
- Le routage vers plusieurs fournisseurs ou modèles reste un contrat évolutif ; il ne doit être activé qu’avec des capacités réellement vérifiées.


## Étape 5 — Exécution et communication client

- Le système choisit entre exécution interne, outil externe, outil plus intervention humaine ou limitation selon le besoin réel.
- Une mission est décomposée en tâches avec dépendances, statut, autorisation et critères de qualité.
- Les tâches terminées, en cours, en attente, bloquées et vérifiées doivent pouvoir être distinguées.
- Aucun outil, intervenant ou résultat ne doit être déclaré opérationnel sans confirmation réelle.
- Les actions sensibles, dépenses et engagements nécessitent une autorisation appropriée.
- Une intervention humaine peut être préparée avec un brief complet sans être déclarée engagée avant confirmation.
- La communication client doit rester naturelle, courte et adaptée à la taille de la demande.
- La compréhension doit tolérer les abréviations, les mots manquants, les fautes légères, l’orthographe approximative et le mélange de langues.
- Le système ne corrige pas automatiquement le client et ne demande pas une reformulation lorsque l’intention est suffisamment claire.

## Livré dans l’Étape 5

- Planificateur d’exécution dans `server/agent/execution.ts`.
- Sélection des modes `ecart_only`, `ecart_with_external_tools`, `ecart_with_tools_and_human` et `limitation`.
- Décomposition de tâches et suivi initial des statuts.
- Contrat de brief pour intervention humaine et contrôles d’autorisation.
- Guidance d’exécution injectée dans le noyau Agent Core.
- Règles de communication client naturelle, courte, multilingue et tolérante aux fautes.
- Tests des modes d’exécution, des limites, de l’autorisation et de la communication.

## Limites restant à résoudre

- Les outils externes ne sont pas encore connectés par cette étape.
- Le suivi persistant des tâches et des intervenants humains nécessitera des tables et des procédures dédiées après validation du flux.
- Aucun message ou mandat n’est envoyé automatiquement à une équipe humaine.
- La détection de l’intention et de la langue reste principalement confiée au contexte gouverné du modèle ; elle devra être évaluée sur des messages réels et variés.
