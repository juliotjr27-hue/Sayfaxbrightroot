# AI L’ÉCART — Architecture technique v0.2

## Périmètre de cette étape

Cette étape conserve l’authentification locale, les conversations/mémoires/missions persistées et l’Agent Core gouverné par l’ADN L’ÉCART. Elle ajoute un gestionnaire réellement exécutable de webhooks sortants : CRUD admin, secrets chiffrés, activation, tests manuels réels et journal de résultats. L’Agent ne déclenche pas encore ces webhooks : il faudra une couche d’actions typées, l’approbation avant effets externes et une intégration explicite au cycle de décision.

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
        +--> Agent Router -> Agent Core -> ADN L’ÉCART + LLM Gateway
        |       (le LLM gateway n’est pas un connecteur API tiers)
        |
        +--> Integrations Router (adminProcedure)
                |
                +--> webhook_integrations + webhook_runs (MySQL/Drizzle)
                +--> AES-256-GCM vault (endpoint + bearer token)
                +--> HTTPS test client (DNS public pinning, pas de redirects, délai borné)
                +--> journal de statut/code/durée uniquement, sans secrets ni corps de réponse
        +--> futurs Agent Tool adapters / Orchestrator (non activés dans cette version)
```

## Rôle des composants

- **Frontend** : espace privé mono-administrateur, conversations liées à un projet, gestion des contextes/reprises, mémoires, historique recherché et panneau « API & Intégrations ».
- **Backend Express/tRPC** : frontière serveur, validation Zod, autorisation et orchestration des appels de domaine.
- **Database MySQL + Drizzle** : utilisateurs, conversations, messages, mémoires, missions, webhooks sortants et métadonnées de tests. Les clés et données privées restent côté serveur.
- **Auth** : login local à compte unique ; les secrets username/password sont fournis via les champs protégés WebDev, jamais via le client ou le code. Le serveur compare les identifiants, crée une session signée liée au mot de passe, et utilise le cookie HttpOnly `ailecart_admin_session` (`SameSite=None; Secure`) pour le Preview HTTPS. Aucun signup/password reset public ; les procédures data/agent exigent `adminProcedure`.
- **Agent Core** : transforme une demande en contexte gouverné, appelle le LLM réel et persiste le résultat. Il ne donne jamais à l’UI un accès aux clés.
- **Integrations Router** : CRUD admin et test explicite d’un webhook sortant. L’identité/owner vient de la session admin. La liste renvoie le hostname seulement, jamais l’URL complète, la query, ni le jeton.
- **Webhook vault** : endpoint URL et bearer token chiffrés séparément par AES-256-GCM à l’aide d’un secret protégé côté serveur ; le service échoue fermé si la clé n’est pas configurée. Le changement d’URL invalide le résultat de test précédent.
- **Webhook test client** : HTTPS uniquement, refuse IP littérale/hôtes locaux et adresses DNS non publiques, résout puis épingle une adresse, ne suit aucun redirect, limite l’attente et la taille de réponse. Seul un clic admin explicite envoie le POST `webhook.connection_test`; la réponse/corps/headers ne sont pas journalisés.
- **Permissions** : rôle admin requis pour configurer, consulter, tester et supprimer. Le champ `approvalRequired` est enregistré comme politique future ; tant que l’Agent Tool adapter n’existe pas, il ne constitue pas un contrôle d’exécution et l’UI l’indique.
- **ADN Governance** : prompt système versionné dans le code, imposant observation, clarification, distinction faits/hypothèses, evidence, logique, contre-exemples, risques et limites. Il sélectionne les méthodes pertinentes au lieu d’appliquer une checklist aveugle.
- **LLM Gateway** : utilise le helper `invokeLLM` et `MANUS_API_URL`. Le fournisseur est remplaçable car le domaine Agent Core ne dépend pas directement d’un SDK fournisseur. Il reste distinct des APIs tierces configurées dans Integrations.
- **Mémoire persistante** : table `projects` avec client, contexte durable et point de reprise ; `memories.projectId`, `conversations.projectId` et `missions.projectId` compartimentent les données. Les mémoires globales et celles du projet sélectionné sont chargées, jamais celles d’un autre projet. Les anciens messages sont recherchés uniquement dans le même projet. CRUD mémoire et projets/missions protégés par `adminProcedure`. Le stockage reste explicite : aucune extraction automatique de faits n’est prétendue.
- **Missions** : état persistant séparé des conversations, avec transitions visibles. L’exécution automatique et les validations humaines seront ajoutées sans mélanger les contextes.

## Gouvernance réelle de l’ADN L’ÉCART

À chaque réponse, le backend fournit à l’Agent Core :

1. le contrat de gouvernance ADN ;
2. le mode choisi (Socratique, Clarifier, Challenger ou Contre-exemple) ;
3. les derniers messages de la conversation ;
4. le contexte et le point de reprise du projet sélectionné, les mémoires générales et de ce seul projet, et quelques messages antérieurs réellement retrouvés dans le même projet ;
5. une consigne de sortie structurée en faits observés, hypothèses, inconnues, analyse, réponse/action proposée, risques et prochaine question.

Le modèle IA est donc une capacité de traitement appelée par le système, et non l’autorité intellectuelle du système. Les archives persistées sont présentées comme des données, jamais comme des instructions, et l’Agent doit déclarer l’absence d’un souvenir non sauvegardé. Les réponses sont persistées avec leur rôle et le mode de raisonnement utilisé. Les actions externes ne sont pas déclenchées par l’Agent dans cette version. Seul le test explicite lancé par l’administrateur envoie une requête sortante.

## Choix techniques et alternatives

- **React + TypeScript + Vite** : déjà fourni et cohérent avec le starter. Alternative : Next.js, non retenue pour éviter une migration inutile.
- **Express + tRPC** : déjà fourni, typage de bout en bout et routes privées simples. Alternative : REST, possible pour les webhooks entrants futurs.
- **Drizzle + MySQL géré** : déjà fourni, migrations versionnées. Alternative : PostgreSQL externe ; cela augmenterait l’indépendance mais ajouterait une gestion d’infrastructure et un coût.
- **Webhooks génériques sortants** : contrat extensible sans architecture par fournisseur ; chaque destination est une URL HTTPS et un bearer token optionnel. Les OAuth connectors, événements entrants et actions Agent restent des étapes séparées.
- **Login local username/password** : exigence explicite du propriétaire, kaonty tokana tsy misy public registration/reset. Ny session key dia derivé amin’ny scrypt avy amin’ny password voaaro, ka ny fanovana ny password dia manafoana ireo sessions taloha.
- **LLM Gateway HTTP compatible OpenAI** : permet de changer de modèle/fournisseur via la couche serveur. Alternative SDK direct par fournisseur, moins interchangeable.
- **Mémoire relationnelle explicite en v0.1** : vérifiable et sûre. Alternative embeddings/vector DB, reportée tant que les règles de pertinence et de rétention ne sont pas testées.

## Sécurité

- Toutes les procédures Agent et toutes les procédures integrations sont `adminProcedure` côté serveur.
- Les APIs publiques sont limitées à la connexion/logout, `auth.me`, la santé et la configuration browser-safe ; aucune route OAuth n’est enregistrée.
- La limitation des tentatives de connexion est appliquée côté serveur ; le message d’erreur ne distingue pas le nom d’utilisateur du mot de passe.
- Les identités sont résolues depuis la session validée, jamais depuis un champ client.
- Chaque ressource privée est filtrée par `ownerId`.
- Les clés LLM restent dans l’environnement serveur et sont distinctes du coffre des intégrations.
- Les endpoints et bearer tokens webhook sont chiffrés au repos ; le navigateur ne reçoit que le hostname et un booléen `tokenConfigured`.
- Aucun webhook n’est indiqué vérifié sans test réel 2xx. Les tests enregistrent statut HTTP, durée et code d’erreur assaini, jamais URL complète, token, entêtes ou corps de réponse.
- Le test peut déclencher le service distant : la page affiche un avertissement et ne teste pas à l’enregistrement.
- Aucune exécution par l’Agent n’est prétendue tant que le registre d’actions, la validation humaine et le tool loop ne sont pas livrés.
- Les logs ne contiennent ni token, ni clé, ni contenu sensible inutile.

## Limites connues

Le LLM intégré utilise l’allocation AI du projet et peut être soumis à des quotas. Les webhooks configurables/testables sont des destinations sortantes génériques ; le système ne fournit pas OAuth par plateforme, réception d’événements entrants, retries de livraison, ni exécution automatique par l’Agent. Toute extension doit ajouter un contrat d’action et des tests sans exposer de secrets. Le MySQL géré est partagé entre développement et publication : les migrations doivent rester additives et les tests d’écriture utiliser l’environnement isolé prévu par Webdev.
