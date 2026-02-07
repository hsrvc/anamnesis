import { Type } from "@sinclair/typebox";
import { type Address } from "viem";
import { getOrCreateWallet } from "../identity/wallet.js";
import { deriveEncryptionKey, decryptMemory } from "../crypto/encrypt.js";
import { getMemory } from "../storage/ipfs.js";
import { getAgentMemories, type MemoryCommitment } from "../chain/client.js";

/**
 * Recall memories from IPFS by querying on-chain commitments,
 * then decrypting with the agent's key.
 */
async function executeRecall(
  _toolCallId: string,
  params: { fileName?: string; contentHash?: string }
) {
  try {
    const wallet = getOrCreateWallet();
    const encryptionKey = deriveEncryptionKey(wallet.privateKey);

    const commitments = await getAgentMemories(wallet.address as Address);

    let filtered: MemoryCommitment[] = commitments;
    if (params.fileName) {
      filtered = commitments.filter((c) => c.fileName === params.fileName);
    } else if (params.contentHash) {
      filtered = commitments.filter(
        (c) => c.contentHash === params.contentHash
      );
    }

    if (filtered.length === 0) {
      return {
        type: "text" as const,
        text: JSON.stringify({ success: true, memories: [] }),
      };
    }

    const memories = [];
    for (const commitment of filtered) {
      const blob = await getMemory(commitment.ipfsCid);
      const decrypted = decryptMemory(
        blob.encryptedContent,
        blob.iv,
        blob.authTag,
        encryptionKey
      );

      memories.push({
        fileName: commitment.fileName,
        contentHash: commitment.contentHash as string,
        ipfsCid: commitment.ipfsCid,
        timestamp: Number(commitment.timestamp),
        content: decrypted,
      });
    }

    return {
      type: "text" as const,
      text: JSON.stringify({ success: true, memories }),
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

export const recallMemoryTool = {
  label: "Anamnesis Recall",
  name: "anamnesis_recall",
  description:
    "Recall stored memories by fetching encrypted data from IPFS and decrypting it. Optionally filter by fileName or contentHash. Returns decrypted content for each matching memory.",
  parameters: Type.Object({
    fileName: Type.Optional(
      Type.String({ description: "Filter by file name (e.g., 'memory.md')" })
    ),
    contentHash: Type.Optional(
      Type.String({ description: "Filter by specific content hash (bytes32 hex)" })
    ),
  }),
  execute: executeRecall,
};
