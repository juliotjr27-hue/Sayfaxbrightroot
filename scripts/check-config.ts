import "dotenv/config";

type ConfigItem = {
  name: string;
  purpose: string;
};

const required: ConfigItem[] = [
  { name: "MANUS_PROJECT_ID", purpose: "identité du projet" },
  { name: "MANUS_JWT_SECRET", purpose: "signature des sessions" },
  { name: "MANUS_OAUTH_API_URL", purpose: "échange OAuth côté serveur" },
  { name: "MANUS_OAUTH_PORTAL_URL", purpose: "portail OAuth côté navigateur" },
  { name: "OWNER_OPEN_ID", purpose: "identité de l’administrateur" },
  { name: "DATABASE_URL", purpose: "base MySQL persistante" },
  { name: "MANUS_API_URL", purpose: "gateway LLM" },
  { name: "MANUS_API_KEY", purpose: "authentification du gateway LLM" },
];

const missing = required.filter(({ name }) => !process.env[name]?.trim());

if (missing.length > 0) {
  console.error("Configuration incomplète. Variables manquantes :");
  for (const item of missing) console.error(`- ${item.name}: ${item.purpose}`);
  console.error("Consultez .env.example. Les valeurs ne doivent jamais être commitées.");
  process.exit(1);
}

console.log(`Configuration prête (${required.length} variables serveur vérifiées, aucune valeur affichée).`);
