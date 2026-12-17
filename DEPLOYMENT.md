# AI L’ÉCART — Déploiement portable

Ce dépôt contient une seule application : AI L’ÉCART. L’ADN et le périmètre d’intervention sont intégrés au noyau serveur de l’agent ; ils ne doivent pas être copiés dans un module client séparé.

## Structure à conserver

- `server/agent/core.ts` : gouvernance centrale du raisonnement, outils officiels, communication client et langue.
- `server/agent/scope.ts` : domaine Business prioritaire, périmètre ouvert et quatre modes d’intervention.
- `server/routers.ts` : conversations, mémoires, missions et appel serveur de l’agent.
- `client/src/pages/Home.tsx` : interface conversationnelle ; les outils internes ne sont pas exposés au client.
- `architecture.md` et `requirements.md` : contrat produit et architecture à respecter lors d’une reprise par une autre IA.

## Installation

```bash
corepack enable
corepack prepare pnpm@10.18.0 --activate
pnpm install --frozen-lockfile
pnpm check
pnpm test
pnpm build
```

## Variables runtime

Configurer les secrets dans le gestionnaire de secrets du serveur, jamais dans Git :

- `MANUS_PROJECT_ID`
- `MANUS_JWT_SECRET`
- `MANUS_OAUTH_API_URL`
- `MANUS_OAUTH_PORTAL_URL`
- `OWNER_OPEN_ID`
- `DATABASE_URL`
- `MANUS_API_URL`
- `MANUS_API_KEY`

Le serveur écoute `PORT` (3000 par défaut) et expose `GET /api/health` pour la readiness. Les migrations sont appliquées avec `pnpm db:migrate` uniquement dans l’environnement prévu.

## Règles de reprise

Une autre IA ou une autre équipe doit lire `architecture.md`, `requirements.md`, `server/agent/core.ts`, `server/agent/scope.ts` et ce fichier avant d’ajouter une fonctionnalité. Les modules spécialisés peuvent être ajoutés progressivement, mais ils ne doivent pas remplacer ni contourner l’ADN. Toute capacité annoncée doit être réellement connectée et vérifiée ; aucune réponse fictive ou action prétendument exécutée n’est autorisée.
