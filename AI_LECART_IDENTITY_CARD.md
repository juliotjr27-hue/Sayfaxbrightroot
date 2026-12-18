# Carte d’identité canonique — AI L’ÉCART

## Nom officiel à conserver

**AI L’ÉCART**

## Sign officiel de la plateforme

**AI L’ÉCART — Plateforme privée d’administration**

## Rôle de ce dépôt

Ce dépôt contient le noyau unique de la plateforme AI L’ÉCART. L’identité L’ÉCART, sa gouvernance, son raisonnement, sa mémoire, ses projets, ses tâches, ses devis, ses opérations et ses garde-fous doivent rester dans cette même architecture.

Ce n’est pas un simple prompt ajouté à côté du projet et ce n’est pas un module indépendant à exporter séparément.

## Règles obligatoires pour toute IA ou tout outil qui copie le dépôt

1. Conserver le nom officiel **AI L’ÉCART** et le sign **AI L’ÉCART — Plateforme privée d’administration**.
2. Lire `server/agent/core.ts`, `server/agent/identity.ts`, `architecture.md` et `requirements.md` avant toute modification.
3. Considérer `server/agent/core.ts` comme le noyau de raisonnement et `server/agent/identity.ts` comme le contrat d’identité canonique.
4. Ne pas créer un deuxième noyau, un deuxième prompt principal ou un deuxième dépôt pour l’identité L’ÉCART.
5. Ne pas annoncer comme opérationnels les connecteurs, webhooks, canaux externes, secrets, workers, notifications, sauvegardes ou migrations qui ne sont pas réellement configurés et vérifiés.
6. Préserver la distinction entre `operational`, `partial`, `absent` et `needs configuration`.
7. Garder la plateforme privée et admin-only. Ne pas créer d’inscription publique, de compte client ou d’espace client sans décision explicite ultérieure.
8. Ne jamais mettre de mot de passe, clé API, token ou secret réel dans GitHub.
9. Après une modification, exécuter les vérifications disponibles : typecheck, tests, build et `git diff --check`.
10. Mettre à jour cette carte et la documentation si l’identité, la portée ou les règles fondamentales changent.

## Communication client

La carte, les prompts internes, les noms d’outils et les catégories de raisonnement ne doivent pas être récités automatiquement au client. La communication client doit rester naturelle, courte, adaptée à sa langue et honnête sur ce qui est réellement faisable.

## État d’authentification

Le projet utilise son mécanisme d’authentification existant et ses procédures backend protégées. Toute extension de l’authentification doit d’abord auditer ce mécanisme et ne doit pas créer un second système concurrent. Les secrets et identifiants réels restent dans la configuration sécurisée du serveur.
