const { ethers } = require("ethers");

// Base Sepolia L1StandardBridge on Ethereum Sepolia
// https://docs.base.org/docs/base-contracts
const L1_STANDARD_BRIDGE = "0xfd0Bf71F60660E2f608ed56e1659C450eB113120";

const BRIDGE_ABI = [
  "function depositETH(uint32 _minGasLimit, bytes _extraData) payable",
];

async function main() {
  const PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY;
  if (!PRIVATE_KEY) {
    throw new Error("Set DEPLOYER_PRIVATE_KEY environment variable");
  }

  const provider = new ethers.JsonRpcProvider("https://ethereum-sepolia-rpc.publicnode.com");
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

  console.log("Wallet:", wallet.address);

  const balance = await provider.getBalance(wallet.address);
  console.log("Sepolia L1 balance:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    throw new Error("No ETH on Sepolia L1");
  }

  // Bridge 0.02 ETH to Base Sepolia (keep some for L1 gas)
  const bridgeAmount = ethers.parseEther("0.02");

  const bridge = new ethers.Contract(L1_STANDARD_BRIDGE, BRIDGE_ABI, wallet);

  console.log("Bridging", ethers.formatEther(bridgeAmount), "ETH to Base Sepolia...");

  const tx = await bridge.depositETH(
    200000, // minGasLimit
    "0x",   // extraData
    { value: bridgeAmount }
  );

  console.log("Bridge TX sent:", tx.hash);
  console.log("Etherscan: https://sepolia.etherscan.io/tx/" + tx.hash);

  const receipt = await tx.wait();
  console.log("Confirmed in block:", receipt.blockNumber);
  console.log("\nETH will arrive on Base Sepolia in ~1-5 minutes.");
  console.log("Check: https://sepolia.basescan.org/address/" + wallet.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Error:", error.message || error);
    process.exit(1);
  });
