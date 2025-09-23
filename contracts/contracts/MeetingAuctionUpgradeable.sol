// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";

contract MeetingAuction is ReentrancyGuard, Ownable, Pausable, ERC721 {
    struct Auction {
        uint256 id;
        address host;
        uint256 startBlock;
        uint256 endBlock;
        uint256 reservePrice;
        uint256 highestBid;
        address highestBidder;
        string meetingMetadataIPFS;
        string hostTwitterId;
        bool ended;
        bool meetingScheduled;
        uint256 duration; // Meeting duration in minutes
        uint256 nftTokenId; // NFT token ID minted for winner
        // Marketplace display fields
        string sellerName; // Host display name
        string eventName; // Event title
        uint256 eventDate; // Unix timestamp
        uint256 eventStartTime; // Unix timestamp
        uint256 eventEndTime; // Unix timestamp
        string profilePicture; // Host profile image URL
    }
    
    // Storage optimization: pack multiple values
    struct BidderInfo {
        uint128 totalBids;
        uint64 bidCount;
        uint64 lastBidBlock;
    }
    
    // NFT metadata for meeting access
    struct NFTMetadata {
        uint256 auctionId;
        address host;
        string hostTwitterId;
        string meetingMetadataIPFS;
        uint256 meetingDuration;
        uint256 mintTimestamp;
    }
    
    // Individual bid transaction tracking
    struct BidTransaction {
        address bidder;
        uint256 amount;
        uint256 timestamp;
        uint256 blockNumber;
        bytes32 blockHash; // Block hash for verification (available at bid time)
        bool isOutbid; // Whether this bid was outbid
    }
    
    // User's bid summary for an auction
    struct UserBidSummary {
        uint256 auctionId;
        uint256 highestBidAmount;
        uint256 totalBidsPlaced;
        uint256 firstBidTime;
        uint256 lastBidTime;
        bool isWinning;
        bool hasWon;
    }
    
    // Mappings
    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => mapping(address => uint256)) public pendingReturns;
    mapping(address => BidderInfo) public bidderStats;
    mapping(string => uint256) public twitterIdAuctionCount; // Track number of auctions per Twitter ID
    mapping(uint256 => NFTMetadata) public nftMetadata; // NFT token ID to metadata
    mapping(uint256 => bool) public nftUsedForMeeting; // tokenId => used status
    
    // Transaction tracking mappings
    mapping(uint256 => BidTransaction[]) public auctionBidHistory; // auctionId => array of bid transactions
    mapping(uint256 => uint256) public auctionBidCount; // auctionId => total bid count
    mapping(address => uint256[]) public userBidAuctions; // user => array of auction IDs they've bid on
    mapping(uint256 => mapping(address => UserBidSummary)) public userAuctionBids; // auctionId => user => bid summary
    
    // State variables
    uint256 public auctionCounter;
    uint256 public nftCounter; // NFT token counter
    uint256 public platformFee = 250; // 2.5% in basis points
    uint256 public constant MIN_BID_INCREMENT = 0.01 ether;
    uint256 public constant ANTI_SNIPE_BLOCKS = 50; // ~10 minutes
    uint256 public constant EXTENSION_BLOCKS = 25; // ~5 minutes
    uint256 public constant MAX_AUCTIONS_PER_TWITTER_ID = 3; // Maximum auctions per Twitter ID
    
    // Events
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed host,
        string twitterId,
        uint256 reservePrice,
        uint256 endBlock,
        string metadataIPFS
    );
    
    event BidPlaced(
        uint256 indexed auctionId,
        address indexed bidder,
        uint256 amount,
        uint256 newEndBlock
    );
    
    event AuctionEnded(
        uint256 indexed auctionId,
        address indexed winner,
        address indexed host,
        uint256 winningBid,
        uint256 nftTokenId
    );
    
    event MeetingScheduled(
        uint256 indexed auctionId,
        string meetingAccessHash
    );
    
    event FundsWithdrawn(
        uint256 indexed auctionId,
        address indexed recipient,
        uint256 amount
    );
    
    // Events for NFT transfer tracking and burning
    event NFTTransferred(
        uint256 indexed tokenId,
        address indexed from,
        address indexed to,
        uint256 auctionId
    );
    
    event NFTBurnedForMeeting(
        uint256 indexed tokenId,
        uint256 indexed auctionId,
        address indexed user
    );
    
    event AuctionCancelled(
        uint256 indexed auctionId,
        address indexed host,
        uint256 refundAmount
    );
    
    event BidOutbid(
        uint256 indexed auctionId,
        address indexed outbidBidder,
        uint256 outbidAmount,
        address indexed newHighestBidder,
        uint256 newHighestBid
    );
    
    // ✅ ADD: Missing events for refund tracking
    event RefundProcessed(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event RefundFailed(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event AuctionCountDecremented(string indexed twitterId, uint256 newCount);

    // Constructor
    constructor() Ownable() ERC721("MeetingPass", "MEET") {}
    
    /**
     * @dev Create auction - called by backend after Twitter auth
     */
    function createAuction(
        address _host,
        string memory _twitterId,
        uint256 _duration, // blocks until end
        uint256 _reservePrice,
        string memory _metadataIPFS,
        uint256 _meetingDuration,
        // Marketplace display fields
        string memory _sellerName,
        string memory _eventName,
        uint256 _eventDate,
        uint256 _eventStartTime,
        uint256 _eventEndTime,
        string memory _profilePicture,
        string memory /* _meetingURL */
    ) external whenNotPaused returns (uint256) {
        require(_host != address(0), "Invalid host address");
        require(bytes(_twitterId).length > 0, "Twitter ID cannot be empty");
        require(twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER_ID, "Twitter ID auction limit exceeded");
        require(_duration > ANTI_SNIPE_BLOCKS, "Duration too short");
        require(_reservePrice >= MIN_BID_INCREMENT, "Reserve too low");
        
        uint256 auctionId = ++auctionCounter;
        uint256 endBlock = block.number + _duration;
        
        auctions[auctionId] = Auction({
            id: auctionId,
            host: _host,
            startBlock: block.number,
            endBlock: endBlock,
            reservePrice: _reservePrice,
            highestBid: 0,
            highestBidder: address(0),
            meetingMetadataIPFS: _metadataIPFS,
            hostTwitterId: _twitterId,
            ended: false,
            meetingScheduled: false,
            duration: _meetingDuration,
            nftTokenId: 0,
            // Marketplace display fields
            sellerName: _sellerName,
            eventName: _eventName,
            eventDate: _eventDate,
            eventStartTime: _eventStartTime,
            eventEndTime: _eventEndTime,
            profilePicture: _profilePicture
        });
        
        // ✅ CRITICAL FIX: Increment count AFTER successful auction creation
        twitterIdAuctionCount[_twitterId]++;
        
        emit AuctionCreated(
            auctionId,
            _host,
            _twitterId,
            _reservePrice,
            endBlock,
            _metadataIPFS
        );
        
        return auctionId;
    }
    
    /**
     * @dev Place bid with anti-sniping protection
     */
    function placeBid(uint256 _auctionId) 
        external 
        payable 
        nonReentrant 
        whenNotPaused 
    {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "Auction does not exist");
        require(!auction.ended, "Auction already ended");
        require(msg.sender != auction.host, "Host cannot bid");
        
        // Auto-end auction if time has passed
        if (block.number >= auction.endBlock) {
            _endAuctionInternal(_auctionId);
            // ✅ CRITICAL FIX: Refund the bidder if they bid on an expired auction
            if (msg.value > 0) {
                (bool success, ) = msg.sender.call{value: msg.value}("");
                if (!success) {
                    // If refund fails, add to pending returns
                    pendingReturns[_auctionId][msg.sender] += msg.value;
                }
            }
            return;
        }
        require(
            msg.value >= auction.highestBid + MIN_BID_INCREMENT,
            "Bid too low"
        );
        require(msg.value >= auction.reservePrice, "Below reserve price");
        
        // Anti-sniping protection
        uint256 newEndBlock = auction.endBlock;
        if (auction.endBlock - block.number < ANTI_SNIPE_BLOCKS) {
            newEndBlock = auction.endBlock + EXTENSION_BLOCKS;
            auction.endBlock = newEndBlock;
        }
        
        // Store previous highest bidder and amount before updating
        address previousHighestBidder = auction.highestBidder;
        uint256 previousHighestBid = auction.highestBid;
        
        // Handle previous highest bidder refund
        if (previousHighestBidder != address(0)) {
            pendingReturns[_auctionId][previousHighestBidder] += previousHighestBid;
        }
        
        // Update auction state
        auction.highestBid = msg.value;
        auction.highestBidder = msg.sender;
        
        // Update bidder statistics
        BidderInfo storage bidder = bidderStats[msg.sender];
        bidder.totalBids += uint128(msg.value);
        bidder.bidCount++;
        bidder.lastBidBlock = uint64(block.number);
        
        // Track bid transaction
        BidTransaction memory newBid = BidTransaction({
            bidder: msg.sender,
            amount: msg.value,
            timestamp: block.timestamp,
            blockNumber: block.number,
            blockHash: blockhash(block.number - 1), // Previous block hash (current block hash not available)
            isOutbid: false
        });
        
        // ✅ CRITICAL FIX: Reset ALL previous bidders as not winning FIRST
        // This ensures only the current highest bidder is marked as winning
        _resetAllBiddersWinningStatus(_auctionId);
        
        // Mark previous highest bidder as outbid and emit event
        if (previousHighestBidder != address(0) && auctionBidHistory[_auctionId].length > 0) {
            uint256 lastIndex = auctionBidHistory[_auctionId].length - 1;
            auctionBidHistory[_auctionId][lastIndex].isOutbid = true;
            
            // Emit outbid event
            emit BidOutbid(
                _auctionId,
                previousHighestBidder,
                previousHighestBid, // This is the outbid amount (previous highest bid)
                msg.sender,
                msg.value // This is the new highest bid
            );
        }
        
        // Add new bid to history
        auctionBidHistory[_auctionId].push(newBid);
        auctionBidCount[_auctionId]++;
        
        // Track user's participation in this auction
        if (userAuctionBids[_auctionId][msg.sender].auctionId == 0) {
            // First time bidding on this auction
            userBidAuctions[msg.sender].push(_auctionId);
            userAuctionBids[_auctionId][msg.sender] = UserBidSummary({
                auctionId: _auctionId,
                highestBidAmount: msg.value,
                totalBidsPlaced: 1,
                firstBidTime: block.timestamp,
                lastBidTime: block.timestamp,
                isWinning: true,
                hasWon: false
            });
        } else {
            // Update existing bid summary
            UserBidSummary storage userBid = userAuctionBids[_auctionId][msg.sender];
            userBid.highestBidAmount = msg.value;
            userBid.totalBidsPlaced++;
            userBid.lastBidTime = block.timestamp;
            userBid.isWinning = true;
        }
        
        emit BidPlaced(_auctionId, msg.sender, msg.value, newEndBlock);
    }
    
    /**
     * @dev End auction and distribute funds with NFT minting
     */
    function endAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "Auction does not exist");
        require(block.number >= auction.endBlock, "Auction still active");
        require(!auction.ended, "Auction already ended");
        
        _endAuctionInternal(_auctionId);
    }
    
    /**
     * @dev Internal function to end auction and handle all logic
     */
    function _endAuctionInternal(uint256 _auctionId) internal {
        Auction storage auction = auctions[_auctionId];
        
        require(!auction.ended, "Auction already ended");
        
        auction.ended = true;
        uint256 nftTokenId = 0;
        
        // Decrement Twitter ID auction count when auction ends
        twitterIdAuctionCount[auction.hostTwitterId]--;
        emit AuctionCountDecremented(auction.hostTwitterId, twitterIdAuctionCount[auction.hostTwitterId]);
        
        // Reset ALL bidders' winning status first
        _resetAllBiddersWinningStatus(_auctionId);
        
        // Transfer funds and mint NFT if there was a winner
        if (auction.highestBidder != address(0)) {
            // ✅ CRITICAL FIX: Process refunds FIRST before calculating platform/host amounts
            // This ensures outbid bidders get their refunds from the contract balance
            _processAutomaticRefunds(_auctionId, auction.highestBidder);
            
            // ✅ CRITICAL FIX: Clear winner's pendingReturns since they won
            // The winner's funds should go to host and platform, not back to them
            pendingReturns[_auctionId][auction.highestBidder] = 0;
            
            // ✅ CRITICAL FIX: Calculate platform and host amounts from winning bid
            uint256 platformAmount = (auction.highestBid * platformFee) / 10000;
            uint256 hostAmount = auction.highestBid - platformAmount;
            
            // The contract balance should contain the winning bid amount
            // (refunds have already been processed and added to pendingReturns)
            require(address(this).balance >= platformAmount + hostAmount, "Insufficient balance for payments");
            
            // Transfer to platform (owner)
            (bool platformSuccess, ) = payable(owner()).call{value: platformAmount}("");
            require(platformSuccess, "Platform transfer failed");
            
            // Transfer to host
            (bool hostSuccess, ) = auction.host.call{value: hostAmount}("");
            require(hostSuccess, "Host transfer failed");
            
            // Mint NFT for winner as meeting access pass
            nftTokenId = ++nftCounter;
            auction.nftTokenId = nftTokenId;
            _safeMint(auction.highestBidder, nftTokenId);
            
            // Store NFT metadata
            nftMetadata[nftTokenId] = NFTMetadata({
                auctionId: _auctionId,
                host: auction.host,
                hostTwitterId: auction.hostTwitterId,
                meetingMetadataIPFS: auction.meetingMetadataIPFS,
                meetingDuration: auction.duration,
                mintTimestamp: block.timestamp
            });
            
            // CRITICAL FIX: Only mark the actual winner as having won
            userAuctionBids[_auctionId][auction.highestBidder].hasWon = true;
            userAuctionBids[_auctionId][auction.highestBidder].isWinning = true;
        } else {
            // ✅ FIXED: No winner - automatically refund ALL bidders
            _processAutomaticRefunds(_auctionId, address(0));
        }
        
        emit AuctionEnded(
            _auctionId,
            auction.highestBidder,
            auction.host,
            auction.highestBid,
            nftTokenId
        );
    }
    
    /**
     * @dev Reset all bidders' winning status to ensure only one winner
     * @param _auctionId The auction ID
     */
    function _resetAllBiddersWinningStatus(uint256 _auctionId) internal {
        BidTransaction[] storage bidHistory = auctionBidHistory[_auctionId];
        
        for (uint256 i = 0; i < bidHistory.length; i++) {
            address bidder = bidHistory[i].bidder;
            if (bidder != address(0)) {
                userAuctionBids[_auctionId][bidder].isWinning = false;
            }
        }
    }
    
    /**
     * @dev Process automatic refunds for bidders using withdrawal pattern
     * @param _auctionId The auction ID
     * @param _winner The winner address (address(0) means no winner - refund all)
     */
    function _processAutomaticRefunds(uint256 _auctionId, address _winner) internal {
        BidTransaction[] storage bidHistory = auctionBidHistory[_auctionId];
        
        // RESEARCH-BASED FIX: Reduce gas limit to prevent gas exceeded errors
        uint256 maxRefundsPerTx = 20; // Reduced from 50 to prevent gas limit issues
        uint256 refundsProcessed = 0;
        
        // Track which bidders we've already processed to avoid duplicates
        address[] memory processedBidders = new address[](maxRefundsPerTx);
        uint256 processedCount = 0;
        
        // RESEARCH-BASED FIX: Use withdrawal pattern instead of direct transfers
        // This prevents gas limit issues and follows security best practices
        for (uint256 i = 0; i < bidHistory.length && refundsProcessed < maxRefundsPerTx; i++) {
            address bidder = bidHistory[i].bidder;
            
            // Skip winner to avoid double refund (only when there's a winner)
            if (_winner != address(0) && bidder == _winner) {
                continue;
            }
            
            // Skip if already processed this bidder
            bool alreadyProcessed = false;
            for (uint256 j = 0; j < processedCount; j++) {
                if (processedBidders[j] == bidder) {
                    alreadyProcessed = true;
                    break;
                }
            }
            
            if (alreadyProcessed || bidder == address(0)) {
                continue;
            }
            
            // ✅ CRITICAL FIX: Calculate refund amount correctly
            uint256 refundAmount = 0;
            
            // Use pending returns if available (from previous outbids)
            if (pendingReturns[_auctionId][bidder] > 0) {
                refundAmount = pendingReturns[_auctionId][bidder];
            } else {
                // Calculate from bid history if no pending returns
                if (_winner != address(0) && bidder != _winner) {
                    // Outbid bidder - refund their total bid amounts
                    for (uint256 k = 0; k < bidHistory.length; k++) {
                        if (bidHistory[k].bidder == bidder) {
                            refundAmount += bidHistory[k].amount;
                        }
                    }
                } else if (_winner == address(0)) {
                    // No winner - refund all bid amounts
                    for (uint256 k = 0; k < bidHistory.length; k++) {
                        if (bidHistory[k].bidder == bidder) {
                            refundAmount += bidHistory[k].amount;
                        }
                    }
                }
            }
            
            if (refundAmount > 0) {
                // ✅ RESEARCH-BASED FIX: Use withdrawal pattern - don't transfer directly
                // Instead, add to pending returns for user to withdraw later
                pendingReturns[_auctionId][bidder] = refundAmount;
                emit RefundProcessed(_auctionId, bidder, refundAmount);
                refundsProcessed++;
            }
            
            // Mark this bidder as processed (only if we haven't reached the limit)
            if (processedCount < maxRefundsPerTx) {
                processedBidders[processedCount] = bidder;
                processedCount++;
            }
        }
    }
    
    /**
     * @dev Schedule meeting (backend calls this)
     */
    function scheduleMeeting(
        uint256 _auctionId,
        string memory _meetingAccessHash
    ) external {
        Auction storage auction = auctions[_auctionId];
        require(auction.id != 0, "Auction does not exist");
        require(auction.host == msg.sender || msg.sender == owner(), "Only host or owner can schedule meeting");
        require(auction.ended, "Auction not ended");
        require(!auction.meetingScheduled, "Meeting already scheduled");
        
        auction.meetingScheduled = true;
        
        emit MeetingScheduled(_auctionId, _meetingAccessHash);
    }
    
    /**
     * @dev Burn NFT for meeting access - CRITICAL for backend flow
     */
    function burnNFTForMeeting(uint256 _tokenId) 
        external 
        nonReentrant 
        returns (uint256 auctionId) 
    {
        require(_exists(_tokenId), "Token does not exist");
        require(ownerOf(_tokenId) == msg.sender, "Not token owner");
        require(!nftUsedForMeeting[_tokenId], "NFT already used for meeting");
        
        // Get auction ID from NFT metadata
        NFTMetadata memory metadata = nftMetadata[_tokenId];
        auctionId = metadata.auctionId;
        
        // Verify auction is ended and meeting is scheduled
        Auction memory auction = auctions[auctionId];
        require(auction.ended, "Auction not ended");
        require(auction.meetingScheduled, "Meeting not scheduled");
        
        // Mark as used and burn
        nftUsedForMeeting[_tokenId] = true;
        _burn(_tokenId);
        
        emit NFTBurnedForMeeting(_tokenId, auctionId, msg.sender);
        
        return auctionId;
    }
    
    /**
     * @dev Check if NFT can be burned for meeting access
     */
    function canBurnForMeeting(uint256 _tokenId, address _user) 
        external 
        view 
        returns (bool) 
    {
        if (!_exists(_tokenId)) return false;
        if (ownerOf(_tokenId) != _user) return false;
        if (nftUsedForMeeting[_tokenId]) return false;
        
        NFTMetadata memory metadata = nftMetadata[_tokenId];
        Auction memory auction = auctions[metadata.auctionId];
        
        return auction.ended && auction.meetingScheduled;
    }
    
    /**
     * @dev Get all NFTs owned by user (for "Get My Meetings" API) - optimized
     * NOTE: This function may be gas-expensive for users with many NFTs
     * Consider using pagination or off-chain indexing for better UX
     */
    function getNFTsOwnedByUser(address _user) 
        external 
        view 
        returns (uint256[] memory tokenIds, uint256[] memory auctionIds) 
    {
        uint256 balance = balanceOf(_user);
        
        // Handle edge case: user has no NFTs
        if (balance == 0) {
            return (new uint256[](0), new uint256[](0));
        }
        
        // Pre-allocate arrays with exact size
        uint256[] memory tokens = new uint256[](balance);
        uint256[] memory auctionIdsArray = new uint256[](balance);
        
        uint256 count = 0;
        
        // Optimized: only check up to nftCounter
        for (uint256 i = 1; i <= nftCounter && count < balance; i++) {
            if (_exists(i) && ownerOf(i) == _user && !nftUsedForMeeting[i]) {
                tokens[count] = i;
                auctionIdsArray[count] = nftMetadata[i].auctionId;
                count++;
            }
        }
        
        // Resize arrays to actual count (in case balance was overestimated)
        if (count < balance) {
            uint256[] memory finalTokens = new uint256[](count);
            uint256[] memory finalAuctions = new uint256[](count);
            
            for (uint256 i = 0; i < count; i++) {
                finalTokens[i] = tokens[i];
                finalAuctions[i] = auctionIdsArray[i];
            }
            
            return (finalTokens, finalAuctions);
        }
        
        return (tokens, auctionIdsArray);
    }
    
    /**
     * @dev Cancel auction (host only) - ends auction and refunds all bidders
     */
    function cancelAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "Auction does not exist");
        require(auction.host == msg.sender, "Only host can cancel");
        require(!auction.ended, "Auction already ended");
        require(block.number < auction.endBlock, "Auction already ended");
        
        // Mark auction as ended
        auction.ended = true;
        
        // Decrement Twitter ID auction count when auction is cancelled
        twitterIdAuctionCount[auction.hostTwitterId]--;
        emit AuctionCountDecremented(auction.hostTwitterId, twitterIdAuctionCount[auction.hostTwitterId]);
        
        // Reset winning status for all bidders
        _resetAllBiddersWinningStatus(_auctionId);
        
        // Refund highest bidder if exists
        if (auction.highestBidder != address(0)) {
            pendingReturns[_auctionId][auction.highestBidder] += auction.highestBid;
        }
        
        // Process automatic refunds for all bidders (including highest bidder)
        _processAutomaticRefunds(_auctionId, address(0)); // address(0) means refund ALL bidders
        
        // Emit cancellation event
        emit AuctionCancelled(
            _auctionId,
            auction.host,
            auction.highestBid
        );
        
        // Also emit AuctionEnded for consistency
        emit AuctionEnded(
            _auctionId,
            address(0), // No winner since auction was cancelled
            auction.host,
            0, // No winning bid
            0  // No NFT minted
        );
    }

    /**
     * @dev Withdraw failed bids
     */
    function withdrawBid(uint256 _auctionId) external nonReentrant {
        uint256 amount = pendingReturns[_auctionId][msg.sender];
        require(amount > 0, "No funds to withdraw");
        
        pendingReturns[_auctionId][msg.sender] = 0;
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdrawal failed");
        
        emit FundsWithdrawn(_auctionId, msg.sender, amount);
    }
    
    /**
     * @dev Withdraw all pending returns for a user across all auctions
     */
    function withdrawAllPendingReturns() external nonReentrant {
        uint256[] memory userAuctions = userBidAuctions[msg.sender];
        uint256 totalAmount = 0;
        
        // First pass: calculate total amount without clearing
        for (uint256 i = 0; i < userAuctions.length; i++) {
            uint256 auctionId = userAuctions[i];
            uint256 amount = pendingReturns[auctionId][msg.sender];
            if (amount > 0) {
                totalAmount += amount;
            }
        }
        
        require(totalAmount > 0, "No funds to withdraw");
        
        // Second pass: clear pending returns and transfer
        for (uint256 i = 0; i < userAuctions.length; i++) {
            uint256 auctionId = userAuctions[i];
            if (pendingReturns[auctionId][msg.sender] > 0) {
                pendingReturns[auctionId][msg.sender] = 0;
            }
        }
        
        (bool success, ) = msg.sender.call{value: totalAmount}("");
        require(success, "Withdrawal failed");
        
        emit FundsWithdrawn(0, msg.sender, totalAmount); // Use 0 for auctionId to indicate all auctions
    }
    
    /**
     * @dev Process remaining refunds for an auction (for gas limit issues)
     * @param _auctionId The auction ID
     * @param _startIndex Starting index in bid history
     * @param _maxRefunds Maximum refunds to process in this call
     */
    function processRemainingRefunds(uint256 _auctionId, uint256 _startIndex, uint256 _maxRefunds) external nonReentrant {
        require(msg.sender == owner(), "Only owner can process remaining refunds");
        
        BidTransaction[] storage bidHistory = auctionBidHistory[_auctionId];
        Auction storage auction = auctions[_auctionId];
        
        require(auction.ended, "Auction not ended");
        
        uint256 refundsProcessed = 0;
        uint256 endIndex = _startIndex + _maxRefunds;
        if (endIndex > bidHistory.length) {
            endIndex = bidHistory.length;
        }
        
        for (uint256 i = _startIndex; i < endIndex && refundsProcessed < _maxRefunds; i++) {
            address bidder = bidHistory[i].bidder;
            
            // Skip winner
            if (bidder == auction.highestBidder) {
                continue;
            }
            
            // Calculate refund amount
            uint256 refundAmount = 0;
            for (uint256 k = 0; k < bidHistory.length; k++) {
                if (bidHistory[k].bidder == bidder) {
                    refundAmount += bidHistory[k].amount;
                }
            }
            
            if (refundAmount > 0) {
                pendingReturns[_auctionId][bidder] = refundAmount;
                emit RefundProcessed(_auctionId, bidder, refundAmount);
                refundsProcessed++;
            }
        }
    }
    
    /**
     * @dev Check if there are remaining refunds to process for an auction
     * @param _auctionId The auction ID
     * @return hasRemainingRefunds True if there are refunds to process
     * @return totalRefundsToProcess Total number of refunds to process
     */
    function checkRemainingRefunds(uint256 _auctionId) external view returns (bool hasRemainingRefunds, uint256 totalRefundsToProcess) {
        BidTransaction[] memory bidHistory = auctionBidHistory[_auctionId];
        Auction memory auction = auctions[_auctionId];
        
        if (!auction.ended) {
            return (false, 0);
        }
        
        uint256 refundsToProcess = 0;
        address[] memory uniqueBidders = new address[](bidHistory.length);
        uint256 uniqueCount = 0;
        
        // Find unique bidders (excluding winner)
        for (uint256 i = 0; i < bidHistory.length; i++) {
            address bidder = bidHistory[i].bidder;
            
            if (bidder == auction.highestBidder || bidder == address(0)) {
                continue;
            }
            
            // Check if already counted
            bool alreadyCounted = false;
            for (uint256 j = 0; j < uniqueCount; j++) {
                if (uniqueBidders[j] == bidder) {
                    alreadyCounted = true;
                    break;
                }
            }
            
            if (!alreadyCounted) {
                uniqueBidders[uniqueCount] = bidder;
                uniqueCount++;
                
                // ✅ CRITICAL FIX: Check if this bidder needs refunds processed
                // If they have no pending returns, they need refunds calculated from bid history
                if (pendingReturns[_auctionId][bidder] == 0) {
                    refundsToProcess++;
                }
            }
        }
        
        return (refundsToProcess > 0, refundsToProcess);
    }
    
    /**
     * @dev Check and auto-end expired auctions (can be called by anyone)
     */
    function checkAndEndExpiredAuctions(uint256[] memory _auctionIds) external {
        for (uint256 i = 0; i < _auctionIds.length; i++) {
            uint256 auctionId = _auctionIds[i];
            Auction storage auction = auctions[auctionId];
            
            // ✅ FIXED: Add proper validation
            if (auction.id != 0 && !auction.ended && block.number >= auction.endBlock) {
                _endAuctionInternal(auctionId);
            }
        }
    }
    
    /**
     * @dev Verify if address can access meeting (updated for burn-to-access logic)
     */
    function canAccessMeeting(uint256 _auctionId, address _user) 
        external 
        view 
        returns (bool) 
    {
        Auction memory auction = auctions[_auctionId];
        require(auction.ended, "Auction not ended");
        require(auction.meetingScheduled, "Meeting not scheduled");
        
        // Host can always access
        if (auction.host == _user) {
            return true;
        }
        
        // For participants: Check if they have a valid NFT they can burn
        if (auction.nftTokenId > 0 && _exists(auction.nftTokenId)) {
            return (ownerOf(auction.nftTokenId) == _user && 
                   !nftUsedForMeeting[auction.nftTokenId]);
        }
        
        return false;
    }
    
    /**
     * @dev Override tokenURI to provide NFT metadata
     */
    function tokenURI(uint256 tokenId) 
        public 
        view 
        override 
        returns (string memory) 
    {
        require(_exists(tokenId), "Token does not exist");
        
        NFTMetadata memory metadata = nftMetadata[tokenId];
        
        // Return IPFS URL for metadata
        return string(abi.encodePacked(
            "ipfs://",
            metadata.meetingMetadataIPFS
        ));
    }
    
    /**
     * @dev Get NFT metadata
     */
    function getNFTMetadata(uint256 tokenId) 
        external 
        view 
        returns (NFTMetadata memory) 
    {
        require(_exists(tokenId), "Token does not exist");
        return nftMetadata[tokenId];
    }
    
    /**
     * @dev Override transfer functions to emit tracking events
     */
    function _beforeTokenTransfer(
        address from,
        address to,
        uint256 tokenId,
        uint256 batchSize
    ) internal override {
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
        
        // Only emit for actual transfers (not minting/burning)
        if (from != address(0) && to != address(0)) {
            NFTMetadata memory metadata = nftMetadata[tokenId];
            emit NFTTransferred(tokenId, from, to, metadata.auctionId);
        }
    }
    
    // Internal Helper Functions
    
    /**
     * @dev Internal function to determine bid status
     */
    function _determineBidStatus(Auction memory auction, UserBidSummary memory userBid) 
        internal 
        pure 
        returns (string memory) 
    {
        // Check if user has bid on this auction
        if (userBid.auctionId == 0) {
            return "No Bid";
        }
        
        // Check if auction has ended
        bool auctionEnded = auction.ended;
        
        if (!auctionEnded) {
            // Auction still active
            if (userBid.isWinning) {
                return "Winning";
            } else {
                return "Outbid";
            }
        }
        
        // Auction has ended
        if (userBid.hasWon) {
            return "Won auction";
        } else {
            return "Lost Auction";
        }
    }
    
    /**
     * @dev Internal function to check if auction is ended
     */
    function _isAuctionEnded(Auction memory auction) internal view returns (bool) {
        return auction.ended || block.number >= auction.endBlock;
    }
    
    /**
     * @dev Internal function to categorize auction for host dashboard
     */
    function _categorizeHostAuction(Auction memory auction) 
        internal 
        view 
        returns (uint8 category) 
    {
        // 0 = upcomingEvents, 1 = eventsInAuction, 2 = pastEvents
        if (_isAuctionEnded(auction)) {
            return 2; // pastEvents
        } else if (auction.meetingScheduled) {
            return 0; // upcomingEvents
        } else {
            return 1; // eventsInAuction
        }
    }
    
    /**
     * @dev Internal function to categorize auction for user dashboard
     */
    function _categorizeUserAuction(Auction memory auction) 
        internal 
        view 
        returns (bool isPast) 
    {
        return _isAuctionEnded(auction);
    }

    // Dashboard Query Functions
    
    /**
     * @dev Get transaction history for an auction
     */
    function getAuctionBidHistory(uint256 _auctionId) 
        external 
        view 
        returns (BidTransaction[] memory) 
    {
        return auctionBidHistory[_auctionId];
    }
    
    /**
     * @dev Get user's bid summary for a specific auction
     */
    function getUserAuctionBidSummary(uint256 _auctionId, address _user) 
        external 
        view 
        returns (UserBidSummary memory) 
    {
        return userAuctionBids[_auctionId][_user];
    }
    
    /**
     * @dev Get all auctions a user has bid on
     */
    function getUserBidAuctions(address _user) 
        external 
        view 
        returns (uint256[] memory) 
    {
        return userBidAuctions[_user];
    }
    
    
    /**
     * @dev Get auction bid count
     */
    function getAuctionBidCount(uint256 _auctionId) 
        external 
        view 
        returns (uint256) 
    {
        return auctionBidCount[_auctionId];
    }
    
    /**
     * @dev Get bid transaction by index (for frontend to correlate with transaction hash)
     */
    function getBidTransactionByIndex(uint256 _auctionId, uint256 _index) 
        external 
        view 
        returns (BidTransaction memory) 
    {
        require(_index < auctionBidHistory[_auctionId].length, "Index out of bounds");
        return auctionBidHistory[_auctionId][_index];
    }
    
    
    /**
     * @dev Check if auction can be cancelled (host only, not ended, before end time)
     */
    function canCancelAuction(uint256 _auctionId, address _host) 
        external 
        view 
        returns (bool) 
    {
        Auction memory auction = auctions[_auctionId];
        return (auction.id != 0 && 
                auction.host == _host && 
                !auction.ended && 
                block.number < auction.endBlock);
    }
    
    /**
     * @dev Get categorized host dashboard data (optimized single-pass)
     */
    function getHostDashboardCategorized(address _host) 
        external 
        view 
        returns (
            Auction[] memory upcomingEvents,
            Auction[] memory eventsInAuction,
            Auction[] memory pastEvents
        ) 
    {
        // Pre-allocate arrays with maximum possible size
        Auction[] memory tempUpcoming = new Auction[](auctionCounter);
        Auction[] memory tempAuction = new Auction[](auctionCounter);
        Auction[] memory tempPast = new Auction[](auctionCounter);
        
        uint256 upcomingCount = 0;
        uint256 auctionCount = 0;
        uint256 pastCount = 0;
        
        // Single pass: categorize and populate simultaneously
        for (uint256 i = 1; i <= auctionCounter; i++) {
            Auction storage auction = auctions[i];
            
            // Only process auctions created by this host
            if (auction.host == _host) {
                uint8 category = _categorizeHostAuction(auction);
                
                if (category == 0) {
                    // upcomingEvents
                    tempUpcoming[upcomingCount] = auction;
                    upcomingCount++;
                } else if (category == 1) {
                    // eventsInAuction
                    tempAuction[auctionCount] = auction;
                    auctionCount++;
                } else {
                    // pastEvents
                    tempPast[pastCount] = auction;
                    pastCount++;
                }
            }
        }
        
        // Create final arrays with exact sizes
        upcomingEvents = new Auction[](upcomingCount);
        eventsInAuction = new Auction[](auctionCount);
        pastEvents = new Auction[](pastCount);
        
        // Copy data to final arrays
        for (uint256 i = 0; i < upcomingCount; i++) {
            upcomingEvents[i] = tempUpcoming[i];
        }
        for (uint256 i = 0; i < auctionCount; i++) {
            eventsInAuction[i] = tempAuction[i];
        }
        for (uint256 i = 0; i < pastCount; i++) {
            pastEvents[i] = tempPast[i];
        }
    }
    
    /**
     * @dev Get categorized user dashboard data (buyer dashboard - optimized single-pass)
     */
    function getUserDashboardCategorized(address _user) 
        external 
        view 
        returns (
            UserBidSummary[] memory myBids,
            Auction[] memory myBidAuctions,
            UserBidSummary[] memory pastEvents,
            Auction[] memory pastEventAuctions
        ) 
    {
        uint256[] memory userAuctions = userBidAuctions[_user];
        uint256 count = userAuctions.length;
        
        // Pre-allocate arrays with maximum possible size
        UserBidSummary[] memory tempActiveBids = new UserBidSummary[](count);
        Auction[] memory tempActiveAuctions = new Auction[](count);
        UserBidSummary[] memory tempPastBids = new UserBidSummary[](count);
        Auction[] memory tempPastAuctions = new Auction[](count);
        
        uint256 activeCount = 0;
        uint256 pastCount = 0;
        
        // Single pass: categorize and populate simultaneously
        for (uint256 i = 0; i < count; i++) {
            uint256 auctionId = userAuctions[i];
            Auction storage auction = auctions[auctionId];
            UserBidSummary memory userBid = userAuctionBids[auctionId][_user];
            
            bool isPast = _categorizeUserAuction(auction);
            
            if (isPast) {
                // ✅ FIXED: Include all past events where user participated (not just won)
                // This shows both won and lost auctions for complete history
                tempPastBids[pastCount] = userBid;
                tempPastAuctions[pastCount] = auction;
                pastCount++;
            } else {
                // Active bids
                tempActiveBids[activeCount] = userBid;
                tempActiveAuctions[activeCount] = auction;
                activeCount++;
            }
        }
        
        // Create final arrays with exact sizes
        myBids = new UserBidSummary[](activeCount);
        myBidAuctions = new Auction[](activeCount);
        pastEvents = new UserBidSummary[](pastCount);
        pastEventAuctions = new Auction[](pastCount);
        
        // Copy data to final arrays
        for (uint256 i = 0; i < activeCount; i++) {
            myBids[i] = tempActiveBids[i];
            myBidAuctions[i] = tempActiveAuctions[i];
        }
        for (uint256 i = 0; i < pastCount; i++) {
            pastEvents[i] = tempPastBids[i];
            pastEventAuctions[i] = tempPastAuctions[i];
        }
    }
    
    /**
     * @dev Determine user's bid status for an auction (optimized)
     */
    function getUserBidStatus(uint256 _auctionId, address _user) 
        external 
        view 
        returns (string memory status) 
    {
        Auction storage auction = auctions[_auctionId];
        UserBidSummary memory userBid = userAuctionBids[_auctionId][_user];
        
        return _determineBidStatus(auction, userBid);
    }
    
    /**
     * @dev Get user's bid status with detailed information (optimized)
     */
    function getUserBidStatusDetailed(uint256 _auctionId, address _user) 
        external 
        view 
        returns (
            string memory status,
            uint256 myBidAmount,
            uint256 currentBidAmount,
            bool isWinning,
            bool hasWon,
            bool auctionEnded
        ) 
    {
        Auction storage auction = auctions[_auctionId];
        UserBidSummary memory userBid = userAuctionBids[_auctionId][_user];
        
        myBidAmount = userBid.highestBidAmount;
        currentBidAmount = auction.highestBid;
        isWinning = userBid.isWinning;
        hasWon = userBid.hasWon;
        auctionEnded = _isAuctionEnded(auction);
        
        status = _determineBidStatus(auction, userBid);
    }

    // View functions
    function getAuction(uint256 _auctionId) 
        external 
        view 
        returns (Auction memory) 
    {
        return auctions[_auctionId];
    }
    
    /**
     * @dev Get active auctions with pagination (optimized)
     */
    function getActiveAuctions(uint256 _limit) 
        external 
        view 
        returns (uint256[] memory) 
    {
        // Handle edge case: no auctions exist
        if (auctionCounter == 0) {
            return new uint256[](0);
        }
        
        uint256 limit = _limit > 0 ? _limit : auctionCounter;
        uint256[] memory tempActive = new uint256[](limit);
        uint256 count = 0;
        
        // Single pass: collect active auctions
        for (uint256 i = auctionCounter; i > 0 && count < limit; i--) {
            Auction storage auction = auctions[i];
            if (!auction.ended && block.number < auction.endBlock) {
                tempActive[count] = i;
                count++;
            }
        }
        
        // Create final array with exact size
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = tempActive[i];
        }
        
        return result;
    }
    
    function getPendingReturn(uint256 _auctionId, address _bidder) 
        external 
        view 
        returns (uint256) 
    {
        return pendingReturns[_auctionId][_bidder];
    }
    
    /**
     * @dev Get bidder statistics
     */
    function getBidderStats(address _bidder) 
        external 
        view 
        returns (BidderInfo memory) 
    {
        return bidderStats[_bidder];
    }
    
    // Emergency functions
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    function updatePlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high"); // Max 10%
        platformFee = _newFee;
    }
    
    /**
     * @dev Emergency withdrawal for owner
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
    
    /**
     * @dev Check contract balance
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    /**
     * @dev Get the number of auctions created by a Twitter ID
     * @param _twitterId The Twitter ID to check
     * @return The number of auctions created by this Twitter ID
     */
    function getTwitterIdAuctionCount(string memory _twitterId) external view returns (uint256) {
        return twitterIdAuctionCount[_twitterId];
    }
    
    /**
     * @dev Check if a Twitter ID can create more auctions
     * @param _twitterId The Twitter ID to check
     * @return True if the Twitter ID can create more auctions, false otherwise
     */
    function canCreateAuction(string memory _twitterId) external view returns (bool) {
        return twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER_ID;
    }
    
    /**
     * @dev Get all pending returns for a user across all auctions
     * @param _user The user address to check
     * @return totalAmount Total amount of pending returns
     * @return auctionIds Array of auction IDs with pending returns
     * @return amounts Array of amounts for each auction
     */
    function getAllPendingReturns(address _user) 
        external 
        view 
        returns (
            uint256 totalAmount,
            uint256[] memory auctionIds,
            uint256[] memory amounts
        ) 
    {
        uint256[] memory userAuctions = userBidAuctions[_user];
        uint256 count = 0;
        
        // First pass: count non-zero pending returns
        for (uint256 i = 0; i < userAuctions.length; i++) {
            uint256 auctionId = userAuctions[i];
            if (pendingReturns[auctionId][_user] > 0) {
                count++;
            }
        }
        
        // Allocate arrays
        auctionIds = new uint256[](count);
        amounts = new uint256[](count);
        
        // Second pass: populate arrays
        uint256 index = 0;
        for (uint256 i = 0; i < userAuctions.length; i++) {
            uint256 auctionId = userAuctions[i];
            uint256 amount = pendingReturns[auctionId][_user];
            if (amount > 0) {
                auctionIds[index] = auctionId;
                amounts[index] = amount;
                totalAmount += amount;
                index++;
            }
        }
    }
    
    /**
     * @dev Get the maximum number of auctions allowed per Twitter ID
     * @return The maximum number of auctions per Twitter ID
     */
    function getMaxAuctionsPerTwitterId() external pure returns (uint256) {
        return MAX_AUCTIONS_PER_TWITTER_ID;
    }
}