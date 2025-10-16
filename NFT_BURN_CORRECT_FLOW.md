# 🔥 NFT Burn Correct Flow - "Unauthorized" Error Resolution

## **Problem Analysis**

The error `"Unauthorized"` occurred because the **winner** was trying to call `scheduleMeeting`, but the smart contract only allows the **host** to call this function:

```solidity
function scheduleMeeting(uint256 _auctionId, string memory _meetingAccessHash) public {
    Auction storage auction = auctions[_auctionId];
    require(auction.host == msg.sender, "Unauthorized"); // <--- HOST ONLY
    // ... other require statements
}
```

## **Root Cause**

The `scheduleMeeting` function is designed to be called by the **host** to prepare the meeting, not by the winner. This is actually a **security feature**, not a bug.

## **Correct Architecture**

The proper flow should be:

### **For Host (Creator of Auction):**
1. **Auction ends** → Winner is determined
2. **Host schedules meeting** → Calls `scheduleMeeting` on smart contract
3. **Host waits for winner** → Winner burns NFT when ready

### **For Winner:**
1. **Winner checks access** → Backend verifies winner status
2. **Winner burns NFT** → Calls `burnNFTForMeeting` on smart contract
3. **Backend creates meeting** → Generates meeting URL after verified burn

## **Current Status**

✅ **Fixed**: Removed the `scheduleMeeting` call from the winner's flow
✅ **Fixed**: Reverted to the original 3-step winner flow:
- Step 1: Check winner access
- Step 2: Burn NFT on blockchain  
- Step 3: Verify burn and create meeting

## **What Needs to Happen Next**

### **Option 1: Host Manually Schedules Meeting**
The host needs to call `scheduleMeeting` from their dashboard/event page before the winner can burn the NFT.

### **Option 2: Backend Auto-Schedules Meeting**
The backend could automatically call `scheduleMeeting` when an auction ends and has a winner.

### **Option 3: Remove Meeting Scheduling Requirement**
Modify the smart contract to not require `meetingScheduled = true` for NFT burning.

## **Recommended Solution: Option 1**

The host should have a "Schedule Meeting" button on their event page for ended auctions. This gives the host control over when the meeting becomes available.

### **Implementation Steps:**

1. **Add "Schedule Meeting" button** to host's event page for ended auctions
2. **Host clicks button** → Calls `MeetingAuctionService.scheduleMeeting`
3. **Winner can then burn NFT** → `burnNFTForMeeting` will work

### **Host Button Implementation:**

```typescript
// In event page for hosts
const handleScheduleMeeting = async () => {
  try {
    const contractService = MeetingAuctionService.getInstance('FUJI');
    const meetingAccessHash = `meeting_${auctionId}_${Date.now()}`;
    
    const receipt = await contractService.scheduleMeeting(
      BigInt(auctionId), 
      meetingAccessHash
    );
    
    toast.success('Meeting scheduled successfully!');
    // Refresh page or update state
  } catch (error) {
    toast.error('Failed to schedule meeting');
  }
};
```

## **Current Flow (Fixed)**

✅ **Winner Flow:**
1. Check winner access
2. Burn NFT on blockchain (using Para wallet)
3. Verify burn and create meeting
4. Return meeting URL

✅ **Host Flow (Needs Implementation):**
1. View ended auction
2. Click "Schedule Meeting" button
3. Meeting becomes available for winner to burn NFT

## **Security Benefits**

- **Host Control**: Only host can schedule meeting
- **Winner Verification**: Only winner can burn NFT
- **Atomic Security**: Meeting must be scheduled before burn
- **No Backend Risk**: Meeting URL generated after verified burn

## **Next Steps**

1. **Test the current winner flow** - it should work now without the "Unauthorized" error
2. **Implement host "Schedule Meeting" button** for ended auctions
3. **Test complete flow**: Host schedules → Winner burns → Meeting created

The "Unauthorized" error is now resolved, and the winner can burn their NFT once the host has scheduled the meeting.
