# AI L’ÉCART — Exigences v0.1

## Exigences conservées

- La page de connexion peut être publique ; conversations, données et actions de l’application restent protégées côté serveur et réservées à un administrateur.
- L’ADN L’ÉCART gouverne le raisonnement ; le modèle IA est une capacité de traitement.
- L’agent doit distinguer faits, hypothèses, inconnues, incertitudes, conclusions et limites.
- L’agent doit choisir les méthodes pertinentes et ne pas appliquer mécaniquement tous les outils.
- Les conversations, mémoires et missions doivent être séparées et persistées.
- Les données privées et les clés API ne doivent pas être exposées au navigateur.
- Une intégration réelle, un paiement ou une automatisation ne peuvent être déclarés fonctionnels sans connexion et test réels.
- Chaque étape doit être testée avant commit et sauvegarde distante.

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

## Hors périmètre explicite de v0.1

- Paiement ou webhook fournisseur.
- Envoi réel d’e-mails/messages aux clients.
- Exécution d’outils externes ou d’actions irréversibles.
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
