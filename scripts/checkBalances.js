import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

const PRIVATE_KEY = process.env.PRIVATE_KEY1;

if (!PRIVATE_KEY) {
  throw new Error("PRIVATE_KEY not found in .env");
}

// RPC endpoints
const networks = {
  "Ethereum Sepolia": process.env.SEPOLIA_RPC_URL,
  "Base Sepolia": process.env.BASE_SEPOLIA_RPC_URL,
  //   "OP Sepolia": process.env.OP_SEPOLIA_RPC_URL,
};

async function main() {
  for (const [name, rpcUrl] of Object.entries(networks)) {
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(PRIVATE_KEY, provider);

    const balance = await provider.getBalance(wallet.address);
    const ethBalance = ethers.formatEther(balance);

    console.log(`${name}:`);
    console.log(`  Address : ${wallet.address}`);
    console.log(`  Balance : ${ethBalance} ETH\n`);
  }
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
