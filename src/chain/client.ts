import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
  type Hex,
} from "viem";
import { baseSepolia } from "viem/chains";
import { getAccount } from "../identity/wallet.js";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Contract ABI — matches MemoryRegistry.sol
const MEMORY_REGISTRY_ABI = [
  {
    type: "function",
    name: "commitMemory",
    inputs: [
      { name: "contentHash", type: "bytes32" },
      { name: "ipfsCid", type: "string" },
      { name: "fileName", type: "string" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getMemories",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [
      {
        name: "",
        type: "tuple[]",
        components: [
          { name: "contentHash", type: "bytes32" },
          { name: "ipfsCid", type: "string" },
          { name: "agent", type: "address" },
          { name: "timestamp", type: "uint256" },
          { name: "fileName", type: "string" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getMemoryCount",
    inputs: [{ name: "agent", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "isCommitted",
    inputs: [{ name: "contentHash", type: "bytes32" }],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getMemory",
    inputs: [{ name: "contentHash", type: "bytes32" }],
    outputs: [
      {
        name: "",
        type: "tuple",
        components: [
          { name: "contentHash", type: "bytes32" },
          { name: "ipfsCid", type: "string" },
          { name: "agent", type: "address" },
          { name: "timestamp", type: "uint256" },
          { name: "fileName", type: "string" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "MemoryCommitted",
    inputs: [
      { name: "agent", type: "address", indexed: true },
      { name: "contentHash", type: "bytes32", indexed: true },
      { name: "ipfsCid", type: "string", indexed: false },
      { name: "fileName", type: "string", indexed: false },
      { name: "timestamp", type: "uint256", indexed: false },
    ],
  },
] as const;

export interface MemoryCommitment {
  contentHash: Hex;
  ipfsCid: string;
  agent: Address;
  timestamp: bigint;
  fileName: string;
}

/**
 * Read the deployed contract address from the contracts directory.
 * Falls back to a zero address placeholder if the file doesn't exist yet.
 */
function getContractAddress(): Address {
  // Look for deployed-address.txt relative to project root
  const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const addressFile = join(projectRoot, "contracts", "deployed-address.txt");

  if (existsSync(addressFile)) {
    const addr = readFileSync(addressFile, "utf-8").trim();
    return addr as Address;
  }

  // Placeholder — contract not yet deployed
  console.warn(
    "WARNING: Contract address not found at contracts/deployed-address.txt. Using placeholder."
  );
  return "0x0000000000000000000000000000000000000000";
}

const rpcUrl = process.env.BASE_SEPOLIA_RPC || "https://sepolia.base.org";

export const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(rpcUrl),
});

function getWalletClient() {
  const account = getAccount();
  return createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(rpcUrl),
  });
}

/**
 * Commit a memory hash + IPFS CID to the on-chain registry.
 */
export async function commitToChain(
  contentHash: Hex,
  ipfsCid: string,
  fileName: string
): Promise<Hex> {
  const walletClient = getWalletClient();
  const contractAddress = getContractAddress();

  const txHash = await walletClient.writeContract({
    address: contractAddress,
    abi: MEMORY_REGISTRY_ABI,
    functionName: "commitMemory",
    args: [contentHash, ipfsCid, fileName],
  });

  // Wait for confirmation
  await publicClient.waitForTransactionReceipt({ hash: txHash });

  return txHash;
}

/**
 * Get all memory commitments for a given agent address.
 */
export async function getAgentMemories(
  agentAddress: Address
): Promise<MemoryCommitment[]> {
  const contractAddress = getContractAddress();

  const result = await publicClient.readContract({
    address: contractAddress,
    abi: MEMORY_REGISTRY_ABI,
    functionName: "getMemories",
    args: [agentAddress],
  });

  return result as unknown as MemoryCommitment[];
}

/**
 * Check if a content hash has already been committed on-chain.
 */
export async function isCommitted(contentHash: Hex): Promise<boolean> {
  const contractAddress = getContractAddress();

  return publicClient.readContract({
    address: contractAddress,
    abi: MEMORY_REGISTRY_ABI,
    functionName: "isCommitted",
    args: [contentHash],
  }) as Promise<boolean>;
}
