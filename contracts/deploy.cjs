const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

async function main() {
  const PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
  if (!PRIVATE_KEY) {
    throw new Error("Set DEPLOYER_PRIVATE_KEY environment variable");
  }

  const provider = new ethers.JsonRpcProvider("https://sepolia.base.org");
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

  console.log("Deploying MemoryRegistry with account:", wallet.address);

  const balance = await provider.getBalance(wallet.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    throw new Error(
      "Deployer has no ETH. Fund wallet " + wallet.address + " on Base Sepolia.\n" +
      "Faucets:\n" +
      "  - https://www.alchemy.com/faucets/base-sepolia\n" +
      "  - https://faucet.quicknode.com/base/sepolia\n" +
      "  - https://portal.cdp.coinbase.com/products/faucet"
    );
  }

  // Load compiled artifact
  const artifactPath = path.join(__dirname, "..", "artifacts", "contracts", "MemoryRegistry.sol", "MemoryRegistry.json");
  if (!fs.existsSync(artifactPath)) {
    throw new Error("Artifact not found. Run 'npx hardhat compile' first.");
  }
  const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, wallet);

  console.log("Deploying...");
  const registry = await factory.deploy();
  await registry.waitForDeployment();

  const address = await registry.getAddress();
  console.log("MemoryRegistry deployed to:", address);
  console.log("Explorer: https://sepolia.basescan.org/address/" + address);

  // Save deployed address
  const addressFile = path.join(__dirname, "deployed-address.txt");
  fs.writeFileSync(addressFile, address + "\n");
  console.log("Address saved to:", addressFile);

  // Also write ABI for the extension to use
  const abiFile = path.join(__dirname, "MemoryRegistry.abi.json");
  fs.writeFileSync(abiFile, JSON.stringify(artifact.abi, null, 2) + "\n");
  console.log("ABI saved to:", abiFile);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
