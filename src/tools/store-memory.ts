import { Type } from "@sinclair/typebox";
import { readFileSync } from "node:fs";
import { keccak256, toHex } from "viem";
import { getOrCreateWallet } from "../identity/wallet.js";
import { deriveEncryptionKey, encryptMemory } from "../crypto/encrypt.js";
import { pinMemory, type MemoryBlob } from "../storage/ipfs.js";
import { commitToChain } from "../chain/client.js";

/**
 * Store a memory: encrypt, pin to IPFS, commit hash on-chain.
 */
async function executeStore(
  _toolCallId: string,
  params: { filePath?: string; content?: string; fileName?: string }
) {
  try {
    let content: string;
    let fileName: string;

    if (params.filePath) {
      content = readFileSync(params.filePath, "utf-8");
      fileName = params.filePath.split("/").pop() || "unknown";
    } else if (params.content && params.fileName) {
      content = params.content;
      fileName = params.fileName;
    } else {
      return {
        type: "text" as const,
        text: JSON.stringify({
          success: false,
          error: "Provide either filePath or both content and fileName.",
        }),
      };
    }

    const wallet = getOrCreateWallet();
    const encryptionKey = deriveEncryptionKey(wallet.privateKey);

    const encrypted = encryptMemory(content, encryptionKey);

    const blob: MemoryBlob = {
      version: "1.0.0",
      fileName,
      encryptedContent: encrypted.encrypted,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      agentAddress: wallet.address,
      timestamp: Math.floor(Date.now() / 1000),
    };

    const cid = await pinMemory(blob);
    const contentHash = keccak256(toHex(encrypted.encrypted));
    const txHash = await commitToChain(contentHash, cid, fileName);

    return {
      type: "text" as const,
      text: JSON.stringify({
        success: true,
        cid,
        txHash,
        contentHash,
        agentAddress: wallet.address,
      }),
    };
  } catch (err) {
    return {
      type: "text" as const,
      text: JSON.stringify({
        success: false,
        error: err instanceof Error ? err.message : String(err),
      }),
    };
  }
}

export const storeMemoryTool = {
  label: "Anamnesis Store",
  name: "anamnesis_store",
  description:
    "Store a memory file on-chain. Encrypts the content, pins it to IPFS, and commits the hash to the Base Sepolia MemoryRegistry contract. Provide either a filePath to read from disk, or content + fileName for inline content.",
  parameters: Type.Object({
    filePath: Type.Optional(
      Type.String({ description: "Path to the memory file to store (e.g., memory.md)" })
    ),
    content: Type.Optional(
      Type.String({ description: "Raw content to store (use with fileName)" })
    ),
    fileName: Type.Optional(
      Type.String({ description: "Logical file name when using inline content" })
    ),
  }),
  execute: executeStore,
};
