// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title RoyaltyNFT
 * @dev ERC721 NFT with integrated marketplace and automatic royalty distribution
 * @notice Royalties are automatically paid to original creators on secondary sales
 */
contract RoyaltyNFT is ERC721, ERC721URIStorage, Ownable, ReentrancyGuard {
    
    // ============ State Variables ============
    
    uint256 private _nextTokenId;
    uint256 public constant MAX_ROYALTY_PERCENTAGE = 1000; // 10% max (basis points)
    uint256 public constant BASIS_POINTS = 10000;
    
    struct RoyaltyInfo {
        address creator;
        uint256 royaltyPercentage; // In basis points (100 = 1%)
    }
    
    struct Listing {
        uint256 price;
        address seller;
        bool isActive;
    }
    
    // Token ID => Royalty Info
    mapping(uint256 => RoyaltyInfo) public royalties;
    
    // Token ID => Listing Info
    mapping(uint256 => Listing) public listings;
    
    // ============ Events ============
    
    event NFTMinted(
        uint256 indexed tokenId,
        address indexed creator,
        uint256 royaltyPercentage,
        string tokenURI
    );
    
    event NFTListed(
        uint256 indexed tokenId,
        address indexed seller,
        uint256 price
    );
    
    event NFTUnlisted(
        uint256 indexed tokenId,
        address indexed seller
    );
    
    event NFTSold(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed buyer,
        uint256 salePrice
    );
    
    event RoyaltyPaid(
        uint256 indexed tokenId,
        address indexed creator,
        uint256 amount
    );
    
    // ============ Errors ============
    
    error InvalidRoyaltyPercentage();
    error NotTokenOwner();
    error TokenNotListed();
    error TokenAlreadyListed();
    error InsufficientPayment();
    error CannotBuyOwnToken();
    error TransferFailed();
    error InvalidPrice();
    
    // ============ Constructor ============
    
    constructor() ERC721("RoyaltyNFT", "RNFT") Ownable(msg.sender) {}
    
    // ============ Minting ============
    
    /**
     * @dev Mints a new NFT with royalty configuration
     * @param to Address to mint the token to
     * @param uri Token metadata URI
     * @param royaltyPercentage Royalty percentage in basis points (e.g., 500 = 5%)
     * @return tokenId The ID of the newly minted token
     */
    function mint(
        address to,
        string memory uri,
        uint256 royaltyPercentage
    ) external returns (uint256) {
        if (royaltyPercentage > MAX_ROYALTY_PERCENTAGE) {
            revert InvalidRoyaltyPercentage();
        }
        
        uint256 tokenId = _nextTokenId++;
        
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, uri);
        
        // Set the minter as the original creator who receives royalties
        royalties[tokenId] = RoyaltyInfo({
            creator: to,
            royaltyPercentage: royaltyPercentage
        });
        
        emit NFTMinted(tokenId, to, royaltyPercentage, uri);
        
        return tokenId;
    }
    
    // ============ Marketplace Functions ============
    
    /**
     * @dev Lists an NFT for sale on the marketplace
     * @param tokenId The ID of the token to list
     * @param price The sale price in wei
     */
    function listForSale(uint256 tokenId, uint256 price) external {
        if (ownerOf(tokenId) != msg.sender) {
            revert NotTokenOwner();
        }
        if (listings[tokenId].isActive) {
            revert TokenAlreadyListed();
        }
        if (price == 0) {
            revert InvalidPrice();
        }
        
        listings[tokenId] = Listing({
            price: price,
            seller: msg.sender,
            isActive: true
        });
        
        emit NFTListed(tokenId, msg.sender, price);
    }
    
    /**
     * @dev Removes an NFT listing from the marketplace
     * @param tokenId The ID of the token to unlist
     */
    function unlist(uint256 tokenId) external {
        Listing storage listing = listings[tokenId];
        
        if (!listing.isActive) {
            revert TokenNotListed();
        }
        if (listing.seller != msg.sender) {
            revert NotTokenOwner();
        }
        
        delete listings[tokenId];
        
        emit NFTUnlisted(tokenId, msg.sender);
    }
    
    /**
     * @dev Purchases an NFT from the marketplace with automatic royalty distribution
     * @param tokenId The ID of the token to purchase
     */
    function buyNFT(uint256 tokenId) external payable nonReentrant {
        Listing storage listing = listings[tokenId];
        
        if (!listing.isActive) {
            revert TokenNotListed();
        }
        if (msg.value < listing.price) {
            revert InsufficientPayment();
        }
        if (msg.sender == listing.seller) {
            revert CannotBuyOwnToken();
        }
        
        address seller = listing.seller;
        uint256 salePrice = listing.price;
        
        // Calculate royalty
        RoyaltyInfo memory royaltyInfo = royalties[tokenId];
        uint256 royaltyAmount = 0;
        
        // Only pay royalty on secondary sales (when seller is not the creator)
        if (seller != royaltyInfo.creator && royaltyInfo.royaltyPercentage > 0) {
            royaltyAmount = (salePrice * royaltyInfo.royaltyPercentage) / BASIS_POINTS;
        }
        
        uint256 sellerAmount = salePrice - royaltyAmount;
        
        // Clear the listing before transfers to prevent reentrancy
        delete listings[tokenId];
        
        // Transfer NFT to buyer
        _transfer(seller, msg.sender, tokenId);
        
        // Distribute funds
        if (royaltyAmount > 0) {
            (bool royaltySuccess, ) = payable(royaltyInfo.creator).call{value: royaltyAmount}("");
            if (!royaltySuccess) {
                revert TransferFailed();
            }
            emit RoyaltyPaid(tokenId, royaltyInfo.creator, royaltyAmount);
        }
        
        (bool sellerSuccess, ) = payable(seller).call{value: sellerAmount}("");
        if (!sellerSuccess) {
            revert TransferFailed();
        }
        
        // Refund excess payment
        if (msg.value > salePrice) {
            (bool refundSuccess, ) = payable(msg.sender).call{value: msg.value - salePrice}("");
            if (!refundSuccess) {
                revert TransferFailed();
            }
        }
        
        emit NFTSold(tokenId, seller, msg.sender, salePrice);
    }
    
    // ============ View Functions ============
    
    /**
     * @dev Returns royalty information for a token
     * @param tokenId The ID of the token
     * @return creator The address of the original creator
     * @return royaltyPercentage The royalty percentage in basis points
     */
    function getRoyaltyInfo(uint256 tokenId) external view returns (address creator, uint256 royaltyPercentage) {
        RoyaltyInfo memory info = royalties[tokenId];
        return (info.creator, info.royaltyPercentage);
    }
    
    /**
     * @dev Returns listing information for a token
     * @param tokenId The ID of the token
     * @return price The listing price
     * @return seller The seller's address
     * @return isActive Whether the listing is active
     */
    function getListing(uint256 tokenId) external view returns (uint256 price, address seller, bool isActive) {
        Listing memory listing = listings[tokenId];
        return (listing.price, listing.seller, listing.isActive);
    }
    
    /**
     * @dev Calculates the royalty amount for a given sale price
     * @param tokenId The ID of the token
     * @param salePrice The sale price
     * @return The royalty amount
     */
    function calculateRoyalty(uint256 tokenId, uint256 salePrice) external view returns (uint256) {
        RoyaltyInfo memory info = royalties[tokenId];
        return (salePrice * info.royaltyPercentage) / BASIS_POINTS;
    }
    
    /**
     * @dev Returns the total number of tokens minted
     */
    function totalSupply() external view returns (uint256) {
        return _nextTokenId;
    }
    
    // ============ Override Functions ============
    
    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }
    
    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
