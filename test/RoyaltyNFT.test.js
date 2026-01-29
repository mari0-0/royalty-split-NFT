import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";
import { expect } from "chai";
import hre from "hardhat";

describe("RoyaltyNFT", function () {
  // Fixture to deploy contract and set up test accounts
  async function deployRoyaltyNFTFixture() {
    const [owner, creator, buyer1, buyer2, buyer3] = await hre.ethers.getSigners();

    const royaltyNFT = await hre.ethers.deployContract("RoyaltyNFT");
    await royaltyNFT.waitForDeployment();

    return { royaltyNFT, owner, creator, buyer1, buyer2, buyer3 };
  }

  describe("Deployment", function () {
    it("Should deploy with correct name and symbol", async function () {
      const { royaltyNFT } = await loadFixture(deployRoyaltyNFTFixture);

      expect(await royaltyNFT.name()).to.equal("RoyaltyNFT");
      expect(await royaltyNFT.symbol()).to.equal("RNFT");
    });

    it("Should have zero total supply initially", async function () {
      const { royaltyNFT } = await loadFixture(deployRoyaltyNFTFixture);

      expect(await royaltyNFT.totalSupply()).to.equal(0);
    });
  });

  describe("Minting", function () {
    it("Should mint NFT with correct royalty percentage", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n; // 5%
      const tokenURI = "ipfs://test/metadata.json";

      await royaltyNFT.connect(creator).mint(creator.address, tokenURI, royaltyPercentage);

      expect(await royaltyNFT.ownerOf(0)).to.equal(creator.address);
      expect(await royaltyNFT.tokenURI(0)).to.equal(tokenURI);

      const [storedCreator, storedRoyalty] = await royaltyNFT.getRoyaltyInfo(0);
      expect(storedCreator).to.equal(creator.address);
      expect(storedRoyalty).to.equal(royaltyPercentage);
    });

    it("Should emit NFTMinted event", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n;
      const tokenURI = "ipfs://test/metadata.json";

      await expect(royaltyNFT.connect(creator).mint(creator.address, tokenURI, royaltyPercentage))
        .to.emit(royaltyNFT, "NFTMinted")
        .withArgs(0, creator.address, royaltyPercentage, tokenURI);
    });

    it("Should reject royalty percentage above 10%", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      const invalidRoyalty = 1001n; // 10.01%

      await expect(
        royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", invalidRoyalty),
      ).to.be.revertedWithCustomError(royaltyNFT, "InvalidRoyaltyPercentage");
    });

    it("Should allow zero royalty percentage", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 0);

      const [, storedRoyalty] = await royaltyNFT.getRoyaltyInfo(0);
      expect(storedRoyalty).to.equal(0);
    });

    it("Should allow max royalty percentage (10%)", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      const maxRoyalty = 1000n; // 10%

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", maxRoyalty);

      const [, storedRoyalty] = await royaltyNFT.getRoyaltyInfo(0);
      expect(storedRoyalty).to.equal(maxRoyalty);
    });

    it("Should increment token IDs correctly", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://1", 500n);
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://2", 500n);
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://3", 500n);

      expect(await royaltyNFT.totalSupply()).to.equal(3);
      expect(await royaltyNFT.ownerOf(0)).to.equal(creator.address);
      expect(await royaltyNFT.ownerOf(1)).to.equal(creator.address);
      expect(await royaltyNFT.ownerOf(2)).to.equal(creator.address);
    });
  });

  describe("Marketplace Listing", function () {
    it("Should list NFT for sale", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);

      const price = hre.ethers.parseEther("1.0");
      await royaltyNFT.connect(creator).listForSale(0, price);

      const [listingPrice, seller, isActive] = await royaltyNFT.getListing(0);
      expect(listingPrice).to.equal(price);
      expect(seller).to.equal(creator.address);
      expect(isActive).to.be.true;
    });

    it("Should emit NFTListed event", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);

      const price = hre.ethers.parseEther("1.0");

      await expect(royaltyNFT.connect(creator).listForSale(0, price))
        .to.emit(royaltyNFT, "NFTListed")
        .withArgs(0, creator.address, price);
    });

    it("Should not allow non-owner to list", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);

      await expect(
        royaltyNFT.connect(buyer1).listForSale(0, hre.ethers.parseEther("1.0")),
      ).to.be.revertedWithCustomError(royaltyNFT, "NotTokenOwner");
    });

    it("Should not allow zero price listing", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);

      await expect(royaltyNFT.connect(creator).listForSale(0, 0)).to.be.revertedWithCustomError(
        royaltyNFT,
        "InvalidPrice",
      );
    });

    it("Should not allow double listing", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));

      await expect(
        royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("2.0")),
      ).to.be.revertedWithCustomError(royaltyNFT, "TokenAlreadyListed");
    });

    it("Should unlist NFT correctly", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));

      await expect(royaltyNFT.connect(creator).unlist(0))
        .to.emit(royaltyNFT, "NFTUnlisted")
        .withArgs(0, creator.address);

      const [, , isActive] = await royaltyNFT.getListing(0);
      expect(isActive).to.be.false;
    });

    it("Should not allow non-owner to unlist", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));

      await expect(royaltyNFT.connect(buyer1).unlist(0)).to.be.revertedWithCustomError(royaltyNFT, "NotTokenOwner");
    });
  });

  describe("Buying NFT - First Sale (No Royalty)", function () {
    it("Should transfer NFT to buyer on purchase", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      const price = hre.ethers.parseEther("1.0");
      await royaltyNFT.connect(creator).listForSale(0, price);

      await royaltyNFT.connect(buyer1).buyNFT(0, { value: price });

      expect(await royaltyNFT.ownerOf(0)).to.equal(buyer1.address);
    });

    it("Should pay full amount to seller when seller is creator (no royalty)", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      const price = hre.ethers.parseEther("1.0");
      await royaltyNFT.connect(creator).listForSale(0, price);

      const creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: price });
      const creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);

      expect(creatorBalanceAfter - creatorBalanceBefore).to.equal(price);
    });

    it("Should emit NFTSold event", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      const price = hre.ethers.parseEther("1.0");
      await royaltyNFT.connect(creator).listForSale(0, price);

      await expect(royaltyNFT.connect(buyer1).buyNFT(0, { value: price }))
        .to.emit(royaltyNFT, "NFTSold")
        .withArgs(0, creator.address, buyer1.address, price);
    });

    it("Should clear listing after purchase", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      const price = hre.ethers.parseEther("1.0");
      await royaltyNFT.connect(creator).listForSale(0, price);

      await royaltyNFT.connect(buyer1).buyNFT(0, { value: price });

      const [, , isActive] = await royaltyNFT.getListing(0);
      expect(isActive).to.be.false;
    });

    it("Should refund excess payment", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      const price = hre.ethers.parseEther("1.0");
      const overpayment = hre.ethers.parseEther("1.5");
      await royaltyNFT.connect(creator).listForSale(0, price);

      const buyer1BalanceBefore = await hre.ethers.provider.getBalance(buyer1.address);
      const tx = await royaltyNFT.connect(buyer1).buyNFT(0, { value: overpayment });
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      const buyer1BalanceAfter = await hre.ethers.provider.getBalance(buyer1.address);

      // Buyer should only pay the listing price + gas, not the overpayment
      const actualSpent = buyer1BalanceBefore - buyer1BalanceAfter;
      expect(actualSpent).to.be.closeTo(price + gasUsed, hre.ethers.parseEther("0.001"));
    });
  });

  describe("Buying NFT - Secondary Sale (With Royalty)", function () {
    it("Should distribute royalty to original creator on secondary sale", async function () {
      const { royaltyNFT, creator, buyer1, buyer2 } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n; // 5%

      // Creator mints and sells to buyer1
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", royaltyPercentage);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") });

      // Buyer1 lists and sells to buyer2 (secondary sale)
      const secondSalePrice = hre.ethers.parseEther("2.0");
      await royaltyNFT.connect(buyer1).listForSale(0, secondSalePrice);

      const creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      const buyer1BalanceBefore = await hre.ethers.provider.getBalance(buyer1.address);

      await royaltyNFT.connect(buyer2).buyNFT(0, { value: secondSalePrice });

      const creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);
      const buyer1BalanceAfter = await hre.ethers.provider.getBalance(buyer1.address);

      // Expected royalty: 2.0 ETH * 5% = 0.1 ETH
      const expectedRoyalty = (secondSalePrice * royaltyPercentage) / 10000n;
      const expectedSellerAmount = secondSalePrice - expectedRoyalty;

      expect(creatorBalanceAfter - creatorBalanceBefore).to.equal(expectedRoyalty);
      expect(buyer1BalanceAfter - buyer1BalanceBefore).to.equal(expectedSellerAmount);
    });

    it("Should emit RoyaltyPaid event on secondary sale", async function () {
      const { royaltyNFT, creator, buyer1, buyer2 } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n;

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", royaltyPercentage);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") });

      const secondSalePrice = hre.ethers.parseEther("2.0");
      await royaltyNFT.connect(buyer1).listForSale(0, secondSalePrice);

      const expectedRoyalty = (secondSalePrice * royaltyPercentage) / 10000n;

      await expect(royaltyNFT.connect(buyer2).buyNFT(0, { value: secondSalePrice }))
        .to.emit(royaltyNFT, "RoyaltyPaid")
        .withArgs(0, creator.address, expectedRoyalty);
    });

    it("Should handle multiple secondary sales with correct royalty distribution", async function () {
      const { royaltyNFT, creator, buyer1, buyer2, buyer3 } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n; // 5%

      // Initial sale from creator
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", royaltyPercentage);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") });

      // Second sale: buyer1 -> buyer2
      const secondSalePrice = hre.ethers.parseEther("2.0");
      await royaltyNFT.connect(buyer1).listForSale(0, secondSalePrice);

      let creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      await royaltyNFT.connect(buyer2).buyNFT(0, { value: secondSalePrice });
      let creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);

      const firstRoyalty = creatorBalanceAfter - creatorBalanceBefore;
      expect(firstRoyalty).to.equal(hre.ethers.parseEther("0.1")); // 5% of 2 ETH

      // Third sale: buyer2 -> buyer3
      const thirdSalePrice = hre.ethers.parseEther("5.0");
      await royaltyNFT.connect(buyer2).listForSale(0, thirdSalePrice);

      creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      await royaltyNFT.connect(buyer3).buyNFT(0, { value: thirdSalePrice });
      creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);

      const secondRoyalty = creatorBalanceAfter - creatorBalanceBefore;
      expect(secondRoyalty).to.equal(hre.ethers.parseEther("0.25")); // 5% of 5 ETH

      // Verify final owner
      expect(await royaltyNFT.ownerOf(0)).to.equal(buyer3.address);
    });

    it("Should not pay royalty when royalty percentage is zero", async function () {
      const { royaltyNFT, creator, buyer1, buyer2 } = await loadFixture(deployRoyaltyNFTFixture);

      // Mint with 0% royalty
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 0);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") });

      // Secondary sale
      const secondSalePrice = hre.ethers.parseEther("2.0");
      await royaltyNFT.connect(buyer1).listForSale(0, secondSalePrice);

      const creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      const buyer1BalanceBefore = await hre.ethers.provider.getBalance(buyer1.address);

      await royaltyNFT.connect(buyer2).buyNFT(0, { value: secondSalePrice });

      const creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);
      const buyer1BalanceAfter = await hre.ethers.provider.getBalance(buyer1.address);

      // Creator should receive nothing, seller gets full amount
      expect(creatorBalanceAfter - creatorBalanceBefore).to.equal(0);
      expect(buyer1BalanceAfter - buyer1BalanceBefore).to.equal(secondSalePrice);
    });

    it("Should calculate royalty correctly with max percentage (10%)", async function () {
      const { royaltyNFT, creator, buyer1, buyer2 } = await loadFixture(deployRoyaltyNFTFixture);

      const maxRoyalty = 1000n; // 10%

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", maxRoyalty);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));
      await royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") });

      const secondSalePrice = hre.ethers.parseEther("2.0");
      await royaltyNFT.connect(buyer1).listForSale(0, secondSalePrice);

      const creatorBalanceBefore = await hre.ethers.provider.getBalance(creator.address);
      await royaltyNFT.connect(buyer2).buyNFT(0, { value: secondSalePrice });
      const creatorBalanceAfter = await hre.ethers.provider.getBalance(creator.address);

      // Expected royalty: 2.0 ETH * 10% = 0.2 ETH
      expect(creatorBalanceAfter - creatorBalanceBefore).to.equal(hre.ethers.parseEther("0.2"));
    });
  });

  describe("Buy Errors", function () {
    it("Should not allow buying unlisted NFT", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);

      await expect(
        royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("1.0") }),
      ).to.be.revertedWithCustomError(royaltyNFT, "TokenNotListed");
    });

    it("Should not allow insufficient payment", async function () {
      const { royaltyNFT, creator, buyer1 } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));

      await expect(
        royaltyNFT.connect(buyer1).buyNFT(0, { value: hre.ethers.parseEther("0.5") }),
      ).to.be.revertedWithCustomError(royaltyNFT, "InsufficientPayment");
    });

    it("Should not allow seller to buy own token", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", 500n);
      await royaltyNFT.connect(creator).listForSale(0, hre.ethers.parseEther("1.0"));

      await expect(
        royaltyNFT.connect(creator).buyNFT(0, { value: hre.ethers.parseEther("1.0") }),
      ).to.be.revertedWithCustomError(royaltyNFT, "CannotBuyOwnToken");
    });
  });

  describe("Utility Functions", function () {
    it("Should calculate royalty correctly", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      const royaltyPercentage = 500n; // 5%
      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://test", royaltyPercentage);

      const salePrice = hre.ethers.parseEther("2.0");
      const calculatedRoyalty = await royaltyNFT.calculateRoyalty(0, salePrice);

      // 5% of 2 ETH = 0.1 ETH
      expect(calculatedRoyalty).to.equal(hre.ethers.parseEther("0.1"));
    });

    it("Should return correct total supply", async function () {
      const { royaltyNFT, creator } = await loadFixture(deployRoyaltyNFTFixture);

      expect(await royaltyNFT.totalSupply()).to.equal(0);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://1", 500n);
      expect(await royaltyNFT.totalSupply()).to.equal(1);

      await royaltyNFT.connect(creator).mint(creator.address, "ipfs://2", 500n);
      expect(await royaltyNFT.totalSupply()).to.equal(2);
    });
  });
});
