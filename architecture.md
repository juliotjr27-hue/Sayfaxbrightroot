
## Étape 3 — Architecture modulaire des expertises

L’architecture spécialisée est portée par `server/agent/modules.ts`. Elle ne crée pas douze agents indépendants : elle définit des contrats d’expertise que le noyau L’ÉCART peut mobiliser lorsque la situation le justifie.

### Noyau central et modules

```text
Demande client
    |
    v
Agent Core / L’ÉCART
    |  comprend la situation, identifie le vrai problème
    |  détermine les expertises nécessaires
    v
Sélection contextuelle des modules
    |
    +--> 0, 1 ou plusieurs contrats d’expertise pertinents
    |       domaine, méthodes, capacités, limites, conditions, critères qualité
    v
Plan de collaboration
    |  contributions séparées, contradictions examinées
    v
Synthèse et validation par L’ÉCART
    |
    v
Couche d’exécution : directe, outil externe, automatisation ou humaine
```

Chaque module possède un domaine, des expertises, des méthodes, des capacités, des limites, des conditions d’utilisation, des mots-signaux et des critères de qualité. Le registre contient une base initiale pour Business & Management, Marketing, Vente & Commerce, Finance & Comptabilité, Psychologie & Comportement humain, Communication, Automatisation & Technologie, Développement web & digital, Data Analysis, Pédagogie & Formation, Design & Audiovisuel et Logistique & Opérations.

Ces modules sont des fournisseurs de contributions. Ils ne déterminent pas le problème, ne prennent pas la décision finale et ne doivent pas être révélés mécaniquement dans la conversation client. L’ADN L’ÉCART reste supérieur au registre et peut choisir de ne mobiliser aucun module.

### Sélection et collaboration

`selectEcartModules()` utilise les signaux de la demande pour produire une sélection limitée et contextuelle. La sélection est une hypothèse de travail, pas une preuve que l’expertise est suffisante. `buildEcartCollaborationPlan()` ajoute les règles de collaboration et de validation : contribution dans le domaine, incertitudes, contradictions, cohérence avec les faits et test du résultat. `renderEcartModuleGuidance()` transforme le plan en consigne interne injectée dans l’appel LLM.

La version actuelle prépare l’orchestration sans exécuter artificiellement tous les modules ni multiplier les appels LLM. Les modules n’ont pas encore de bases de connaissances, d’outils propres ou de connecteurs externes autonomes. Cela sera ajouté module par module, après vérification des capacités réelles, sans modifier le noyau ADN.

### Évolutivité

Pour ajouter un module, il faut ajouter un contrat complet dans `ECART_SPECIALIZED_MODULES`, avec ses limites et critères qualité, puis des tests de sélection et de non-sélection. La désactivation peut se faire en retirant le module du registre ou via un futur statut de disponibilité. Une future couche d’adapters pourra fournir des données ou outils spécialisés, mais elle devra rester derrière le même plan de validation L’ÉCART.


## Étape 4 — Mobilisation et collaboration des modules

Le fichier `server/agent/orchestration.ts` définit le contrat de communication entre L’ÉCART et les expertises spécialisées. L’architecture est hybride : les modules gardent leurs instructions, méthodes, capacités, limites et critères de qualité, mais ils peuvent utiliser le même modèle via le gateway. Un modèle spécialisé pourra être choisi ultérieurement si la qualité, la complexité, le coût ou la disponibilité le justifie.

### Mobilisation

Pour chaque demande, L’ÉCART construit un `EcartModuleContext` avec la situation, le problème éventuellement identifié, les informations disponibles, les faits vérifiés, les hypothèses, les objectifs, les questions et le résultat attendu. Ce contexte est transmis à chaque module sélectionné par un `EcartModuleRequest`, avec la contribution attendue, les méthodes autorisées, les connaissances référencées et les outils disponibles.

La configuration initiale utilise un modèle partagé via `project-llm-gateway` et ne multiplie pas les appels LLM. Les missions spécialisées sont préparées dans le contexte interne de l’Agent Core afin de préserver une orchestration économique. L’architecture est prête pour un routage futur vers des profils `specialized_model`, mais aucun modèle séparé n’est créé artificiellement.

### Retour et validation

Un module doit retourner une analyse, des conclusions, des recommandations, les éléments qui soutiennent ses conclusions, ses incertitudes, ses limites et les informations manquantes. `validateModuleContribution()` refuse une contribution vide, une contribution déclarée vérifiée sans éléments de soutien, ou un retour qui cache ses incertitudes ou limites. `buildSynthesisPrompt()` remet ensuite les contributions à L’ÉCART pour confronter les contradictions, distinguer les éléments soutenus des hypothèses et conserver la décision finale.

### Connaissances et outils

Une `EcartKnowledgeSource` identifie le titre, le type, la référence et le niveau de fiabilité d’une source. Une future base de connaissances pourra donc ajouter, mettre à jour ou retirer des documents sans modifier le noyau ADN, à condition de conserver la traçabilité et la fiabilité. Une `EcartExternalTool` distingue le nom, le type, la connexion réelle, les capacités et les limitations. Un outil non connecté est transmis comme non disponible et ne peut pas être présenté comme exécuté.

La séparation est explicite : le module représente l’expertise, le modèle représente la capacité de raisonnement artificiel, la knowledge base représente les connaissances spécialisées et l’outil externe représente une capacité technique ou une source de données. L’ÉCART reste responsable de la cohérence, de la validation et de l’intervention finale.

### Limites de cette étape

Cette étape met en place les contrats et le mécanisme de mobilisation dans le contexte Agent Core. Elle ne prétend pas avoir connecté un CRM, une plateforme marketing, une base documentaire ou une API externe. Elle ne lance pas encore un appel LLM indépendant par module : le modèle partagé et la préparation structurée permettent d’abord de valider le flux sans coût ni complexité artificiels. Les connecteurs, le stockage persistant des knowledge sources, le routage multi-modèle et l’agrégation de contributions exécutées devront être ajoutés avec leurs accès réels et leurs tests d’intégration.
