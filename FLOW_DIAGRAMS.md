# 🎯 **VISUAL FLOW DIAGRAMS - HOST vs ATTENDEE**

## 🏢 **HOST/ADMIN COMPLETE FLOW**

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              HOST JOURNEY                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   App       │───▶│ Connect     │───▶│ Para Wallet │───▶│ Backend     │
│   Launch    │    │ Para Wallet │    │ Auth        │    │ Auth        │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Twitter     │◀───│ Token       │◀───│ User        │◀───│ JWT Token   │
│ Data        │    │ Stored      │    │ Authenticated│    │ Generated   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              EVENT CREATION                                    │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Click       │───▶│ Fill Event  │───▶│ Create      │───▶│ Auction     │
│ "Create     │    │ Details     │    │ Auction on  │    │ Created     │
│ Event"      │    │ Form        │    │ Blockchain  │    │ Successfully│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Event       │◀───│ NFT Minted  │◀───│ Smart       │◀───│ NFT Token   │
│ Listed on   │    │ for Winner  │    │ Contract    │    │ Generated   │
│ Marketplace │    │             │    │ Execution   │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                              DASHBOARD MANAGEMENT                             │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Upcoming    │    │ Active      │    │ Past        │
│ Events      │    │ Auctions    │    │ Events      │
│ Section     │    │ Section     │    │ Section     │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ View Event  │    │ Monitor     │    │ View       │
│ Details     │    │ Bids &      │    │ Results &  │
│             │    │ Activity    │    │ Analytics  │
└─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                              MEETING ACCESS (HOST)                           │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Click      │───▶│ Direct      │───▶│ Meeting     │───▶│ Jitsi       │
│ "Join      │    │ Meeting     │    │ URL         │    │ Meeting     │
│ Meeting"   │    │ API Call    │    │ Generated   │    │ Room        │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Full Video  │◀───│ Meeting     │◀───│ Video/Audio │◀───│ Meeting     │
│ Meeting     │    │ Controls    │    │ Enabled     │    │ Starts      │
│ Experience  │    │ Available   │    │             │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

---

## 👥 **ATTENDEE COMPLETE FLOW**

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            ATTENDEE JOURNEY                                    │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   App       │───▶│ Connect     │───▶│ Para Wallet │───▶│ Backend     │
│   Launch    │    │ Para Wallet │    │ Auth        │    │ Auth        │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Twitter     │◀───│ Token       │◀───│ User        │◀───│ JWT Token   │
│ Data        │    │ Stored      │    │ Authenticated│    │ Generated   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            EVENT DISCOVERY & BIDDING                           │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Browse      │───▶│ View        │───▶│ Click Event│───▶│ Place Bid   │
│ Marketplace │    │ Available   │    │ Details     │    │ (Smart      │
│             │    │ Events      │    │             │    │ Contract)   │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Monitor     │◀───│ Bid Placed  │◀───│ Transaction│◀───│ Wait for    │
│ Auction     │    │ Successfully│    │ Confirmed  │    │ Auction End │
│ Status      │    │             │    │            │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            AUCTION RESULTS                                    │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Auction     │    │ Check if    │    │ Check if   │
│ Ends        │    │ Winner      │    │ Not Winner │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ NFT Minted  │    │ Dashboard  │    │ Bid        │
│ to Winner   │    │ Shows Won  │    │ Refunded   │
│             │    │ Auction    │    │ (if applicable)│
└─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            NFT BURNING & MEETING ACCESS                        │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Dashboard   │───▶│ Click "Burn │───▶│ NFT Burn   │───▶│ User        │
│ Shows NFT   │    │ NFT for     │    │ Confirmation│    │ Confirms    │
│ Meeting     │    │ Meeting"    │    │ Modal      │    │ NFT Burn    │
│ Access      │    │             │    │ Opens      │    │             │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Meeting     │◀───│ Meeting     │◀───│ NFT Burns  │◀───│ Transaction│
│ Access URL  │    │ Data Stored │    │ on         │    │ Confirmed  │
│ Generated   │    │ in localStorage│  │ Blockchain │    │            │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Redirect to │───▶│ Meeting     │───▶│ Jitsi      │───▶│ Full Video  │
│ Meeting     │    │ Page Loads  │    │ Meeting    │    │ Meeting     │
│ Page        │    │ with Jitsi  │    │ Room       │    │ Experience  │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

---

## 🔄 **SYSTEM ARCHITECTURE FLOW**

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                            AUTHENTICATION SYSTEM                               │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   App       │───▶│ Professional│───▶│ AuthManager │───▶│ Smart Auth │
│   Start     │    │ Auth        │    │ Initialization│   │ Check      │
│             │    │ Context     │    │              │   │            │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ API Calls   │◀───│ Token       │◀───│ Wallet      │◀───│ Para Wallet │
│ (Only if    │    │ Validation  │    │ State       │    │ Connection  │
│ needed)     │    │             │    │ Detected    │    │            │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            DASHBOARD LOADING                                   │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Dashboard   │───▶│ Contract    │───▶│ API Service │───▶│ Data       │
│ Component   │    │ Service    │    │ Initialization│   │ Loading    │
│ Mounts      │    │ Init       │    │              │   │ (Parallel) │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                                                              │
                                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Host Data   │    │ User Data   │    │ NFT Data    │    │ Meeting    │
│ (Events)    │    │ (Bids/Wins) │    │ (Burnable)  │    │ Data       │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                            MEETING ACCESS FLOW                                │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐
│ User Clicks │
│ "Join       │
│ Meeting"    │
└─────────────┘
       │
       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              PATH DECISION                                    │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────┐                    ┌─────────────┐
│ HOST PATH   │                    │ ATTENDEE    │
│ (Direct     │                    │ PATH        │
│ Access)     │                    │ (NFT Burn)  │
└─────────────┘                    └─────────────┘
       │                                   │
       ▼                                   ▼
┌─────────────┐                    ┌─────────────┐
│ Meeting API │                    │ NFT Burn   │
│ Call        │                    │ Process    │
└─────────────┘                    └─────────────┘
       │                                   │
       ▼                                   ▼
┌─────────────┐                    ┌─────────────┐
│ Meeting URL │                    │ Meeting     │
│ Generated   │                    │ Access      │
│             │                    │ After Burn  │
└─────────────┘                    └─────────────┘
       │                                   │
       └─────────────┬─────────────────────┘
                     ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Meeting     │───▶│ Jitsi       │───▶│ Full Video │
│ Page        │    │ Meeting     │    │ Meeting    │
│             │    │ Room        │    │ Experience │
└─────────────┘    └─────────────┘    └─────────────┘
```

---

## 🎯 **KEY DIFFERENCES SUMMARY**

### **HOST FLOW:**
```
Connect Wallet → Authenticate → Create Events → Monitor Auctions → Direct Meeting Access
```

### **ATTENDEE FLOW:**
```
Connect Wallet → Authenticate → Browse Events → Place Bids → Win Auctions → 
Receive NFTs → Burn NFTs → Access Meetings
```

### **COMMON ELEMENTS:**
- ✅ **Same Authentication System** - ProfessionalAuthContext
- ✅ **Same Dashboard Interface** - Tab-based with different sections
- ✅ **Same Meeting Technology** - Jitsi integration
- ✅ **Same Professional UX** - Consistent design and experience

### **UNIQUE ELEMENTS:**
- 🔥 **Host**: Direct meeting access, event creation, auction management
- 🔥 **Attendee**: NFT burning, bidding, auction participation

Both flows are **seamlessly integrated** providing a **unified professional experience**! 🚀


