// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

/**
 * @title NFTMarketplace
 * @dev Marketplace for trading Meeting NFTs using creator tokens
 * Implements time-restricted trading windows and escrow-based offers
 */
contract NFTMarketplace is ReentrancyGuard, Ownable, Pausable {
    
    // ============ Structs ============
    
    struct Listing {
        uint256 listingId;
        uint256 tokenId;
        address seller;
        address creatorToken;
        uint256 price;
        uint256 expiresAt;
        bool active;
    }
    
    struct Offer {
        uint256 offerId;
        uint256 tokenId;
        address buyer;
        address creatorToken;
        uint256 amount;
        uint256 expiresAt;
        bool active;
    }
    
    struct TradeHistory {
        uint256 tokenId;
        address seller;
        address buyer;
        uint256 price;
        uint256 timestamp;
    }
    
    // ============ State Variables ============
    
    // NFT contract reference
    IERC721 public immutable nftContract;
    
    // Platform fee (in basis points, e.g., 250 = 2.5%)
    uint256 public platformFee = 250;
    
    // Fee recipient
    address public feeRecipient;
    
    // Counters
    uint256 public listingCounter;
    uint256 public offerCounter;
    
    // Mappings
    mapping(uint256 => Listing) public listings; // listingId => Listing
    mapping(uint256 => uint256) public tokenIdToListingId; // tokenId => listingId
    mapping(uint256 => Offer[]) public tokenOffers; // tokenId => array of Offers
    mapping(uint256 => TradeHistory[]) public tradeHistory; // tokenId => array of TradeHistory
    
    // ============ Events ============
    
    event ListingCreated(
        uint256 indexed tokenId,
        uint256 indexed listingId,
        address indexed seller,
        uint256 price,
        uint256 expiresAt
    );
    
    event ListingCancelled(
        uint256 indexed tokenId,
        uint256 indexed listingId,
        address indexed seller
    );
    
    event ListingExpired(
        uint256 indexed tokenId,
        uint256 indexed listingId
    );
    
    event OfferCreated(
        uint256 indexed tokenId,
        uint256 indexed offerId,
        address indexed buyer,
        uint256 amount,
        uint256 expiresAt
    );
    
    event OfferCancelled(
        uint256 indexed tokenId,
        uint256 indexed offerId,
        address indexed buyer
    );
    
    event OfferAccepted(
        uint256 indexed tokenId,
        uint256 indexed offerId,
        address indexed seller,
        address buyer,
        uint256 amount
    );
    
    event TradeExecuted(
        uint256 indexed tokenId,
        address indexed seller,
        address indexed buyer,
        uint256 price,
        uint256 timestamp
    );
    
    event FeeCollected(
        uint256 indexed tokenId,
        address indexed recipient,
        uint256 amount
    );
    
    event OfferRefunded(
        uint256 indexed tokenId,
        uint256 indexed offerId,
        address indexed buyer,
        uint256 amount
    );
    
    // ============ Errors ============
    
    error TradingWindowExpired(uint256 tokenId, uint256 expiresAt);
    error NotNFTOwner(address caller, address owner);
    error InsufficientBalance(address user, uint256 required, uint256 available);
    error ListingNotActive(uint256 listingId);
    error OfferNotActive(uint256 offerId);
    error InvalidPrice(uint256 price);
    error UnauthorizedMarketplace(address marketplace);
    error TransferRestricted(uint256 tokenId, string reason);
    error ListingAlreadyExists(uint256 tokenId);
    error NoActiveListingForToken(uint256 tokenId);
    
    // ============ Constructor ============
    
    constructor(address _nftContract, address _feeRecipient) Ownable() {
        require(_nftContract != address(0), "Invalid NFT contract");
        require(_feeRecipient != address(0), "Invalid fee recipient");
        
        nftContract = IERC721(_nftContract);
        feeRecipient = _feeRecipient;
    }
    
    // ============ Listing Management Functions ============
    
    /**
     * @dev Create a listing for an NFT
     * @param tokenId The NFT token ID to list
     * @param price The listing price in creator tokens
     * @param creatorToken The creator token address
     * @param expiresAt The expiration timestamp for the listing
     */
    function createListing(
        uint256 tokenId,
        uint256 price,
        address creatorToken,
        uint256 expiresAt
    ) external nonReentrant whenNotPaused returns (uint256) {
        // Verify NFT ownership
        address owner = nftContract.ownerOf(tokenId);
        if (owner != msg.sender) {
            revert NotNFTOwner(msg.sender, owner);
        }
        
        // Validate price
        if (price == 0) {
            revert InvalidPrice(price);
        }
        
        // Validate trading window
        if (block.timestamp >= expiresAt) {
            revert TradingWindowExpired(tokenId, expiresAt);
        }
        
        // Check if listing already exists for this token
        uint256 existingListingId = tokenIdToListingId[tokenId];
        if (existingListingId != 0 && listings[existingListingId].active) {
            revert ListingAlreadyExists(tokenId);
        }
        
        // Create new listing
        uint256 listingId = ++listingCounter;
        
        listings[listingId] = Listing({
            listingId: listingId,
            tokenId: tokenId,
            seller: msg.sender,
            creatorToken: creatorToken,
            price: price,
            expiresAt: expiresAt,
            active: true
        });
        
        tokenIdToListingId[tokenId] = listingId;
        
        emit ListingCreated(tokenId, listingId, msg.sender, price, expiresAt);
        
        return listingId;
    }
    
    /**
     * @dev Cancel a listing
     * @param listingId The listing ID to cancel
     */
    function cancelListing(uint256 listingId) external nonReentrant {
        Listing storage listing = listings[listingId];
        
        // Check if listing is active
        if (!listing.active) {
            revert ListingNotActive(listingId);
        }
        
        // Verify seller authorization
        if (listing.seller != msg.sender) {
            revert NotNFTOwner(msg.sender, listing.seller);
        }
        
        // Deactivate listing
        listing.active = false;
        tokenIdToListingId[listing.tokenId] = 0;
        
        emit ListingCancelled(listing.tokenId, listingId, msg.sender);
    }
    
    /**
     * @dev Get listing details
     * @param tokenId The NFT token ID
     * @return The listing details (returns empty listing if none exists)
     */
    function getListing(uint256 tokenId) external view returns (Listing memory) {
        uint256 listingId = tokenIdToListingId[tokenId];
        
        if (listingId == 0) {
            // Return empty listing
            return Listing({
                listingId: 0,
                tokenId: 0,
                seller: address(0),
                creatorToken: address(0),
                price: 0,
                expiresAt: 0,
                active: false
            });
        }
        
        Listing memory listing = listings[listingId];
        
        // Check if listing has expired
        if (listing.active && block.timestamp >= listing.expiresAt) {
            listing.active = false;
        }
        
        return listing;
    }

    // ============ Offer Management Functions ============
    
    /**
     * @dev Make an offer on an NFT
     * @param tokenId The NFT token ID
     * @param amount The offer amount in creator tokens
     * @param creatorToken The creator token address
     * @param expiresAt The expiration timestamp for the offer
     */
    function makeOffer(
        uint256 tokenId,
        uint256 amount,
        address creatorToken,
        uint256 expiresAt
    ) external nonReentrant whenNotPaused returns (uint256) {
        // Validate amount
        if (amount == 0) {
            revert InvalidPrice(amount);
        }
        
        // Validate trading window
        if (block.timestamp >= expiresAt) {
            revert TradingWindowExpired(tokenId, expiresAt);
        }
        
        // Verify creator token balance
        IERC20 token = IERC20(creatorToken);
        uint256 balance = token.balanceOf(msg.sender);
        if (balance < amount) {
            revert InsufficientBalance(msg.sender, amount, balance);
        }
        
        // Escrow tokens from buyer
        bool success = token.transferFrom(msg.sender, address(this), amount);
        require(success, "Token transfer failed");
        
        // Create offer
        uint256 offerId = ++offerCounter;
        
        Offer memory newOffer = Offer({
            offerId: offerId,
            tokenId: tokenId,
            buyer: msg.sender,
            creatorToken: creatorToken,
            amount: amount,
            expiresAt: expiresAt,
            active: true
        });
        
        tokenOffers[tokenId].push(newOffer);
        
        emit OfferCreated(tokenId, offerId, msg.sender, amount, expiresAt);
        
        return offerId;
    }
    
    /**
     * @dev Cancel an offer and refund tokens
     * @param tokenId The NFT token ID
     * @param offerId The offer ID to cancel
     */
    function cancelOffer(uint256 tokenId, uint256 offerId) external nonReentrant {
        Offer[] storage offers = tokenOffers[tokenId];
        
        // Find the offer
        bool found = false;
        uint256 offerIndex;
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].offerId == offerId) {
                found = true;
                offerIndex = i;
                break;
            }
        }
        
        require(found, "Offer not found");
        
        Offer storage offer = offers[offerIndex];
        
        // Check if offer is active
        if (!offer.active) {
            revert OfferNotActive(offerId);
        }
        
        // Verify buyer authorization
        require(offer.buyer == msg.sender, "Not offer creator");
        
        // Deactivate offer
        offer.active = false;
        
        // Refund escrowed tokens
        IERC20 token = IERC20(offer.creatorToken);
        bool success = token.transfer(msg.sender, offer.amount);
        require(success, "Token refund failed");
        
        emit OfferCancelled(tokenId, offerId, msg.sender);
    }
    
    /**
     * @dev Get all offers for an NFT
     * @param tokenId The NFT token ID
     * @return Array of active offers
     */
    function getOffers(uint256 tokenId) external view returns (Offer[] memory) {
        Offer[] memory allOffers = tokenOffers[tokenId];
        
        // Count active and non-expired offers
        uint256 activeCount = 0;
        for (uint256 i = 0; i < allOffers.length; i++) {
            if (allOffers[i].active && block.timestamp < allOffers[i].expiresAt) {
                activeCount++;
            }
        }
        
        // Create array of active offers
        Offer[] memory activeOffers = new Offer[](activeCount);
        uint256 index = 0;
        
        for (uint256 i = 0; i < allOffers.length; i++) {
            if (allOffers[i].active && block.timestamp < allOffers[i].expiresAt) {
                activeOffers[index] = allOffers[i];
                index++;
            }
        }
        
        return activeOffers;
    }

    // ============ Trade Execution Functions ============
    
    /**
     * @dev Buy an NFT instantly at the listing price
     * @param listingId The listing ID to purchase
     */
    function buyNow(uint256 listingId) external nonReentrant whenNotPaused {
        Listing storage listing = listings[listingId];
        
        // Check if listing is active
        if (!listing.active) {
            revert ListingNotActive(listingId);
        }
        
        // Validate trading window
        if (block.timestamp >= listing.expiresAt) {
            listing.active = false;
            emit ListingExpired(listing.tokenId, listingId);
            revert TradingWindowExpired(listing.tokenId, listing.expiresAt);
        }
        
        // Verify buyer has sufficient balance
        IERC20 token = IERC20(listing.creatorToken);
        uint256 balance = token.balanceOf(msg.sender);
        if (balance < listing.price) {
            revert InsufficientBalance(msg.sender, listing.price, balance);
        }
        
        // Execute trade
        _executeTrade(
            listing.tokenId,
            listing.seller,
            msg.sender,
            listing.price,
            listing.creatorToken
        );
        
        // Deactivate listing
        listing.active = false;
        tokenIdToListingId[listing.tokenId] = 0;
        
        // Cancel all other offers for this token
        _cancelAllOffers(listing.tokenId);
    }
    
    /**
     * @dev Accept an offer on an NFT
     * @param tokenId The NFT token ID
     * @param offerId The offer ID to accept
     */
    function acceptOffer(uint256 tokenId, uint256 offerId) external nonReentrant whenNotPaused {
        // Verify NFT ownership
        address owner = nftContract.ownerOf(tokenId);
        if (owner != msg.sender) {
            revert NotNFTOwner(msg.sender, owner);
        }
        
        Offer[] storage offers = tokenOffers[tokenId];
        
        // Find the offer
        bool found = false;
        uint256 offerIndex;
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].offerId == offerId) {
                found = true;
                offerIndex = i;
                break;
            }
        }
        
        require(found, "Offer not found");
        
        Offer storage offer = offers[offerIndex];
        
        // Check if offer is active
        if (!offer.active) {
            revert OfferNotActive(offerId);
        }
        
        // Validate trading window
        if (block.timestamp >= offer.expiresAt) {
            offer.active = false;
            revert TradingWindowExpired(tokenId, offer.expiresAt);
        }
        
        // Execute trade (tokens already escrowed)
        _executeTradeWithEscrow(
            tokenId,
            msg.sender,
            offer.buyer,
            offer.amount,
            offer.creatorToken
        );
        
        // Deactivate offer
        offer.active = false;
        
        // Cancel listing if exists
        uint256 listingId = tokenIdToListingId[tokenId];
        if (listingId != 0 && listings[listingId].active) {
            listings[listingId].active = false;
            tokenIdToListingId[tokenId] = 0;
            emit ListingCancelled(tokenId, listingId, msg.sender);
        }
        
        // Cancel all other offers
        _cancelAllOffers(tokenId);
        
        emit OfferAccepted(tokenId, offerId, msg.sender, offer.buyer, offer.amount);
    }
    
    /**
     * @dev Internal function to execute trade with token transfer
     * @param tokenId The NFT token ID
     * @param seller The seller address
     * @param buyer The buyer address
     * @param price The trade price
     * @param creatorToken The creator token address
     */
    function _executeTrade(
        uint256 tokenId,
        address seller,
        address buyer,
        uint256 price,
        address creatorToken
    ) internal {
        // Calculate fee
        uint256 feeAmount = (price * platformFee) / 10000;
        uint256 sellerAmount = price - feeAmount;
        
        // Transfer creator tokens from buyer
        IERC20 token = IERC20(creatorToken);
        
        // Transfer fee to fee recipient
        bool feeSuccess = token.transferFrom(buyer, feeRecipient, feeAmount);
        require(feeSuccess, "Fee transfer failed");
        
        // Transfer remaining amount to seller
        bool sellerSuccess = token.transferFrom(buyer, seller, sellerAmount);
        require(sellerSuccess, "Seller transfer failed");
        
        // Transfer NFT to buyer
        nftContract.safeTransferFrom(seller, buyer, tokenId);
        
        // Record trade history
        tradeHistory[tokenId].push(TradeHistory({
            tokenId: tokenId,
            seller: seller,
            buyer: buyer,
            price: price,
            timestamp: block.timestamp
        }));
        
        emit FeeCollected(tokenId, feeRecipient, feeAmount);
        emit TradeExecuted(tokenId, seller, buyer, price, block.timestamp);
    }
    
    /**
     * @dev Internal function to execute trade with escrowed tokens
     * @param tokenId The NFT token ID
     * @param seller The seller address
     * @param buyer The buyer address
     * @param price The trade price
     * @param creatorToken The creator token address
     */
    function _executeTradeWithEscrow(
        uint256 tokenId,
        address seller,
        address buyer,
        uint256 price,
        address creatorToken
    ) internal {
        // Calculate fee
        uint256 feeAmount = (price * platformFee) / 10000;
        uint256 sellerAmount = price - feeAmount;
        
        // Transfer escrowed tokens
        IERC20 token = IERC20(creatorToken);
        
        // Transfer fee to fee recipient
        bool feeSuccess = token.transfer(feeRecipient, feeAmount);
        require(feeSuccess, "Fee transfer failed");
        
        // Transfer remaining amount to seller
        bool sellerSuccess = token.transfer(seller, sellerAmount);
        require(sellerSuccess, "Seller transfer failed");
        
        // Transfer NFT to buyer
        nftContract.safeTransferFrom(seller, buyer, tokenId);
        
        // Record trade history
        tradeHistory[tokenId].push(TradeHistory({
            tokenId: tokenId,
            seller: seller,
            buyer: buyer,
            price: price,
            timestamp: block.timestamp
        }));
        
        emit FeeCollected(tokenId, feeRecipient, feeAmount);
        emit TradeExecuted(tokenId, seller, buyer, price, block.timestamp);
    }
    
    /**
     * @dev Internal function to cancel all offers for a token
     * @param tokenId The NFT token ID
     */
    function _cancelAllOffers(uint256 tokenId) internal {
        Offer[] storage offers = tokenOffers[tokenId];
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].active) {
                offers[i].active = false;
                
                // Refund escrowed tokens
                IERC20 token = IERC20(offers[i].creatorToken);
                bool success = token.transfer(offers[i].buyer, offers[i].amount);
                
                if (success) {
                    emit OfferCancelled(tokenId, offers[i].offerId, offers[i].buyer);
                }
            }
        }
    }

    // ============ Trading Window Logic ============
    
    /**
     * @dev Get the trading window end time for an NFT
     * @param auctionEndTime The auction end timestamp
     * @param meetingStartTime The meeting start timestamp
     * @return The trading window expiration timestamp
     */
    function getTradingWindowEnd(
        uint256 auctionEndTime,
        uint256 meetingStartTime
    ) public pure returns (uint256) {
        // Trading window ends at the earlier of:
        // 1. Meeting start time
        // 2. 24 hours after auction end
        uint256 twentyFourHoursAfterAuction = auctionEndTime + 24 hours;
        
        return meetingStartTime < twentyFourHoursAfterAuction 
            ? meetingStartTime 
            : twentyFourHoursAfterAuction;
    }
    
    /**
     * @dev Check if current time is within trading window
     * @param expiresAt The trading window expiration timestamp
     * @return True if within trading window, false otherwise
     */
    function isWithinTradingWindow(uint256 expiresAt) public view returns (bool) {
        return block.timestamp < expiresAt;
    }
    
    /**
     * @dev Expire a listing manually (can be called by anyone)
     * @param listingId The listing ID to expire
     */
    function expireListing(uint256 listingId) external {
        Listing storage listing = listings[listingId];
        
        require(listing.active, "Listing not active");
        require(block.timestamp >= listing.expiresAt, "Trading window still active");
        
        listing.active = false;
        tokenIdToListingId[listing.tokenId] = 0;
        
        emit ListingExpired(listing.tokenId, listingId);
    }
    
    /**
     * @dev Batch expire multiple listings
     * @param listingIds Array of listing IDs to expire
     */
    function batchExpireListings(uint256[] calldata listingIds) external {
        for (uint256 i = 0; i < listingIds.length; i++) {
            Listing storage listing = listings[listingIds[i]];
            
            if (listing.active && block.timestamp >= listing.expiresAt) {
                listing.active = false;
                tokenIdToListingId[listing.tokenId] = 0;
                
                emit ListingExpired(listing.tokenId, listingIds[i]);
            }
        }
    }

    // ============ Offer Refund Mechanism ============
    
    /**
     * @dev Withdraw an expired offer and get refund
     * @param tokenId The NFT token ID
     * @param offerId The offer ID to withdraw
     */
    function withdrawExpiredOffer(uint256 tokenId, uint256 offerId) external nonReentrant {
        Offer[] storage offers = tokenOffers[tokenId];
        
        // Find the offer
        bool found = false;
        uint256 offerIndex;
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].offerId == offerId) {
                found = true;
                offerIndex = i;
                break;
            }
        }
        
        require(found, "Offer not found");
        
        Offer storage offer = offers[offerIndex];
        
        // Verify caller is the buyer
        require(offer.buyer == msg.sender, "Not offer creator");
        
        // Check if offer is still active
        require(offer.active, "Offer already inactive");
        
        // Check if offer has expired
        require(block.timestamp >= offer.expiresAt, "Offer not expired yet");
        
        // Deactivate offer
        offer.active = false;
        
        // Refund escrowed tokens
        IERC20 token = IERC20(offer.creatorToken);
        bool success = token.transfer(msg.sender, offer.amount);
        require(success, "Token refund failed");
        
        emit OfferRefunded(tokenId, offerId, msg.sender, offer.amount);
    }
    
    /**
     * @dev Batch withdraw multiple expired offers
     * @param tokenIds Array of NFT token IDs
     * @param offerIds Array of offer IDs corresponding to token IDs
     */
    function batchWithdrawExpiredOffers(
        uint256[] calldata tokenIds,
        uint256[] calldata offerIds
    ) external nonReentrant {
        require(tokenIds.length == offerIds.length, "Array length mismatch");
        
        for (uint256 i = 0; i < tokenIds.length; i++) {
            uint256 tokenId = tokenIds[i];
            uint256 offerId = offerIds[i];
            
            Offer[] storage offers = tokenOffers[tokenId];
            
            // Find the offer
            for (uint256 j = 0; j < offers.length; j++) {
                if (offers[j].offerId == offerId) {
                    Offer storage offer = offers[j];
                    
                    // Only process if caller is buyer, offer is active, and expired
                    if (offer.buyer == msg.sender && 
                        offer.active && 
                        block.timestamp >= offer.expiresAt) {
                        
                        // Deactivate offer
                        offer.active = false;
                        
                        // Refund escrowed tokens
                        IERC20 token = IERC20(offer.creatorToken);
                        bool success = token.transfer(msg.sender, offer.amount);
                        
                        if (success) {
                            emit OfferRefunded(tokenId, offerId, msg.sender, offer.amount);
                        }
                    }
                    
                    break;
                }
            }
        }
    }
    
    /**
     * @dev Get all expired offers for a user across all tokens
     * @param user The user address
     * @return tokenIds Array of token IDs with expired offers
     * @return offerIds Array of expired offer IDs
     * @return amounts Array of refundable amounts
     */
    function getExpiredOffersForUser(address user) 
        external 
        view 
        returns (
            uint256[] memory tokenIds,
            uint256[] memory offerIds,
            uint256[] memory amounts
        ) 
    {
        // First pass: count expired offers
        uint256 count = 0;
        
        // We need to iterate through all possible token IDs
        // This is gas-intensive, so we limit to a reasonable range
        // In production, consider using off-chain indexing
        uint256 maxTokenId = 1000; // Adjust based on expected NFT count
        
        for (uint256 tokenId = 1; tokenId <= maxTokenId; tokenId++) {
            Offer[] storage offers = tokenOffers[tokenId];
            
            for (uint256 i = 0; i < offers.length; i++) {
                if (offers[i].buyer == user && 
                    offers[i].active && 
                    block.timestamp >= offers[i].expiresAt) {
                    count++;
                }
            }
        }
        
        // Second pass: populate arrays
        tokenIds = new uint256[](count);
        offerIds = new uint256[](count);
        amounts = new uint256[](count);
        
        uint256 index = 0;
        
        for (uint256 tokenId = 1; tokenId <= maxTokenId && index < count; tokenId++) {
            Offer[] storage offers = tokenOffers[tokenId];
            
            for (uint256 i = 0; i < offers.length; i++) {
                if (offers[i].buyer == user && 
                    offers[i].active && 
                    block.timestamp >= offers[i].expiresAt) {
                    
                    tokenIds[index] = tokenId;
                    offerIds[index] = offers[i].offerId;
                    amounts[index] = offers[i].amount;
                    index++;
                    
                    if (index >= count) break;
                }
            }
        }
    }

    // ============ Query Functions ============
    
    /**
     * @dev Get trade history for an NFT
     * @param tokenId The NFT token ID
     * @return Array of trade history records
     */
    function getTradeHistory(uint256 tokenId) external view returns (TradeHistory[] memory) {
        return tradeHistory[tokenId];
    }
    
    /**
     * @dev Get the highest offer for an NFT
     * @param tokenId The NFT token ID
     * @return The highest offer amount (0 if no offers)
     */
    function getHighestOffer(uint256 tokenId) external view returns (uint256) {
        Offer[] memory offers = tokenOffers[tokenId];
        uint256 highest = 0;
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].active && 
                block.timestamp < offers[i].expiresAt && 
                offers[i].amount > highest) {
                highest = offers[i].amount;
            }
        }
        
        return highest;
    }
    
    /**
     * @dev Get the number of active offers for an NFT
     * @param tokenId The NFT token ID
     * @return The count of active offers
     */
    function getActiveOfferCount(uint256 tokenId) external view returns (uint256) {
        Offer[] memory offers = tokenOffers[tokenId];
        uint256 count = 0;
        
        for (uint256 i = 0; i < offers.length; i++) {
            if (offers[i].active && block.timestamp < offers[i].expiresAt) {
                count++;
            }
        }
        
        return count;
    }
    
    /**
     * @dev Get the last sale price for an NFT
     * @param tokenId The NFT token ID
     * @return The last sale price (0 if never sold)
     */
    function getLastSalePrice(uint256 tokenId) external view returns (uint256) {
        TradeHistory[] memory history = tradeHistory[tokenId];
        
        if (history.length == 0) {
            return 0;
        }
        
        return history[history.length - 1].price;
    }
    
    // ============ Admin Functions ============
    
    /**
     * @dev Update platform fee (only owner)
     * @param newFee The new fee in basis points (e.g., 250 = 2.5%)
     */
    function updatePlatformFee(uint256 newFee) external onlyOwner {
        require(newFee <= 1000, "Fee too high"); // Max 10%
        platformFee = newFee;
    }
    
    /**
     * @dev Update fee recipient (only owner)
     * @param newRecipient The new fee recipient address
     */
    function updateFeeRecipient(address newRecipient) external onlyOwner {
        require(newRecipient != address(0), "Invalid recipient");
        feeRecipient = newRecipient;
    }
    
    /**
     * @dev Pause the marketplace (only owner)
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause the marketplace (only owner)
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Emergency withdrawal of stuck tokens (only owner)
     * @param token The token address to withdraw
     * @param amount The amount to withdraw
     */
    function emergencyWithdraw(address token, uint256 amount) external onlyOwner {
        IERC20(token).transfer(owner(), amount);
    }
}
