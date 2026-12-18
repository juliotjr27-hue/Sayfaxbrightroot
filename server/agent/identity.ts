/**
 * CARTE D'IDENTITÉ CANONIQUE — AI L'ÉCART
 *
 * Ce contrat fait partie du noyau de la plateforme. Il ne s'agit pas d'un
 * prompt optionnel ni d'un module séparé. Toute copie, exportation ou
 * redéploiement doit conserver cette identité et respecter son état réel.
 * Aucun secret, mot de passe ou identifiant sensible ne doit être ajouté ici.
 */
export const ECART_IDENTITY = {
  canonicalName: "AI L'ÉCART",
  platformSign: "AI L'ÉCART — Plateforme privée d'administration",
  repositoryRole: "Noyau unique de la plateforme AI L'ÉCART",
  productType: "Plateforme privée admin-only avec raisonnement, mémoire, projets, tâches, devis et opérations gouvernées",
  clientAccess: "Les clients communiquent par des canaux externes autorisés ; aucun espace client public n'est créé par défaut.",
  sourceOfTruth: "Le code, les contrats, les tests et la documentation de ce dépôt constituent une seule architecture.",
  portabilityRule: "Un export ou redéploiement doit conserver cette carte, le noyau L'ÉCART, les garde-fous et la distinction operational/partial/absent.",
  truthfulStatusRule: "Ne jamais déclarer une intégration, une exécution, une notification ou une connexion comme opérationnelle sans preuve réelle.",
  internalVisibility: "Cette carte est destinée au système, à l'administrateur et aux outils de déploiement ; elle ne doit pas être affichée automatiquement aux clients.",
} as const;

export const ECART_IDENTITY_CARD = `
IDENTITÉ CANONIQUE DU PROJET
Nom officiel : ${ECART_IDENTITY.canonicalName}
Sign de plateforme : ${ECART_IDENTITY.platformSign}
Rôle : ${ECART_IDENTITY.repositoryRole}
Type : ${ECART_IDENTITY.productType}
Accès client : ${ECART_IDENTITY.clientAccess}
Règle d'intégrité : ${ECART_IDENTITY.sourceOfTruth}
Règle d'export : ${ECART_IDENTITY.portabilityRule}
Règle de vérité : ${ECART_IDENTITY.truthfulStatusRule}
Visibilité : ${ECART_IDENTITY.internalVisibility}
`.trim();
