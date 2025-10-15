# 🎨 VISUAL POST-AUCTION FLOW DIAGRAMS

## 📊 Complete System Flow - Bird's Eye View

```
                        ╔═══════════════════════════════════════════════╗
                        ║      ENTANGLE - AUCTION TO MEETING FLOW       ║
                        ╚═══════════════════════════════════════════════╝

┌─────────────────────────────────────────────────────────────────────────────────┐
│                          PHASE 1: AUCTION ENDS                                  │
└─────────────────────────────────────────────────────────────────────────────────┘

    Backend Cron             Smart Contract              Database           Winner
    (Every 2 min)            (Blockchain)                (PostgreSQL)       (User)
         │                         │                           │               │
         │──Check Ended Auctions──►│                           │               │
         │                         │                           │               │
         │◄──Auction Ended─────────│                           │               │
         │                         │                           │               │
         │──Call endAuction()─────►│                           │               │
         │                         │                           │               │
         │                         │──Mint NFT to Winner──────────────────────►│
         │                         │   Token ID: 456          │               │
         │                         │                           │               │
         │                         │──Transfer 97.5% AVAX────►│               │
         │                         │   to Host                │               │
         │                         │                           │               │
         │                         │──Refund Outbid Bidders──►│               │
         │                         │                           │               │
         │◄──NFT Token ID──────────│                           │               │
         │                         │                           │               │
         │──Update Database───────────────────────────────────►│               │
         │   SET nft_token_id=456  │                           │               │
         │   SET auto_ended=TRUE   │                           │               │
         │   SET jitsi_room=NULL   │                           │               │
         │                         │                           │               │
         ▼                         ▼                           ▼               ▼
    ✅ Auction Ended        ✅ NFT Minted              ✅ Data Saved      🎉 NFT Received
                                                                         ⏳ Meeting Pending


┌─────────────────────────────────────────────────────────────────────────────────┐
│                    PHASE 2: WINNER DASHBOARD - NFT DISCOVERY                    │
└─────────────────────────────────────────────────────────────────────────────────┘

    Winner Opens                Frontend                Smart Contract        Database
    Dashboard                   Dashboard               (Read NFTs)           (API)
         │                         │                         │                   │
         │──Load Dashboard────────►│                         │                   │
         │                         │                         │                   │
         │                         │──Get User NFTs─────────►│                   │
         │                         │   getBurnableNFTs()     │                   │
         │                         │                         │                   │
         │                         │◄──NFT Token 456─────────│                   │
         │                         │   ownerOf(456)          │                   │
         │                         │                         │                   │
         │                         │──Check Burn Eligibility────────────────────►│
         │                         │                         │                   │
         │                         │◄──Can Burn: true────────────────────────────│
         │                         │   Auction: 123          │                   │
         │                         │   Meeting: false        │                   │
         │                         │                         │                   │
         │◄──Display NFT Section───│                         │                   │
         │                         │                         │                   │
         │                         │                         │                   │
         │    ┌─────────────────────────────────────────────┐                   │
         │    │  🔥 NFT MEETING ACCESS                       │                   │
         │    │                                              │                   │
         │    │  NFT #456 - Auction #123                    │                   │
         │    │  ┌─────────────────────────────┐            │                   │
         │    │  │ [🔥 Burn NFT for Meeting]   │            │                   │
         │    │  └─────────────────────────────┘            │                   │
         │    └─────────────────────────────────────────────┘                   │
         ▼                         ▼                         ▼                   ▼


┌─────────────────────────────────────────────────────────────────────────────────┐
│               PHASE 3: WINNER BURNS NFT - COMPLETE FLOW                         │
└─────────────────────────────────────────────────────────────────────────────────┘

╔════════════════════════════════════════════════════════════════════════════════╗
║  STEP 3.1: Check Winner Access (Pre-Burn Verification)                         ║
╚════════════════════════════════════════════════════════════════════════════════╝

Frontend                    Backend API                 Database            Smart Contract
    │                            │                           │                     │
    │──POST /api/meetings/──────►│                           │                     │
    │  access-winner             │                           │                     │
    │  {auctionId: 123}          │                           │                     │
    │                            │                           │                     │
    │                            │──SELECT auction───────────►│                     │
    │                            │  WHERE id=123              │                     │
    │                            │                           │                     │
    │                            │◄──Auction Data────────────│                     │
    │                            │  winner: 0xWinner...       │                     │
    │                            │  nft_token_id: 456         │                     │
    │                            │                           │                     │
    │                            │──Verify User=Winner       │                     │
    │                            │  ✅ Match                  │                     │
    │                            │                           │                     │
    │                            │──Check Meeting Exists─────►│                     │
    │                            │                           │                     │
    │                            │◄──No Meeting Found────────│                     │
    │                            │                           │                     │
    │                            │──ownerOf(456)─────────────────────────────────►│
    │                            │                           │                     │
    │                            │◄──Owner: 0xWinner...──────────────────────────│
    │                            │  ✅ Verified               │                     │
    │                            │                           │                     │
    │◄──Response─────────────────│                           │                     │
    │  {                         │                           │                     │
    │    requiresBurn: true,     │                           │                     │
    │    nftTokenId: 456,        │                           │                     │
    │    meetingExists: false,   │                           │                     │
    │    contractAddress: "0x.." │                           │                     │
    │  }                         │                           │                     │
    │                            │                           │                     │
    ▼                            ▼                           ▼                     ▼


╔════════════════════════════════════════════════════════════════════════════════╗
║  STEP 3.2: Burn NFT Transaction (Blockchain)                                   ║
╚════════════════════════════════════════════════════════════════════════════════╝

Frontend                 Smart Contract              MetaMask             Blockchain
NFTBurnService          MeetingAuction.sol          Wallet               (Avalanche)
    │                         │                         │                     │
    │──Create Contract────────►│                         │                     │
    │  Instance                │                         │                     │
    │                         │                         │                     │
    │──Call burnNFT(456)──────►│                         │                     │
    │                         │                         │                     │
    │                         │──Request Signature──────►│                     │
    │                         │                         │                     │
    │                         │                    ┌────────────────┐         │
    │                         │                    │  Confirm Burn  │         │
    │                         │                    │  Gas: 0.002 Ⱥ  │         │
    │                         │                    │  [Confirm] [X] │         │
    │                         │                    └────────────────┘         │
    │                         │                         │                     │
    │                         │◄──Signature─────────────│                     │
    │                         │                         │                     │
    │                         │──Verify Checks:         │                     │
    │                         │  ✅ msg.sender owns NFT │                     │
    │                         │  ✅ NFT not used        │                     │
    │                         │                         │                     │
    │                         │──Execute Burn:          │                     │
    │                         │  1. Mark nftUsed[456]=true                   │
    │                         │  2. _burn(456)          │                     │
    │                         │  3. Emit event          │                     │
    │                         │                         │                     │
    │                         │──Broadcast Tx───────────────────────────────►│
    │                         │                         │                     │
    │◄──Transaction Hash──────│                         │                     │
    │  0xabc123...            │                         │                     │
    │                         │                         │                     │
    │──Wait for Confirm───────────────────────────────────────────────────►│
    │  tx.wait()              │                         │                     │
    │                         │                         │                     │
    │◄──Receipt───────────────────────────────────────────────────────────│
    │  {                      │                         │                     │
    │    status: 1,           │                         │                     │
    │    blockNumber: 12500,  │                         │                     │
    │    txHash: "0xabc..."   │                         │                     │
    │  }                      │                         │                     │
    │                         │                         │                     │
    ▼                         ▼                         ▼                     ▼
✅ Burn Confirmed      ✅ NFT Destroyed          ✅ Tx Signed         ✅ Block Mined

Event Emitted: NFTBurnedForMeeting(tokenId: 456, auctionId: 123, user: 0xWinner...)


╔════════════════════════════════════════════════════════════════════════════════╗
║  STEP 3.3: Verify Burn & Create Meeting (Backend + Jitsi)                     ║
╚════════════════════════════════════════════════════════════════════════════════╝

Frontend            Backend API           Blockchain          Jitsi           Database
    │                    │                     │               │                 │
    │──POST /api/────────►│                     │               │                 │
    │  meetings/         │                     │               │                 │
    │  burn-nft-access   │                     │               │                 │
    │  {                 │                     │               │                 │
    │   auctionId: 123,  │                     │               │                 │
    │   txHash: 0xabc... │                     │               │                 │
    │  }                 │                     │               │                 │
    │                    │                     │               │                 │
    │                    │──Get Tx Receipt────►│               │                 │
    │                    │                     │               │                 │
    │                    │◄──Receipt───────────│               │                 │
    │                    │  {                  │               │                 │
    │                    │    logs: [          │               │                 │
    │                    │      {              │               │                 │
    │                    │        topics: [...],│              │                 │
    │                    │        data: "..."  │               │                 │
    │                    │      }              │               │                 │
    │                    │    ]                │               │                 │
    │                    │  }                  │               │                 │
    │                    │                     │               │                 │
    │                    │──Decode Event:      │               │                 │
    │                    │  NFTBurnedForMeeting│               │                 │
    │                    │  ✅ tokenId: 456    │               │                 │
    │                    │  ✅ auctionId: 123  │               │                 │
    │                    │  ✅ burner: 0xWin...│               │                 │
    │                    │                     │               │                 │
    │                    │──Check Anti-Replay──────────────────────────────────►│
    │                    │  SELECT * FROM      │               │                 │
    │                    │  meeting_access_logs│               │                 │
    │                    │  WHERE tx=0xabc...  │               │                 │
    │                    │                     │               │                 │
    │                    │◄──Not Found─────────────────────────────────────────│
    │                    │  ✅ First Use        │               │                 │
    │                    │                     │               │                 │
    │                    │──Create Meeting─────────────────────►│                 │
    │                    │  JitsiService       │               │                 │
    │                    │  {                  │               │                 │
    │                    │   hostId: "creator",│               │                 │
    │                    │   guestId: "winner",│               │                 │
    │                    │   duration: 60      │               │                 │
    │                    │  }                  │               │                 │
    │                    │                     │               │                 │
    │                    │                     │               │──Generate:      │
    │                    │                     │               │  1. Room ID     │
    │                    │                     │               │  2. JWT Tokens  │
    │                    │                     │               │  3. Meeting URL │
    │                    │                     │               │                 │
    │                    │◄──Meeting Data──────────────────────│                 │
    │                    │  {                  │               │                 │
    │                    │   roomId: "auction-123-...",        │                 │
    │                    │   creatorToken: "eyJ...",           │                 │
    │                    │   winnerToken: "eyJ...",            │                 │
    │                    │   url: "https://8x8.vc/..."         │                 │
    │                    │  }                  │               │                 │
    │                    │                     │               │                 │
    │                    │──Save Meeting───────────────────────────────────────►│
    │                    │  INSERT INTO meetings│              │                 │
    │                    │  (                  │               │                 │
    │                    │   auction_id,       │               │                 │
    │                    │   room_id,          │               │                 │
    │                    │   creator_token,    │               │                 │
    │                    │   winner_token,     │               │                 │
    │                    │   burn_tx_hash      │               │                 │
    │                    │  )                  │               │                 │
    │                    │                     │               │                 │
    │                    │──Log Access─────────────────────────────────────────►│
    │                    │  INSERT INTO        │               │                 │
    │                    │  meeting_access_logs│               │                 │
    │                    │                     │               │                 │
    │◄──Response─────────│                     │               │                 │
    │  {                 │                     │               │                 │
    │   success: true,   │                     │               │                 │
    │   meeting: {       │                     │               │                 │
    │    roomId: "...",  │                     │               │                 │
    │    url: "https://8x8.vc/auction-123?jwt=...",           │                 │
    │    token: "eyJ...",│                     │               │                 │
    │    expiresAt: "..." │                    │               │                 │
    │   }                │                     │               │                 │
    │  }                 │                     │               │                 │
    │                    │                     │               │                 │
    ▼                    ▼                     ▼               ▼                 ▼
✅ Meeting URL      ✅ Meeting Created    ✅ Burn Verified  ✅ Room Ready    ✅ Data Saved


╔════════════════════════════════════════════════════════════════════════════════╗
║  STEP 3.4: Winner Joins Meeting                                                ║
╚════════════════════════════════════════════════════════════════════════════════╝

Frontend                Browser                  Jitsi Server           Meeting Room
    │                       │                          │                     │
    │──Redirect to URL──────►│                          │                     │
    │  meetingUrl           │                          │                     │
    │                       │                          │                     │
    │                       │──GET /auction-123────────►│                     │
    │                       │  ?jwt=eyJ...              │                     │
    │                       │                          │                     │
    │                       │                          │──Verify JWT:        │
    │                       │                          │  ✅ Valid           │
    │                       │                          │  ✅ Not expired     │
    │                       │                          │  ✅ Correct room    │
    │                       │                          │                     │
    │                       │◄──Meeting Interface──────│                     │
    │                       │  HTML/JS/CSS             │                     │
    │                       │                          │                     │
    │                       │──Join Room───────────────────────────────────►│
    │                       │  Video/Audio Init        │                     │
    │                       │                          │                     │
    │                       │◄──Connected─────────────────────────────────│
    │                       │  WebRTC Stream           │                     │
    │                       │                          │                     │
    │                       │                          │                     │
    │    ┌─────────────────────────────────────────────────────┐            │
    │    │  🎥 Jitsi Meeting - Auction #123                    │            │
    │    │  ┌────────────────────────────────────────────┐    │            │
    │    │  │                                             │    │            │
    │    │  │        👤 Winner (Participant)              │    │            │
    │    │  │                                             │    │            │
    │    │  │        [Mute] [Video] [Share] [Chat]       │    │            │
    │    │  │                                             │    │            │
    │    │  └────────────────────────────────────────────┘    │            │
    │    └─────────────────────────────────────────────────────┘            │
    │                       │                          │                     │
    ▼                       ▼                          ▼                     ▼
✅ Winner In Meeting    ✅ Browser Connected   ✅ Room Active       ✅ Stream Active


┌─────────────────────────────────────────────────────────────────────────────────┐
│                PHASE 4: CREATOR/HOST JOINS MEETING                              │
└─────────────────────────────────────────────────────────────────────────────────┘

╔════════════════════════════════════════════════════════════════════════════════╗
║  SCENARIO A: Meeting Already Created (Winner Already Burned NFT)               ║
╚════════════════════════════════════════════════════════════════════════════════╝

Creator                  Frontend               Backend API          Database
Dashboard                                                                  │
    │                       │                          │                   │
    │──Click "Join"────────►│                          │                   │
    │  Meeting              │                          │                   │
    │                       │                          │                   │
    │                       │──POST /api/meetings──────►│                   │
    │                       │  /access-creator         │                   │
    │                       │  {auctionId: 123}        │                   │
    │                       │                          │                   │
    │                       │                          │──SELECT meeting───►│
    │                       │                          │  WHERE            │
    │                       │                          │  auction_id=123   │
    │                       │                          │                   │
    │                       │                          │◄──Meeting Found───│
    │                       │                          │  {                │
    │                       │                          │   room_id: "...", │
    │                       │                          │   creator_token   │
    │                       │                          │  }                │
    │                       │                          │                   │
    │                       │                          │──Verify User      │
    │                       │                          │  is Creator       │
    │                       │                          │  ✅ Match         │
    │                       │                          │                   │
    │                       │◄──Response───────────────│                   │
    │                       │  {                       │                   │
    │                       │   success: true,         │                   │
    │                       │   meetingExists: true,   │                   │
    │                       │   meeting: {             │                   │
    │                       │    roomId: "...",        │                   │
    │                       │    url: "https://8x8.vc/?jwt=...",          │
    │                       │    role: "moderator"     │                   │
    │                       │   },                     │                   │
    │                       │   winnerInfo: {          │                   │
    │                       │    name: "John",         │                   │
    │                       │    hasBurned: true       │                   │
    │                       │   }                      │                   │
    │                       │  }                       │                   │
    │                       │                          │                   │
    │◄──Show Join Button────│                          │                   │
    │                       │                          │                   │
    │──Click Join──────────►│                          │                   │
    │                       │                          │                   │
    │                       │──Redirect to URL────────►│                   │
    │                       │  meeting.url             │                   │
    │                       │                          │                   │
    ▼                       ▼                          ▼                   ▼
✅ Creator Joins       ✅ Jitsi Opens            ✅ Access Granted   ✅ Logged


╔════════════════════════════════════════════════════════════════════════════════╗
║  SCENARIO B: Waiting for Winner to Burn NFT                                    ║
╚════════════════════════════════════════════════════════════════════════════════╝

Creator                 Frontend                Backend API          Winner
Dashboard               Polling Service                                  │
    │                       │                          │                 │
    │──Click "Join"────────►│                          │                 │
    │  Meeting              │                          │                 │
    │                       │                          │                 │
    │                       │──POST /api/meetings──────►│                 │
    │                       │  /access-creator         │                 │
    │                       │  {auctionId: 123}        │                 │
    │                       │                          │                 │
    │                       │◄──Response───────────────│                 │
    │                       │  {                       │                 │
    │                       │   success: false,        │                 │
    │                       │   meetingExists: false,  │                 │
    │                       │   winnerInfo: {          │                 │
    │                       │    name: "John",         │                 │
    │                       │    hasBurned: false      │                 │
    │                       │   }                      │                 │
    │                       │  }                       │                 │
    │                       │                          │                 │
    │◄──Show Waiting UI─────│                          │                 │
    │                       │                          │                 │
    │  ┌─────────────────────────────────────┐         │                 │
    │  │  ⏳ Waiting for Winner               │         │                 │
    │  │                                      │         │                 │
    │  │  Winner: John Doe                    │         │                 │
    │  │  Status: Has not burned NFT yet      │         │                 │
    │  │                                      │         │                 │
    │  │  Meeting will be created when        │         │                 │
    │  │  winner burns their NFT...           │         │                 │
    │  │                                      │         │                 │
    │  │  🔄 Checking every 10 seconds...     │         │                 │
    │  └─────────────────────────────────────┘         │                 │
    │                       │                          │                 │
    │                       │◄─────────────────────────────────────────┐ │
    │                       │  (Winner burns NFT in background)        │ │
    │                       │                          │                │ │
    │                       │──Poll (10s later)────────►│                │ │
    │                       │  /access-creator         │                │ │
    │                       │                          │                │ │
    │                       │◄──Still Waiting──────────│                │ │
    │                       │                          │                │ │
    │                       │──Poll (10s later)────────►│                │ │
    │                       │                          │◄───NFT Burned──┘ │
    │                       │                          │  (Meeting Created)│
    │                       │                          │                 │
    │                       │◄──Meeting Ready!─────────│                 │
    │                       │  {                       │                 │
    │                       │   success: true,         │                 │
    │                       │   meetingExists: true,   │                 │
    │                       │   meeting: {...}         │                 │
    │                       │  }                       │                 │
    │                       │                          │                 │
    │◄──Update UI: Join─────│                          │                 │
    │                       │                          │                 │
    │──Click Join──────────►│                          │                 │
    │                       │                          │                 │
    │                       │──Redirect to Meeting─────►│                 │
    │                       │                          │                 │
    ▼                       ▼                          ▼                 ▼
✅ Creator Joins       ✅ Polling Success         ✅ Meeting Ready    ✅ In Meeting


┌─────────────────────────────────────────────────────────────────────────────────┐
│                      PHASE 5: MEETING IN PROGRESS                               │
└─────────────────────────────────────────────────────────────────────────────────┘

                             Jitsi Meeting Room
                    ┌──────────────────────────────────┐
                    │                                  │
                    │  👤 Creator (Moderator)          │
                    │  - Can record                    │
                    │  - Can mute participants         │
                    │  - Can end meeting               │
                    │                                  │
                    │  👤 Winner (Participant)         │
                    │  - Can share screen              │
                    │  - Can chat                      │
                    │  - Can enable video/audio        │
                    │                                  │
                    │  ┌────────────────────────────┐ │
                    │  │ [🎥] [🎤] [💬] [📺] [🔴]  │ │
                    │  └────────────────────────────┘ │
                    │                                  │
                    │  Duration: 60 minutes            │
                    │  Time Left: 45:00                │
                    └──────────────────────────────────┘

                Backend                    Database
                    │                          │
                    │──Track Meeting Status────►│
                    │  UPDATE meetings         │
                    │  SET last_activity=NOW() │
                    │                          │
                    │──Log Participants────────►│
                    │  INSERT INTO             │
                    │  meeting_participants    │
                    │                          │
                    ▼                          ▼
            ✅ Meeting Active          ✅ Activity Logged


┌─────────────────────────────────────────────────────────────────────────────────┐
│                        FINAL STATE: MEETING ENDS                                │
└─────────────────────────────────────────────────────────────────────────────────┘

    Meeting                Backend                  Database              Blockchain
    Room                   API                                            (Immutable)
      │                      │                          │                     │
      │──User Hangs Up───────►│                          │                     │
      │                      │                          │                     │
      │                      │──Update Status───────────►│                     │
      │                      │  UPDATE meetings         │                     │
      │                      │  SET status='completed'  │                     │
      │                      │  SET ended_at=NOW()      │                     │
      │                      │                          │                     │
      │                      │──Record Duration─────────►│                     │
      │                      │  actual_duration         │                     │
      │                      │                          │                     │
      │                      │                          │                     │
      ▼                      ▼                          ▼                     ▼
  ✅ Room Closed      ✅ Status Updated         ✅ History Saved      ✅ Audit Trail

┌─────────────────────────────────────────────────────────────────────────┐
│                         COMPLETE DATA TRAIL                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│  Blockchain (Permanent):                                               │
│  ├─ Auction Created                                                    │
│  ├─ Bids Placed                                                        │
│  ├─ Auction Ended                                                      │
│  ├─ NFT Minted (Token #456)                                            │
│  ├─ Funds Transferred                                                  │
│  └─ NFT Burned (0xabc...)                                              │
│                                                                         │
│  Database (Queryable):                                                 │
│  ├─ Auction record (with nft_token_id)                                 │
│  ├─ Meeting record (with burn_tx_hash)                                 │
│  ├─ Access logs (winner + creator)                                     │
│  ├─ Meeting duration & participants                                    │
│  └─ Completion timestamp                                               │
│                                                                         │
│  User Experience:                                                      │
│  ├─ Winner: NFT → Burn → Meeting Access → Call                        │
│  ├─ Creator: Wait/Poll → Meeting Access → Call                         │
│  └─ Both: Professional video meeting experience                        │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🔑 Key Components & Their Roles

### Frontend Services
```
NFTBurnService
├── checkWinnerAccess()      → Verify eligibility
├── burnNFTForMeeting()      → Execute burn transaction
├── getMeetingAccess()       → Get meeting after burn
└── burnNFTAndGetMeeting()   → Complete flow

CreatorMeetingService
├── checkCreatorMeetingAccess() → Check meeting status
├── pollForMeetingCreation()    → Wait for winner
└── joinMeeting()               → Redirect to Jitsi
```

### Backend Endpoints
```
POST /api/meetings/access-winner
├── Verify user is winner
├── Check NFT ownership
├── Check if meeting exists
└── Return burn requirements

POST /api/meetings/burn-nft-access
├── Get transaction receipt
├── Verify burn event
├── Anti-replay check
├── Create Jitsi meeting
└── Return meeting URL

POST /api/meetings/access-creator
├── Verify user is creator
├── Check if meeting created
├── Return meeting or wait status
└── Include winner info
```

### Smart Contract Functions
```
endAuction(auctionId)
├── Verify auction ended
├── Mint NFT to winner
├── Transfer funds to host
└── Emit AuctionEnded event

burnNFTForMeeting(tokenId)
├── Verify NFT ownership
├── Check not already burned
├── Burn NFT token
└── Emit NFTBurnedForMeeting event
```

---

## ⏱️ Timing & Performance

```
┌─────────────────────────────────────────────────────┐
│              AVERAGE FLOW TIMING                    │
├─────────────────────────────────────────────────────┤
│                                                     │
│  Auction Ends (Auto)           → 2-5 minutes       │
│  NFT Mints to Winner           → 5-15 seconds      │
│  Dashboard Loads NFT           → 1-3 seconds       │
│  Winner Burns NFT              → 5-10 seconds      │
│  Backend Verifies Burn         → 2-3 seconds       │
│  Jitsi Meeting Created         → 1-2 seconds       │
│  Winner Joins Meeting          → 2-5 seconds       │
│  Creator Polls & Joins         → 0-60 seconds      │
│                                                     │
│  TOTAL END-TO-END:            ~20-120 seconds      │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 🛡️ Security Checkpoints

```
┌─────────────────────────────────────────────────────┐
│           SECURITY VALIDATION POINTS                │
├─────────────────────────────────────────────────────┤
│                                                     │
│  1. Winner Verification                            │
│     ├── Database: Check winner address            │
│     ├── Blockchain: Verify NFT ownership          │
│     └── API: JWT authentication                   │
│                                                     │
│  2. NFT Burn Verification                          │
│     ├── Transaction receipt check                 │
│     ├── Event log verification                    │
│     ├── Token ID match                            │
│     ├── Auction ID match                          │
│     └── Burner address match                      │
│                                                     │
│  3. Anti-Replay Protection                         │
│     ├── Database: Check tx hash used              │
│     ├── Unique constraint on burn_tx_hash         │
│     └── One-time meeting creation                 │
│                                                     │
│  4. Creator Verification                           │
│     ├── Database: Check creator address           │
│     ├── JWT authentication                        │
│     └── Meeting access authorization              │
│                                                     │
│  5. Meeting Security                               │
│     ├── JWT token with expiration                 │
│     ├── Room-specific access                      │
│     ├── Role-based permissions                    │
│     └── One-time join tokens                      │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 📈 State Machine

```
                START: Auction Active
                         │
                         ▼
               ┌─────────────────┐
               │  Bidding Phase  │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │  Auction Ends   │
               │  (Auto Cron)    │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │  NFT Minted     │
               │  to Winner      │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │  Winner Has NFT │
               │  (Dashboard)    │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │ Winner Initiates│
               │  NFT Burn       │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │  NFT Burned on  │
               │  Blockchain     │
               └────────┬────────┘
                        │
                        ▼
               ┌─────────────────┐
               │ Meeting Created │
               │  (Jitsi)        │
               └────────┬────────┘
                        │
                ┌───────┴───────┐
                │               │
                ▼               ▼
       ┌──────────────┐  ┌─────────────┐
       │ Winner Joins │  │ Creator     │
       │ (Immediate)  │  │ Joins       │
       └──────┬───────┘  │ (Polls)     │
              │          └──────┬──────┘
              │                 │
              └────────┬────────┘
                       ▼
              ┌─────────────────┐
              │ Meeting Active  │
              │ (Both Present)  │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Meeting Ends    │
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │ Status: Complete│
              │ History Saved   │
              └─────────────────┘
                       │
                       ▼
                   END STATE
```

---

**Created**: 2025-10-15  
**For**: Entangle - Decentralized Meeting Marketplace  
**Purpose**: Visual guide for post-auction meeting access flow  
**Status**: ✅ Complete & Production Ready

