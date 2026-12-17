import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { ENV } from "./env";

const VERSION = "v1";

function encryptionKey(): Buffer {
  const secret = ENV.webhookEncryptionKey;
  if (Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("Webhook vault is not configured: encryption key must be at least 32 bytes");
  }
  return createHash("sha256")
    .update("ai-lecart:webhook-vault:v1\0")
    .update(ENV.appId)
    .update("\0")
    .update(secret)
    .digest();
}

export function encryptWebhookValue(plainText: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function decryptWebhookValue(value: string): string {
  const [version, encodedIv, encodedTag, encodedCiphertext, extra] = value.split(".");
  if (version !== VERSION || !encodedIv || !encodedTag || !encodedCiphertext || extra !== undefined) {
    throw new Error("Unsupported or malformed encrypted webhook value");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(encodedIv, "base64url"));
  decipher.setAuthTag(Buffer.from(encodedTag, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(encodedCiphertext, "base64url")),
    decipher.final(),
  ]).toString("utf8");
}

export function webhookHostLabel(encryptedEndpoint: string): string {
  try {
    return new URL(decryptWebhookValue(encryptedEndpoint)).hostname;
  } catch {
    return "Adresse enregistrée";
  }
}
