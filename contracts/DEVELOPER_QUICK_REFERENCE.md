# Developer Quick Reference Guide

## 🚀 **Quick Start**

### Contract Address
```
0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC
```

### Network
```
Fuji Testnet (Avalanche)
```

### ABI Location
```
frontend/lib/contract/MeetingAuction.abi.json
```

---

## 📋 **Most Used Functions**

### 1. **Create Auction**
```javascript
await contract.createAuction(
  hostAddress,           // address
  "@twitterid",          // string
  100,                   // duration in blocks
  ethers.utils.parseEther("0.1"), // reserve price
  "QmMetadataHash",      // IPFS hash
  60,                    // meeting duration (minutes)
  "Host Name",           // seller name
  "Event Name",          // event name
  eventDate,             // timestamp
  startTime,             // timestamp
  endTime,               // timestamp
  "profile.jpg",         // profile picture URL
  "meeting.url"          // meeting URL
);
```

### 2. **Place Bid**
```javascript
await contract.placeBid(auctionId, { 
  value: ethers.utils.parseEther("0.2") 
});
```

### 3. **Check if Can Create Auction**
```javascript
const canCreate = await contract.canCreateAuction("@twitterid");
```

### 4. **Get Auction Details**
```javascript
const auction = await contract.getAuction(auctionId);
```

### 5. **Get User's Pending Returns**
```javascript
const pending = await contract.getAllPendingReturns(userAddress);
```

---

## 🔧 **Frontend Integration**

### Contract Service
```typescript
import { MeetingAuctionService } from '@/lib/contract/meeting-auction-service';

const service = new MeetingAuctionService();
```

### Key Methods
```typescript
// Validate auction creation
const canCreate = await service.validateAuctionCreation("@twitterid");

// Create auction
const tx = await service.createAuction(auctionData);

// Get dashboard data
const dashboard = await service.getHostDashboard(hostAddress);

// Process expired auctions
await service.checkAndEndExpiredAuctions(auctionIds);
```

---

## ⚠️ **Important Notes**

### Auction Limits
- **Maximum 3 auctions per Twitter ID**
- Count resets when auctions end/cancel
- Use `canCreateAuction()` to validate

### Bidding Rules
- **Hosts cannot bid on own auctions**
- Bids must be higher than current highest
- Previous highest bidder gets auto-refunded

### Refunds
- **Automatic refunds** for outbid bidders
- Use `withdrawAllPendingReturns()` to claim
- Check `getAllPendingReturns()` for amounts

### Gas Optimization
- Use `checkAndEndExpiredAuctions()` for batch processing
- Batch multiple operations when possible
- Consider gas limits for large bid histories

---

## 🐛 **Common Issues & Solutions**

### Issue: "Twitter ID auction limit exceeded"
**Solution**: User has reached 3 auction limit. Wait for auctions to end or cancel one.

### Issue: "Host cannot bid"
**Solution**: Hosts cannot bid on their own auctions. Use different account.

### Issue: "Auction still active"
**Solution**: Cannot end auction before it expires. Wait for natural end or cancel.

### Issue: "Cannot estimate gas"
**Solution**: Transaction will fail. Check parameters and contract state.

---

## 📊 **Testing Checklist**

- [ ] Can create 3 auctions with same Twitter ID
- [ ] 4th auction creation fails
- [ ] Can create new auction after ending one
- [ ] Bidding works correctly
- [ ] Hosts cannot bid on own auctions
- [ ] Refunds work automatically
- [ ] Dashboard queries return data
- [ ] NFT minting/burning works
- [ ] Admin functions work (if owner)

---

## 🔗 **Useful Links**

- **Contract on Explorer**: https://testnet.snowtrace.io/address/0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC
- **Fuji Testnet RPC**: https://api.avax-test.network/ext/bc/C/rpc
- **Avalanche Docs**: https://docs.avax.network/
- **Ethers.js Docs**: https://docs.ethers.org/

---

## 📞 **Support**

For issues or questions:
1. Check this documentation first
2. Review the test results
3. Check contract events for debugging
4. Verify network and contract address
