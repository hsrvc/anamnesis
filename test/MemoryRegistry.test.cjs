const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MemoryRegistry", function () {
  let registry;
  let agent;

  beforeEach(async function () {
    [agent] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("MemoryRegistry");
    registry = await Factory.deploy();
    await registry.waitForDeployment();
  });

  it("should commit a memory", async function () {
    const contentHash = ethers.keccak256(ethers.toUtf8Bytes("hello world"));
    const ipfsCid = "QmTestCid123";
    const fileName = "memory.md";

    await registry.commitMemory(contentHash, ipfsCid, fileName);

    expect(await registry.isCommitted(contentHash)).to.be.true;
    expect(await registry.getMemoryCount(agent.address)).to.equal(1n);
  });

  it("should reject duplicate commits", async function () {
    const contentHash = ethers.keccak256(ethers.toUtf8Bytes("hello"));
    await registry.commitMemory(contentHash, "QmCid1", "test.md");
    await expect(
      registry.commitMemory(contentHash, "QmCid2", "test.md")
    ).to.be.revertedWith("Hash already committed");
  });

  it("should store and retrieve memory details", async function () {
    const contentHash = ethers.keccak256(ethers.toUtf8Bytes("secret data"));
    const ipfsCid = "QmAbcDef";
    const fileName = "soul.md";

    await registry.commitMemory(contentHash, ipfsCid, fileName);

    const memory = await registry.getMemory(contentHash);
    expect(memory.contentHash).to.equal(contentHash);
    expect(memory.ipfsCid).to.equal(ipfsCid);
    expect(memory.agent).to.equal(agent.address);
    expect(memory.fileName).to.equal(fileName);
    expect(memory.timestamp).to.be.gt(0n);
  });

  it("should list all memories for an agent", async function () {
    const hash1 = ethers.keccak256(ethers.toUtf8Bytes("memory 1"));
    const hash2 = ethers.keccak256(ethers.toUtf8Bytes("memory 2"));

    await registry.commitMemory(hash1, "QmCid1", "memory.md");
    await registry.commitMemory(hash2, "QmCid2", "soul.md");

    const memories = await registry.getMemories(agent.address);
    expect(memories.length).to.equal(2);
    expect(memories[0].fileName).to.equal("memory.md");
    expect(memories[1].fileName).to.equal("soul.md");
  });

  it("should reject empty hash", async function () {
    const emptyHash = ethers.ZeroHash;
    await expect(
      registry.commitMemory(emptyHash, "QmCid", "test.md")
    ).to.be.revertedWith("Empty hash");
  });

  it("should reject empty CID", async function () {
    const hash = ethers.keccak256(ethers.toUtf8Bytes("test"));
    await expect(
      registry.commitMemory(hash, "", "test.md")
    ).to.be.revertedWith("Empty IPFS CID");
  });

  it("should emit MemoryCommitted event", async function () {
    const hash = ethers.keccak256(ethers.toUtf8Bytes("event test"));
    await expect(registry.commitMemory(hash, "QmEventCid", "event.md"))
      .to.emit(registry, "MemoryCommitted")
      .withArgs(agent.address, hash, "QmEventCid", "event.md", (v) => v > 0n);
  });
});
