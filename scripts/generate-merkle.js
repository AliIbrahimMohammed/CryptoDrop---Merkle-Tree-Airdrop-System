import { MerkleTree } from 'merkletreejs';
import keccak256 from 'keccak256';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const USERS_FILE = path.join(__dirname, '../data/users.json');
const OUTPUT_DIR = path.join(__dirname, '../data/output');

function ensureDirExists(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

function loadUsers() {
    if (!fs.existsSync(USERS_FILE)) {
        throw new Error(`Users file not found: ${USERS_FILE}`);
    }
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data);
}

function nextPowerOf2(n) {
    if (n === 0) return 1;
    return Math.pow(2, Math.ceil(Math.log2(n)));
}

function generateMerkleTree(users) {
    const leaves = users.map(user => {
        const packed = Buffer.concat([
            Buffer.from(user.address.slice(2), 'hex'),
            Buffer.from(
                BigInt(user.amount).toString(16).padStart(64, '0'),
                'hex'
            )
        ]);
        return keccak256(packed);
    });

    // Pad to next power of 2 so all proofs have equal length!
    const powerOf2 = nextPowerOf2(leaves.length);
    const paddingNeeded = powerOf2 - leaves.length;

    console.log(`Users: ${leaves.length}, Padded to: ${powerOf2} (${paddingNeeded} padding nodes)\n`);

    // Add padding leaves (zero hashes - they won't be claimed)
    const zeroHash = Buffer.from('0'.repeat(64), 'hex');
    for (let i = 0; i < paddingNeeded; i++) {
        leaves.push(keccak256(zeroHash));
    }

    const tree = new MerkleTree(leaves, keccak256, {
        sortLeaves: true,
        sortPairs: true,
        duplicateOdd: false  // Already padded to power of 2!
    });

    return tree;
}

function generateProofs(tree, users) {
    const proofs = {};

    users.forEach((user) => {
        const packed = Buffer.concat([
            Buffer.from(user.address.slice(2), 'hex'),
            Buffer.from(
                BigInt(user.amount).toString(16).padStart(64, '0'),
                'hex'
            )
        ]);
        const leaf = keccak256(packed);
        const proof = tree.getProof(leaf);

        proofs[user.address.toLowerCase()] = {
            amount: user.amount,
            proof: proof.map(p => {
                // Handle both Buffer and proof object formats
                const data = p.data || p;
                return '0x' + Buffer.from(data).toString('hex')
            })
        };
    });

    return proofs;
}

function main() {
    console.log('=== Merkle Airdrop Generator ===\n');

    try {
        ensureDirExists(OUTPUT_DIR);

        console.log('Loading users from:', USERS_FILE);
        const users = loadUsers();
        console.log(`Loaded ${users.length} users\n`);

        console.log('Generating Merkle Tree...');
        const tree = generateMerkleTree(users);
        const root = tree.getHexRoot();
        console.log('Merkle Root:', root, '\n');

        console.log('Generating proofs for each user...');
        const proofs = generateProofs(tree, users);

        const output = {
            merkleRoot: root,
            users: users.map(user => ({
                address: user.address,
                amount: user.amount
            })),
            proofs: proofs
        };

        const outputFile = path.join(OUTPUT_DIR, 'merkle-data.json');
        fs.writeFileSync(outputFile, JSON.stringify(output, null, 2));
        console.log(`\nMerkle data saved to: ${outputFile}`);

        const rootFile = path.join(OUTPUT_DIR, 'merkle-root.txt');
        fs.writeFileSync(rootFile, root);
        console.log(`Merkle root saved to: ${rootFile}`);

        console.log('\n=== Summary ===');
        console.log(`Total users: ${users.length}`);
        console.log(`Merkle Root: ${root}`);
        console.log('\nProofs generated for addresses:');
        Object.keys(proofs).forEach(addr => {
            console.log(`  ${addr}: ${proofs[addr].proof.length} proof nodes`);
        });

    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
}

main();
