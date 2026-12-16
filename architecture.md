# AI L’ÉCART — Architecture technique v0.1

## Périmètre de cette étape

Cette première étape construit les fondations réellement exécutables : connexion username/mot de passe propre à l’application, session locale signée et contrôle administrateur, conversations persistées, mémoire explicite, missions de base et Agent Core gouverné par l’ADN L’ÉCART. Les paiements, webhooks et intégrations externes ne sont pas simulés et restent des étapes ultérieures.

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
        +--> Auth locale (login unique) -> cookie HttpOnly dédié -> users + role admin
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
- **Auth** : login local à compte unique ; les secrets username/password sont fournis via les champs protégés WebDev, jamais via le client ou le code. Le serveur compare les identifiants, crée une session signée liée au mot de passe, et utilise le cookie HttpOnly `ailecart_admin_session` (`SameSite=None; Secure`) pour le Preview HTTPS. Aucun signup/password reset public ; les procédures data/agent exigent `adminProcedure`.
- **Agent Core** : transforme une demande en contexte gouverné, appelle le LLM réel et persiste le résultat. Il ne donne jamais à l’UI un accès aux clés.
- **ADN Governance** : prompt système versionné dans le code, imposant observation, clarification, distinction faits/hypothèses, evidence, logique, contre-exemples, risques et limites. Il sélectionne les méthodes pertinentes au lieu d’appliquer une checklist aveugle.
- **LLM Gateway** : utilise le helper `invokeLLM` et `MANUS_API_URL`. Le fournisseur est remplaçable car le domaine Agent Core ne dépend pas directement d’un SDK fournisseur.
- **Mémoire** : uniquement explicite dans v0.1. Les mémoires sont créées par l’administrateur ou plus tard par une action contrôlée ; elles sont injectées dans le contexte seulement lorsqu’elles appartiennent à l’administrateur.
- **Missions** : état persistant séparé des conversations, avec transitions visibles. L’exécution automatique et les validations humaines seront ajoutées sans mélanger les contextes.

## Gouvernance réelle de l’ADN L’ÉCART

À chaque réponse, le backend fournit à l’Agent Core :

1. le contrat de gouvernance ADN ;
2. le mode choisi (Socratique, Clarifier, Challenger ou Contre-exemple) ;
3. les derniers messages de la conversation ;
4. les mémoires explicitement enregistrées et pertinentes ;
5. une consigne de sortie structurée en faits observés, hypothèses, inconnues, analyse, réponse/action proposée, risques et prochaine question.

Le modèle IA est donc une capacité de traitement appelée par le système, et non l’autorité intellectuelle du système. Les réponses sont persistées avec leur rôle et le mode de raisonnement utilisé. Les actions externes ne sont pas encore déclenchées par cette version.

## Choix techniques et alternatives

- **React + TypeScript + Vite** : déjà fourni et cohérent avec le starter. Alternative : Next.js, non retenue pour éviter une migration inutile.
- **Express + tRPC** : déjà fourni, typage de bout en bout et routes privées simples. Alternative : REST, possible pour les webhooks publics futurs.
- **Drizzle + MySQL géré** : déjà fourni, migrations versionnées. Alternative : PostgreSQL externe ; cela augmenterait l’indépendance mais ajouterait une gestion d’infrastructure et un coût.
- **Login local username/password** : exigence explicite du propriétaire, kaonty tokana tsy misy public registration/reset. Ny session key dia derivé amin’ny scrypt avy amin’ny password voaaro, ka ny fanovana ny password dia manafoana ireo sessions taloha.
- **LLM Gateway HTTP compatible OpenAI** : permet de changer de modèle/fournisseur via la couche serveur. Alternative SDK direct par fournisseur, moins interchangeable.
- **Mémoire relationnelle explicite en v0.1** : vérifiable et sûre. Alternative embeddings/vector DB, reportée tant que les règles de pertinence et de rétention ne sont pas testées.

## Sécurité

- Toutes les procédures Agent sont `adminProcedure` côté serveur, incluant la lecture d’une conversation.
- Les APIs publiques sont limitées à la connexion/logout, `auth.me`, la santé et la configuration browser-safe ; aucune route OAuth n’est enregistrée.
- La limitation des tentatives de connexion est appliquée côté serveur ; le message d’erreur ne distingue pas le nom d’utilisateur du mot de passe.
- Les identités sont résolues depuis la session validée, jamais depuis un champ client.
- Chaque ressource privée est filtrée par `ownerId`.
- Les clés LLM restent dans l’environnement serveur.
- Aucun paiement, webhook ou action irréversible n’est prétendu opérationnel dans cette étape.
- Les logs ne contiennent ni token, ni clé, ni contenu sensible inutile.

## Limites connues

Le LLM intégré utilise l’allocation AI du projet et peut être soumis à des quotas. Les intégrations tierces, les paiements Zopayo, les automatisations persistantes et l’exécution d’outils réels nécessiteront des contrats API, secrets protégés et tests d’intégration séparés. Le MySQL géré est partagé entre développement et publication : les migrations doivent rester additives et les tests d’écriture utiliser l’environnement isolé prévu par Webdev.
