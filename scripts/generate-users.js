import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function generateRandomAddress() {
  const chars = "0123456789abcdef";
  let address = "0x";
  for (let i = 0; i < 40; i++) {
    address += chars[Math.floor(Math.random() * chars.length)];
  }
  return address;
}

function generateUsers(count) {
  const users = [];
  const amounts = [
    "30000000000000000000",
    "35000000000000000000",
    "40000000000000000000",
    "45000000000000000000",
    "50000000000000000000",
    "55000000000000000000",
    "60000000000000000000",
    "65000000000000000000",
    "70000000000000000000",
    "75000000000000000000",
    "80000000000000000000",
    "85000000000000000000",
    "90000000000000000000",
    "95000000000000000000",
    "100000000000000000000",
  ];

  const TEST_USER_ADDRESS = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

  for (let i = 0; i < count; i++) {
    let address;
    let amount = amounts[Math.floor(Math.random() * amounts.length)];
    
    if (i === 0) {
      address = TEST_USER_ADDRESS;
      amount = "50000000000000000000";
    } else {
      address = generateRandomAddress();
    }
    
    users.push({
      address: address,
      amount: amount,
    });
  }

  return users;
}

async function main() {
  const users = generateUsers(256);
  const scriptsOutputPath = path.join(__dirname, "users.json");
  const dataOutputPath = path.join(__dirname, "../data/users.json");

  fs.writeFileSync(dataOutputPath, JSON.stringify(users, null, 2));

  console.log(`Generated ${users.length} users`);
  console.log(`Copied to: ${dataOutputPath}`);

  return users;
}

main().catch(console.error);
