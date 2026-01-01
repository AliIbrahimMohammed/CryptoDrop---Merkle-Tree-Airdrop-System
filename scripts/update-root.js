import hre from "hardhat";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function main() {
  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                    UPDATE MERKLE ROOT                                          ");
  console.log("                         Hardhat Local Network                                 ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const DEPLOYMENTS_FILE = path.join(__dirname, "../data/output/deployments.json");
  const MERKLE_ROOT_FILE = path.join(__dirname, "../data/output/merkle-root.txt");

  if (!fs.existsSync(DEPLOYMENTS_FILE)) {
    throw new Error(
      "Deployments not found. Run 'npx hardhat run scripts/deploy.js' first."
    );
  }

  if (!fs.existsSync(MERKLE_ROOT_FILE)) {
    throw new Error(
      "Merkle root not found. Run 'npx hardhat run scripts/generate-merkle.js' first."
    );
  }

  const deployments = JSON.parse(fs.readFileSync(DEPLOYMENTS_FILE, "utf8"));
  const newMerkleRoot = fs.readFileSync(MERKLE_ROOT_FILE, "utf8").trim();

  console.log(`📋 Current Merkle Root: ${deployments.merkleRoot}`);
  console.log(`📋 New Merkle Root:     ${newMerkleRoot}\n`);

  const { viem } = await hre.network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();

  console.log(`👤 Deployer: ${deployer.account.address}\n`);

  const airdrop = await viem.getContractAt(
    "MerkleAirdrop",
    deployments.merkleAirdrop
  );

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("UPDATING MERKLE ROOT");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const updateHash = await airdrop.write.updateRoot([newMerkleRoot]);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: updateHash });

  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  UPDATE MERKLE ROOT                                                            ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  Transaction Hash:  ${updateHash.padEnd(63)}║`);
  console.log(`║  From:              ${deployer.account.address.padEnd(63)}║`);
  console.log(`║  To:                ${airdrop.address.padEnd(63)}║`);
  console.log(`║  Gas Used:          ${receipt.gasUsed.toString().padEnd(63)}║`);
  console.log(`║  Status:            ${(receipt.status === "success" ? "✅ Success" : "❌ Failed").padEnd(63)}║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);

  deployments.merkleRoot = newMerkleRoot;
  fs.writeFileSync(DEPLOYMENTS_FILE, JSON.stringify(deployments, null, 2));

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                         UPDATE SUMMARY                                         ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Contract:           ${airdrop.address.padEnd(54)}║`);
  console.log(`║  New Merkle Root:    ${newMerkleRoot.substring(0, 40).padEnd(54)}...║`);
  console.log(`║  Transaction Hash:   ${updateHash.substring(0, 40).padEnd(40)}...║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝\n`);
  console.log(`🎉 Merkle Root Updated Successfully!\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Update failed:", error.message);
    process.exit(1);
  });
