import hre from "hardhat";

async function main() {
  const networkName = hre.network.name;
  const chainId = hre.network.config.chainId;

  console.log(`\n🚀 Deploying RoyaltyNFT contract...`);
  console.log(`📡 Network: ${networkName} (Chain ID: ${chainId})\n`);

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log(`👤 Deployer: ${deployer.address}`);

  // Get balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} ETH\n`);

  // Deploy contract
  console.log("📦 Deploying contract...");
  const RoyaltyNFT = await hre.ethers.getContractFactory("RoyaltyNFT");
  const royaltyNFT = await RoyaltyNFT.deploy();

  await royaltyNFT.waitForDeployment();
  const contractAddress = await royaltyNFT.getAddress();

  console.log(`\n✅ RoyaltyNFT deployed successfully!`);
  console.log(`📍 Contract address: ${contractAddress}`);
  console.log(`👤 Contract owner: ${deployer.address}`);

  // Verify on block explorer if not localhost/hardhat
  if (networkName !== "hardhat" && networkName !== "localhost") {
    console.log(`\n⏳ Waiting for block confirmations...`);
    await royaltyNFT.deploymentTransaction().wait(2);
    await verify(contractAddress, []);
  }

  console.log(`\n📋 Summary:`);
  console.log(`   Network: ${networkName}`);
  console.log(`   Contract: ${contractAddress}`);
  console.log(`   Deployer: ${deployer.address}`);
}

async function verify(contractAddress, args) {
  console.log(`🔍 Verifying contract...`);
  try {
    await hre.run("verify:verify", {
      address: contractAddress,
      constructorArguments: args,
    });
    console.log("✅ Contract verified successfully!");
  } catch (error) {
    if (error.message.toLowerCase().includes("already verified")) {
      console.log("ℹ️  Contract already verified");
    } else {
      console.log("⚠️  Verification failed:", error.message);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    console.error(error);
    process.exit(1);
  });
