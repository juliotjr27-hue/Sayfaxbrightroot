

## Étape 5 — Architecture d’exécution

Le fichier `server/agent/execution.ts` définit le plan d’exécution de L’ÉCART. Une mission peut être traitée par L’ÉCART seul, avec un outil externe réellement connecté, ou avec des outils et une intervention humaine. Le choix dépend du besoin réel et non de la disponibilité d’une capacité.

Le plan décompose la mission en tâches internes, externes ou humaines. Chaque tâche possède un statut, des dépendances, un indicateur de vérification, des critères de qualité et, si nécessaire, une autorisation. Une tâche en attente d’outil ou d’humain n’est jamais présentée comme terminée. Les actions sensibles, dépenses et engagements nécessitent une autorisation appropriée.

Lorsqu’une intervention humaine est nécessaire, `buildHumanBrief()` prépare une mission, le profil recherché, les tâches, les instructions, les ressources, les critères de qualité et les contrôles avant validation. Ce mécanisme prépare une coordination ; il ne prétend pas avoir contacté une équipe ou engagé un professionnel sans outil et confirmation réels.

### Communication client

La gouvernance centrale impose une réponse naturelle, courte et proportionnée à la demande. Le système s’adapte à la langue, au mélange de langues et au niveau de formalité du client. Il doit comprendre les messages abrégés, les mots manquants, les fautes légères et l’orthographe approximative sans corriger automatiquement ni humilier la personne. Si le sens est suffisamment clair, il répond directement ; si une ambiguïté peut changer le résultat, il pose une question courte.

Les statuts internes, le raisonnement, les modules, les outils et les limites techniques ne sont pas exposés mécaniquement au client. Ils sont transformés en explication simple, en résultat utile ou en prochaine étape claire.
