/**
 * Complete Contract ABI with all signable functions
 * This is a centralized ABI that can be imported by any service
 */
export const MEETING_AUCTION_ABI = [
  // Core Auction Functions
  {
    inputs: [
      { name: "host", type: "address" },
      { name: "twitterId", type: "string" },
      { name: "duration", type: "uint256" },
      { name: "reservePrice", type: "uint256" },
      { name: "metadataIPFS", type: "string" },
      { name: "meetingDuration", type: "uint256" },
      { name: "sellerName", type: "string" },
      { name: "eventName", type: "string" },
      { name: "eventDate", type: "uint256" },
      { name: "eventStartTime", type: "uint256" },
      { name: "eventEndTime", type: "uint256" },
      { name: "profilePicture", type: "string" }
    ],
    name: "createAuction",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "placeBid",
    outputs: [],
    stateMutability: "payable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "endAuction",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "withdrawBid",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // NFT Functions
  {
    inputs: [{ name: "_tokenId", type: "uint256" }],
    name: "burnNFTForMeeting",
    outputs: [{ name: "auctionId", type: "uint256" }],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [
      { name: "_auctionId", type: "uint256" },
      { name: "_meetingAccessHash", type: "string" }
    ],
    name: "scheduleMeeting",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // Admin Functions
  {
    inputs: [],
    name: "pause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  {
    inputs: [],
    name: "unpause",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  },
  // View Functions
  {
    inputs: [{ name: "_auctionId", type: "uint256" }],
    name: "getAuction",
    outputs: [
      {
        components: [
          { name: "id", type: "uint256" },
          { name: "host", type: "address" },
          { name: "startBlock", type: "uint256" },
          { name: "endBlock", type: "uint256" },
          { name: "reservePrice", type: "uint256" },
          { name: "highestBid", type: "uint256" },
          { name: "highestBidder", type: "address" },
          { name: "meetingMetadataIPFS", type: "string" },
          { name: "hostTwitterId", type: "string" },
          { name: "ended", type: "bool" },
          { name: "meetingScheduled", type: "bool" },
          { name: "duration", type: "uint256" },
          { name: "nftTokenId", type: "uint256" },
          { name: "sellerName", type: "string" },
          { name: "eventName", type: "string" },
          { name: "eventDate", type: "uint256" },
          { name: "eventStartTime", type: "uint256" },
          { name: "eventEndTime", type: "uint256" },
          { name: "profilePicture", type: "string" }
        ],
        name: "",
        type: "tuple"
      }
    ],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [{ name: "_limit", type: "uint256" }],
    name: "getActiveAuctions",
    outputs: [{ name: "", type: "uint256[]" }],
    stateMutability: "view",
    type: "function"
  },
  {
    inputs: [],
    name: "auctionCounter",
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function"
  }
] as const;

/**
 * Function selectors for quick access
 */
export const FUNCTION_SELECTORS = {
  CREATE_AUCTION: '0x22836664',
  PLACE_BID: '0x454a2ab3',
  END_AUCTION: '0x4e1273f4',
  WITHDRAW_BID: '0x2e1a7d4d',
  BURN_NFT_FOR_MEETING: '0x8da5cb5b',
  SCHEDULE_MEETING: '0x3c4b26f2',
  PAUSE: '0x8456cb59',
  UNPAUSE: '0x3f4ba83a',
  GET_AUCTION: '0x8da5cb5b',
  GET_ACTIVE_AUCTIONS: '0x8da5cb5b'
} as const;

/**
 * Event signatures for filtering
 */
export const EVENT_SIGNATURES = {
  AUCTION_CREATED: 'AuctionCreated(uint256,address,string,uint256,uint256)',
  BID_PLACED: 'BidPlaced(uint256,address,uint256)',
  AUCTION_ENDED: 'AuctionEnded(uint256,address,uint256)',
  BID_WITHDRAWN: 'BidWithdrawn(uint256,address,uint256)',
  MEETING_SCHEDULED: 'MeetingScheduled(uint256,string)'
} as const;
