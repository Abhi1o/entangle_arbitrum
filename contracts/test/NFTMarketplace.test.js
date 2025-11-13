const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NFTMarketplace", function () {
  let marketplace;
  let nftContract;
  let creatorToken;
  let owner;
  let seller;
  let buyer;
  let buyer2;
  let feeRecipient;
  
  const PLATFORM_FEE = 250; // 2.5%
  const LISTING_PRICE = ethers.utils.parseEther("100");
  const OFFER_AMOUNT = ethers.utils.parseEther("80");
  const TOKEN_ID = 1;
  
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
  
  beforeEach(async function () {
    [owner, seller, buyer, buyer2, feeRecipient] = await ethers.getSigners();
    
    // Deploy mock ERC20 token (Creator Token)
    const ERC20Mock = await ethers.getContractFactory("MockERC20");
    creatorToken = await ERC20Mock.deploy("Creator Token", "CT", ethers.utils.parseEther("10000"));
    await creatorToken.deployed();
    
    // Deploy mock ERC721 token (NFT)
    const ERC721Mock = await ethers.getContractFactory("MockERC721");
    nftContract = await ERC721Mock.deploy("Meeting NFT", "MNFT");
    await nftContract.deployed();
    
    // Deploy NFTMarketplace
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await NFTMarketplace.deploy(nftContract.address, feeRecipient.address);
    await marketplace.deployed();
    
    // Mint NFT to seller
    await nftContract.mint(seller.address, TOKEN_ID);
    
    // Distribute creator tokens to buyers
    await creatorToken.transfer(buyer.address, ethers.utils.parseEther("1000"));
    await creatorToken.transfer(buyer2.address, ethers.utils.parseEther("1000"));
    
    // Approve marketplace to transfer tokens
    await creatorToken.connect(buyer).approve(marketplace.address, ethers.constants.MaxUint256);
    await creatorToken.connect(buyer2).approve(marketplace.address, ethers.constants.MaxUint256);
    
    // Approve marketplace to transfer NFT
    await nftContract.connect(seller).setApprovalForAll(marketplace.address, true);
  });

  describe("Listing Management", function () {
    it("Should create a listing successfully", async function () {
      const blockNum = await ethers.provider.getBlockNumber();
      const block = await ethers.provider.getBlock(blockNum);
      const expiresAt = block.timestamp + 86400; // 24 hours
      
      const tx = await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      await expect(tx)
        .to.emit(marketplace, "ListingCreated")
        .withArgs(TOKEN_ID, 1, seller.address, LISTING_PRICE, expiresAt);
      
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.true;
      expect(listing.price).to.equal(LISTING_PRICE);
      expect(listing.seller).to.equal(seller.address);
    });
    
    it("Should reject listing from non-owner", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(buyer).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt)
      ).to.be.reverted;
    });
    
    it("Should reject listing with zero price", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(seller).createListing(TOKEN_ID, 0, creatorToken.address, expiresAt)
      ).to.be.reverted;
    });
    
    it("Should reject listing with expired trading window", async function () {
      const expiresAt = (await getLatestTimestamp()) - 1;
      
      await expect(
        marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt)
      ).to.be.reverted;
    });
    
    it("Should cancel listing successfully", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      const tx = await marketplace.connect(seller).cancelListing(1);
      
      await expect(tx)
        .to.emit(marketplace, "ListingCancelled")
        .withArgs(TOKEN_ID, 1, seller.address);
      
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.false;
    });

    it("Should reject cancel from non-seller", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      await expect(
        marketplace.connect(buyer).cancelListing(1)
      ).to.be.reverted;
    });
    
    it("Should expire listing after trading window", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600; // 1 hour
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.false;
    });
  });

  describe("Offer Management", function () {
    it("Should create an offer successfully", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      const tx = await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      await expect(tx)
        .to.emit(marketplace, "OfferCreated")
        .withArgs(TOKEN_ID, 1, buyer.address, OFFER_AMOUNT, expiresAt);
      
      const offers = await marketplace.getOffers(TOKEN_ID);
      expect(offers.length).to.equal(1);
      expect(offers[0].amount).to.equal(OFFER_AMOUNT);
      expect(offers[0].buyer).to.equal(buyer.address);
    });
    
    it("Should escrow tokens when making offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      expect(balanceBefore.sub(balanceAfter)).to.equal(OFFER_AMOUNT);
      
      const marketplaceBalance = await creatorToken.balanceOf(marketplace.address);
      expect(marketplaceBalance).to.equal(OFFER_AMOUNT);
    });

    it("Should reject offer with insufficient balance", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      const largeAmount = ethers.utils.parseEther("10000");
      
      await expect(
        marketplace.connect(buyer).makeOffer(TOKEN_ID, largeAmount, creatorToken.address, expiresAt)
      ).to.be.reverted;
    });
    
    it("Should cancel offer and refund tokens", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      const tx = await marketplace.connect(buyer).cancelOffer(TOKEN_ID, 1);
      
      await expect(tx)
        .to.emit(marketplace, "OfferCancelled")
        .withArgs(TOKEN_ID, 1, buyer.address);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      expect(balanceAfter.sub(balanceBefore)).to.equal(OFFER_AMOUNT);
    });
    
    it("Should accept offer successfully", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      const sellerBalanceBefore = await creatorToken.balanceOf(seller.address);
      const feeRecipientBalanceBefore = await creatorToken.balanceOf(feeRecipient.address);
      
      const tx = await marketplace.connect(seller).acceptOffer(TOKEN_ID, 1);
      
      await expect(tx)
        .to.emit(marketplace, "OfferAccepted")
        .withArgs(TOKEN_ID, 1, seller.address, buyer.address, OFFER_AMOUNT);
      
      await expect(tx)
        .to.emit(marketplace, "TradeExecuted");
      
      // Verify NFT transferred
      expect(await nftContract.ownerOf(TOKEN_ID)).to.equal(buyer.address);
      
      // Verify token transfers
      const feeAmount = OFFER_AMOUNT.mul(PLATFORM_FEE).div(10000);
      const sellerAmount = OFFER_AMOUNT.sub(feeAmount);
      
      const sellerBalanceAfter = await creatorToken.balanceOf(seller.address);
      const feeRecipientBalanceAfter = await creatorToken.balanceOf(feeRecipient.address);
      
      expect(sellerBalanceAfter.sub(sellerBalanceBefore)).to.equal(sellerAmount);
      expect(feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore)).to.equal(feeAmount);
    });
  });

  describe("Buy Now Functionality", function () {
    beforeEach(async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
    });
    
    it("Should buy now successfully", async function () {
      const sellerBalanceBefore = await creatorToken.balanceOf(seller.address);
      const buyerBalanceBefore = await creatorToken.balanceOf(buyer.address);
      const feeRecipientBalanceBefore = await creatorToken.balanceOf(feeRecipient.address);
      
      const tx = await marketplace.connect(buyer).buyNow(1);
      
      await expect(tx)
        .to.emit(marketplace, "TradeExecuted")
        .withArgs(TOKEN_ID, seller.address, buyer.address, LISTING_PRICE, await getLatestTimestamp());
      
      // Verify NFT transferred
      expect(await nftContract.ownerOf(TOKEN_ID)).to.equal(buyer.address);
      
      // Verify token transfers
      const feeAmount = LISTING_PRICE.mul(PLATFORM_FEE).div(10000);
      const sellerAmount = LISTING_PRICE.sub(feeAmount);
      
      const sellerBalanceAfter = await creatorToken.balanceOf(seller.address);
      const buyerBalanceAfter = await creatorToken.balanceOf(buyer.address);
      const feeRecipientBalanceAfter = await creatorToken.balanceOf(feeRecipient.address);
      
      expect(sellerBalanceAfter.sub(sellerBalanceBefore)).to.equal(sellerAmount);
      expect(buyerBalanceBefore.sub(buyerBalanceAfter)).to.equal(LISTING_PRICE);
      expect(feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore)).to.equal(feeAmount);
    });
    
    it("Should reject buy now with insufficient balance", async function () {
      // Transfer away most of buyer's tokens
      await creatorToken.connect(buyer).transfer(owner.address, ethers.utils.parseEther("950"));
      
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
    });
    
    it("Should reject buy now after trading window expires", async function () {
      await increaseTime(86401); // Past expiration
      
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
    });
  });

  describe("Trading Window Validation", function () {
    it("Should calculate trading window correctly", async function () {
      const auctionEnd = await getLatestTimestamp();
      const meetingStart = auctionEnd + 48 * 3600; // 48 hours later
      
      const tradingWindowEnd = await marketplace.getTradingWindowEnd(auctionEnd, meetingStart);
      
      // Should be 24 hours after auction (earlier than meeting start)
      expect(tradingWindowEnd).to.equal(auctionEnd + 24 * 3600);
    });
    
    it("Should use meeting start time when earlier than 24h", async function () {
      const auctionEnd = await getLatestTimestamp();
      const meetingStart = auctionEnd + 12 * 3600; // 12 hours later
      
      const tradingWindowEnd = await marketplace.getTradingWindowEnd(auctionEnd, meetingStart);
      
      // Should be meeting start time (earlier than 24h)
      expect(tradingWindowEnd).to.equal(meetingStart);
    });
    
    it("Should validate trading window correctly", async function () {
      const futureTime = (await getLatestTimestamp()) + 3600;
      expect(await marketplace.isWithinTradingWindow(futureTime)).to.be.true;
      
      const pastTime = (await getLatestTimestamp()) - 3600;
      expect(await marketplace.isWithinTradingWindow(pastTime)).to.be.false;
    });
    
    it("Should reject operations after trading window expires", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      // Try to buy now
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
    });
  });

  describe("Fee Calculation and Distribution", function () {
    it("Should calculate and distribute fees correctly on buy now", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      const feeRecipientBalanceBefore = await creatorToken.balanceOf(feeRecipient.address);
      const sellerBalanceBefore = await creatorToken.balanceOf(seller.address);
      
      const tx = await marketplace.connect(buyer).buyNow(1);
      
      const feeAmount = LISTING_PRICE.mul(PLATFORM_FEE).div(10000);
      const sellerAmount = LISTING_PRICE.sub(feeAmount);
      
      await expect(tx)
        .to.emit(marketplace, "FeeCollected")
        .withArgs(TOKEN_ID, feeRecipient.address, feeAmount);
      
      const feeRecipientBalanceAfter = await creatorToken.balanceOf(feeRecipient.address);
      const sellerBalanceAfter = await creatorToken.balanceOf(seller.address);
      
      expect(feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore)).to.equal(feeAmount);
      expect(sellerBalanceAfter.sub(sellerBalanceBefore)).to.equal(sellerAmount);
    });

    it("Should calculate and distribute fees correctly on accept offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      const feeRecipientBalanceBefore = await creatorToken.balanceOf(feeRecipient.address);
      const sellerBalanceBefore = await creatorToken.balanceOf(seller.address);
      
      const tx = await marketplace.connect(seller).acceptOffer(TOKEN_ID, 1);
      
      const feeAmount = OFFER_AMOUNT.mul(PLATFORM_FEE).div(10000);
      const sellerAmount = OFFER_AMOUNT.sub(feeAmount);
      
      await expect(tx)
        .to.emit(marketplace, "FeeCollected")
        .withArgs(TOKEN_ID, feeRecipient.address, feeAmount);
      
      const feeRecipientBalanceAfter = await creatorToken.balanceOf(feeRecipient.address);
      const sellerBalanceAfter = await creatorToken.balanceOf(seller.address);
      
      expect(feeRecipientBalanceAfter.sub(feeRecipientBalanceBefore)).to.equal(feeAmount);
      expect(sellerBalanceAfter.sub(sellerBalanceBefore)).to.equal(sellerAmount);
    });
  });

  describe("Offer Refund Mechanisms", function () {
    it("Should allow withdrawal of expired offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      const tx = await marketplace.connect(buyer).withdrawExpiredOffer(TOKEN_ID, 1);
      
      await expect(tx)
        .to.emit(marketplace, "OfferRefunded")
        .withArgs(TOKEN_ID, 1, buyer.address, OFFER_AMOUNT);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      expect(balanceAfter.sub(balanceBefore)).to.equal(OFFER_AMOUNT);
    });
    
    it("Should reject withdrawal of non-expired offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      await expect(
        marketplace.connect(buyer).withdrawExpiredOffer(TOKEN_ID, 1)
      ).to.be.revertedWith("Offer not expired yet");
    });

    it("Should batch withdraw multiple expired offers", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      
      // Create multiple offers
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      await marketplace.connect(buyer).makeOffer(2, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      await marketplace.connect(buyer).batchWithdrawExpiredOffers([TOKEN_ID, 2], [1, 2]);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      expect(balanceAfter.sub(balanceBefore)).to.equal(OFFER_AMOUNT.mul(2));
    });
    
    it("Should cancel all offers when trade is executed", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Create multiple offers
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      await marketplace.connect(buyer2).makeOffer(TOKEN_ID, OFFER_AMOUNT.mul(2), creatorToken.address, expiresAt);
      
      // Accept one offer
      await marketplace.connect(seller).acceptOffer(TOKEN_ID, 2);
      
      // Check that other offers are cancelled
      const offers = await marketplace.getOffers(TOKEN_ID);
      expect(offers.length).to.equal(0);
    });
  });

  describe("Access Control and Authorization", function () {
    it("Should only allow NFT owner to create listing", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(buyer).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt)
      ).to.be.reverted;
    });
    
    it("Should only allow seller to cancel listing", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      
      await expect(
        marketplace.connect(buyer).cancelListing(1)
      ).to.be.reverted;
    });
    
    it("Should only allow NFT owner to accept offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      await expect(
        marketplace.connect(buyer2).acceptOffer(TOKEN_ID, 1)
      ).to.be.reverted;
    });

    it("Should only allow offer creator to cancel offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      
      await expect(
        marketplace.connect(buyer2).cancelOffer(TOKEN_ID, 1)
      ).to.be.revertedWith("Not offer creator");
    });
    
    it("Should only allow owner to update platform fee", async function () {
      await expect(
        marketplace.connect(buyer).updatePlatformFee(300)
      ).to.be.revertedWith("Ownable: caller is not the owner");
      
      await marketplace.connect(owner).updatePlatformFee(300);
      expect(await marketplace.platformFee()).to.equal(300);
    });
    
    it("Should only allow owner to pause marketplace", async function () {
      await expect(
        marketplace.connect(buyer).pause()
      ).to.be.revertedWith("Ownable: caller is not the owner");
      
      await marketplace.connect(owner).pause();
      
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await expect(
        marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt)
      ).to.be.revertedWith("Pausable: paused");
    });
  });

  describe("Query Functions", function () {
    it("Should get trade history correctly", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      await marketplace.connect(buyer).buyNow(1);
      
      const history = await marketplace.getTradeHistory(TOKEN_ID);
      expect(history.length).to.equal(1);
      expect(history[0].seller).to.equal(seller.address);
      expect(history[0].buyer).to.equal(buyer.address);
      expect(history[0].price).to.equal(LISTING_PRICE);
    });
    
    it("Should get highest offer correctly", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      await marketplace.connect(buyer2).makeOffer(TOKEN_ID, OFFER_AMOUNT.mul(2), creatorToken.address, expiresAt);
      
      const highestOffer = await marketplace.getHighestOffer(TOKEN_ID);
      expect(highestOffer).to.equal(OFFER_AMOUNT.mul(2));
    });
    
    it("Should get active offer count correctly", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(TOKEN_ID, OFFER_AMOUNT, creatorToken.address, expiresAt);
      await marketplace.connect(buyer2).makeOffer(TOKEN_ID, OFFER_AMOUNT.mul(2), creatorToken.address, expiresAt);
      
      const count = await marketplace.getActiveOfferCount(TOKEN_ID);
      expect(count).to.equal(2);
    });

    it("Should get last sale price correctly", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(TOKEN_ID, LISTING_PRICE, creatorToken.address, expiresAt);
      await marketplace.connect(buyer).buyNow(1);
      
      const lastPrice = await marketplace.getLastSalePrice(TOKEN_ID);
      expect(lastPrice).to.equal(LISTING_PRICE);
    });
  });
});
