# AI L’ÉCART — Exigences v0.1

## Exigences conservées

- La plateforme est privée et réservée à un administrateur.
- L’ADN L’ÉCART gouverne le raisonnement ; le modèle IA est une capacité de traitement.
- L’agent doit distinguer faits, hypothèses, inconnues, incertitudes, conclusions et limites.
- L’agent doit choisir les méthodes pertinentes et ne pas appliquer mécaniquement tous les outils.
- Les conversations, mémoires et missions doivent être séparées et persistées.
- Les données privées et les clés API ne doivent pas être exposées au navigateur.
- Une intégration réelle, un paiement ou une automatisation ne peuvent être déclarés fonctionnels sans connexion et test réels.
- Chaque étape doit être testée avant commit et sauvegarde distante.

## Livré dans v0.1

- Authentification Manus OAuth fournie par le projet.
- Autorisation applicative administrateur côté serveur.
- Création et archivage logique de conversations.
- Gouvernance centrale ADN L’ÉCART : regard-pensée, compréhension des systèmes et transmission.
- Sélection contextuelle des outils officiels L’ÉCART, sans appliquer une checklist fixe.
- Processus : comprendre, identifier le vrai problème, séparer connu/inconnu, déterminer le besoin, sélectionner les outils, raisonner, intervenir, tester, livrer, suivre et réviser.
- Domaines d’intervention : Résoudre, Décider et Construire.
- Périmètre Business prioritaire mais ouvert aux autres domaines lorsque la demande le nécessite.
- Détermination explicite du mode d’intervention : exécution directe, outils externes, coordination humaine ou limitation.
- Aucune capacité annoncée sans vérification réelle ; toute exécution est suivie d’une vérification du résultat.
- Appel LLM serveur réel via le gateway du projet.
- Persistance des messages.
- Mémoires explicites créées par l’administrateur.
- Création et suivi de missions de base.
- Interface de travail responsive avec état de l’agent.

## Hors périmètre explicite de v0.1

- Paiement ou webhook fournisseur.
- Envoi réel d’e-mails/messages aux clients.
- Exécution d’outils externes ou d’actions irréversibles.
- Modules spécifiques (Marketing, Finance, Psychology, Sales ou autres).
- Recherche vectorielle et mémoire automatique non validée.
- Multi-utilisateurs et espace client.
- Automatisations planifiées en production.

## Critères de vérification

- `pnpm check` passe.
- Les tests ciblés des règles ADN et transitions de mission passent.
- Le serveur expose `/api/health`.
- Une session non administrateur ne peut pas appeler les procédures Agent.
- Une conversation et ses messages sont isolés par administrateur.
- Un appel LLM sans configuration réelle échoue explicitement ; aucune réponse fictive n’est produite.
