# 🎨 RoyaltyNFT

A feature-rich ERC721 NFT smart contract with an integrated marketplace and **automatic royalty distribution** for original creators on secondary sales.

[![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue.svg)](https://docs.soliditylang.org/)
[![Hardhat](https://img.shields.io/badge/Hardhat-2.19.4-yellow.svg)](https://hardhat.org/)
[![OpenZeppelin](https://img.shields.io/badge/OpenZeppelin-5.0.0-purple.svg)](https://openzeppelin.com/contracts/)
[![Tests](https://img.shields.io/badge/Tests-30%20Passing-green.svg)](#test-results)

## ✨ Features

### 🖼️ NFT Minting

- **ERC721 Compliant** - Full compatibility with NFT marketplaces and wallets
- **Custom Royalty Percentage** - Set royalty from 0% to 10% per NFT at mint time
- **IPFS Metadata Support** - Store token URI for metadata on IPFS or any URL
- **On-chain Royalty Storage** - Creator and royalty info stored immutably on-chain

### 🛒 Integrated Marketplace

- **List for Sale** - Owners can list their NFTs directly on-chain
- **Unlist** - Remove NFTs from sale at any time
- **Buy NFT** - Purchase listed NFTs with automatic ownership transfer
- **Excess Payment Refunds** - Overpayments are automatically refunded

### 💰 Automatic Royalty Distribution

- **Secondary Sale Royalties** - Original creators earn royalties on every resale
- **First Sale Exemption** - No royalty deducted when creator sells (avoids self-payment)
- **Up to 10% Royalty** - Configurable royalty percentage (0-1000 basis points)
- **Instant Payments** - Royalties paid directly to creator's wallet in the same transaction

### 🔒 Security Features

- **ReentrancyGuard** - Protection against reentrancy attacks
- **Custom Errors** - Gas-efficient error handling
- **Ownable** - Admin functions protected
- **Input Validation** - All inputs validated before processing

---

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/mari0-0/royalty_split_NFT.git
cd royalty_split_NFT

# Install dependencies
npm i --legacy-peer-deps
```

## ⚙️ Configuration

Create a `.env` file with the following variables (see `.env copy` for template):

```env
ALCHEMY_API_KEY=<alchemy-api-key>
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/<alchemy-api-key>
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/<alchemy-api-key>
OP_SEPOLIA_RPC_URL=https://opt-sepolia.g.alchemy.com/v2/<alchemy-api-key>
ETHERSCAN_API_KEY=<etherscan-api-key>
OPSCAN_API_KEY=<optimism-scan-api-key>
PRIVATE_KEY1=<private-key-of-wallet>
CMC_API_KEY=<coinmarketcap-api-key>
```

---

## 🚀 Deployment

Deploy to any configured network:

```bash
# Deploy to Sepolia Testnet
npx hardhat run scripts/deploy.js --network sepolia

# Deploy to Optimism Sepolia
npx hardhat run scripts/deploy.js --network opSepolia

# Deploy to Base Sepolia
npx hardhat run scripts/deploy.js --network baseSepolia

# Deploy to Local Node
npx hardhat run scripts/deploy.js --network localhost
```

### Deployed Contract (Sepolia)

| Property             | Value                                        |
| -------------------- | -------------------------------------------- |
| **Contract Address** | `0x4d5cEB31bED395Fb938Df1d69a19fBD03f018741` |
| **Network**          | Sepolia (Chain ID: 11155111)                 |
| **Deployer**         | `0xE2A21305c422eA7989799ce5d59341909658f171` |

🔗 [View on Etherscan](https://sepolia.etherscan.io/address/0x4d5cEB31bED395Fb938Df1d69a19fBD03f018741)

### Deployed Contract (Base Sepolia)

| Property             | Value                                        |
| -------------------- | -------------------------------------------- |
| **Contract Address** | `0xa7c9748D2e4af76120438CD4DCB463f7AF0D328F` |
| **Network**          | Base Sepolia (Chain ID: 84532)               |
| **Deployer**         | `0xE2A21305c422eA7989799ce5d59341909658f171` |

🔗 [View on Basescan](https://sepolia.basescan.org/address/0xa7c9748D2e4af76120438CD4DCB463f7AF0D328F#code)

---

## 🧪 Test Results

All **30 tests passing** with comprehensive coverage:

```bash
npx hardhat test
```

```
  RoyaltyNFT
    Deployment
      ✔ Should deploy with correct name and symbol
      ✔ Should have zero total supply initially
    Minting
      ✔ Should mint NFT with correct royalty percentage
      ✔ Should emit NFTMinted event
      ✔ Should reject royalty percentage above 10%
      ✔ Should allow zero royalty percentage
      ✔ Should allow max royalty percentage (10%)
      ✔ Should increment token IDs correctly
    Marketplace Listing
      ✔ Should list NFT for sale
      ✔ Should emit NFTListed event
      ✔ Should not allow non-owner to list
      ✔ Should not allow zero price listing
      ✔ Should not allow double listing
      ✔ Should unlist NFT correctly
      ✔ Should not allow non-owner to unlist
    Buying NFT - First Sale (No Royalty)
      ✔ Should transfer NFT to buyer on purchase
      ✔ Should pay full amount to seller when seller is creator
      ✔ Should emit NFTSold event
      ✔ Should clear listing after purchase
      ✔ Should refund excess payment
    Buying NFT - Secondary Sale (With Royalty)
      ✔ Should distribute royalty to original creator
      ✔ Should emit RoyaltyPaid event on secondary sale
      ✔ Should handle multiple secondary sales correctly
      ✔ Should not pay royalty when percentage is zero
      ✔ Should calculate royalty correctly with max percentage
    Buy Errors
      ✔ Should not allow buying unlisted NFT
      ✔ Should not allow insufficient payment
      ✔ Should not allow seller to buy own token
    Utility Functions
      ✔ Should calculate royalty correctly
      ✔ Should return correct total supply

  30 passing
```

---

## ⛽ Gas Report

📄 [View full gas report](gas-report.txt)

| Method         | Min Gas | Max Gas |   Avg Gas | USD (avg) |
| -------------- | ------: | ------: | --------: | --------: |
| `mint`         | 129,067 | 163,471 |   158,718 |     $0.01 |
| `listForSale`  |       - |       - |    70,579 |     $0.01 |
| `buyNFT`       |  73,707 |  85,189 |    78,069 |     $0.01 |
| `unlist`       |       - |       - |    26,766 |   < $0.01 |
| **Deployment** |       - |       - | 1,900,403 |     $0.16 |

> Gas costs at ~0.03 gwei L1 price, ~$2,950 ETH/USD

---

## 📋 Contract API

### Core Functions

| Function                                                  | Description               |
| --------------------------------------------------------- | ------------------------- |
| `mint(address to, string uri, uint256 royaltyPercentage)` | Mint new NFT with royalty |
| `listForSale(uint256 tokenId, uint256 price)`             | List NFT for sale         |
| `unlist(uint256 tokenId)`                                 | Remove NFT from sale      |
| `buyNFT(uint256 tokenId)`                                 | Purchase a listed NFT     |

### View Functions

| Function                                               | Description                                  |
| ------------------------------------------------------ | -------------------------------------------- |
| `getRoyaltyInfo(uint256 tokenId)`                      | Get creator address and royalty percentage   |
| `getListing(uint256 tokenId)`                          | Get listing price, seller, and active status |
| `calculateRoyalty(uint256 tokenId, uint256 salePrice)` | Calculate royalty amount                     |
| `totalSupply()`                                        | Total number of minted tokens                |

### Events

| Event                                                 | Description                  |
| ----------------------------------------------------- | ---------------------------- |
| `NFTMinted(tokenId, creator, royaltyPercentage, uri)` | Emitted on mint              |
| `NFTListed(tokenId, seller, price)`                   | Emitted when listed for sale |
| `NFTUnlisted(tokenId, seller)`                        | Emitted when unlisted        |
| `NFTSold(tokenId, seller, buyer, price)`              | Emitted on purchase          |
| `RoyaltyPaid(tokenId, creator, amount)`               | Emitted when royalty is paid |

---

## 🔧 Scripts

```bash
# Run tests with gas report
npx hardhat test

# Compile contracts
npx hardhat compile

# Deploy
npx hardhat run scripts/deploy.js --network <network>

# Check balances
npx hardhat run scripts/checkBalances.js --network <network>
```

---

## 📁 Project Structure

```
├── contracts/
│   └── RoyaltyNFT.sol      # Main contract
├── scripts/
│   ├── deploy.js           # Deployment script (multi-chain)
│   └── checkBalances.js    # Balance checker utility
├── test/
│   └── RoyaltyNFT.test.js  # Comprehensive test suite
├── hardhat.config.js       # Hardhat configuration
├── gas-report.txt          # Gas usage report
└── package.json
```

---

## 🔐 Security Considerations

1. **Reentrancy Protection** - All external calls use `nonReentrant` modifier
2. **Custom Errors** - Gas-efficient error handling instead of require strings
3. **Royalty Cap** - Maximum 10% royalty prevents excessive fees
4. **Ownership Checks** - Only token owners can list/unlist
5. **Payment Validation** - Insufficient payments rejected
6. **Self-Buy Prevention** - Sellers cannot purchase their own listings

---

## 📄 License

MIT License
