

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


## Étape 6 — Devis et tarification

- Le devis reste intégré à l’ADN, aux modules, à l’exécution et à la communication de L’ÉCART.
- L’analyse distingue besoin réel, tâches, livrables, périmètre, contraintes et questions indispensables.
- Toute référence de marché doit être réelle, datée, traçable et comparable ; aucune référence n’est inventée.
- Les coûts internes, externes, humains, outils, risques, temps et marge sont pris en compte lorsqu’ils sont fournis.
- Les règles administrateur comprennent prix minimum, marge minimale, limites de réduction, stratégie, validité et révisions.
- La stratégie `launch_competitive` peut réduire le prix dans la limite configurée sans vendre sous les coûts et la marge minimale.
- Une estimation provisoire est distinguée d’un devis définitif.
- Un devis à risque élevé, incomplet, non rentable ou non autorisé est bloqué et demande une intervention appropriée.
- Les devis, calculs, recherches, références et événements sont persistés et traçables.
- La transmission automatique ne peut être déclarée active qu’avec un canal client réel, connecté et vérifié.
- Le paiement, l’encaissement et les confirmations de paiement restent hors périmètre.

## Livré dans l’Étape 6

- Moteur de calcul dans `server/agent/pricing.ts`.
- Calcul de coût, marché, réduction de lancement, marge et prix final.
- Distinction `provisional`, `final` et `blocked`.
- Tables persistantes pour règles tarifaires, recherches de marché, devis et événements.
- Procédures admin pour règles, références et devis.
- Tests du calcul, des garde-fous et de la transmission sans canal connecté.

## Limites restant à résoudre

- Aucun moteur de recherche web ou fournisseur de données marché n’est connecté automatiquement dans cette étape ; les références doivent être apportées par une source réelle et vérifiable.
- Aucun canal de communication client n’est configuré pour l’envoi automatique.
- Les migrations Drizzle doivent être exécutées dans l’environnement qui possède `DATABASE_URL` avant l’utilisation des nouvelles tables.
- Les règles tarifaires initiales sont des valeurs par défaut et doivent être adaptées par l’administrateur à la réalité de BRIGHTROOT.


## Étape 8 — Intégration, mémoire et conversation durable

- Les intégrations doivent être décrites dans un registre avec capacités, permissions, statut, disponibilité et propriétaire.
- Une intégration inconnue, non vérifiée, non connectée ou sans adaptateur réel est bloquée.
- Les outils doivent retourner un résultat vérifiable ou une erreur explicite ; aucune exécution fictive n’est produite.
- Les Webhooks doivent pouvoir vérifier une signature et dédupliquer un événement avant traitement.
- Le contexte doit distinguer client, conversation, projet et mémoire.
- Une mémoire ne peut être réutilisée que pour le propriétaire authentifié et après vérification de sa pertinence.
- Plusieurs correspondances ambiguës doivent déclencher une question naturelle plutôt qu’un choix arbitraire.
- Les mémoires non confirmées ne doivent pas être utilisées comme des faits.
- La communication client reste naturelle, courte, multilingue et adaptée aux messages abrégés ou imparfaits.

## Livré dans l’audit Étape 8

- Registre et contrôles d’intégration dans `server/agent/integrations.ts`.
- Sélection d’intégrations connectées et disponibles.
- Refus des outils sans permission, adaptateur ou résultat vérifiable.
- Vérification HMAC de Webhooks et déduplication d’événements.
- Résolution de contexte et clarification en cas d’ambiguïté dans `server/agent/context.ts`.
- Récupération de mémoire filtrée par propriétaire, projet, conversation et confirmation.
- Règles ajoutées au contexte interne de l’Agent Core.
- Tests d’isolation, mémoire, intégrations, Webhooks et contexte.

## Limites opérationnelles restantes

- Le produit actuel reste `admin-only`; un véritable espace multi-clients authentifié n’est pas encore livré.
- Aucun fournisseur externe Meta, Google, CRM, MCP ou autre n’est connecté dans ce commit.
- Les secrets de connecteurs nécessitent un gestionnaire sécurisé et un stockage chiffré avant production.
- Les tables de conversations et mémoires existantes sont persistantes, mais la mémoire automatique et les mémoires projet/conversation nécessitent encore une migration dédiée et un consentement client.
- Les notifications, pièces jointes, résumés persistants et suivi détaillé des exécutions nécessitent encore leurs services et tests d’intégration.
- Les tests réalisés ici vérifient les garde-fous locaux ; ils ne remplacent pas des tests avec des fournisseurs externes réellement autorisés.


## Consolidation globale — audit et priorités

- La plateforme reste privée et accessible à son administrateur ; les clients communiquent par des canaux externes autorisés lorsqu’ils seront connectés.
- L’ÉCART reste le centre de décision et d’exécution ; une automatisation externe ne devient jamais le cerveau du système.
- Client, conversation, projet, tâche, devis, prestation, document, événement et notification sont traités comme des entités distinctes.
- Chaque opération doit être rattachée au bon propriétaire, client, projet et tâche côté serveur.
- Les états doivent distinguer demande, préparation, exécution, résultat reçu, vérification, livraison, blocage et échec.
- Une tâche livrée doit avoir un résultat vérifié et une trace d’opération.
- Les retries doivent être idempotents et limités aux opérations sans risque.
- Les intégrations, mémoires et historiques doivent être sélectionnés par identité et contexte vérifiés.
- Les fonctionnalités absentes ou partielles doivent rester documentées comme telles lors de l’export.

## Rapport d’audit global actuel

Les éléments opérationnels sont la gouvernance ADN, l’Agent Core serveur, les conversations persistantes, la mémoire explicite admin, le moteur de devis et les garde-fous d’exécution/intégration. Les éléments partiels sont la gestion des clients externes, la segmentation projet/tâche, la persistance des événements, la contextualisation multi-projet et l’administration des règles. Les éléments absents sont les connecteurs Messenger/WhatsApp/Meta/Google/CRM/MCP réels, le gestionnaire de secrets chiffrés, les Webhooks externes de production, les notifications externes, les workers de reprise, les pièces jointes, les résumés persistants et la sauvegarde/restauration automatisée.

La priorité n’est pas d’ajouter davantage de modules. La priorité est de connecter progressivement les composants déjà définis, avec des migrations, procédures, permissions et tests d’intégration réels. Aucun export ne doit transformer les contrats préparatoires en promesses de fonctionnalités opérationnelles.
