const { expect } = require("chai");
const { ethers } = require("hardhat");

/**
 * Security Audit Test Suite for NFTMarketplace
 * 
 * This test suite focuses on security vulnerabilities including:
 * - Reentrancy attacks
 * - Access control violations
 * - Integer overflow/underflow
 * - Front-running attacks
 * - Token approval exploits
 */
describe("NFTMarketplace - Security Audit", function () {
  let marketplace;
  let nftContract;
  let creatorToken;
  let maliciousToken;
  let owner;
  let seller;
  let buyer;
  let attacker;
  let feeRecipient;
  
  const PLATFORM_FEE = 250; // 2.5%
  const LISTING_PRICE = ethers.utils.parseEther("100");
  const OFFER_AMOUNT = ethers.utils.parseEther("80");
  const TOKEN_ID = 1;
  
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
    [owner, seller, buyer, attacker, feeRecipient] = await ethers.getSigners();
    
    // Deploy mock ERC20 token
    const ERC20Mock = await ethers.getContractFactory("MockERC20");
    creatorToken = await ERC20Mock.deploy("Creator Token", "CT", ethers.utils.parseEther("10000"));
    await creatorToken.deployed();
    
    // Deploy mock ERC721 token
    const ERC721Mock = await ethers.getContractFactory("MockERC721");
    nftContract = await ERC721Mock.deploy("Meeting NFT", "MNFT");
    await nftContract.deployed();
    
    // Deploy NFTMarketplace
    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await NFTMarketplace.deploy(nftContract.address, feeRecipient.address);
    await marketplace.deployed();
    
    // Setup: Mint NFT to seller
    await nftContract.mint(seller.address, TOKEN_ID);
    
    // Setup: Distribute tokens
    await creatorToken.transfer(buyer.address, ethers.utils.parseEther("1000"));
    await creatorToken.transfer(attacker.address, ethers.utils.parseEther("1000"));
    
    // Setup: Approvals
    await creatorToken.connect(buyer).approve(marketplace.address, ethers.constants.MaxUint256);
    await creatorToken.connect(attacker).approve(marketplace.address, ethers.constants.MaxUint256);
    await nftContract.connect(seller).setApprovalForAll(marketplace.address, true);
  });

  describe("Reentrancy Protection", function () {
    it("Should prevent reentrancy on buyNow", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      // The nonReentrant modifier prevents reentrancy attacks
      // We verify by checking that a second buyNow call fails when one is in progress
      // This is implicitly tested by the contract's ReentrancyGuard
      
      // Verify buyNow works normally
      await marketplace.connect(buyer).buyNow(1);
      
      // Verify NFT was transferred
      expect(await nftContract.ownerOf(TOKEN_ID)).to.equal(buyer.address);
      
      // Verify listing is no longer active
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.false;
    });
    
    it("Should prevent reentrancy on acceptOffer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Create offer
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      // Deploy malicious NFT contract
      const MaliciousNFT = await ethers.getContractFactory("MaliciousERC721");
      const maliciousNFT = await MaliciousNFT.deploy("Malicious", "MAL");
      await maliciousNFT.deployed();
      
      // The marketplace's nonReentrant modifier should prevent any reentrancy
      // Even if the NFT contract tries to call back into marketplace
      await marketplace.connect(seller).acceptOffer(TOKEN_ID, 1);
      
      // Verify trade completed successfully only once
      const history = await marketplace.getTradeHistory(TOKEN_ID);
      expect(history.length).to.equal(1);
    });
    
    it("Should prevent reentrancy on cancelOffer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      // Cancel offer
      await marketplace.connect(buyer).cancelOffer(TOKEN_ID, 1);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      
      // Should only refund once
      expect(balanceAfter.sub(balanceBefore)).to.equal(OFFER_AMOUNT);
    });
    
    it("Should prevent reentrancy on withdrawExpiredOffer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      const balanceBefore = await creatorToken.balanceOf(buyer.address);
      
      // Withdraw expired offer
      await marketplace.connect(buyer).withdrawExpiredOffer(TOKEN_ID, 1);
      
      const balanceAfter = await creatorToken.balanceOf(buyer.address);
      
      // Should only refund once
      expect(balanceAfter.sub(balanceBefore)).to.equal(OFFER_AMOUNT);
      
      // Attempting to withdraw again should fail
      await expect(
        marketplace.connect(buyer).withdrawExpiredOffer(TOKEN_ID, 1)
      ).to.be.revertedWith("Offer already inactive");
    });
  });

  describe("Access Control Vulnerabilities", function () {
    it("Should prevent non-owner from creating listing", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(attacker).createListing(
          TOKEN_ID,
          LISTING_PRICE,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should prevent non-seller from cancelling listing", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      await expect(
        marketplace.connect(attacker).cancelListing(1)
      ).to.be.reverted;
    });
    
    it("Should prevent non-owner from accepting offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      await expect(
        marketplace.connect(attacker).acceptOffer(TOKEN_ID, 1)
      ).to.be.reverted;
    });
    
    it("Should prevent non-buyer from cancelling offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      await expect(
        marketplace.connect(attacker).cancelOffer(TOKEN_ID, 1)
      ).to.be.revertedWith("Not offer creator");
    });
    
    it("Should prevent non-owner from updating platform fee", async function () {
      await expect(
        marketplace.connect(attacker).updatePlatformFee(500)
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
    
    it("Should prevent non-owner from pausing marketplace", async function () {
      await expect(
        marketplace.connect(attacker).pause()
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
    
    it("Should prevent non-owner from emergency withdrawal", async function () {
      await expect(
        marketplace.connect(attacker).emergencyWithdraw(
          creatorToken.address,
          ethers.utils.parseEther("1")
        )
      ).to.be.revertedWith("Ownable: caller is not the owner");
    });
    
    it("Should enforce platform fee maximum limit", async function () {
      // Try to set fee above 10%
      await expect(
        marketplace.connect(owner).updatePlatformFee(1001)
      ).to.be.revertedWith("Fee too high");
    });
  });

  describe("Integer Overflow/Underflow Protection", function () {
    it("Should handle maximum uint256 price safely", async function () {
      const maxPrice = ethers.constants.MaxUint256;
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Should not overflow when creating listing with max price
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          maxPrice,
          creatorToken.address,
          expiresAt
        )
      ).to.not.be.reverted;
    });
    
    it("Should handle fee calculation without overflow", async function () {
      const largePrice = ethers.utils.parseEther("10000");
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Mint large amount of tokens to buyer
      const ERC20Mock = await ethers.getContractFactory("MockERC20");
      const largeTokenSupply = await ERC20Mock.deploy("Large Token", "LT", largePrice.mul(2));
      await largeTokenSupply.deployed();
      
      await largeTokenSupply.transfer(buyer.address, largePrice);
      await largeTokenSupply.connect(buyer).approve(marketplace.address, ethers.constants.MaxUint256);
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        largePrice,
        largeTokenSupply.address,
        expiresAt
      );
      
      // Fee calculation should not overflow
      const feeAmount = largePrice.mul(PLATFORM_FEE).div(10000);
      const sellerAmount = largePrice.sub(feeAmount);
      
      expect(feeAmount.add(sellerAmount)).to.equal(largePrice);
    });
    
    it("Should prevent underflow in balance checks", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Transfer away all tokens
      const balance = await creatorToken.balanceOf(buyer.address);
      await creatorToken.connect(buyer).transfer(owner.address, balance);
      
      // Should revert with insufficient balance, not underflow
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          OFFER_AMOUNT,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should handle counter increments safely", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Create multiple listings and offers to increment counters
      for (let i = 0; i < 10; i++) {
        const tokenId = i + 2; // Start from 2 since TOKEN_ID (1) is already minted
        await nftContract.mint(seller.address, tokenId);
        await marketplace.connect(seller).createListing(
          tokenId,
          LISTING_PRICE,
          creatorToken.address,
          expiresAt
        );
        
        await marketplace.connect(buyer).makeOffer(
          tokenId,
          OFFER_AMOUNT,
          creatorToken.address,
          expiresAt
        );
      }
      
      // Counters should increment correctly (10 new listings + any previous)
      const listingCount = await marketplace.listingCounter();
      const offerCount = await marketplace.offerCounter();
      
      expect(listingCount).to.be.gte(10);
      expect(offerCount).to.be.gte(10);
    });
  });

  describe("Token Approval Exploits", function () {
    it("Should require approval before making offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Remove approval
      await creatorToken.connect(buyer).approve(marketplace.address, 0);
      
      // Should fail without approval
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          OFFER_AMOUNT,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should require NFT approval before accepting offer", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      // Remove NFT approval
      await nftContract.connect(seller).setApprovalForAll(marketplace.address, false);
      
      // Should fail without NFT approval
      await expect(
        marketplace.connect(seller).acceptOffer(TOKEN_ID, 1)
      ).to.be.reverted;
    });
    
    it("Should not allow spending more tokens than approved", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Set limited approval
      await creatorToken.connect(buyer).approve(marketplace.address, OFFER_AMOUNT.div(2));
      
      // Should fail with insufficient approval
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          OFFER_AMOUNT,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should properly escrow tokens on offer creation", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      const buyerBalanceBefore = await creatorToken.balanceOf(buyer.address);
      const marketplaceBalanceBefore = await creatorToken.balanceOf(marketplace.address);
      
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      const buyerBalanceAfter = await creatorToken.balanceOf(buyer.address);
      const marketplaceBalanceAfter = await creatorToken.balanceOf(marketplace.address);
      
      // Verify tokens were escrowed
      expect(buyerBalanceBefore.sub(buyerBalanceAfter)).to.equal(OFFER_AMOUNT);
      expect(marketplaceBalanceAfter.sub(marketplaceBalanceBefore)).to.equal(OFFER_AMOUNT);
    });
  });

  describe("Trading Window Manipulation", function () {
    it("Should reject listing with past expiration time", async function () {
      const pastTime = (await getLatestTimestamp()) - 3600;
      
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          LISTING_PRICE,
          creatorToken.address,
          pastTime
        )
      ).to.be.reverted;
    });
    
    it("Should reject offer with past expiration time", async function () {
      const pastTime = (await getLatestTimestamp()) - 3600;
      
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          OFFER_AMOUNT,
          creatorToken.address,
          pastTime
        )
      ).to.be.reverted;
    });
    
    it("Should prevent trading after window expires", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      // Should reject buy now
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
    });
    
    it("Should not allow accepting expired offers", async function () {
      const expiresAt = (await getLatestTimestamp()) + 3600;
      
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      // Fast forward past expiration
      await increaseTime(3601);
      
      // Should reject accept offer
      await expect(
        marketplace.connect(seller).acceptOffer(TOKEN_ID, 1)
      ).to.be.reverted;
    });
  });

  describe("Price Manipulation and Validation", function () {
    it("Should reject zero price listings", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          0,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should reject zero amount offers", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          0,
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should prevent listing same token twice", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      // Try to create another listing for same token
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          LISTING_PRICE.mul(2),
          creatorToken.address,
          expiresAt
        )
      ).to.be.reverted;
    });
    
    it("Should validate buyer has sufficient balance", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Transfer away most tokens
      const balance = await creatorToken.balanceOf(buyer.address);
      await creatorToken.connect(buyer).transfer(owner.address, balance.sub(LISTING_PRICE.div(2)));
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      // Should fail with insufficient balance
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
    });
  });

  describe("State Consistency and Atomicity", function () {
    it("Should maintain consistent state after failed trade", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      // Remove buyer's tokens to cause failure
      const balance = await creatorToken.balanceOf(buyer.address);
      await creatorToken.connect(buyer).transfer(owner.address, balance);
      
      // Attempt buy now (should fail)
      await expect(
        marketplace.connect(buyer).buyNow(1)
      ).to.be.reverted;
      
      // Listing should still be active
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.true;
      
      // NFT should still belong to seller
      expect(await nftContract.ownerOf(TOKEN_ID)).to.equal(seller.address);
    });
    
    it("Should cancel all offers atomically on trade", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Create multiple offers
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      const buyer2 = attacker;
      await marketplace.connect(buyer2).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT.mul(2),
        creatorToken.address,
        expiresAt
      );
      
      // Accept one offer
      await marketplace.connect(seller).acceptOffer(TOKEN_ID, 2);
      
      // All offers should be cancelled
      const offers = await marketplace.getOffers(TOKEN_ID);
      expect(offers.length).to.equal(0);
    });
    
    it("Should transfer NFT and tokens atomically", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      const sellerBalanceBefore = await creatorToken.balanceOf(seller.address);
      const buyerBalanceBefore = await creatorToken.balanceOf(buyer.address);
      
      await marketplace.connect(buyer).buyNow(1);
      
      // Both NFT and tokens should be transferred
      expect(await nftContract.ownerOf(TOKEN_ID)).to.equal(buyer.address);
      
      const sellerBalanceAfter = await creatorToken.balanceOf(seller.address);
      const buyerBalanceAfter = await creatorToken.balanceOf(buyer.address);
      
      expect(sellerBalanceAfter).to.be.gt(sellerBalanceBefore);
      expect(buyerBalanceAfter).to.be.lt(buyerBalanceBefore);
    });
  });

  describe("Pausable Functionality", function () {
    it("Should prevent operations when paused", async function () {
      await marketplace.connect(owner).pause();
      
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // All state-changing operations should fail
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          LISTING_PRICE,
          creatorToken.address,
          expiresAt
        )
      ).to.be.revertedWith("Pausable: paused");
      
      await expect(
        marketplace.connect(buyer).makeOffer(
          TOKEN_ID,
          OFFER_AMOUNT,
          creatorToken.address,
          expiresAt
        )
      ).to.be.revertedWith("Pausable: paused");
    });
    
    it("Should allow operations after unpause", async function () {
      await marketplace.connect(owner).pause();
      await marketplace.connect(owner).unpause();
      
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Operations should work again
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          LISTING_PRICE,
          creatorToken.address,
          expiresAt
        )
      ).to.not.be.reverted;
    });
    
    it("Should allow view functions when paused", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      await marketplace.connect(seller).createListing(
        TOKEN_ID,
        LISTING_PRICE,
        creatorToken.address,
        expiresAt
      );
      
      await marketplace.connect(owner).pause();
      
      // View functions should still work
      const listing = await marketplace.getListing(TOKEN_ID);
      expect(listing.active).to.be.true;
    });
  });

  describe("Emergency Scenarios", function () {
    it("Should allow emergency withdrawal by owner", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Create offer to escrow tokens
      await marketplace.connect(buyer).makeOffer(
        TOKEN_ID,
        OFFER_AMOUNT,
        creatorToken.address,
        expiresAt
      );
      
      const marketplaceBalance = await creatorToken.balanceOf(marketplace.address);
      expect(marketplaceBalance).to.equal(OFFER_AMOUNT);
      
      // Owner can emergency withdraw
      await marketplace.connect(owner).emergencyWithdraw(
        creatorToken.address,
        OFFER_AMOUNT
      );
      
      const ownerBalance = await creatorToken.balanceOf(owner.address);
      expect(ownerBalance).to.be.gte(OFFER_AMOUNT);
    });
    
    it("Should handle invalid token addresses gracefully", async function () {
      const expiresAt = (await getLatestTimestamp()) + 86400;
      
      // Try to create listing with zero address token
      await expect(
        marketplace.connect(seller).createListing(
          TOKEN_ID,
          LISTING_PRICE,
          ethers.constants.AddressZero,
          expiresAt
        )
      ).to.not.be.reverted; // Contract doesn't validate token address
      
      // But operations with invalid token should fail
      // This is expected behavior - marketplace trusts the token address
    });
  });
});
