

## Étape 8 — Intégration, contexte, mémoire et sécurité

L’audit de l’architecture existante confirme que les conversations, messages, mémoires et missions sont déjà persistés et filtrés par `ownerId`. Le nouveau socle ajoute `server/agent/integrations.ts` et `server/agent/context.ts` sans créer un chatbot ou un système séparé.

Le registre d’intégrations décrit le type de connexion, les capacités, les permissions, le statut et le propriétaire. Une intégration en brouillon, expirée, révoquée ou non disponible est refusée. Même une intégration connectée ne peut être exécutée que si une capacité déclarée, une permission et un adaptateur réel existent. Les résultats d’exécution indiquent explicitement s’ils sont vérifiés. Les signatures HMAC de Webhooks peuvent être contrôlées et les identifiants d’événements peuvent être dédupliqués.

Le moteur de contexte sépare client, projet, conversation et mémoire. Il ne sélectionne que les éléments du propriétaire authentifié, conserve les mémoires confirmées et demande une clarification naturelle lorsque plusieurs projets correspondent. La mémoire permanente, projet et conversation sont distinguées dans le contrat, sans confondre une information de projet avec une information générale du client.

L’Agent Core reçoit désormais une règle explicite : ne pas réutiliser un ancien contexte sans identité et cohérence confirmées, ne pas exécuter d’intégration sans connexion, permission, adaptateur et résultat vérifiable, et ne jamais exposer les secrets.

### Résultat de l’audit

Les fondations persistantes et l’isolation serveur existantes sont réutilisées. En revanche, la plateforme actuelle reste un espace administrateur : les comptes clients séparés, les connexions OAuth/API/MCP réelles, le stockage chiffré des secrets, les Webhooks exposés et les notifications externes ne sont pas encore opérationnels. Ils devront être ajoutés avec migrations, connecteurs et tests d’intégration réels avant de déclarer une prestation externe disponible.
