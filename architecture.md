# AI L’ÉCART — Architecture technique v0.1

## Périmètre de cette étape

Cette première étape construit les fondations réellement exécutables : authentification Manus OAuth du projet, contrôle administrateur, conversations persistées, mémoire explicite, missions de base et Agent Core gouverné par l’ADN L’ÉCART. Les paiements, webhooks et intégrations externes ne sont pas simulés et restent des étapes ultérieures.

## Architecture globale

```text
Navigateur administrateur
        |
        v
React + Wouter + tRPC client
        |
        v
Express /api/trpc  ---- /api/health
        |
        +--> Auth/session Manus OAuth -> users + role admin
        |
        +--> Agent Router
        |       |
        |       +--> Conversation/Mission/Memory repositories -> MySQL/Drizzle
        |       |
        |       +--> Agent Core
        |               |
        |               +--> ADN L’ÉCART Governance
        |               +--> Context builder (conversation + memories)
        |               +--> LLM Gateway (MANUS_API_URL, fournisseur interchangeable)
        |               +--> Verification envelope (faits, hypothèses, inconnues, limites)
        |
        +--> futurs Tool adapters / Orchestrator / Webhooks
```

## Rôle des composants

- **Frontend** : espace privé mono-administrateur, conversations, missions, mémoire et état de l’agent.
- **Backend Express/tRPC** : frontière serveur, validation Zod, autorisation, orchestration des appels de domaine.
- **Database MySQL + Drizzle** : utilisateurs, conversations, messages, mémoires et missions. Les clés et données privées restent côté serveur.
- **Auth** : Manus OAuth fourni par le starter, cookie `webdev_app_session`, validation serveur existante. Le rôle applicatif `admin` limite l’accès aux procédures Agent.
- **Agent Core** : transforme une demande en contexte gouverné, appelle le LLM réel et persiste le résultat. Il ne donne jamais à l’UI un accès aux clés.
- **ADN Governance** : couche centrale versionnée dans le code. Elle porte les trois fondements (regard-pensée, systèmes, transmission), les outils officiels et la logique « réalité → problème → besoin → outil ». Elle sélectionne les outils pertinents au lieu d’appliquer une checklist fixe.
- **Périmètre d’intervention** : Business est prioritaire, sans limiter artificiellement les demandes. Le système reste ouvert à d’autres compétences et choisit entre exécution directe, outils externes réellement connectés, coordination humaine ou limitation explicite. Cette couche se trouve dans `server/agent/scope.ts` et n’implémente pas encore de modules spécialisés.
- **LLM Gateway** : utilise le helper `invokeLLM` et `MANUS_API_URL`. Le fournisseur est remplaçable car le domaine Agent Core ne dépend pas directement d’un SDK fournisseur.
- **Mémoire** : uniquement explicite dans v0.1. Les mémoires sont créées par l’administrateur ou plus tard par une action contrôlée ; elles sont injectées dans le contexte seulement lorsqu’elles appartiennent à l’administrateur.
- **Missions** : état persistant séparé des conversations, avec transitions visibles. L’exécution automatique et les validations humaines seront ajoutées sans mélanger les contextes.

## Gouvernance réelle de l’ADN L’ÉCART

À chaque réponse, le backend fournit à l’Agent Core :

1. le contrat de gouvernance ADN ;
2. les derniers messages de la conversation ;
3. les mémoires explicitement enregistrées et pertinentes ;
4. une consigne de sélection contextuelle des outils officiels et d’intervention dans les domaines Résoudre, Décider ou Construire.
5. le périmètre d’intervention et la vérification des capacités réellement disponibles.

Le modèle IA est donc une capacité de traitement appelée par le système, et non l’autorité intellectuelle du système. Les réponses sont persistées avec leur rôle. Les actions externes ne sont pas encore déclenchées par cette version.

## Choix techniques et alternatives

- **React + TypeScript + Vite** : déjà fourni et cohérent avec le starter. Alternative : Next.js, non retenue pour éviter une migration inutile.
- **Express + tRPC** : déjà fourni, typage de bout en bout et routes privées simples. Alternative : REST, possible pour les webhooks publics futurs.
- **Drizzle + MySQL géré** : déjà fourni, migrations versionnées. Alternative : PostgreSQL externe ; cela augmenterait l’indépendance mais ajouterait une gestion d’infrastructure et un coût.
- **Manus OAuth** : choix conforme au projet Webdev et suffisant pour un seul administrateur. Alternative email/password, non retenue car elle dupliquerait un système sensible.
- **LLM Gateway HTTP compatible OpenAI** : permet de changer de modèle/fournisseur via la couche serveur. Alternative SDK direct par fournisseur, moins interchangeable.
- **Mémoire relationnelle explicite en v0.1** : vérifiable et sûre. Alternative embeddings/vector DB, reportée tant que les règles de pertinence et de rétention ne sont pas testées.

## Sécurité

- Toutes les procédures Agent sont `adminProcedure` côté serveur.
- Les identités sont résolues depuis la session validée, jamais depuis un champ client.
- Chaque ressource privée est filtrée par `ownerId`.
- Les clés LLM restent dans l’environnement serveur.
- Aucun paiement, webhook ou action irréversible n’est prétendu opérationnel dans cette étape.
- Les logs ne contiennent ni token, ni clé, ni contenu sensible inutile.

## Limites connues

Le LLM intégré utilise l’allocation AI du projet et peut être soumis à des quotas. Les intégrations tierces, les paiements Zopayo, les automatisations persistantes et l’exécution d’outils réels nécessiteront des contrats API, secrets protégés et tests d’intégration séparés. Le MySQL géré est partagé entre développement et publication : les migrations doivent rester additives et les tests d’écriture utiliser l’environnement isolé prévu par Webdev.
