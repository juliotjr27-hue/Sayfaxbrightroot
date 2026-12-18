

## Étape 6 — Tarification et devis

Le moteur `server/agent/pricing.ts` relie l’analyse de prestation, le marché, les coûts réels et les règles de BRIGHTROOT sans créer un système séparé. Une demande de devis contient le périmètre, les tâches, les livrables, les coûts, les références de marché, le niveau de risque et l’autorisation d’autonomie.

Le calcul additionne les coûts internes, externes, humains, outils et risques fournis. Il compare ensuite le résultat aux références comparables, applique la stratégie configurée et peut appliquer une réduction de lancement limitée. Le prix final ne peut pas descendre sous le prix minimum ni sous le coût augmenté de la marge minimale. Une référence de marché doit être traçable, comparable et datée ; aucune référence ne doit être inventée.

Le devis est `provisional` lorsque des informations ou références fiables manquent. Il est `final` seulement lorsque le périmètre est suffisamment complet, qu’une référence fiable est disponible, que les règles de marge sont respectées et que l’autonomie est autorisée. Les risques élevés, les prix non conformes et les informations insuffisantes bloquent le devis et demandent une intervention de l’administrateur.

Les tables `pricing_rules`, `market_research`, `quotes` et `quote_events` assurent la persistance des paramètres, sources, calculs et modifications. Les procédures admin permettent de consulter ou modifier les règles, d’ajouter des références de marché, de créer et de consulter les devis. Le contenu complet du devis et les raisons de blocage sont conservés dans l’historique.

L’envoi automatique reste soumis à un canal client réellement connecté. En l’absence d’un tel canal dans cette version, le backend prépare et persiste le devis mais retourne explicitement que la transmission n’est pas autorisée. Aucun paiement, lien de paiement, confirmation de paiement ou encaissement n’est ajouté dans cette étape.
