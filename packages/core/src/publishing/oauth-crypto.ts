import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getKey(): Buffer {
  const keyBase64 = process.env.OAUTH_TOKEN_ENCRYPTION_KEY;
  if (!keyBase64) {
    throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY environment variable is not set. Token encryption requires a base64 encoded 32-byte key.");
  }
  const key = Buffer.from(keyBase64, "base64");
  if (key.length !== 32) {
    throw new Error("OAUTH_TOKEN_ENCRYPTION_KEY must be exactly 32 bytes (256 bits) when decoded.");
  }
  return key;
}

export function encryptToken(text: string): string {
  if (!text) return text;
  
  const key = getKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  
  let encrypted = cipher.update(text, "utf8", "base64");
  encrypted += cipher.final("base64");
  const authTag = cipher.getAuthTag().toString("base64");
  
  // Format: base64(iv):base64(authTag):base64(encrypted)
  return `${iv.toString("base64")}:${authTag}:${encrypted}`;
}

export function decryptToken(encryptedText: string): string {
  if (!encryptedText) return encryptedText;
  
  const parts = encryptedText.split(":");
  if (parts.length !== 3) {
    // If it's not encrypted in our format, it might be an old unencrypted token or invalid.
    // In production, we'd throw. For seamless transition if any unencrypted exist, we could return it.
    // But requirement: "encrypted at rest where persistent storage is required", so we enforce format.
    throw new Error("Invalid encrypted token format.");
  }
  
  const [ivBase64, authTagBase64, cipherTextBase64] = parts;
  const key = getKey();
  const iv = Buffer.from(ivBase64, "base64");
  const authTag = Buffer.from(authTagBase64, "base64");
  
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  
  let decrypted = decipher.update(cipherTextBase64, "base64", "utf8");
  decrypted += decipher.final("utf8");
  
  return decrypted;
}
