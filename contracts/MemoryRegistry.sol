// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title MemoryRegistry
/// @notice A simple on-chain registry for agent memory commitments.
/// Agents commit content hashes + IPFS CIDs to create a verifiable audit trail.
contract MemoryRegistry {
    struct MemoryCommitment {
        bytes32 contentHash;
        string ipfsCid;
        address agent;
        uint256 timestamp;
        string fileName;
    }

    /// @notice All commitments by agent address
    mapping(address => MemoryCommitment[]) private _agentMemories;

    /// @notice Lookup commitment by content hash
    mapping(bytes32 => MemoryCommitment) private _hashToCommitment;

    /// @notice Track whether a hash has been committed
    mapping(bytes32 => bool) private _committed;

    event MemoryCommitted(
        address indexed agent,
        bytes32 indexed contentHash,
        string ipfsCid,
        string fileName,
        uint256 timestamp
    );

    /// @notice Commit a memory hash with its IPFS CID and filename
    /// @param contentHash keccak256 of the encrypted memory content
    /// @param ipfsCid IPFS CID where encrypted content is stored
    /// @param fileName Original filename (e.g., "memory.md", "soul.md")
    function commitMemory(
        bytes32 contentHash,
        string calldata ipfsCid,
        string calldata fileName
    ) external {
        require(!_committed[contentHash], "Hash already committed");
        require(contentHash != bytes32(0), "Empty hash");
        require(bytes(ipfsCid).length > 0, "Empty IPFS CID");

        MemoryCommitment memory commitment = MemoryCommitment({
            contentHash: contentHash,
            ipfsCid: ipfsCid,
            agent: msg.sender,
            timestamp: block.timestamp,
            fileName: fileName
        });

        _agentMemories[msg.sender].push(commitment);
        _hashToCommitment[contentHash] = commitment;
        _committed[contentHash] = true;

        emit MemoryCommitted(
            msg.sender,
            contentHash,
            ipfsCid,
            fileName,
            block.timestamp
        );
    }

    /// @notice Get all memory commitments for an agent
    function getMemories(address agent) external view returns (MemoryCommitment[] memory) {
        return _agentMemories[agent];
    }

    /// @notice Get the number of commitments for an agent
    function getMemoryCount(address agent) external view returns (uint256) {
        return _agentMemories[agent].length;
    }

    /// @notice Check if a content hash has been committed
    function isCommitted(bytes32 contentHash) external view returns (bool) {
        return _committed[contentHash];
    }

    /// @notice Get commitment details by content hash
    function getMemory(bytes32 contentHash) external view returns (MemoryCommitment memory) {
        require(_committed[contentHash], "Hash not committed");
        return _hashToCommitment[contentHash];
    }
}
