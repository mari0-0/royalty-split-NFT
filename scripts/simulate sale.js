import hre from "hardhat";
import { formatEther, parseEther } from "viem";

async function main() {
  console.log("=".repeat(60));
  console.log("RoyaltyNFT Sale Simulation with Royalty Distribution");
  console.log("=".repeat(60));
  console.log();

  // Get accounts
  const accounts = await hre.network.provider.request({ method: "eth_accounts" });
  const [deployer, creator, buyer1, buyer2] = accounts;

  console.log("📋 Accounts:");
  console.log(`   Deployer: ${deployer}`);
  console.log(`   Creator:  ${creator}`);
  console.log(`   Buyer 1:  ${buyer1}`);
  console.log(`   Buyer 2:  ${buyer2}`);
  console.log();

  // Deploy contract
  console.log("📦 Deploying RoyaltyNFT contract...");
  const artifacts = await hre.artifacts.readArtifact("RoyaltyNFT");
  const { Interface } = await import("ethers");
  const iface = new Interface(artifacts.abi);

  const deployTx = await hre.network.provider.request({
    method: "eth_sendTransaction",
    params: [
      {
        from: deployer,
        data: artifacts.bytecode,
        gas: "0x1000000",
      },
    ],
  });

  const receipt = await hre.network.provider.request({
    method: "eth_getTransactionReceipt",
    params: [deployTx],
  });

  const contractAddress = receipt.contractAddress;
  console.log(`   Contract deployed to: ${contractAddress}`);
  console.log();

  // Helper functions
  async function callContract(method, ...args) {
    const data = iface.encodeFunctionData(method, args);
    const result = await hre.network.provider.request({
      method: "eth_call",
      params: [{ to: contractAddress, data }, "latest"],
    });
    return iface.decodeFunctionResult(method, result);
  }

  async function sendTx(from, method, args = [], value = 0n) {
    const data = iface.encodeFunctionData(method, args);
    const txHash = await hre.network.provider.request({
      method: "eth_sendTransaction",
      params: [
        {
          from,
          to: contractAddress,
          data,
          gas: "0x1000000",
          value: value > 0n ? `0x${value.toString(16)}` : undefined,
        },
      ],
    });
    return hre.network.provider.request({
      method: "eth_getTransactionReceipt",
      params: [txHash],
    });
  }

  async function getBalance(address) {
    const balance = await hre.network.provider.request({
      method: "eth_getBalance",
      params: [address, "latest"],
    });
    return BigInt(balance);
  }

  // Set royalty percentage (5% = 500 basis points)
  const royaltyPercentage = 500n; // 5%
  const tokenURI = "ipfs://QmExample123/metadata.json";

  // Creator mints an NFT
  console.log("🎨 Creator minting NFT with 5% royalty...");
  await sendTx(creator, "mint", [creator, tokenURI, royaltyPercentage]);
  console.log(`   Token ID 0 minted to creator`);
  console.log(`   Royalty: ${Number(royaltyPercentage) / 100}%`);
  console.log();

  // Get initial balances
  const creatorInitialBalance = await getBalance(creator);

  // First Sale: Creator lists and sells to Buyer 1
  const firstSalePrice = parseEther("1.0");

  console.log("📝 FIRST SALE: Creator → Buyer 1");
  console.log(`   Listing price: 1.0 ETH`);

  // Creator lists the NFT
  await sendTx(creator, "listForSale", [0n, firstSalePrice]);
  console.log(`   ✓ NFT listed for sale`);

  // Buyer 1 purchases
  await sendTx(buyer1, "buyNFT", [0n], firstSalePrice);
  console.log(`   ✓ Buyer 1 purchased NFT`);
  console.log(`   Note: No royalty paid (creator is seller)`);
  console.log();

  // Get balances after first sale
  const creatorAfterFirstSale = await getBalance(creator);
  const creatorProfit1 = creatorAfterFirstSale - creatorInitialBalance;
  console.log(`   Creator received: ${formatEther(creatorProfit1)} ETH (full sale price)`);
  console.log();

  // Second Sale: Buyer 1 lists and sells to Buyer 2
  const secondSalePrice = parseEther("2.0");

  console.log("-".repeat(60));
  console.log("📝 SECOND SALE: Buyer 1 → Buyer 2 (SECONDARY SALE)");
  console.log(`   Listing price: 2.0 ETH`);
  console.log(`   Expected royalty (5%): 0.1 ETH`);
  console.log(`   Expected seller receives: 1.9 ETH`);

  // Buyer 1 lists the NFT
  await sendTx(buyer1, "listForSale", [0n, secondSalePrice]);
  console.log(`   ✓ NFT listed for sale`);

  // Record creator balance before second sale
  const creatorBeforeSecondSale = await getBalance(creator);
  const buyer1BeforeSecondSale = await getBalance(buyer1);

  // Buyer 2 purchases
  await sendTx(buyer2, "buyNFT", [0n], secondSalePrice);
  console.log(`   ✓ Buyer 2 purchased NFT`);
  console.log();

  // Calculate and display royalty distribution
  const creatorAfterSecondSale = await getBalance(creator);
  const buyer1AfterSecondSale = await getBalance(buyer1);

  const royaltyPaid = creatorAfterSecondSale - creatorBeforeSecondSale;
  const sellerReceived = buyer1AfterSecondSale - buyer1BeforeSecondSale;

  console.log("💰 ROYALTY DISTRIBUTION RESULTS:");
  console.log(`   Royalty paid to creator: ${formatEther(royaltyPaid)} ETH`);
  console.log(`   Seller (Buyer 1) received: ${formatEther(sellerReceived)} ETH`);
  console.log();

  // Verify the calculations
  const expectedRoyalty = (secondSalePrice * royaltyPercentage) / 10000n;

  console.log("✅ VERIFICATION:");
  console.log(`   Expected royalty: ${formatEther(expectedRoyalty)} ETH`);
  console.log(`   Actual royalty:   ${formatEther(royaltyPaid)} ETH`);
  console.log(`   Match: ${royaltyPaid === expectedRoyalty ? "✓ YES" : "✗ NO"}`);
  console.log();

  // Verify new owner
  const [currentOwner] = await callContract("ownerOf", 0n);
  console.log(`📌 Current NFT owner: ${currentOwner}`);
  console.log(`   Is Buyer 2: ${currentOwner.toLowerCase() === buyer2.toLowerCase() ? "✓ YES" : "✗ NO"}`);
  console.log();

  // Summary
  console.log("=".repeat(60));
  console.log("SUMMARY");
  console.log("=".repeat(60));
  console.log(`Token ID: 0`);
  console.log(`Original Creator: ${creator}`);
  console.log(`Royalty Percentage: 5%`);
  console.log(`Total Royalties Earned: ${formatEther(royaltyPaid)} ETH`);
  console.log("=".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
