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

async function main() {
  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                      MERKLE AIRDROP DEPLOYMENT                               ");
  console.log("                         Hardhat Local Network                                 ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const MERKLE_ROOT_FILE = path.join(__dirname, "../data/output/merkle-root.txt");

  if (!fs.existsSync(MERKLE_ROOT_FILE)) {
    throw new Error(
      "Merkle root not found. Run 'npx hardhat run scripts/generate-merkle.js' first."
    );
  }

  const merkleRoot = fs.readFileSync(MERKLE_ROOT_FILE, "utf8").trim();
  console.log(`📋 Merkle Root: ${merkleRoot}\n`);

  const { viem } = await hre.network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();

  console.log(`👤 Deployer: ${deployer.account.address}\n`);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 1: Deploy TestToken Contract");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const testToken = await viem.deployContract("TestToken", []);
  printContractDeployment("TestToken", testToken.address, "[]");

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 2: Deploy MerkleAirdrop Contract");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const constructorData = `TestToken: ${testToken.address}, MerkleRoot: ${merkleRoot.substring(0, 20)}...`;
  const airdrop = await viem.deployContract("MerkleAirdrop", [
    testToken.address,
    merkleRoot,
  ]);
  printContractDeployment("MerkleAirdrop", airdrop.address, constructorData);

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 3: Mint Tokens to Deployer");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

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

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 4: Approve Tokens for Airdrop Contract");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const approveHash = await testToken.write.approve([
    airdrop.address,
    100000n * 1000000000000000000n,
  ]);
  const approveReceipt = await publicClient.waitForTransactionReceipt({ hash: approveHash });
  printTransaction(
    approveHash,
    "APPROVE TOKENS",
    deployer.account.address,
    testToken.address,
    "100,000 TEST",
    "approve(address,uint256)",
    approveReceipt.gasUsed,
    approveReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("STEP 5: Deposit Tokens to Airdrop Contract");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");

  const depositHash = await airdrop.write.depositTokens([
    100000n * 1000000000000000000n,
  ]);
  const depositReceipt = await publicClient.waitForTransactionReceipt({ hash: depositHash });
  printTransaction(
    depositHash,
    "DEPOSIT TOKENS TO AIRDROP",
    deployer.account.address,
    airdrop.address,
    "100,000 TEST",
    "depositTokens(uint256)",
    depositReceipt.gasUsed,
    depositReceipt.status === "success" ? "✅ Success" : "❌ Failed"
  );

  const deploymentInfo = {
    network: "hardhat",
    testToken: testToken.address,
    merkleAirdrop: airdrop.address,
    merkleRoot: merkleRoot,
    deployer: deployer.account.address,
    timestamp: new Date().toISOString(),
  };

  const outputDir = path.join(__dirname, "../data/output");
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const deploymentsFile = path.join(outputDir, "deployments.json");
  fs.writeFileSync(deploymentsFile, JSON.stringify(deploymentInfo, null, 2));

  console.log("═══════════════════════════════════════════════════════════════════════════════");
  console.log("                         DEPLOYMENT SUMMARY                                    ");
  console.log("═══════════════════════════════════════════════════════════════════════════════\n");
  console.log(`╔════════════════════════════════════════════════════════════════════════════╗`);
  console.log(`║  Contract                  Address                                Status   ║`);
  console.log(`╠════════════════════════════════════════════════════════════════════════════╣`);
  console.log(`║  TestToken      ${testToken.address.padEnd(40)}                    ✅ Deployed ║`);
  console.log(`║  MerkleAirdrop  ${airdrop.address.padEnd(40)}                    ✅ Deployed ║`);
  console.log(`╚════════════════════════════════════════════════════════════════════════════╝`);
  console.log(`\n📁 Deployment info saved to: ${deploymentsFile}`);
  console.log(`\n🎉 Deployment Complete!\n`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error.message);
    process.exit(1);
  });
