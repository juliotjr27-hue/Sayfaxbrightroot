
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
