import { storeMemoryTool } from "./tools/store-memory.js";
import { recallMemoryTool } from "./tools/recall-memory.js";
import { listMemoriesTool } from "./tools/list-memories.js";

/**
 * Anamnesis OpenClaw Plugin
 *
 * Permanent, private, immutable memory for AI agents.
 * Provides three tools:
 * - anamnesis_store: Encrypt + pin to IPFS + commit hash on-chain
 * - anamnesis_recall: Query chain + fetch from IPFS + decrypt
 * - anamnesis_list: List on-chain memory commitments (metadata only)
 */
const plugin = {
  id: "anamnesis",
  name: "Anamnesis",
  description: "Permanent, private, immutable memory for AI agents",
  configSchema: {},
  register(api: any) {
    api.registerTool(
      (_ctx: any) => {
        return [storeMemoryTool, recallMemoryTool, listMemoriesTool];
      },
      { names: ["anamnesis_store", "anamnesis_recall", "anamnesis_list"] }
    );
  },
};

export default plugin;
