import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { keccak256, toBytes } from "viem";

export interface EncryptedPayload {
  encrypted: string; // base64
  iv: string; // base64
  authTag: string; // base64
}

/**
 * Derive a 32-byte AES key from the agent's Ethereum private key.
 * Uses keccak256 of the raw private key bytes.
 */
export function deriveEncryptionKey(privateKey: `0x${string}`): Buffer {
  const hash = keccak256(privateKey);
  return Buffer.from(toBytes(hash));
}

/**
 * Encrypt content using AES-256-GCM.
 */
export function encryptMemory(
  content: string,
  key: Buffer
): EncryptedPayload {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  let encrypted = cipher.update(content, "utf8", "base64");
  encrypted += cipher.final("base64");
  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString("base64"),
    authTag: authTag.toString("base64"),
  };
}

/**
 * Decrypt content encrypted with AES-256-GCM.
 */
export function decryptMemory(
  encrypted: string,
  iv: string,
  authTag: string,
  key: Buffer
): string {
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(iv, "base64")
  );
  decipher.setAuthTag(Buffer.from(authTag, "base64"));

  let decrypted = decipher.update(encrypted, "base64", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}
