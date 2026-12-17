# AI L’ÉCART

React / Express / tRPC / Drizzle starter, adapted from the Sandbox web-db-user template.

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
