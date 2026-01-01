# Merkle Airdrop System

A production-ready Merkle Tree airdrop distribution system for ERC20 tokens on Ethereum. Secure, gas-efficient, and scalable token distribution using cryptographic verification.

**Author:** Ali Ibrahim

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [What is a Merkle Tree?](#what-is-a-merkle-tree)
4. [Why Merkle Trees for Airdrops?](#why-merkle-trees-for-airdrops)
5. [How It Works](#how-it-works)
6. [Project Structure](#project-structure)
7. [Quick Start](#quick-start)
8. [Scripts Reference](#scripts-reference)
9. [Security Considerations](#security-considerations)
10. [Learning Exercises](#learning-exercises)

---

## Overview

This project implements a gas-optimized airdrop system using Merkle Tree cryptography. Instead of storing each user's allocation on-chain (expensive), the system stores only a single 32-byte Merkle root and lets users provide cryptographic proofs to claim their tokens (cheap).

### The Problem Without Merkle Trees

Traditional airdrop approaches store user allocations on-chain:
- Storage cost: O(n) - expensive for many users
- Gas cost per claim: ~50K gas
- Verification: Trust the contract

### The Merkle Tree Solution

With Merkle Trees, only the root is stored on-chain:
- Storage cost: O(1) - just 32 bytes
- Gas cost per claim: ~25K gas
- Verification: Cryptographic proof

---

## Features

- **Gas Optimized**: Store only 32 bytes on-chain vs. O(n) storage
- **Cryptographically Secure**: Uses Keccak256 hashing with OpenZeppelin MerkleProof
- **Front-Running Protection**: Built-in claim tracking prevents double-claims
- **Time-Locked**: Configurable airdrop window
- **Multi-User Support**: Batch claim processing for efficiency
- **Emergency Controls**: Pause/resume functionality for safety

---

## What is a Merkle Tree?

A Merkle Tree (also called hash tree) is a data structure that summarizes all data into a single root hash. It was patented by Ralph Merkle in 1979 and is fundamental to blockchain technology.

### Structure

```
                         [Merkle Root]
                    0x1234...abcd (hash of all)
                              │
              ┌───────────────┴───────────────┐
             Hash                              Hash
        0xabcd...1234                    0x9876...5432
              │                              │
       ┌──────┴──────┐               ┌───────┴───────┐
      Hash          Hash             Hash           Hash
   0x1111...     0x2222...         0x3333...       0x4444...
      │            │                  │              │
   [Data A]     [Data B]           [Data C]       [Data D]
   "Alice"      "Bob"              "Charlie"      "David"
   50 tokens    30 tokens          100 tokens     25 tokens
```

### Key Properties

1. **Deterministic**: Same data always produces same root
2. **Efficient**: Verify inclusion in O(log n) time
3. **Tamper-Proof**: Any data change changes the root
4. **Scalable**: Can represent millions of items

---

## Why Merkle Trees for Airdrops?

### Gas Comparison

| Users | Traditional Storage | Merkle Proof |
|-------|---------------------|--------------|
| 100   | ~50,000 gas         | ~25,000 gas  |
| 1,000 | ~500,000 gas        | ~35,000 gas  |
| 100,000| ~50,000,000 gas    | ~50,000 gas  |

### How Proof Verification Works

Each user is represented by hashing their address + amount:
```solidity
bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));
```

The leaf is combined with sibling hashes up to the root. If the computed root matches the stored root, the claim is valid.

---

## How It Works

### Off-Chain (Generate Merkle Tree)

1. Create users list in `data/users.json`
2. Hash each user's address + amount
3. Build tree using merkletreejs
4. Save root to `merkle-root.txt`
5. Generate proofs for each user in `merkle-data.json`

### On-Chain (Verify Claims)

1. Deploy contracts with the Merkle root
2. User calls `claim(amount, proof[])`
3. Contract verifies the proof
4. Transfer tokens to user
5. Mark user as claimed

### Data Flow

```
                    OFF-CHAIN                    ON-CHAIN
                         │                            │
     ┌───────────────────┼────────────┐              │
     │                   │            │              │
     ▼                   ▼            ▼              ▼
┌─────────┐      ┌─────────┐  ┌─────────┐    ┌─────────────┐
│  users  │ ───► │  Merkle │  │ Proofs  │    │  Contract   │
│  .json  │      │  Tree   │  │  .json  │───►│  Deploy     │
└─────────┘      └────┬────┘  └─────────┘    └─────────────┘
                      │                           │
                      ▼                           ▼
               ┌─────────────┐            ┌─────────────┐
               │   Merkle    │            │  merkleRoot │  (stored)
               │    Root     │            │   = 32 B    │
               └─────────────┘            └─────────────┘
```

---

## Project Structure

```
merkalroot/
├── contracts/
│   ├── MerkleAirdrop.sol    # Core airdrop contract with Merkle verification
│   └── TestToken.sol        # ERC20 token for testing
├── scripts/
│   ├── generate-users.js    # Generate test users
│   ├── generate-merkle.js   # Build Merkle tree and generate proofs
│   ├── deploy.js            # Deploy contracts to blockchain
│   ├── claim.js             # Claim tokens (requires proof)
│   ├── full-cycle-test.js   # Complete end-to-end test
│   ├── analyze.js           # Generate airdrop analysis report
│   └── update-root.js       # Update Merkle root (owner only)
├── data/
│   ├── users.json           # List of recipients (address + amount)
│   └── output/
│       ├── merkle-root.txt  # Final Merkle Root (32 bytes)
│       ├── merkle-data.json # Proofs for all users
│       └── deployments.json # Contract addresses
├── hardhat.config.ts        # Hardhat configuration
├── package.json
└── README.md
```

---

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Compile contracts
npx hardhat compile
```

### Run Full End-to-End Test

```bash
npx hardhat run scripts/full-cycle-test.js
```

This will:
1. Generate 256 test users
2. Build Merkle tree and generate proofs
3. Deploy contracts to local Hardhat network
4. Claim tokens for a test user
5. Verify the claim succeeded

---

## Scripts Reference

| Script | Description |
|--------|-------------|
| `generate-users.js` | Creates test users with random allocations |
| `generate-merkle.js` | Builds Merkle tree from users and generates proofs |
| `deploy.js` | Deploys TestToken and MerkleAirdrop contracts |
| `claim.js` | Claims tokens for a specific user |
| `full-cycle-test.js` | Complete test from users to claimed tokens |
| `analyze.js` | Generates statistics about the airdrop |
| `update-root.js` | Updates the Merkle root (owner only) |

---

## Security Considerations

### 1. Merkle Root Finality

```solidity
// BAD: Root can be changed after deployment
function updateRoot(bytes32 newRoot) external {
    merkleRoot = newRoot;  // Anyone can set any root!
}

// GOOD: Only owner can update, but still risky
function updateRoot(bytes32 newRoot) external onlyOwner {
    merkleRoot = newRoot;
}
```

**Best Practice:** Set root once during deployment, don't allow changes after users have claimed.

### 2. Double-Claim Prevention

```solidity
// MUST have this check
require(!hasClaimed[msg.sender], "Already claimed");

// MUST mark before transfer
hasClaimed[msg.sender] = true;  // Before safeTransfer!
```

### 3. Check-Effects-Interactions Pattern

```solidity
// GOOD: Check → Effect → Interaction
function claim(amount, proof) {
    require(!hasClaimed[msg.sender]);  // CHECK
    hasClaimed[msg.sender] = true;      // EFFECT
    token.transfer(msg.sender, amount); // INTERACTION
}

// BAD: Reentrancy vulnerable
function claim(amount, proof) {
    hasClaimed[msg.sender] = true;      // EFFECT first
    token.transfer(msg.sender, amount); // INTERACTION
    // Attacker can reenter via ERC20 callback!
}
```

### 4. Front-Running Mitigation

Watch the mempool for valid claims and submit with higher gas to steal funds.

**Mitigation:** Use commit-reveal scheme or permit pattern.

---

## Learning Exercises

### Exercise 1: Manual Merkle Tree

```javascript
const { MerkleTree } = require('merkletreejs');
const keccak256 = require('keccak256');

const data = [
  { address: '0x1111', amount: 50 },
  { address: '0x2222', amount: 30 },
  { address: '0x3333', amount: 100 },
];

const leaves = data.map(d => 
  keccak256(d.address + d.amount.toString())
);

const tree = new MerkleTree(leaves, keccak256);
console.log('Root:', tree.getHexRoot());
console.log('Proof for 0x1111:', tree.getProof(leaves[0]));
```

### Exercise 2: Verify Proof On-Chain

```solidity
contract TestMerkle {
    function computeLeaf(address user, uint256 amount) 
        public 
        pure 
        returns (bytes32) 
    {
        return keccak256(abi.encodePacked(user, amount));
    }
    
    function verifyManual(
        bytes32[] memory proof,
        bytes32 root,
        bytes32 leaf
    ) public pure returns (bool) {
        bytes32 computed = leaf;
        for (uint256 i = 0; i < proof.length; i++) {
            bytes32 p = proof[i];
            if (computed < p) {
                computed = keccak256(abi.encodePacked(computed, p));
            } else {
                computed = keccak256(abi.encodePacked(p, computed));
            }
        }
        return computed == root;
    }
}
```

### Exercise 3: Time-Locked Root Update

```solidity
contract MerkleAirdropV2 is MerkleAirdrop {
    bytes32 public pendingRoot;
    uint256 public rootActivationTime;
    
    function proposeNewRoot(bytes32 newRoot) external onlyOwner {
        pendingRoot = newRoot;
        rootActivationTime = block.timestamp + 7 days;
    }
    
    function activateNewRoot() external onlyOwner {
        require(block.timestamp >= rootActivationTime, "Cooldown not finished");
        merkleRoot = pendingRoot;
    }
}
```

---

## Further Reading

1. [Merkle Trees - Wikipedia](https://en.wikipedia.org/wiki/Merkle_tree)
2. [Merkle Proofs - Ethereum docs](https://ethereum.org/en/developers/tutorials/merkle-proofs-for-offline-data-reduction/)
3. [OpenZeppelin MerkleProof](https://docs.openzeppelin.com/contracts/4.x/api/utils#MerkleProof)
4. [Bitcoin Merkle Trees](https://en.bitcoin.it/wiki/Protocol_documentation#Merkle_Trees)

---

## License

MIT - Feel free to use for learning and education!

---

**Happy Learning! 🔐⛓️**
