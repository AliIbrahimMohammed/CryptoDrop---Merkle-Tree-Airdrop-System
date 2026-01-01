import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function formatAmount(wei) {
  const amount = BigInt(wei);
  const whole = amount / 1000000000000000000n;
  const decimals = amount % 1000000000000000000n;
  const decimalStr = decimals.toString().padStart(18, "0").replace(/0+$/, "");
  if (decimalStr === "") return whole.toString();
  return whole.toString() + "." + decimalStr;
}

async function main() {
  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                    MERKLE AIRDROP - ANALYSIS & REPORT                         ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const USERS_FILE = path.join(__dirname, "../data/users.json");
  const DEPLOYMENTS_FILE = path.join(__dirname, "../data/output/deployments.json");
  const MERKLE_DATA_FILE = path.join(__dirname, "../data/output/merkle-data.json");

  if (!fs.existsSync(USERS_FILE)) {
    throw new Error("Users file not found. Run generate-users.js first.");
  }

  const users = JSON.parse(fs.readFileSync(USERS_FILE, "utf8"));

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                        AIRDROP STATISTICS                                   ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");

  const totalUsers = users.length;
  let totalAllocation = 0n;
  const amountCounts = {};

  users.forEach((user) => {
    totalAllocation += BigInt(user.amount);
    const amount = formatAmount(user.amount);
    amountCounts[amount] = (amountCounts[amount] || 0) + 1;
  });

  console.log("║  Total Recipients:        " + totalUsers.toString().padEnd(53) + "║");
  console.log("║  Total Allocation:        " + formatAmount(totalAllocation).padEnd(53) + " TEST ║");
  console.log("║  Average per User:        " + formatAmount(totalAllocation / BigInt(totalUsers)).padEnd(53) + " TEST ║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                      ALLOCATION DISTRIBUTION                               ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");

  const sortedAmounts = Object.entries(amountCounts)
    .sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));

  sortedAmounts.forEach(([amount, count]) => {
    const bar = "█".repeat(Math.min(count, 30));
    console.log("║  " + amount.padEnd(15) + " TEST  │ " + bar.padEnd(30) + " │ " + count.toString().padEnd(5) + " users ║");
  });

  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  const amounts = users.map((u) => BigInt(u.amount));
  const minAmount = amounts.reduce((a, b) => (a < b ? a : b));
  const maxAmount = amounts.reduce((a, b) => (a > b ? a : b));

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                        AMOUNT RANGE ANALYSIS                                ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");
  console.log("║  Minimum Allocation:      " + formatAmount(minAmount).padEnd(53) + " TEST ║");
  console.log("║  Maximum Allocation:      " + formatAmount(maxAmount).padEnd(53) + " TEST ║");
  console.log("║  Range (Max - Min):       " + formatAmount(maxAmount - minAmount).padEnd(53) + " TEST ║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  if (fs.existsSync(DEPLOYMENTS_FILE)) {
    const deployments = JSON.parse(fs.readFileSync(DEPLOYMENTS_FILE, "utf8"));

    console.log("╔════════════════════════════════════════════════════════════════════════════╗");
    console.log("║                       DEPLOYMENT INFORMATION                                ║");
    console.log("╠════════════════════════════════════════════════════════════════════════════╣");
    console.log("║  Network:             " + (deployments.network || "hardhat").padEnd(53) + "║");

    const deployerShort = deployments.deployer
      ? deployments.deployer.substring(0, 20) + "..." + deployments.deployer.slice(-8)
      : "N/A";
    const testTokenShort = deployments.testToken
      ? deployments.testToken.substring(0, 20) + "..." + deployments.testToken.slice(-8)
      : "N/A";
    const airdropShort = deployments.merkleAirdrop
      ? deployments.merkleAirdrop.substring(0, 20) + "..." + deployments.merkleAirdrop.slice(-8)
      : "N/A";
    const rootShort = deployments.merkleRoot
      ? deployments.merkleRoot.substring(0, 20) + "..." + deployments.merkleRoot.slice(-10)
      : "N/A";

    console.log("║  Deployer:            " + deployerShort.padEnd(53) + "║");
    console.log("║  TestToken:           " + testTokenShort.padEnd(53) + "║");
    console.log("║  MerkleAirdrop:       " + airdropShort.padEnd(53) + "║");
    console.log("║  Merkle Root:         " + rootShort.padEnd(53) + "║");

    if (deployments.timestamp) {
      console.log("║  Deployed At:         " + new Date(deployments.timestamp).toLocaleString().padEnd(53) + "║");
    }
    console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");
  }

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                       USER BREAKDOWN (Top 20)                               ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");

  const sortedUsers = [...users]
    .sort((a, b) => Number(BigInt(b.amount) - BigInt(a.amount)))
    .slice(0, 20);

  sortedUsers.forEach((user, i) => {
    const rank = (i + 1).toString().padStart(3);
    const address = user.address.substring(0, 14) + "..." + user.address.substring(38);
    const amount = formatAmount(user.amount).padStart(15);
    console.log("║  #" + rank + " │ " + address + " │ " + amount + " TEST ║");
  });

  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  const uniqueAddresses = new Set(users.map((u) => u.address.toLowerCase()));
  const duplicateAddresses = totalUsers - uniqueAddresses.size;

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                         DATA QUALITY CHECK                                  ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");
  console.log("║  Unique Addresses:        " + uniqueAddresses.size.toString().padEnd(53) + "║");
  console.log("║  Duplicate Addresses:     " + duplicateAddresses.toString().padEnd(53) + "║");
  console.log("║  Data Quality:            " + (duplicateAddresses === 0 ? "✅ PASS" : "⚠️  WARN").padEnd(53) + "║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  const totalSupply = BigInt("1000000000000000000000000");
  const percentage = (totalAllocation * 100n) / totalSupply;

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                      SUPPLY ANALYSIS                                        ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");
  console.log("║  Airdrop Total:           " + formatAmount(totalAllocation).padEnd(53) + " TEST ║");
  console.log("║  Max Token Supply:        " + formatAmount(totalSupply).padEnd(53) + " TEST ║");

  const percentageStr = (percentage / 100n).toString() + "." + (percentage % 100n).toString().padStart(2, "0") + "%";
  console.log("║  Airdrop Percentage:      " + percentageStr.padEnd(54) + "║");
  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  console.log("╔════════════════════════════════════════════════════════════════════════════╗");
  console.log("║                      MERKLE TREE STATISTICS                                 ║");
  console.log("╠════════════════════════════════════════════════════════════════════════════╣");

  if (fs.existsSync(MERKLE_DATA_FILE)) {
    const merkleData = JSON.parse(fs.readFileSync(MERKLE_DATA_FILE, "utf8"));
    const proofs = Object.values(merkleData.proofs || {});

    const proofLengths = proofs.map((p) => p.proof?.length || 0);
    const avgProofLength = proofLengths.reduce((a, b) => a + b, 0) / proofLengths.length;
    const maxProofLength = Math.max(...proofLengths);

    const rootShort = merkleData.merkleRoot
      ? merkleData.merkleRoot.substring(0, 20) + "..." + merkleData.merkleRoot.slice(-10)
      : "N/A";

    console.log("║  Merkle Root:             " + rootShort.padEnd(53) + "║");
    console.log("║  Total Proofs Generated:  " + proofs.length.toString().padEnd(53) + "║");
    console.log("║  Average Proof Length:    " + avgProofLength.toFixed(1).toString().padEnd(53) + " nodes ║");
    console.log("║  Max Proof Length:        " + maxProofLength.toString().padEnd(53) + " nodes ║");
  } else {
    console.log("║  Merkle data file not found. Run generate-merkle.js first.                              ║");
  }

  console.log("╚════════════════════════════════════════════════════════════════════════════╝\n");

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                              REPORT COMPLETE                                  ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");
}

main().catch(console.error);
