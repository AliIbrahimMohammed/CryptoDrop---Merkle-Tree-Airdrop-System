import hre from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function formatAmount(wei) {
  const amount = BigInt(wei);
  const whole = amount / 1000000000000000000n;
  const decimals = amount % 1000000000000000000n;
  const decimalStr = decimals.toString().padStart(18, '0').replace(/0+$/, '');
  if (decimalStr === '') return `${whole} TEST`;
  return `${whole}.${decimalStr} TEST`;
}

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

async function claimForUser(airdrop, publicClient, walletClient, userAddress, userProof, airdropAddress) {
  console.log(`\n👤 Claiming for: ${userAddress}`);
  console.log(`💰 Allocation: ${formatAmount(userProof.amount)}`);

  const claimHash = await airdrop.write.claim([
    BigInt(userProof.amount),
    userProof.proof,
  ]);

  const receipt = await publicClient.waitForTransactionReceipt({ hash: claimHash });

  printTransaction(
    claimHash,
    "CLAIM AIRDROP",
    userAddress,
    airdropAddress,
    formatAmount(userProof.amount),
    "claim(uint256,bytes32[])",
    receipt.gasUsed,
    receipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  return {
    address: userAddress,
    amount: userProof.amount,
    txHash: claimHash,
    blockNumber: receipt.blockNumber,
    gasUsed: receipt.gasUsed,
    success: receipt.status === "success"
  };
}

async function main() {
  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                       MULTI-USER MERKLE AIRDROP CLAIM                         ");
  console.log("                         Hardhat Local Network                                 ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const DEPLOYMENTS_FILE = path.join(__dirname, "../data/output/deployments.json");
  const PROOFS_FILE = path.join(__dirname, "../data/output/merkle-data.json");

  if (!fs.existsSync(DEPLOYMENTS_FILE)) {
    throw new Error(
      "Deployments not found. Run 'npx hardhat run scripts/deploy.js' first."
    );
  }

  if (!fs.existsSync(PROOFS_FILE)) {
    throw new Error(
      "Merkle data not found. Run 'npx hardhat run scripts/generate-merkle.js' first."
    );
  }

  const deployments = JSON.parse(fs.readFileSync(DEPLOYMENTS_FILE, "utf8"));
  const merkleData = JSON.parse(fs.readFileSync(PROOFS_FILE, "utf8"));

  const { viem } = await hre.network.connect();
  const publicClient = await viem.getPublicClient();

  const walletClients = await viem.getWalletClients();
  const airdrop = await viem.getContractAt(
    "MerkleAirdrop",
    deployments.merkleAirdrop
  );

  const userAddresses = walletClients.map(wc => wc.account.address.toLowerCase());
  const userCount = Math.min(userAddresses.length, 2);

  console.log(`📋 Processing ${userCount} user(s) for airdrop claims...\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("CLAIMING AIRDROP TOKENS");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const results = [];
  const skipped = [];
  let totalClaimed = 0n;

  for (let i = 0; i < userCount; i++) {
    const walletClient = walletClients[i];
    const userAddress = userAddresses[i];
    const userProof = merkleData.proofs[userAddress];

    if (!userProof) {
      console.log(`⚠️  No proof found for address: ${walletClient.account.address}, skipping...\n`);
      skipped.push(walletClient.account.address);
      continue;
    }

    const result = await claimForUser(
      airdrop,
      publicClient,
      walletClient,
      walletClient.account.address,
      userProof,
      deployments.merkleAirdrop
    );

    results.push(result);
    if (result.success) {
      totalClaimed += BigInt(result.amount);
    }
  }

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                         CLAIM SUMMARY                                         ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const successCount = results.filter(r => r.success).length;
  const failedCount = results.filter(r => !r.success).length;
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Total Users Processed: ${userCount.toString().padEnd(53)}║`);
  console.log(`║  Successful Claims:     ${successCount.toString().padEnd(53)}║`);
  console.log(`║  Failed Claims:         ${failedCount.toString().padEnd(53)}║`);
  console.log(`║  Skipped (No Proof):    ${skipped.length.toString().padEnd(53)}║`);
  console.log(`║  Total Claimed:         ${formatAmount(totalClaimed).padEnd(53)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  if (failedCount === 0 && skipped.length === 0) {
    console.log(`🎉 All ${successCount} claims successful!\n`);
  } else if (failedCount === 0) {
    console.log(`✅ ${successCount} claim(s) successful, ${skipped.length} skipped (no proof).\n`);
  } else {
    console.log(`⚠️  ${failedCount} claim(s) failed, ${skipped.length} skipped.\n`);
  }

  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  if (successCount === userCount) {
    console.log(`🎉 All ${successCount} claims successful!\n`);
  } else {
    console.log(`⚠️  ${userCount - successCount} claim(s) failed.\n`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Claim failed:", error.message);
    process.exit(1);
  });
