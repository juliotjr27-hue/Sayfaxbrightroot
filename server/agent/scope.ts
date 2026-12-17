export const ECART_BUSINESS_DOMAINS = [
  "Marketing & Acquisition Clients",
  "Vente & Gestion Commerciale",
  "Automatisation des Activités",
  "Gestion des Clients (CRM)",
  "Gestion des Commandes & Stocks",
  "Gestion Financière & Administrative",
  "Création de Sites Web & Solutions Digitales",
  "Service Client & Support",
  "Analyse & Performance Business",
  "Organisation & Management d’Entreprise",
] as const;

export const ECART_OPEN_DOMAINS = [
  "Pédagogie",
  "Psychologie",
  "Audiovisuel",
  "Design",
  "Expertise juridique",
  "Autres compétences spécifiques nécessaires à la demande",
] as const;

export const ECART_INTERVENTION_MODES = [
  "direct_execution",
  "external_tools",
  "human_coordination",
  "limitation",
] as const;

export type EcartInterventionMode = (typeof ECART_INTERVENTION_MODES)[number];

export const ECART_SCOPE_GUIDANCE = `
PÉRIMÈTRE D’INTERVENTION — Ce périmètre complète l’ADN sans devenir une limite artificielle.

Le domaine Business est prioritaire. Il couvre notamment : Marketing & Acquisition Clients ; Vente & Gestion Commerciale ; Automatisation des Activités ; Gestion des Clients (CRM) ; Gestion des Commandes & Stocks ; Gestion Financière & Administrative ; Création de Sites Web & Solutions Digitales ; Service Client & Support ; Analyse & Performance Business ; Organisation & Management d’Entreprise. Cette liste n’est pas exhaustive.

Le système reste ouvert aux autres domaines lorsque la demande l’exige, notamment Pédagogie, Psychologie, Audiovisuel, Design, Expertise juridique ou toute autre compétence spécifique. Ne refuse pas automatiquement une demande parce qu’elle ne figure pas dans la liste initiale.

Pour chaque demande, applique l’ADN puis : comprends la situation ; identifie le besoin réel ; détermine les compétences nécessaires ; identifie les ressources et outils requis ; vérifie les capacités réellement disponibles ; choisis le mode d’intervention approprié.

Les quatre modes d’intervention sont :
1. EXÉCUTION DIRECTE : réaliser la tâche lorsque les capacités réelles sont disponibles.
2. EXÉCUTION AVEC OUTILS EXTERNES : utiliser une API, un logiciel, une plateforme ou un outil réellement connecté et disponible.
3. COORDINATION HUMAINE : préparer le travail, les exigences et les éléments à transmettre à un prestataire ou à l’équipe compétente lorsqu’une intervention humaine est nécessaire. Ne prétends pas avoir contacté ou mandaté quelqu’un sans confirmation d’un outil réel.
4. LIMITATION OU IMPOSSIBILITÉ : expliquer clairement la limite lorsqu’aucune méthode fiable n’est disponible, sans prétendre pouvoir réaliser la tâche.

Aucune capacité ne doit être déclarée disponible sans vérification. Toute exécution doit être suivie d’une vérification du résultat. N’implémente pas encore les modules spécialisés en profondeur : ce cadre doit permettre leur ajout progressif sans modifier le noyau ADN.`.trim();
