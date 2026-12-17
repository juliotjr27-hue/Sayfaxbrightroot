# AI L’ÉCART — Exigences v0.2

## Exigences conservées

- La page de connexion peut être publique ; conversations, données et actions de l’application restent protégées côté serveur et réservées à un administrateur.
- L’ADN L’ÉCART gouverne le raisonnement ; le modèle IA est une capacité de traitement.
- L’agent doit distinguer faits, hypothèses, inconnues, incertitudes, conclusions et limites.
- L’agent doit choisir les méthodes pertinentes et ne pas appliquer mécaniquement tous les outils.
- Les conversations, mémoires et missions doivent être séparées et persistées.
- Les données privées et les clés API ne doivent pas être exposées au navigateur.
- Une intégration réelle, un paiement ou une automatisation ne peuvent être déclarés fonctionnels sans connexion et test réels.
- Chaque étape doit être testée avant commit et sauvegarde distante.
- L’espace admin « API & Intégrations » gère des webhooks sortants réels, sans prétendre qu’un fournisseur est connecté avant un test réel réussi.
- Les URL et jetons des webhooks sont chiffrés côté serveur ; leurs valeurs brutes ne sont jamais renvoyées au navigateur ni inscrites dans les logs.
- Un test de connexion est une vraie requête POST susceptible de déclencher une automatisation ; il ne part qu’après action explicite de l’administrateur, jamais à l’enregistrement.
- Les webhooks configurés ne sont pas encore appelés automatiquement par l’Agent ; cette capacité demandera un registre d’actions, une gouvernance ADN et une validation humaine avant exécution.

## Livré dans v0.1

- Page de connexion publique avec un compte local unique username/mot de passe ; aucune inscription ni réinitialisation publique.
- Session HttpOnly de l’application et autorisation admin côté serveur ; aucune dépendance à Manus OAuth pour se connecter.
- Création et archivage logique de conversations.
- Modes Socratique, Clarifier, Challenger et Contre-exemple.
- Appel LLM serveur réel via le gateway du projet.
- Persistance des messages.
- Mémoires explicites créées par l’administrateur.
- Création et suivi de missions de base.
- Interface de travail responsive avec état de l’agent.
- CRUD admin des webhooks sortants, chiffrement des endpoints/tokens, activation/pause, tests réels explicites et journalisation des résultats sans secrets.

## Hors périmètre explicite de v0.2

- OAuth des plateformes tierces et APIs fournisseurs préconfigurées (Google, Meta, CRM, paiements, etc.).
- Réception de webhooks entrants.
- Envoi réel d’e-mails/messages aux clients.
- Appels automatiques de webhooks par l’Agent, exécution d’actions irréversibles et workers de livraison/retry.
- Recherche vectorielle et mémoire automatique non validée.
- Multi-utilisateurs et espace client.
- Automatisations planifiées en production.

## Critères de vérification

- `pnpm check` passe.
- Les tests ciblés des règles ADN et transitions de mission passent.
- Le serveur expose `/api/health`.
- Une requête sans session locale ne peut pas lire/écrire de données ni appeler une procédure Agent (y compris récupérer une conversation).
- Login valide/erroné, session, logout et limite de tentatives sont vérifiés ; un cookie Manus OAuth seul ne donne pas accès.
- Une conversation et ses messages sont isolés par administrateur.
- Un appel LLM sans configuration réelle échoue explicitement ; aucune réponse fictive n’est produite.
- Les opérations integrations nécessitent un rôle admin et restent isolées par ownerId.
- Les migrations et tests avec écritures DB passent dans un environnement isolé ; aucun test n’écrit sur la base partagée.
- L’état CONNECTÉ ne peut être déduit de la seule présence d’une URL : il reflète uniquement un dernier test réel réussi.
