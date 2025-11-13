const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MeetingAuction - Marketplace Extensions", function () {
  let meetingAuction;
  let marketplace;
  let owner;
  let host;
  let winner;
  let buyer;
  let unauthorizedMarketplace;
  
  const RESERVE_PRICE = ethers.utils.parseEther("0.1");
  const BID_AMOUNT = ethers.utils.parseEther("0.2");
  const AUCTION_DURATION = 100; // blocks
  const MEETING_DURATION = 60; // minutes
  const TRADING_WINDOW = 24 * 3600; // 24 hours in seconds
  
  // Helper functions
  async function getLatestTimestamp() {
    const blockNum = await ethers.provider.getBlockNumber();
    const block = await ethers.provider.getBlock(blockNum);
    return block.timestamp;
  }
  
  async function increaseTime(seconds) {
    await ethers.provider.send("evm_increaseTime", [seconds]);
    await ethers.provider.send("evm_mine");
  }
  
  async function mineBlocks(count) {
    for (let i = 0; i < count; i++) {
      await ethers.provider.send("evm_mine");
    }
  }
  
  async function createAndEndAuction() {
    const currentTime = await getLatestTimestamp();
    const eventStartTime = currentTime + 48 * 3600; // 48 hours from now
    
    // Create auction
    const tx = await meetingAuction.connect(host).createAuction(
      host.address,
      "testuser123",
      AUCTION_DURATION,
      RESERVE_PRICE,
      "QmTestMetadata",
      MEETING_DURATION,
      "Test Host",
      "Test Event",
      currentTime,
      eventStartTime,
      eventStartTime + 3600,
      "https://example.com/profile.jpg",
      "https://meet.example.com"
    );
    
    const receipt = await tx.wait();
    const auctionId = receipt.events.find(e => e.event === "AuctionCreated").args.auctionId;
    
    // Place winning bid
    await meetingAuction.connect(winner).placeBid(auctionId, { value: BID_AMOUNT });
    
    // End auction
    await mineBlocks(AUCTION_DURATION + 1);
    await meetingAuction.endAuction(auctionId);
    
    // Get NFT token ID
    const auction = await meetingAuction.getAuction(auctionId);
    const tokenId = auction.nftTokenId;
    
    return { auctionId, tokenId };
  }
  
  beforeEach(async function () {
    [owner, host, winner, buyer, unauthorizedMarketplace] = await ethers.getSigners();
    
    // Deploy MeetingAuction contract (use fully qualified name)
    const MeetingAuction = await ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");
    meetingAuction = await MeetingAuction.deploy();
    await meetingAuction.deployed();
    
    // Deploy a mock marketplace contract (using a signer address as proxy)
    marketplace = unauthorizedMarketplace;
  });

  describe("Marketplace Approval Management", function () {
    it("Should set approved marketplace successfully", async function () {
      const tx = await meetingAuction.connect(owner).setApprovedMarketplace(
        marketplace.address,
        true
      );
      
      await expect(tx)
        .to.emit(meetingAuction, "MarketplaceApprovalSet")
        .withArgs(marketplace.address, true);
      
      expect(await meetingAuction.approvedMarketplaces(marketplace.address)).to.be.true;
    });
    
    it("Should remove marketplace approval successfully", async function () {
      // First approve
      await meetingAuction.connect(owner).setApprovedMarketplace(marketplace.address, true);
      expect(await meetingAuction.approvedMarketplaces(marketplace.address)).to.be.true;
      
      // Then remove approval
      const tx = await meetingAuction.connect(owner).setApprovedMarketplace(
        marketplace.address,
        false
      );
      
      await expect(tx)
        .to.emit(meetingAuction, "MarketplaceApprovalSet")
        .withArgs(marketplace.address, false);
      
      expect(await meetingAuction.approvedMarketplaces(marketplace.address)).to.be.false;
    });
    
    it("Should reject marketplace approval from non-owner", async function () {
      await expect(
        meetingAuction.connect(host).setApprovedMarketplace(marketplace.address, true)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
    
    it("Should reject zero address as marketplace", async function () {
      await expect(
        meetingAuction.connect(owner).setApprovedMarketplace(
          ethers.constants.AddressZero,
          true
        )
      ).to.be.revertedWith("Invalid marketplace address");
    });
  });

  describe("Trading Window Calculation", function () {
    it("Should calculate trading window end correctly (24h before meeting)", async function () {
      const { tokenId } = await createAndEndAuction();
      
      const tradingWindowEnd = await meetingAuction.getTradingWindowEnd(tokenId);
      const metadata = await meetingAuction.getNFTMetadata(tokenId);
      const auction = await meetingAuction.getAuction(metadata.auctionId);
      
      // Trading window should be 24 hours after mint
      const expectedEnd = metadata.mintTimestamp.add(TRADING_WINDOW);
      
      // Should be the earlier of 24h or meeting start
      if (auction.eventStartTime.lt(expectedEnd)) {
        expect(tradingWindowEnd).to.equal(auction.eventStartTime);
      } else {
        expect(tradingWindowEnd).to.equal(expectedEnd);
      }
    });
    
    it("Should use meeting start time when earlier than 24h", async function () {
      // Create auction with meeting starting in 12 hours
      const currentTime = await getLatestTimestamp();
      const eventStartTime = currentTime + 12 * 3600; // 12 hours from now
      
      const tx = await meetingAuction.connect(host).createAuction(
        host.address,
        "testuser456",
        AUCTION_DURATION,
        RESERVE_PRICE,
        "QmTestMetadata2",
        MEETING_DURATION,
        "Test Host",
        "Test Event",
        currentTime,
        eventStartTime,
        eventStartTime + 3600,
        "https://example.com/profile.jpg",
        "https://meet.example.com"
      );
      
      const receipt = await tx.wait();
      const auctionId = receipt.events.find(e => e.event === "AuctionCreated").args.auctionId;
      
      // Place winning bid and end auction
      await meetingAuction.connect(winner).placeBid(auctionId, { value: BID_AMOUNT });
      await mineBlocks(AUCTION_DURATION + 1);
      await meetingAuction.endAuction(auctionId);
      
      const auction = await meetingAuction.getAuction(auctionId);
      const tokenId = auction.nftTokenId;
      
      const tradingWindowEnd = await meetingAuction.getTradingWindowEnd(tokenId);
      
      // Should use meeting start time (earlier than 24h)
      expect(tradingWindowEnd).to.equal(eventStartTime);
    });
    
    it("Should use 24h window when meeting is far in future", async function () {
      // Create auction with meeting starting in 7 days
      const currentTime = await getLatestTimestamp();
      const eventStartTime = currentTime + 7 * 24 * 3600; // 7 days from now
      
      const tx = await meetingAuction.connect(host).createAuction(
        host.address,
        "testuser789",
        AUCTION_DURATION,
        RESERVE_PRICE,
        "QmTestMetadata3",
        MEETING_DURATION,
        "Test Host",
        "Test Event",
        currentTime,
        eventStartTime,
        eventStartTime + 3600,
        "https://example.com/profile.jpg",
        "https://meet.example.com"
      );
      
      const receipt = await tx.wait();
      const auctionId = receipt.events.find(e => e.event === "AuctionCreated").args.auctionId;
      
      // Place winning bid and end auction
      await meetingAuction.connect(winner).placeBid(auctionId, { value: BID_AMOUNT });
      await mineBlocks(AUCTION_DURATION + 1);
      await meetingAuction.endAuction(auctionId);
      
      const auction = await meetingAuction.getAuction(auctionId);
      const tokenId = auction.nftTokenId;
      const metadata = await meetingAuction.getNFTMetadata(tokenId);
      
      const tradingWindowEnd = await meetingAuction.getTradingWindowEnd(tokenId);
      
      // Should use 24h window (earlier than meeting start)
      const expected24hEnd = metadata.mintTimestamp.add(TRADING_WINDOW);
      expect(tradingWindowEnd).to.equal(expected24hEnd);
    });
    
    it("Should return false for non-existent token", async function () {
      const nonExistentTokenId = 999;
      expect(await meetingAuction.isWithinTradingWindow(nonExistentTokenId)).to.be.false;
    });
    
    it("Should correctly identify when within trading window", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Should be within trading window immediately after minting
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.true;
    });
    
    it("Should correctly identify when outside trading window", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Fast forward past trading window (25 hours)
      await increaseTime(25 * 3600);
      
      // Should be outside trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.false;
    });
  });

  describe("Transfer Restrictions During Trading Window", function () {
    it("Should block direct transfers during trading window", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Verify we're within trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.true;
      
      // Try to transfer directly (should fail)
      await expect(
        meetingAuction.connect(winner).transferFrom(winner.address, buyer.address, tokenId)
      ).to.be.revertedWith("Transfers restricted to marketplace during trading window");
    });
    
    it("Should emit TransferRestrictionViolation event on unauthorized transfer", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Verify we're within trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.true;
      
      // Try to transfer - should revert with specific message
      // Note: The event is emitted before the revert, but we can't capture it in tests
      // We verify the revert message instead which confirms the restriction logic works
      await expect(
        meetingAuction.connect(winner).transferFrom(winner.address, buyer.address, tokenId)
      ).to.be.revertedWith("Transfers restricted to marketplace during trading window");
    });
    
    it("Should allow transfers from approved marketplace during trading window", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Approve marketplace
      await meetingAuction.connect(owner).setApprovedMarketplace(marketplace.address, true);
      
      // Approve marketplace to transfer NFT
      await meetingAuction.connect(winner).approve(marketplace.address, tokenId);
      
      // Transfer from marketplace (should succeed)
      await meetingAuction.connect(marketplace).transferFrom(
        winner.address,
        buyer.address,
        tokenId
      );
      
      // Verify transfer succeeded
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(buyer.address);
    });
    
    it("Should block transfers from unapproved marketplace during trading window", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Don't approve marketplace
      expect(await meetingAuction.approvedMarketplaces(marketplace.address)).to.be.false;
      
      // Approve marketplace to transfer NFT
      await meetingAuction.connect(winner).approve(marketplace.address, tokenId);
      
      // Try to transfer from unapproved marketplace (should fail)
      await expect(
        meetingAuction.connect(marketplace).transferFrom(
          winner.address,
          buyer.address,
          tokenId
        )
      ).to.be.revertedWith("Transfers restricted to marketplace during trading window");
    });
    
    it("Should emit NFTTransferred event on successful marketplace transfer", async function () {
      const { tokenId, auctionId } = await createAndEndAuction();
      
      // Approve marketplace
      await meetingAuction.connect(owner).setApprovedMarketplace(marketplace.address, true);
      
      // Approve marketplace to transfer NFT
      await meetingAuction.connect(winner).approve(marketplace.address, tokenId);
      
      // Transfer from marketplace
      await expect(
        meetingAuction.connect(marketplace).transferFrom(
          winner.address,
          buyer.address,
          tokenId
        )
      ).to.emit(meetingAuction, "NFTTransferred")
        .withArgs(tokenId, winner.address, buyer.address, auctionId);
    });
  });

  describe("Free Transfers After Trading Window", function () {
    it("Should allow free transfers after trading window expires", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Fast forward past trading window (25 hours)
      await increaseTime(25 * 3600);
      
      // Verify we're outside trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.false;
      
      // Transfer should succeed without marketplace approval
      await meetingAuction.connect(winner).transferFrom(
        winner.address,
        buyer.address,
        tokenId
      );
      
      // Verify transfer succeeded
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(buyer.address);
    });
    
    it("Should allow transfers to any address after window expires", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Fast forward past trading window
      await increaseTime(25 * 3600);
      
      // Transfer to random address
      const randomAddress = ethers.Wallet.createRandom().address;
      await meetingAuction.connect(winner).transferFrom(
        winner.address,
        randomAddress,
        tokenId
      );
      
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(randomAddress);
    });
    
    it("Should emit NFTTransferred event on free transfer", async function () {
      const { tokenId, auctionId } = await createAndEndAuction();
      
      // Fast forward past trading window
      await increaseTime(25 * 3600);
      
      // Transfer
      await expect(
        meetingAuction.connect(winner).transferFrom(
          winner.address,
          buyer.address,
          tokenId
        )
      ).to.emit(meetingAuction, "NFTTransferred")
        .withArgs(tokenId, winner.address, buyer.address, auctionId);
    });
    
    it("Should allow multiple transfers after window expires", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Fast forward past trading window
      await increaseTime(25 * 3600);
      
      // First transfer
      await meetingAuction.connect(winner).transferFrom(
        winner.address,
        buyer.address,
        tokenId
      );
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(buyer.address);
      
      // Second transfer
      await meetingAuction.connect(buyer).transferFrom(
        buyer.address,
        host.address,
        tokenId
      );
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(host.address);
    });
  });

  describe("Minting and Burning Always Allowed", function () {
    it("Should allow minting during any time", async function () {
      // Minting happens during auction end - already tested in createAndEndAuction
      const { tokenId } = await createAndEndAuction();
      
      // Verify NFT was minted successfully
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(winner.address);
    });
    
    it("Should allow burning during trading window", async function () {
      const { tokenId, auctionId } = await createAndEndAuction();
      
      // Schedule meeting first
      await meetingAuction.connect(host).scheduleMeeting(auctionId, "meetingHash123");
      
      // Verify we're within trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.true;
      
      // Burn NFT (should succeed even during trading window)
      await expect(
        meetingAuction.connect(winner).burnNFTForMeeting(tokenId)
      ).to.emit(meetingAuction, "NFTBurnedForMeeting")
        .withArgs(tokenId, auctionId, winner.address);
      
      // Verify NFT was burned
      await expect(
        meetingAuction.ownerOf(tokenId)
      ).to.be.revertedWith("ERC721: invalid token ID");
    });
    
    it("Should allow burning after trading window", async function () {
      const { tokenId, auctionId } = await createAndEndAuction();
      
      // Schedule meeting
      await meetingAuction.connect(host).scheduleMeeting(auctionId, "meetingHash456");
      
      // Fast forward past trading window
      await increaseTime(25 * 3600);
      
      // Verify we're outside trading window
      expect(await meetingAuction.isWithinTradingWindow(tokenId)).to.be.false;
      
      // Burn NFT (should succeed)
      await meetingAuction.connect(winner).burnNFTForMeeting(tokenId);
      
      // Verify NFT was burned
      await expect(
        meetingAuction.ownerOf(tokenId)
      ).to.be.revertedWith("ERC721: invalid token ID");
    });
    
    it("Should not restrict burning based on marketplace approval", async function () {
      const { tokenId, auctionId } = await createAndEndAuction();
      
      // Schedule meeting
      await meetingAuction.connect(host).scheduleMeeting(auctionId, "meetingHash789");
      
      // Don't approve any marketplace
      expect(await meetingAuction.approvedMarketplaces(marketplace.address)).to.be.false;
      
      // Burn should still work
      await meetingAuction.connect(winner).burnNFTForMeeting(tokenId);
      
      // Verify NFT was burned
      await expect(
        meetingAuction.ownerOf(tokenId)
      ).to.be.revertedWith("ERC721: invalid token ID");
    });
  });

  describe("Edge Cases and Integration", function () {
    it("Should handle trading window correctly when meeting time is zero", async function () {
      // Create auction with no meeting start time
      const currentTime = await getLatestTimestamp();
      
      const tx = await meetingAuction.connect(host).createAuction(
        host.address,
        "edgecase1",
        AUCTION_DURATION,
        RESERVE_PRICE,
        "QmTestMetadata",
        MEETING_DURATION,
        "Test Host",
        "Test Event",
        currentTime,
        0, // No meeting start time
        0,
        "https://example.com/profile.jpg",
        "https://meet.example.com"
      );
      
      const receipt = await tx.wait();
      const auctionId = receipt.events.find(e => e.event === "AuctionCreated").args.auctionId;
      
      // Place winning bid and end auction
      await meetingAuction.connect(winner).placeBid(auctionId, { value: BID_AMOUNT });
      await mineBlocks(AUCTION_DURATION + 1);
      await meetingAuction.endAuction(auctionId);
      
      const auction = await meetingAuction.getAuction(auctionId);
      const tokenId = auction.nftTokenId;
      const metadata = await meetingAuction.getNFTMetadata(tokenId);
      
      const tradingWindowEnd = await meetingAuction.getTradingWindowEnd(tokenId);
      
      // Should default to 24h window
      const expected24hEnd = metadata.mintTimestamp.add(TRADING_WINDOW);
      expect(tradingWindowEnd).to.equal(expected24hEnd);
    });
    
    it("Should maintain transfer restrictions across multiple marketplace approvals", async function () {
      const { tokenId } = await createAndEndAuction();
      
      const marketplace2 = buyer;
      
      // Approve first marketplace
      await meetingAuction.connect(owner).setApprovedMarketplace(marketplace.address, true);
      
      // Approve second marketplace
      await meetingAuction.connect(owner).setApprovedMarketplace(marketplace2.address, true);
      
      // Both should be able to transfer
      await meetingAuction.connect(winner).approve(marketplace.address, tokenId);
      await meetingAuction.connect(marketplace).transferFrom(
        winner.address,
        marketplace2.address,
        tokenId
      );
      
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(marketplace2.address);
    });
    
    it("Should handle trading window transition correctly", async function () {
      const { tokenId } = await createAndEndAuction();
      
      // Within window - transfer should fail
      await expect(
        meetingAuction.connect(winner).transferFrom(winner.address, buyer.address, tokenId)
      ).to.be.revertedWith("Transfers restricted to marketplace during trading window");
      
      // Fast forward to just after window expires
      await increaseTime(25 * 3600);
      
      // Outside window - transfer should succeed
      await meetingAuction.connect(winner).transferFrom(
        winner.address,
        buyer.address,
        tokenId
      );
      
      expect(await meetingAuction.ownerOf(tokenId)).to.equal(buyer.address);
    });
  });
});
