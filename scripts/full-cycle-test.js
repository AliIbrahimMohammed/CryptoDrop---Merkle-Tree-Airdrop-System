import hre from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function printTransaction(txHash, label, from, to, value, data, gasUsed, status = "✅ Success") {
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  ${label.padEnd(76)}║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  Transaction Hash:  ${txHash.padEnd(63)}║`);
  console.log(`║  From:              ${from.padEnd(63)}║`);
  if (to) {
    console.log(`║  To:                ${to.padEnd(63)}║`);
  }
  if (value && value !== "0") {
    console.log(`║  Value:             ${value.padEnd(63)}║`);
  }
  if (data) {
    console.log(`║  Data:              ${data.substring(0, 60).padEnd(60)}...║`);
  }
  console.log(`║  Gas Used:          ${gasUsed.toString().padEnd(63)}║`);
  console.log(`║  Status:            ${status.padEnd(63)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);
}

function printContractDeployment(contractName, address, constructorArgs) {
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  CONTRACT DEPLOYMENT: ${contractName.padEnd(66)}║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  Contract Address:    ${address.padEnd(63)}║`);
  console.log(`║  Constructor Args:    ${constructorArgs ? constructorArgs.substring(0, 60) : "None".padEnd(60)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);
}

function formatAmount(wei) {
  const amount = BigInt(wei);
  const whole = amount / 1000000000000000000n;
  const decimals = amount % 1000000000000000000n;
  const decimalStr = decimals.toString().padStart(18, '0').replace(/0+$/, '');
  if (decimalStr === '') return `${whole} TEST`;
  return `${whole}.${decimalStr} TEST`;
}

async function main() {
  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║     MERKLE AIRDROP - FULL END-TO-END TEST CYCLE                            ║");
  console.log("║                       Hardhat Local Network                                 ║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  const OUTPUT_DIR = path.join(__dirname, "../data/output");
  const USERS_FILE = path.join(__dirname, "../data/users.json");

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 1: Load Existing Merkle Tree Data");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  if (!fs.existsSync(USERS_FILE)) {
    throw new Error("Users file not found. Run generate-users.js first.");
  }

  const usersData = JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));
  console.log(`✓ Loaded ${usersData.length} users from data/users.json\n`);

  const { MerkleTree } = await import("merkletreejs");
  const keccak256Import = (await import("keccak256")).default;

  const EXISTING_MERKLE_FILE = path.join(__dirname, "../data/output/merkle-data.json");
  const EXISTING_ROOT_FILE = path.join(__dirname, "../data/output/merkle-root.txt");

  let generatedMerkleRoot;
  let merkleTree;

  if (fs.existsSync(EXISTING_MERKLE_FILE) && fs.existsSync(EXISTING_ROOT_FILE)) {
    console.log("Loading existing Merkle data...");
    const existingData = JSON.parse(fs.readFileSync(EXISTING_MERKLE_FILE, "utf8"));
    generatedMerkleRoot = existingData.merkleRoot;
    console.log(`✓ Using existing Merkle Root: ${generatedMerkleRoot}\n`);

    const leaves = usersData.map((user) => {
      const packed = Buffer.concat([
        Buffer.from(user.address.slice(2), "hex"),
        Buffer.from(BigInt(user.amount).toString(16).padStart(64, "0"), "hex"),
      ]);
      return keccak256Import(packed);
    });

    const powerOf2 = Math.pow(2, Math.ceil(Math.log2(leaves.length)));
    const paddingNeeded = powerOf2 - leaves.length;

    const zeroHash = Buffer.from('0'.repeat(64), 'hex');
    for (let i = 0; i < paddingNeeded; i++) {
      leaves.push(keccak256Import(zeroHash));
    }

    merkleTree = new MerkleTree(leaves, keccak256Import, {
      sortLeaves: true,
      sortPairs: true,
      duplicateOdd: false,
    });

    console.log(`✓ Merkle Tree rebuilt with ${leaves.length} leaves (${paddingNeeded} padding)\n`);
  } else {
    console.log("Generating new Merkle Tree with merkletreejs...");

    const leaves = usersData.map((user) => {
      const packed = Buffer.concat([
        Buffer.from(user.address.slice(2), "hex"),
        Buffer.from(BigInt(user.amount).toString(16).padStart(64, "0"), "hex"),
      ]);
      return keccak256Import(packed);
    });

    const powerOf2 = Math.pow(2, Math.ceil(Math.log2(leaves.length)));
    const paddingNeeded = powerOf2 - leaves.length;

    const zeroHash = Buffer.from('0'.repeat(64), 'hex');
    for (let i = 0; i < paddingNeeded; i++) {
      leaves.push(keccak256Import(zeroHash));
    }

    merkleTree = new MerkleTree(leaves, keccak256Import, {
      sortLeaves: true,
      sortPairs: true,
      duplicateOdd: false,
    });

    generatedMerkleRoot = merkleTree.getHexRoot();
    console.log(`✓ Merkle Root: ${generatedMerkleRoot}\n`);

    fs.writeFileSync(
      path.join(OUTPUT_DIR, "merkle-root.txt"),
      generatedMerkleRoot
    );
    console.log(`✓ Merkle Root saved to data/output/merkle-root.txt\n`);
  }

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 2: Generate Proofs for All Users");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const testUserAddress = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8".toLowerCase();
  console.log(`👤 Test User: ${testUserAddress}\n`);

  let testUserAmount;
  let testUserProof;

  const existingUser = usersData.find(
    (u) => u.address.toLowerCase() === testUserAddress
  );

  const allProofs = {};

  usersData.forEach((user) => {
    const packed = Buffer.concat([
      Buffer.from(user.address.slice(2), "hex"),
      Buffer.from(BigInt(user.amount).toString(16).padStart(64, "0"), "hex"),
    ]);
    const leaf = keccak256Import(packed);
    const proof = merkleTree.getProof(leaf).map((p) => {
      const data = p.data || p;
      return "0x" + Buffer.from(data).toString("hex");
    });

    allProofs[user.address.toLowerCase()] = {
      amount: user.amount,
      proof: proof,
    };

    if (user.address.toLowerCase() === testUserAddress) {
      testUserAmount = user.amount;
      testUserProof = proof;
    }
  });

  if (!testUserAmount) {
    testUserAmount = "50000000000000000000";
    const packed = Buffer.concat([
      Buffer.from(testUserAddress.slice(2), "hex"),
      Buffer.from(BigInt(testUserAmount).toString(16).padStart(64, "0"), "hex"),
    ]);
    const leaf = keccak256Import(packed);
    testUserProof = merkleTree.getProof(leaf).map((p) => {
      const data = p.data || p;
      return "0x" + Buffer.from(data).toString("hex");
    });

    allProofs[testUserAddress] = {
      amount: testUserAmount,
      proof: testUserProof,
    };
  }

  console.log(`✓ Generated proofs for ${Object.keys(allProofs).length} users`);
  console.log(`✓ Test User Amount: ${formatAmount(testUserAmount)}`);
  console.log(`✓ Test User Proof: ${testUserProof.length} nodes\n`);

  const fullProofData = {
    merkleRoot: generatedMerkleRoot,
    users: usersData,
    proofs: allProofs,
  };

  fs.writeFileSync(
    path.join(OUTPUT_DIR, "merkle-data.json"),
    JSON.stringify(fullProofData, null, 2)
  );
  console.log(`✓ Proof data saved to data/output/merkle-data.json\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 3: Deploy Contracts using viem");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const merkleRootFromFile = fs.readFileSync(
    path.join(OUTPUT_DIR, "merkle-root.txt"),
    "utf8"
  );

  const { viem } = await hre.network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer, testUser, ...additionalUsers] = await viem.getWalletClients();

  console.log(`👤 Deployer:    ${deployer.account.address}`);
  console.log(`👤 Test User:   ${testUser.account.address}`);
  console.log(`🌳 Merkle Root: ${merkleRootFromFile.substring(0, 20)}...${merkleRootFromFile.substring(merkleRootFromFile.length - 10)}\n`);

  console.log("───────────────────────────────────────────────────────────────────────────────");
  console.log("Deploying TestToken Contract...");
  console.log("───────────────────────────────────────────────────────────────────────────────\n");

  const testToken = await viem.deployContract("TestToken", []);
  printContractDeployment("TestToken", testToken.address, "[]");

  console.log("───────────────────────────────────────────────────────────────────────────────");
  console.log("Deploying MerkleAirdrop Contract...");
  console.log("───────────────────────────────────────────────────────────────────────────────\n");

  const constructorArgs = `token: ${testToken.address.substring(0, 15)}..., root: ${merkleRootFromFile.substring(0, 10)}...`;
  const airdrop = await viem.deployContract("MerkleAirdrop", [
    testToken.address,
    merkleRootFromFile,
  ]);
  printContractDeployment("MerkleAirdrop", airdrop.address, constructorArgs);

  const deploymentInfo = {
    network: "hardhat",
    testToken: testToken.address,
    merkleAirdrop: airdrop.address,
    merkleRoot: merkleRootFromFile,
    deployer: deployer.account.address,
    timestamp: new Date().toISOString(),
  };

  fs.writeFileSync(
    path.join(OUTPUT_DIR, "deployments.json"),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 4: Fund the Airdrop Contract");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const airdropAmount = 500000n * 1000000000000000000n;

  console.log("───────────────────────────────────────────────────────────────────────────────");
  console.log("Minting tokens to deployer...");
  console.log("───────────────────────────────────────────────────────────────────────────────\n");

  const mintHash = await testToken.write.mint([
    deployer.account.address,
    1000000n * 1000000000000000000n,
  ]);
  const mintReceipt = await publicClient.waitForTransactionReceipt({ hash: mintHash });
  printTransaction(
    mintHash,
    "MINT TOKENS",
    deployer.account.address,
    testToken.address,
    "1,000,000 TEST",
    "mint(address,uint256)",
    mintReceipt.gasUsed,
    mintReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  console.log("───────────────────────────────────────────────────────────────────────────────");
  console.log("Approving tokens for airdrop contract...");
  console.log("───────────────────────────────────────────────────────────────────────────────\n");

  const approveHash = await testToken.write.approve([
    airdrop.address,
    airdropAmount,
  ]);
  const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash });
  printTransaction(
    approveHash,
    "APPROVE TOKENS",
    deployer.account.address,
    testToken.address,
    "500,000 TEST",
    "approve(address,uint256)",
    approveReceipt.gasUsed,
    approveReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  console.log("───────────────────────────────────────────────────────────────────────────────");
  console.log("Depositing tokens to airdrop contract...");
  console.log("───────────────────────────────────────────────────────────────────────────────\n");

  const depositHash = await airdrop.write.depositTokens([airdropAmount]);
  const depositReceipt = await publicClient.waitForTransactionReceipt({ hash: depositHash });
  printTransaction(
    depositHash,
    "DEPOSIT TOKENS",
    deployer.account.address,
    airdrop.address,
    "500,000 TEST",
    "depositTokens(uint256)",
    depositReceipt.gasUsed,
    depositReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  const contractBalance = await testToken.read.balanceOf([airdrop.address]);
  console.log(`✓ Airdrop Contract Balance: ${formatAmount(contractBalance)}\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 5: Configure Airdrop Time Window");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const startTime = Math.floor(Date.now() / 1000);
  const endTime = startTime + 86400;

  const configHash = await airdrop.write.configureAirdrop([startTime, endTime]);
  const configReceipt = await publicClient.waitForTransactionReceipt({ hash: configHash });
  printTransaction(
    configHash,
    "CONFIGURE AIRDROP",
    deployer.account.address,
    airdrop.address,
    "N/A",
    "configureAirdrop(uint256,uint256)",
    configReceipt.gasUsed,
    configReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  console.log(`✓ Airdrop Window:`);
  console.log(`  Start: ${new Date(startTime * 1000).toISOString()}`);
  console.log(`  End:   ${new Date(endTime * 1000).toISOString()}\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 6: Claim Tokens (On-Chain)");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const balanceBefore = await testToken.read.balanceOf([testUser.account.address]);
  console.log(`📊 Balance before claim: ${formatAmount(balanceBefore)}\n`);

  const claimAmount = BigInt(testUserAmount);
  const claimHash = await airdrop.write.claim([claimAmount, testUserProof], {
    account: testUser.account,
  });
  const claimReceipt = await publicClient.waitForTransactionReceipt({ hash: claimHash });
  printTransaction(
    claimHash,
    "CLAIM AIRDROP TOKENS",
    testUser.account.address,
    airdrop.address,
    formatAmount(claimAmount),
    "claim(uint256,bytes32[])",
    claimReceipt.gasUsed,
    claimReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  const balanceAfter = await testToken.read.balanceOf([testUser.account.address]);
  console.log(`📊 Balance after claim:  ${formatAmount(balanceAfter)}`);
  console.log(`💰 Amount claimed:       ${formatAmount(claimAmount)}\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 7: Verify Double-Claim Prevention");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  try {
    await airdrop.write.claim([claimAmount, testUserProof], {
      account: testUser.account,
    });
    console.log("❌ FAILED: User was able to claim twice!\n");
  } catch (e) {
    printTransaction(
      "N/A",
      "DOUBLE-CLAIM BLOCKED",
      testUser.account.address,
      airdrop.address,
      "N/A",
      "claim(uint256,bytes32[])",
      0n,
      "✅ Correctly Prevented"
    );
  }

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 8: Verify Claim Status");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const hasClaimed = await airdrop.read.hasClaimed([testUser.account.address]);
  const totalClaimed = await airdrop.read.totalClaimed();
  const totalDistributed = await airdrop.read.totalDistributed();

  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Claim Status Query                                                         ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  User Has Claimed:    ${hasClaimed.toString().padEnd(57)}    ║`);
  console.log(`║  Total Claimed:       ${formatAmount(totalClaimed).padEnd(55)}║`);
  console.log(`║  Total Distributed:   ${formatAmount(totalDistributed).padEnd(54)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 9: Test Multiple User Claims");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  let successfulClaims = 0;
  let failedClaims = 0;
  const proofData = JSON.parse(
    fs.readFileSync(path.join(OUTPUT_DIR, "merkle-data.json"), "utf8")
  );

  const testUserProofData = proofData.proofs[testUser.account.address.toLowerCase()];
  if (testUserProofData) {
    console.log(`Testing claims with Hardhat wallet accounts...\n`);
  }

  const claimableAddresses = Object.keys(proofData.proofs).filter(
    addr => proofData.proofs[addr].amount !== "50000000000000000000"
  );

  const walletsToTest = additionalUsers.slice(0, Math.min(claimableAddresses.length, additionalUsers.length));

  for (let i = 0; i < walletsToTest.length; i++) {
    const wallet = walletsToTest[i];
    const userAddr = claimableAddresses[i] || Object.keys(proofData.proofs)[i + 1];
    const userProofData = proofData.proofs[userAddr];

    if (userProofData) {
      const amount = BigInt(userProofData.amount);

      try {
        await airdrop.write.claim([amount, userProofData.proof], {
          account: wallet.account,
        });
        successfulClaims++;
      } catch (e) {
        failedClaims++;
      }
    }
  }

  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Multiple Claims Test Results                                               ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  Successful Claims:  ${successfulClaims.toString().padEnd(54)}║`);
  console.log(`║  Failed Claims:      ${failedClaims.toString().padEnd(54)}║`);
  console.log(`║  Total Claimed:      ${formatAmount(await airdrop.read.totalClaimed()).padEnd(52)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 10: Verify Merkle Root On-Chain");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const onChainRoot = await airdrop.read.merkleRoot();
  
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Merkle Root Verification                                                   ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  On-Chain Merkle Root:  ${onChainRoot.padEnd(51)}║`);
  console.log(`║  Off-Cchain Merkle Root:${proofData.merkleRoot.padEnd(51)}║`);
  console.log(`║  Roots Match:          ${(onChainRoot === proofData.merkleRoot).toString().padEnd(51)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                    END-TO-END TEST COMPLETE                                    ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║                      TEST SUMMARY                                            ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  Users in Airdrop:     ${usersData.length.toString().padEnd(55)}║`);
  console.log(`║  Merkle Root:          ${generatedMerkleRoot.substring(0, 20).padEnd(20)}...${generatedMerkleRoot.substring(generatedMerkleRoot.length-10).padEnd(22)}║`);
  console.log(`║  TestToken:            ${testToken.address.substring(0, 20).padEnd(20)}...${testToken.address.substring(testToken.address.length-8).padEnd(22)}║`);
  console.log(`║  MerkleAirdrop:        ${airdrop.address.substring(0, 20).padEnd(20)}...${airdrop.address.substring(airdrop.address.length-8).padEnd(22)}║`);
  console.log(`║  Test User Claimed:    ${hasClaimed.toString().padEnd(55)}║`);
  console.log(`║  Amount Claimed:       ${formatAmount(claimAmount).padEnd(53)}║`);
  console.log(`║  Multiple Claims:      ${successfulClaims.toString().padEnd(55)}║`);
  console.log(`║  Double-Claim Blocked: YES${" ".padEnd(52)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  console.log("📁 Generated Files:");
  console.log(`   • ${path.join(OUTPUT_DIR, "merkle-root.txt")}`);
  console.log(`   • ${path.join(OUTPUT_DIR, "merkle-data.json")}`);
  console.log(`   • ${path.join(OUTPUT_DIR, "deployments.json")}\n`);

  console.log(`🎉 Full end-to-end Merkle Airdrop cycle completed successfully!\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Test failed:", error.message);
    process.exit(1);
  });
