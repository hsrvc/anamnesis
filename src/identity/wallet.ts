import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

export interface AgentWallet {
  address: string;
  privateKey: `0x${string}`;
}

const WALLET_DIR = join(homedir(), ".anamnesis");
const WALLET_PATH = join(WALLET_DIR, "agent-wallet.json");

/**
 * Load existing agent wallet or create a new one.
 * Wallet is persisted at ~/.anamnesis/agent-wallet.json
 */
export function getOrCreateWallet(): AgentWallet {
  if (existsSync(WALLET_PATH)) {
    const raw = readFileSync(WALLET_PATH, "utf-8");
    const data = JSON.parse(raw) as AgentWallet;
    return data;
  }

  const privateKey = generatePrivateKey();
  const account = privateKeyToAccount(privateKey);

  const wallet: AgentWallet = {
    address: account.address,
    privateKey,
  };

  mkdirSync(WALLET_DIR, { recursive: true });
  writeFileSync(WALLET_PATH, JSON.stringify(wallet, null, 2), {
    mode: 0o600,
  });

  return wallet;
}

/**
 * Get the viem Account object from the stored wallet.
 */
export function getAccount() {
  const wallet = getOrCreateWallet();
  return privateKeyToAccount(wallet.privateKey);
}
