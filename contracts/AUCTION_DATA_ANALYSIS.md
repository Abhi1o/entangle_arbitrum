# 📊 Auction Data Storage Analysis

## 🔍 **Current Data Storage in Smart Contract**

### **1. `getActiveAuctions` Function**
**What it returns**: Only auction IDs (uint256[])
**What it stores**: ❌ **NO bidding or time data**

```solidity
function getActiveAuctions(uint256 _limit) 
    external 
    view 
    returns (uint256[] memory) 
{
    // Only returns auction IDs, no bidding or time data
    return result; // uint256[] of auction IDs
}
```

### **2. `getAuction` Function** ✅ **STORES ALL DATA**
**What it returns**: Complete Auction struct
**What it stores**: ✅ **YES - All bidding and time data**

```solidity
function getAuction(uint256 _auctionId) 
    external 
    view 
    returns (Auction memory) 
{
    return auctions[_auctionId];
}
```

---

## 📋 **Auction Struct - Complete Data Available**

### **Time & Date Information** ✅
| Parameter | Type | Description | Usage for Frontend |
|-----------|------|-------------|-------------------|
| `startBlock` | uint256 | Block when auction started | Calculate auction duration |
| `endBlock` | uint256 | Block when auction ends | **Calculate remaining time** |
| `eventDate` | uint256 | Unix timestamp for event date | Display event date |
| `eventStartTime` | uint256 | Unix timestamp for event start | Display event start time |
| `eventEndTime` | uint256 | Unix timestamp for event end | Display event end time |
| `duration` | uint256 | Meeting duration in minutes | Display meeting length |

### **Bidding Information** ✅
| Parameter | Type | Description | Usage for Frontend |
|-----------|------|-------------|-------------------|
| `highestBid` | uint256 | Current highest bid amount | **Display current bid** |
| `highestBidder` | address | Address of highest bidder | Show winner |
| `reservePrice` | uint256 | Minimum bid amount | Show reserve price |

### **Additional Bidding Data** ✅
| Function | Returns | Description | Usage for Frontend |
|----------|---------|-------------|-------------------|
| `getAuctionBidHistory` | BidTransaction[] | Complete bid history | **Show all bids** |
| `getAuctionBidCount` | uint256 | Total number of bids | Show bid count |
| `getBidTransactionByIndex` | BidTransaction | Specific bid by index | Get individual bid details |

---

## 🎯 **BidTransaction Struct - Detailed Bidding Data**

```solidity
struct BidTransaction {
    address bidder;        // Who placed the bid
    uint256 amount;        // Bid amount
    uint256 timestamp;     // Unix timestamp when bid was placed
    uint256 blockNumber;   // Block number when bid was placed
    bytes32 blockHash;     // Block hash for verification
    bool isOutbid;         // Whether this bid was outbid
}
```

---

## 🚀 **How to Get Bidding and Time Data for Frontend**

### **Step 1: Get Active Auction IDs**
```javascript
const activeAuctionIds = await contract.getActiveAuctions(10);
```

### **Step 2: Get Complete Auction Data for Each ID**
```javascript
for (const auctionId of activeAuctionIds) {
    const auction = await contract.getAuction(auctionId);
    
    // Time data
    const remainingBlocks = auction.endBlock - currentBlock;
    const remainingTime = remainingBlocks * 2; // Approximate seconds (2 sec/block)
    
    // Bidding data
    const currentBid = auction.highestBid;
    const highestBidder = auction.highestBidder;
    const reservePrice = auction.reservePrice;
    
    // Event data
    const eventDate = new Date(auction.eventDate * 1000);
    const eventStartTime = new Date(auction.eventStartTime * 1000);
    const eventEndTime = new Date(auction.eventEndTime * 1000);
}
```

### **Step 3: Get Detailed Bidding History (Optional)**
```javascript
const bidHistory = await contract.getAuctionBidHistory(auctionId);
const bidCount = await contract.getAuctionBidCount(auctionId);
```

---

## 📊 **Frontend Implementation Example**

### **Calculate Remaining Time**
```javascript
function calculateRemainingTime(auction) {
    const currentBlock = await provider.getBlockNumber();
    const remainingBlocks = auction.endBlock - currentBlock;
    const remainingSeconds = remainingBlocks * 2; // Approximate
    
    const hours = Math.floor(remainingSeconds / 3600);
    const minutes = Math.floor((remainingSeconds % 3600) / 60);
    const seconds = remainingSeconds % 60;
    
    return `${hours}h ${minutes}m ${seconds}s`;
}
```

### **Display Bidding Information**
```javascript
function displayBiddingInfo(auction) {
    return {
        currentBid: ethers.utils.formatEther(auction.highestBid),
        reservePrice: ethers.utils.formatEther(auction.reservePrice),
        highestBidder: auction.highestBidder,
        bidCount: await contract.getAuctionBidCount(auction.id),
        remainingTime: calculateRemainingTime(auction)
    };
}
```

---

## ✅ **ANSWER TO YOUR QUESTION**

### **Is bidding and time data stored?** 
**YES** ✅ - All bidding and time data is stored in the Auction struct

### **What are the parameter names?**

#### **Time Parameters:**
- `endBlock` - **Use this to calculate remaining time**
- `startBlock` - Auction start block
- `eventDate` - Event date (Unix timestamp)
- `eventStartTime` - Event start time (Unix timestamp)
- `eventEndTime` - Event end time (Unix timestamp)
- `duration` - Meeting duration in minutes

#### **Bidding Parameters:**
- `highestBid` - **Current highest bid amount**
- `highestBidder` - **Address of highest bidder**
- `reservePrice` - Minimum bid amount

#### **Additional Bidding Data:**
- `getAuctionBidHistory(auctionId)` - **Complete bid history**
- `getAuctionBidCount(auctionId)` - **Total number of bids**

### **How to show bidding and remaining time:**
1. Use `getActiveAuctions()` to get auction IDs
2. Use `getAuction(auctionId)` to get complete auction data
3. Calculate remaining time using `endBlock - currentBlock`
4. Display bidding info using `highestBid`, `highestBidder`, etc.
5. Optionally use `getAuctionBidHistory()` for detailed bid history

**All the data you need is available in the smart contract!** 🎉
