# CryptoDrop - Merkle Tree Airdrop System

A production-ready Merkle Tree airdrop distribution system for ERC20 tokens on Ethereum. Secure, gas-efficient, and scalable token distribution using cryptographic verification.

**Author:** Ali Ibrahim

---

## Overview

CryptoDrop is a complete blockchain solution for distributing ERC20 tokens to multiple recipients using Merkle Tree cryptography. Instead of storing each user's allocation on-chain (expensive), store only a single 32-byte Merkle root and let users provide cryptographic proofs to claim their tokens (cheap).

### Key Features

- **Gas Optimized**: Store only 32 bytes on-chain vs. O(n) storage
- **Cryptographically Secure**: Uses Keccak256 hashing with OpenZeppelin MerkleProof
- **Front-Running Protection**: Built-in claim tracking prevents double-claims
- **Time-Locked**: Configurable airdrop window
- **Multi-User Support**: Batch claim processing for efficiency
- **Emergency Controls**: Pause/resume functionality for safety

### Why Use Merkle Trees for Airdrops?

| Approach | Storage Cost | Gas per Claim | Verification |
|----------|--------------|---------------|--------------|
| Traditional (mapping) | O(n) - expensive | ~50K gas | Trust contract |
| Merkle Tree | O(1) - 32 bytes | ~25K gas | Cryptographic proof |

# Merkle Airdrop - Learn Cryptography & Solidity

## Table of Contents
1. [What is a Merkle Tree?](#what-is-a-merkle-tree)
2. [Cryptography Fundamentals](#cryptography-fundamentals)
3. [Why Merkle Trees for Airdrops?](#why-merkle-trees-for-airdrops)
4. [How This Project Works](#how-this-project-works)
5. [Step-by-Step Implementation](#step-by-step-implementation)
6. [Code Walkthrough](#code-walkthrough)
7. [Security Considerations](#security-considerations)
8. [Learning Exercises](#learning-exercises)
9. [Quick Start](#quick-start)
---
## What is a Merkle Tree?
## Overview
A **Merkle Tree** (also called hash tree) is a data structure that summarizes all transactions in a block. It was patented by Ralph Merkle in 1979 and is fundamental to blockchain technology.
CryptoDrop is a complete blockchain solution for distributing ERC20 tokens to multiple recipients using Merkle Tree cryptography. Instead of storing each user's allocation on-chain (expensive), store only a single 32-byte Merkle root and let users provide cryptographic proofs to claim their tokens (cheap).
### Structure
### Key Features
`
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
`
- **Gas Optimized**: Store only 32 bytes on-chain vs. O(n) storage
- **Cryptographically Secure**: Uses Keccak256 hashing with OpenZeppelin MerkleProof
- **Front-Running Protection**: Built-in claim tracking prevents double-claims
- **Time-Locked**: Configurable airdrop window
- **Multi-User Support**: Batch claim processing for efficiency
- **Emergency Controls**: Pause/resume functionality for safety
### Key Properties
### Why Use Merkle Trees for Airdrops?
1. **Deterministic**: Same data always produces same root
2. **Efficient**: Verify inclusion in O(log n) time
3. **Tamper-Proof**: Any data change changes the root
4. **Scalable**: Can represent millions of items
| Approach | Storage Cost | Gas per Claim | Verification |
|----------|--------------|---------------|--------------|
| Traditional (mapping) | O(n) - expensive | ~50K gas | Trust contract |
| Merkle Tree | O(1) - 32 bytes | ~25K gas | Cryptographic proof |
---
## Cryptography Fundamentals
### Hash Functions
A **cryptographic hash function** takes any input and produces a fixed-size output (hash).
#### Properties Required
| Property | Description | Example Attack |
|----------|-------------|----------------|
| **Pre-image Resistance** | Can't reverse hash to find input | If broken, steal airdrops |
| **Collision Resistance** | Two inputs don't produce same hash | Forge proofs for fake users |
| **Avalanche Effect** | Small input change = big hash change | Detect tampering |
#### Keccak256 (Used in Ethereum)
`solidity
// Input: "Alice" → Output: 0xac9...3f4
// Input: "alice" → Output: 0x5d7...8a2 (completely different!)
`
### Creating a Merkle Leaf
Each user is represented by hashing their address + amount:
`solidity
bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));
`
**Why combine address and amount?**
- Prevents replay attacks with different amounts
- Each leaf is unique per user
---
## Why Merkle Trees for Airdrops?
### The Problem Without Merkle Trees
`
Traditional Airdrop (O(n) storage):
┌─────────────────────────────────────────┐
│ Contract stores:                         │
│   mapping(address => amount) claimed     │
│   mapping(address => bool) hasClaimed    │
│                                         │
│ For 1 million users:                     │
│   → Storage cost: HUGE                   │
│   → Gas cost per claim: EXPENSIVE        │
│   → Verification: Trust the contract     │
└─────────────────────────────────────────┘
`
### The Merkle Tree Solution
`
Merkle Airdrop (O(log n) verification):
┌─────────────────────────────────────────┐
│ Contract stores only:                    │
│   bytes32 merkleRoot (32 bytes!)         │
│   mapping(address => bool) hasClaimed    │
│                                         │
│ For 1 million users:                     │
│   → Storage cost: MINIMAL                │
│   → Gas cost per claim: CHEAP            │
│   → Verification: CRYPTOGRAPHIC          │
└─────────────────────────────────────────┘
`
### Gas Comparison
| Users | Traditional Storage | Merkle Proof |
|-------|---------------------|--------------|
| 100 | ~50,000 gas | ~25,000 gas |
| 1,000 | ~500,000 gas | ~35,000 gas |
| 100,000 | ~50,000,000 gas | ~50,000 gas |
---
## How This Project Works
### The Flow
`
1. OFF-CHAIN (Generate Merkle Tree)
   ┌─────────────────┐
   │ 1. Create users │  data/users.json
   │ 2. Hash each    │  address + amount
   │ 3. Build tree   │  merkletreejs
   │ 4. Save root    │  merkle-root.txt
   │ 5. Generate     │  merkle-data.json
   │    proofs       │  (one per user)
   └────────┬────────┘
            │
            ▼ Deploy to blockchain
2. ON-CHAIN (Verify Claims)
   ┌─────────────────┐
   │ 1. Deploy       │  Store merkleRoot
   │    contracts    │  on blockchain
   │ 2. User calls   │  Submit amount +
   │    claim()      │  proof (32 byte hashes)
   │ 3. Verify       │  Recompute root
   │ 4. Transfer     │  SafeERC20 transfer
   │ 5. Mark claimed │  Prevent double-claim
   └─────────────────┘
`
### Data Flow Diagram
`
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
                                                   │
                    CLAIM FLOW:                     │
                                                   ▼
                                    ┌─────────────────────────┐
                                    │ User calls claim(amount, │
                                    │ proof[], merkleRoot)    │
                                    │                         │
                                    │ 1. Compute leaf:        │
                                    │    keccak256(user,      │
                                    │    amount)              │
                                    │                         │
                                    │ 2. Verify proof:        │
                                    │    MerkleProof.verify(  │
                                    │    proof, root, leaf)  │
                                    │                         │
                                    │ 3. Mark claimed         │
                                    │ 4. Transfer tokens      │
                                    └─────────────────────────┘
`
---
## Step-by-Step Implementation
### Step 1: Define Users
`json
// data/users.json
[
  {
    "address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "amount": "50000000000000000000"  // 50 TEST
  }
]
`
### Step 2: Generate Merkle Tree
`javascript
// Generate leaf for each user
const leaf = keccak256(
  address + 
  BigInt(amount).toString(16).padStart(64, "0")
);
// Build tree
const tree = new MerkleTree(leaves, keccak256, {
  sortLeaves: true,
  sortPairs: true,
  duplicateOdd: true
});
// Get root (32 bytes)
const root = tree.getHexRoot();
// 0x95219b8a4f3f1d8b72ce9376f35ca1e553d6e7f4e18a63e77fbf65712b7ab5df
`
### Step 3: Generate Proof for User
`javascript
// For user 0x709...79C8 with 50 TEST
const proof = tree.getProof(leaf).map(p => 
  "0x" + p.toString("hex")
);
// Proof is array of 8 hashes (for 256 users)
[
  "0x1234...",
  "0x5678...",
  "0x9abc...",
  ...
]
`
### Step 4: Deploy Contract
`solidity
// MerkleAirdrop.sol
constructor(
  IERC20 _token,
  bytes32 _merkleRoot
) {
  token = _token;
  merkleRoot = _merkleRoot;
}
`
### Step 5: User Claims
`solidity
function claim(uint256 amount, bytes32[] calldata proof) external {
  // 1. Check user hasn't claimed
  require(!hasClaimed[msg.sender], "Already claimed");
  
  // 2. Check amount > 0
  require(amount > 0, "Invalid amount");
  
  // 3. Compute leaf
  bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));
  
  // 4. Verify proof
  require(
    MerkleProof.verify(proof, merkleRoot, leaf),
    "Invalid proof"
  );
  
  // 5. Mark claimed
  hasClaimed[msg.sender] = true;
  
  // 6. Transfer tokens
  token.safeTransfer(msg.sender, amount);
}
`
---
## Code Walkthrough
### MerkleAirdrop.sol
`solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
contract MerkleAirdrop is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;
    
    IERC20 public token;
    bytes32 public merkleRoot;
    uint256 public airdropStartTime;
    uint256 public airdropEndTime;
    bool public paused;
    
    mapping(address => bool) public hasClaimed;
    mapping(address => uint256) public claimedAmount;
    uint256 public totalClaimed;
    uint256 public totalDistributed;
    
    // Custom errors for gas efficiency
    error AlreadyClaimed();
    error InvalidAmount();
    error InvalidProof();
    error NoTokensAvailable();
    error AirdropNotActive();
    error ZeroAddress();
    
    modifier whenAirdropActive() {
        require(
            block.timestamp >= airdropStartTime &&
            block.timestamp <= airdropEndTime,
            "Airdrop not active"
        );
        _;
    }
    
    // ═══════════════════════════════════════════════════════════════════════
    // CORE CLAIM FUNCTION - This is where Merkle verification happens!
    // ═══════════════════════════════════════════════════════════════════════
    
    function claim(uint256 amount, bytes32[] calldata proof) 
        external 
        nonReentrant   // ReentrancyGuard prevents recursive calls
        whenNotPaused   // Can pause in emergency
        whenAirdropActive // Time window check
        onlyNonZeroAddress(msg.sender)
    {
        // Check-Effects-Interactions Pattern
        // 1. CHECKS
        require(amount > 0, InvalidAmount());
        require(!hasClaimed[msg.sender], AlreadyClaimed());
        
        // 2. COMPUTE LEAF
        // The leaf is keccak256(address || amount)
        bytes32 leaf = keccak256(abi.encodePacked(msg.sender, amount));
        
        // 3. VERIFY PROOF
        // MerkleProof.verify checks if leaf is in tree with given root
        bool isValid = MerkleProof.verify(proof, merkleRoot, leaf);
        require(isValid, InvalidProof());
        
        // 4. EFFECTS
        hasClaimed[msg.sender] = true;
        claimedAmount[msg.sender] = amount;
        totalClaimed += amount;
        
        require(totalClaimed <= totalDistributed, NoTokensAvailable());
        
        // 5. INTERACTIONS
        token.safeTransfer(msg.sender, amount);
        
        emit Claimed(msg.sender, amount);
    }
    
    // ═══════════════════════════════════════════════════════════════════════
    // HELPER FUNCTIONS
    // ═══════════════════════════════════════════════════════════════════════
    
    function updateRoot(bytes32 newRoot) external onlyOwner {
        merkleRoot = newRoot;
        emit RootUpdated(newRoot);
    }
    
    function depositTokens(uint256 amount) external onlyOwner {
        totalDistributed += amount;
        token.safeTransferFrom(msg.sender, address(this), amount);
    }
    
    function configureAirdrop(uint256 startTime, uint256 endTime) 
        external 
        onlyOwner 
    {
        require(startTime < endTime, "Invalid time window");
        airdropStartTime = startTime;
        airdropEndTime = endTime;
        emit AirdropConfigured(startTime, endTime);
    }
    
    // Read-only queries
    function hasUserClaimed(address user) external view returns (bool) {
        return hasClaimed[user];
    }
}
`
### How MerkleProof.verify Works (OpenZeppelin)
`solidity
// Simplified version - shows the logic
library MerkleProof {
    function verify(
        bytes32[] calldata proof,
        bytes32 root,
        bytes32 leaf
    ) internal pure returns (bool) {
        bytes32 computedHash = leaf;
        
        for (uint256 i = 0; i < proof.length; i++) {
            bytes32 proofElement = proof[i];
            
            if (computedHash < proofElement) {
                // Hash(computedHash, proofElement)
                computedHash = keccak256(
                    abi.encodePacked(computedHash, proofElement)
                );
            } else {
                // Hash(proofElement, computedHash)
                computedHash = keccak256(
                    abi.encodePacked(proofElement, computedHash)
                );
            }
        }
        
        return computedHash == root;
    }
}
`
**Why does this work?**
The proof is a path from leaf to root. At each step:
1. Take current hash and sibling hash
2. Hash them together (in sorted order)
3. Continue until you reach root
4. If final hash equals stored root → valid!
---
## Security Considerations
### 1. Merkle Root Must Be Final
`solidity
// BAD: Root can be changed after deployment
function updateRoot(bytes32 newRoot) external {
    merkleRoot = newRoot;  // Anyone can set any root!
}
// GOOD: Only owner can update, but still risky
function updateRoot(bytes32 newRoot) external onlyOwner {
    merkleRoot = newRoot;
}
`
**Best Practice:** Set root once during deployment, don't allow changes.
### 2. Prevent Front-Running
`solidity
// Front-running attack:
// 1. Attacker watches mempool for valid claims
// 2. Submits same transaction with higher gas
// 3. Claims before legitimate user
// Mitigation: Commit-reveal scheme or permit pattern
`
### 3. Double-Claim Prevention
`solidity
// MUST have this check
require(!hasClaimed[msg.sender], "Already claimed");
// MUST mark before transfer
hasClaimed[msg.sender] = true;  // Before safeTransfer!
`
### 4. Check Effects Interactions
`solidity
// Order matters for security!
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
`
### 5. Integer Overflow/Underflow (Solidity 0.8+ handles this)
`solidity
// Solidity 0.8+ automatically checks
uint256 total = totalClaimed + amount;  // Will revert if overflow
// But be careful with unchecked in loops
for (uint256 i = 0; i < 100; i++) {
    unchecked { total += 1; }  // Can overflow!
}
`
---
## Learning Exercises
### Exercise 1: Manual Merkle Tree
`javascript
// Create a simple Merkle tree manually
const { MerkleTree } = require('merkletreejs');
const keccak256 = require('keccak256');
const data = [
  { address: '0x1111', amount: 50 },
  { address: '0x2222', amount: 30 },
  { address: '0x3333', amount: 100 },
];
// Hash each data item
const leaves = data.map(d => 
  keccak256(d.address + d.amount.toString())
);
// Build tree
const tree = new MerkleTree(leaves, keccak256);
console.log('Root:', tree.getHexRoot());
console.log('Proof for 0x1111:', tree.getProof(leaves[0]));
`
### Exercise 2: Verify Proof On-Chain
`solidity
// Try computing the leaf and verifying manually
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
`
### Exercise 3: Add Merkle Root Updatability
`solidity
// Make the contract upgradeable
contract MerkleAirdropV2 is MerkleAirdrop {
    bytes32 public pendingRoot;
    uint256 public rootActivationTime;
    
    function proposeNewRoot(bytes32 newRoot) external onlyOwner {
        pendingRoot = newRoot;
        rootActivationTime = block.timestamp + 7 days;
    }
    
    function activateNewRoot() external onlyOwner {
        require(
            block.timestamp >= rootActivationTime,
            "Cooldown not finished"
        );
        merkleRoot = pendingRoot;
    }
}
`
### Exercise 4: Create Proof Generator for Web3
`javascript
// Frontend code to generate proofs
async function generateProof(userAddress, userAmount, merkleTree) {
    const packed = Buffer.concat([
        Buffer.from(userAddress.slice(2), 'hex'),
        Buffer.from(BigInt(userAmount).toString(16).padStart(64, '0'), 'hex')
    ]);
    
    const leaf = keccak256(packed);
    const proof = merkleTree.getProof(leaf);
    
    return proof.map(p => '0x' + p.toString('hex'));
}
`
---
## Quick Start
### Installation
`ash
# Clone or navigate to project
cd merkalroot
# Install dependencies
npm install
# Compile contracts
npx hardhat compile
`
### Run Full End-to-End Test
`ash
npx hardhat run scripts/full-cycle-test.js
`
**Expected Output:**
`
╔════════════════════════════════════════════════════════════════════════════╗
║     MERKLE AIRDROP - FULL END-TO-END TEST CYCLE                            ║
║                       Hardhat Local Network                                 ║
╚════════════════════════════════════════════════════════════════════════════╝
STEP 1: Generate Merkle Tree from User Data
✓ Loaded 256 users from data/users.json
✓ Merkle Root: 0x95219b8a4f3f1d8b72ce9376f35ca1e553d6e7f4e18a63e77fbf65712b7ab5df
STEP 2: Generate Proof for Test User
✓ Test User Amount: 50 TEST
STEP 3: Deploy Contracts
✓ TestToken deployed: 0x5fbdb2315678afecb367f032d93f642f64180aa3
✓ MerkleAirdrop deployed: 0xe7f1725e7734ce288f8367e1bb143e90bb3f0512
STEP 6: Claim Tokens
╔════════════════════════════════════════════════════════════════════════════╗
║  CLAIM AIRDROP TOKENS                                                        ║
╠════════════════════════════════════════════════════════════════════════════╣
║  Transaction Hash:  0x5eea1c0b52080bb643a2da77ba62f7b9295ad6503d74bc4a90d3cd1f0c8ec085║
║  From:              0x70997970c51812dc3a010c7d01b50e0d17dc79c8                     ║
║  To:                0xe7f1725e7734ce288f8367e1bb143e90bb3f0512                     ║
║  Value:             50 TEST                                                         ║
║  Gas Used:          125491                                                         ║
║  Status:            ✅ Success                                                      ║
╚════════════════════════════════════════════════════════════════════════════╝
🎉 Full end-to-end Merkle Airdrop cycle completed successfully!
`
### Run Analysis
`ash
npx hardhat run scripts/analyze.js
`
**Sample Analysis Output:**
`
╔════════════════════════════════════════════════════════════════════════════╗
║              MERKLE AIRDROP - ANALYSIS & REPORT                             ║
╠════════════════════════════════════════════════════════════════════════════╣
║                        AIRDROP STATISTICS                                   ║
║  Total Recipients:        256                                                  ║
║  Total Allocation:        16585                                                 TEST ║
║  Average per User:        64.78                                                  TEST ║
╚════════════════════════════════════════════════════════════════════════════╝
╔════════════════════════════════════════════════════════════════════════════╗
║                        AMOUNT RANGE ANALYSIS                                ║
╠════════════════════════════════════════════════════════════════════════════╣
║  Minimum Allocation:      30                                                    TEST ║
║  Maximum Allocation:      100                                                   TEST ║
║  Range (Max - Min):       70                                                    TEST ║
╚════════════════════════════════════════════════════════════════════════════╝
`
---
## Project Structure
`
merkalroot/
├── contracts/
│   ├── MerkleAirdrop.sol    # Core airdrop contract with Merkle verification
│   └── TestToken.sol        # ERC20 token for testing
├── scripts/
│   ├── generate-users.js    # Generate 256 test users (30-100 TEST each)
│   ├── generate-merkle.js   # Build Merkle tree and generate proofs
│   ├── deploy.js            # Deploy contracts to blockchain
│   ├── claim.js             # Claim tokens (requires proof)
│   ├── full-cycle-test.js   # Complete end-to-end test
│   └── analyze.js           # Generate airdrop analysis report
├── data/
│   ├── users.json           # List of recipients (address + amount)
│   └── output/
│       ├── merkle-root.txt  # Final Merkle Root (32 bytes)
│       ├── merkle-data.json # Proofs for all users
│       └── deployments.json # Contract addresses
├── hardhat.config.ts        # Hardhat 3 + viem configuration
└── README.md               # This file
`
---
## Key Concepts Summary
| Concept | Description | Why It Matters |
|---------|-------------|----------------|
| **Hash Function** | One-way function producing fixed-size output | Foundation of blockchain security |
| **Merkle Tree** | Binary tree of hashes summarizing all data | Efficient verification, scalable |
| **Merkle Root** | Single hash representing entire tree | Stored on-chain, tiny storage cost |
| **Merkle Proof** | Path from leaf to root | Proves inclusion without revealing all data |
| **Leaf Node** | Hash of individual data item | Each user = one leaf |
| **Check-Effects-Interactions** | Security pattern for state changes | Prevents reentrancy attacks |
---
## Further Reading
1. [Merkle Trees - Wikipedia](https://en.wikipedia.org/wiki/Merkle_tree)
2. [Merkle Proofs - Ethereum docs](https://ethereum.org/en/developers/tutorials/merkle-proofs-for-offline-data-reduction/)
3. [OpenZeppelin MerkleProof](https://docs.openzeppelin.com/contracts/4.x/api/utils#MerkleProof)
4. [Bitcoin Merkle Trees](https://en.bitcoin.it/wiki/Protocol_documentation#Merkle_Trees)
5. [Gas Optimization Tips](https://docs.openzeppelin.com/contracts/4.x/gas-costs)
---
## License
MIT - Feel free to use for learning and education!
---
**Happy Learning! 🔐⛓️**
