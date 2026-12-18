# AI L’ÉCART

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

## Carte d’identité canonique

Le nom officiel du projet est **AI L’ÉCART**. Le sign officiel de la plateforme est :

> **AI L’ÉCART — Plateforme privée d’administration**

La carte complète est dans [AI_LECART_IDENTITY_CARD.md](./AI_LECART_IDENTITY_CARD.md). Son contrat exécutable est dans `server/agent/identity.ts` et il est chargé par `server/agent/core.ts`. Ces fichiers font partie du même noyau : ils ne doivent pas être exportés, remplacés ou réimplémentés comme un système séparé.

Toute IA ou tout outil qui récupère ce dépôt doit lire cette carte avant de modifier le code, conserver l’identité AI L’ÉCART, respecter l’accès admin-only et déclarer honnêtement ce qui est `operational`, `partial`, `absent` ou `needs configuration`.

## Connexion administrateur locale

Le mode de connexion principal est local et ne dépend pas d’une connexion Manus. À la première installation, choisir un identifiant puis générer le hash du mot de passe :

```bash
pnpm exec tsx scripts/hash-admin-password.ts
```

Placer ensuite dans la configuration serveur : `ECART_ADMIN_USERNAME`, la valeur `ECART_ADMIN_PASSWORD_HASH` retournée par le script, et un secret aléatoire long dans `ECART_SESSION_SECRET`. Ne jamais mettre le mot de passe en clair ni ces valeurs dans GitHub. L’accès utilise un cookie `HttpOnly`, une session signée, une expiration de 8 heures et un blocage temporaire après plusieurs erreurs. Sans authentification locale valide, le dashboard et les API privées restent bloqués.

Pour reprendre ou déployer le projet sur un autre serveur, lire d’abord [DEPLOYMENT.md](./DEPLOYMENT.md), puis `architecture.md` et `requirements.md`.

- `pnpm dev`: development server; honors `PORT` (default 3000).
- `pnpm build` / `pnpm start`: build and serve `dist/index.js` and `dist/public/`.
- `pnpm db:migrate`: apply checked-in migrations. `pnpm db:push`: generate and apply new schema changes.
- `pnpm check` / `pnpm test`: types and application tests.
- `pnpm config:check`: vérifie la présence des variables serveur requises sans afficher leurs valeurs.

## Configuration avant lancement

Copiez `.env.example` vers `.env` en développement, ou configurez les mêmes variables dans l’environnement de déploiement. Les variables nécessaires au fonctionnement complet sont `MANUS_PROJECT_ID`, `MANUS_JWT_SECRET`, `MANUS_OAUTH_API_URL`, `MANUS_OAUTH_PORTAL_URL`, `OWNER_OPEN_ID`, `DATABASE_URL`, `MANUS_API_URL` et `MANUS_API_KEY`.

L’application attend une base MySQL gérée pour persister les utilisateurs, conversations, messages, mémoires et missions. Appliquez ensuite les migrations avec `pnpm db:migrate`, puis utilisez `pnpm config:check` avant `pnpm dev` ou `pnpm start`.

Les clés API et secrets restent côté serveur. Ne copiez jamais leurs valeurs dans Git, dans le navigateur ou dans un commit. Sans configuration LLM réelle, l’agent échoue explicitement au lieu de produire une réponse fictive.

Start with the Webdev skill's default-template guide. Platform login, storage, payments and service contracts live in its shared references; read the relevant capability before extending its helper.

`server/_core/publicConfig.ts` exposes only named public runtime values. Private keys stay server-side. The platform serves managed `/manus-storage/` assets; the application does not register a second proxy.

Platform configuration is readable and editable through `webdev.config`. Default settings are initial values, not enforced constraints. The agent may modify the files, commands and configuration or follow the flexible guide for another stack.
