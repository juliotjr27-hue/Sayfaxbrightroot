

## Consolidation globale — architecture de production progressive

Le modèle de données distingue maintenant explicitement `client`, `conversation`, `project`, `workTask`, `quote`, `operationEvent` et `notification`. Les nouvelles entités sont rattachées au propriétaire serveur et portent les relations client/projet nécessaires pour éviter les mélanges. Le fichier `server/agent/platform.ts` définit les contrôles d’appartenance, les transitions d’état, l’idempotence, la reprise prudente et un diagnostic global honnête.

Le suivi d’une opération suit la chaîne : demande reçue, travail préparé, exécution, résultat reçu, résultat vérifié, résultat livré. Une livraison ne peut pas sauter l’étape de vérification. Les erreurs et blocages restent des états explicites, et les nouvelles tentatives ne sont admises que si elles sont réversibles et non déjà exécutées.

### Diagnostic réel à conserver lors d’un export

Le noyau ADN, Agent Core, conversations persistantes, mémoire explicite, moteur de devis et garde-fous d’intégrations sont présents. La gestion des clients externes, la segmentation projet/tâche et les événements d’opération sont définies dans le schéma et les contrats, mais nécessitent encore migrations et procédures de suivi complètes. Les canaux Messenger/WhatsApp, connecteurs API/MCP, secrets chiffrés, notifications externes, workers de reprise et sauvegardes/restauration ne doivent pas être présentés comme opérationnels sans configuration et tests réels.

La plateforme reste volontairement privée et admin-only. Les canaux externes servent de passerelles futures : ils ne doivent pas devenir le cerveau de L’ÉCART ni un système parallèle. L’ÉCART reste le centre de décision, de mémoire, d’exécution et de vérification.
