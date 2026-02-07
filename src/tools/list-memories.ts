import { Type } from "@sinclair/typebox";
import { type Address } from "viem";
import { getOrCreateWallet } from "../identity/wallet.js";
import { getAgentMemories } from "../chain/client.js";

/**
 * List all on-chain memory commitments for the current agent.
 * Does NOT fetch or decrypt content — just returns metadata.
 */
async function executeList(_toolCallId: string, _params: Record<string, never>) {
  try {
    const wallet = getOrCreateWallet();
    const commitments = await getAgentMemories(wallet.address as Address);

    const memories = commitments.map((c) => ({
      fileName: c.fileName,
      contentHash: c.contentHash as string,
      ipfsCid: c.ipfsCid,
      timestamp: Number(c.timestamp),
    }));

    return {
      type: "text" as const,
      text: JSON.stringify({
        success: true,
        agentAddress: wallet.address,
        count: memories.length,
        memories,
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

export const listMemoriesTool = {
  label: "Anamnesis List",
  name: "anamnesis_list",
  description:
    "List all memory commitments for this agent from the on-chain registry. Returns metadata (fileName, contentHash, ipfsCid, timestamp) without fetching or decrypting the actual content.",
  parameters: Type.Object({}),
  execute: executeList,
};
