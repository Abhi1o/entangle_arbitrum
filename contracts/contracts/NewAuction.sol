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
        uint256 endBlock;
        uint256 reservePrice;
        uint256 highestBid;
        address highestBidder;
        string metadataIPFS;
        string hostTwitterId;
        bool ended;
        bool meetingScheduled;
        uint256 duration; // Meeting duration in minutes
        uint256 nftTokenId;
        // Display fields packed
        string eventName;
        uint256 eventDate;
    }
    
    struct NFTMetadata {
        uint256 auctionId;
        address host;
        string hostTwitterId;
        string metadataIPFS;
        uint256 duration;
    }
    
    struct BidInfo {
        uint256 amount;
        uint256 timestamp;
        address bidder;
    }
    
    // Core mappings
    mapping(uint256 => Auction) public auctions;
    mapping(uint256 => mapping(address => uint256)) public pendingReturns;
    mapping(string => uint256) public twitterIdAuctionCount;
    mapping(uint256 => NFTMetadata) public nftMetadata;
    mapping(uint256 => bool) public nftUsedForMeeting;
    
    // Simplified bid tracking
    mapping(uint256 => BidInfo[]) public bidHistory;
    mapping(address => uint256[]) public userAuctions;
    mapping(uint256 => mapping(address => uint256)) public userCurrentBid; // Track user's current active bid
    
    // State variables
    uint256 public auctionCounter;
    uint256 public nftCounter;
    uint256 public platformFee = 250; // 2.5%
    uint256 public constant MIN_BID_INCREMENT = 0.01 ether;
    uint256 public constant ANTI_SNIPE_BLOCKS = 50;
    uint256 public constant EXTENSION_BLOCKS = 25;
    uint256 public constant MAX_AUCTIONS_PER_TWITTER = 3;
    
    // Events (minimized)
    event AuctionCreated(uint256 indexed auctionId, address indexed host, string twitterId);
    event BidPlaced(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event AuctionEnded(uint256 indexed auctionId, address indexed winner, uint256 amount);
    event MeetingScheduled(uint256 indexed auctionId, string accessHash);
    event RefundProcessed(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event NFTBurned(uint256 indexed tokenId, uint256 indexed auctionId);
    
    constructor() Ownable() ERC721("MeetingPass", "MEET") {}
    
    // Create auction (backend authenticated)
    function createAuction(
        address _host,
        string memory _twitterId,
        uint256 _duration,
        uint256 _reservePrice,
        string memory _metadataIPFS,
        uint256 _meetingDuration,
        string memory _eventName,
        uint256 _eventDate
    ) external whenNotPaused returns (uint256) {
        require(_host != address(0), "Invalid host");
        require(bytes(_twitterId).length > 0, "No Twitter ID");
        require(twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER, "Limit reached");
        require(_duration > ANTI_SNIPE_BLOCKS, "Duration short");
        require(_reservePrice >= MIN_BID_INCREMENT, "Reserve low");
        
        uint256 auctionId = ++auctionCounter;
        
        auctions[auctionId] = Auction({
            id: auctionId,
            host: _host,
            endBlock: block.number + _duration,
            reservePrice: _reservePrice,
            highestBid: 0,
            highestBidder: address(0),
            metadataIPFS: _metadataIPFS,
            hostTwitterId: _twitterId,
            ended: false,
            meetingScheduled: false,
            duration: _meetingDuration,
            nftTokenId: 0,
            eventName: _eventName,
            eventDate: _eventDate
        });
        
        twitterIdAuctionCount[_twitterId]++;
        
        emit AuctionCreated(auctionId, _host, _twitterId);
        return auctionId;
    }
    
    // Place bid - FIXED for multiple bids from same user
    function placeBid(uint256 _auctionId) external payable nonReentrant whenNotPaused {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "No auction");
        require(!auction.ended, "Ended");
        require(msg.sender != auction.host, "Host cannot bid");
        require(block.number < auction.endBlock, "Expired");
        
        // Calculate minimum required bid
        uint256 minBid = auction.highestBid > 0 ? 
            auction.highestBid + MIN_BID_INCREMENT : 
            auction.reservePrice;
        
        // Get user's current active bid in this auction
        uint256 userPreviousBid = userCurrentBid[_auctionId][msg.sender];
        uint256 totalUserBid = msg.value + userPreviousBid;
        
        require(totalUserBid >= minBid, "Bid too low");
        
        // Anti-snipe extension
        if (auction.endBlock - block.number < ANTI_SNIPE_BLOCKS) {
            auction.endBlock += EXTENSION_BLOCKS;
        }
        
        // Handle previous highest bidder (if not same user)
        if (auction.highestBidder != address(0) && auction.highestBidder != msg.sender) {
            pendingReturns[_auctionId][auction.highestBidder] += auction.highestBid;
        }
        
        // Update auction state
        auction.highestBid = totalUserBid;
        auction.highestBidder = msg.sender;
        
        // Update user's current bid
        userCurrentBid[_auctionId][msg.sender] = totalUserBid;
        
        // Track bid history
        bidHistory[_auctionId].push(BidInfo({
            amount: totalUserBid,
            timestamp: block.timestamp,
            bidder: msg.sender
        }));
        
        // Track user participation
        if (userPreviousBid == 0) {
            userAuctions[msg.sender].push(_auctionId);
        }
        
        emit BidPlaced(_auctionId, msg.sender, totalUserBid);
    }
    
    // End auction - for backend cron
    function endAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "No auction");
        require(block.number >= auction.endBlock, "Still active");
        require(!auction.ended, "Already ended");
        
        auction.ended = true;
        
        // Decrement Twitter count
        if (twitterIdAuctionCount[auction.hostTwitterId] > 0) {
            twitterIdAuctionCount[auction.hostTwitterId]--;
        }
        
        if (auction.highestBidder != address(0)) {
            // Calculate fees
            uint256 platformAmount = (auction.highestBid * platformFee) / 10000;
            uint256 hostAmount = auction.highestBid - platformAmount;
            
            // Transfer funds
            (bool platformSuccess,) = payable(owner()).call{value: platformAmount}("");
            require(platformSuccess, "Platform transfer failed");
            
            (bool hostSuccess,) = auction.host.call{value: hostAmount}("");
            require(hostSuccess, "Host transfer failed");
            
            // Mint NFT
            uint256 tokenId = ++nftCounter;
            auction.nftTokenId = tokenId;
            _safeMint(auction.highestBidder, tokenId);
            
            nftMetadata[tokenId] = NFTMetadata({
                auctionId: _auctionId,
                host: auction.host,
                hostTwitterId: auction.hostTwitterId,
                metadataIPFS: auction.metadataIPFS,
                duration: auction.duration
            });
            
            // Process refunds for non-winners
            _processRefunds(_auctionId);
        }
        
        // Clear user bids for this auction
        _clearUserBids(_auctionId);
        
        emit AuctionEnded(_auctionId, auction.highestBidder, auction.highestBid);
    }
    
    // Batch end auctions - for backend cron efficiency
    function batchEndAuctions(uint256[] calldata _auctionIds) external {
        for (uint256 i = 0; i < _auctionIds.length; i++) {
            Auction storage auction = auctions[_auctionIds[i]];
            if (auction.id != 0 && !auction.ended && block.number >= auction.endBlock) {
                this.endAuction(_auctionIds[i]);
            }
        }
    }
    
    // Process refunds
    function _processRefunds(uint256 _auctionId) internal {
        BidInfo[] storage bids = bidHistory[_auctionId];
        uint256 maxRefunds = 20; // Gas limit protection
        uint256 processed = 0;
        
        for (uint256 i = 0; i < bids.length && processed < maxRefunds; i++) {
            address bidder = bids[i].bidder;
            if (bidder != auctions[_auctionId].highestBidder) {
                uint256 refund = pendingReturns[_auctionId][bidder];
                if (refund > 0) {
                    pendingReturns[_auctionId][bidder] = 0;
                    (bool success,) = bidder.call{value: refund}("");
                    if (!success) {
                        pendingReturns[_auctionId][bidder] = refund;
                    } else {
                        emit RefundProcessed(_auctionId, bidder, refund);
                    }
                    processed++;
                }
            }
        }
    }
    
    // Clear user bids after auction ends
    function _clearUserBids(uint256 _auctionId) internal {
        BidInfo[] storage bids = bidHistory[_auctionId];
        for (uint256 i = 0; i < bids.length; i++) {
            delete userCurrentBid[_auctionId][bids[i].bidder];
        }
    }
    
    // Withdraw pending returns
    function withdrawPendingReturns(uint256 _auctionId) external nonReentrant {
        uint256 amount = pendingReturns[_auctionId][msg.sender];
        require(amount > 0, "No funds");
        
        pendingReturns[_auctionId][msg.sender] = 0;
        (bool success,) = msg.sender.call{value: amount}("");
        require(success, "Transfer failed");
        
        emit RefundProcessed(_auctionId, msg.sender, amount);
    }
    
    // Schedule meeting
    function scheduleMeeting(uint256 _auctionId, string memory _accessHash) external {
        Auction storage auction = auctions[_auctionId];
        require(auction.ended, "Not ended");
        require(msg.sender == auction.host || msg.sender == owner(), "Unauthorized");
        require(!auction.meetingScheduled, "Already scheduled");
        
        auction.meetingScheduled = true;
        emit MeetingScheduled(_auctionId, _accessHash);
    }
    
    // Burn NFT for meeting access
    function burnNFTForMeeting(uint256 _tokenId) external nonReentrant returns (uint256) {
        require(_exists(_tokenId), "No token");
        require(ownerOf(_tokenId) == msg.sender, "Not owner");
        require(!nftUsedForMeeting[_tokenId], "Already used");
        
        NFTMetadata memory metadata = nftMetadata[_tokenId];
        uint256 auctionId = metadata.auctionId;
        
        Auction memory auction = auctions[auctionId];
        require(auction.ended && auction.meetingScheduled, "Not ready");
        
        nftUsedForMeeting[_tokenId] = true;
        _burn(_tokenId);
        
        emit NFTBurned(_tokenId, auctionId);
        return auctionId;
    }
    
    // Cancel auction
    function cancelAuction(uint256 _auctionId) external nonReentrant {
        Auction storage auction = auctions[_auctionId];
        
        require(auction.id != 0, "No auction");
        require(auction.host == msg.sender, "Not host");
        require(!auction.ended, "Already ended");
        require(block.number < auction.endBlock, "Expired");
        
        auction.ended = true;
        
        if (twitterIdAuctionCount[auction.hostTwitterId] > 0) {
            twitterIdAuctionCount[auction.hostTwitterId]--;
        }
        
        // Refund all bidders
        if (auction.highestBidder != address(0)) {
            pendingReturns[_auctionId][auction.highestBidder] += auction.highestBid;
            _processRefunds(_auctionId);
        }
        
        _clearUserBids(_auctionId);
        emit AuctionEnded(_auctionId, address(0), 0);
    }
    
    // Get user's active NFTs
    function getUserNFTs(address _user) external view returns (uint256[] memory, uint256[] memory) {
        uint256 balance = balanceOf(_user);
        if (balance == 0) return (new uint256[](0), new uint256[](0));
        
        uint256[] memory tokens = new uint256[](balance);
        uint256[] memory auctionIds = new uint256[](balance);
        uint256 count = 0;
        
        for (uint256 i = 1; i <= nftCounter && count < balance; i++) {
            if (_exists(i) && ownerOf(i) == _user && !nftUsedForMeeting[i]) {
                tokens[count] = i;
                auctionIds[count] = nftMetadata[i].auctionId;
                count++;
            }
        }
        
        return (tokens, auctionIds);
    }
    
    // Get active auctions (paginated)
    function getActiveAuctions(uint256 offset, uint256 limit) external view returns (uint256[] memory) {
        uint256[] memory active = new uint256[](limit);
        uint256 count = 0;
        
        for (uint256 i = offset + 1; i <= auctionCounter && count < limit; i++) {
            if (!auctions[i].ended && block.number < auctions[i].endBlock) {
                active[count++] = i;
            }
        }
        
        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = active[i];
        }
        return result;
    }
    
    // Get user's auctions
    function getUserAuctions(address _user) external view returns (uint256[] memory) {
        return userAuctions[_user];
    }
    
    // Get bid history
    function getBidHistory(uint256 _auctionId) external view returns (BidInfo[] memory) {
        return bidHistory[_auctionId];
    }
    
    // Get auction details
    function getAuction(uint256 _auctionId) external view returns (Auction memory) {
        return auctions[_auctionId];
    }
    
    // Check if can create auction
    function canCreateAuction(string memory _twitterId) external view returns (bool) {
        return twitterIdAuctionCount[_twitterId] < MAX_AUCTIONS_PER_TWITTER;
    }
    
    // Get user's current bid in auction
    function getUserBid(uint256 _auctionId, address _user) external view returns (uint256) {
        return userCurrentBid[_auctionId][_user];
    }
    
    // Emergency functions
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    function updatePlatformFee(uint256 _newFee) external onlyOwner {
        require(_newFee <= 1000, "Fee too high");
        platformFee = _newFee;
    }
    
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }
    
    // Override for NFT metadata
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_exists(tokenId), "No token");
        return string(abi.encodePacked("ipfs://", nftMetadata[tokenId].metadataIPFS));
    }
}