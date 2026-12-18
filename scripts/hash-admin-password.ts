import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { hashAdminPassword } from "../server/_core/localAuth";

const rl = createInterface({ input, output });
const password = await rl.question("Mot de passe admin (non enregistré dans le dépôt) : ");
rl.close();
if (!password || password.length < 12) throw new Error("Le mot de passe doit contenir au moins 12 caractères");
console.log(`ECART_ADMIN_PASSWORD_HASH=${await hashAdminPassword(password)}`);
