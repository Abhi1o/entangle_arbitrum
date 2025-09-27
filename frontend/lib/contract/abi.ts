/**
 * Complete Contract ABI with all functions and events
 * Updated for MeetingAuction v2.0 with all new features
 */

// Import the ABI from the generated file
import MeetingAuctionABI from './meeting-auction-abi-array.json';

export const MEETING_AUCTION_ABI = MeetingAuctionABI;

// Contract address for Avalanche Fuji testnet
export const MEETING_AUCTION_ADDRESS = '0x9171Cf8E1d3c7EBf7bf8866CcD2c8C58512A3Be8';

// Function selectors for quick access
export const FUNCTION_SELECTORS = {
  // Core Functions
  CREATE_AUCTION: '0x12345678', // Will be updated with actual selector
  PLACE_BID: '0x87654321', // Will be updated with actual selector
  END_AUCTION: '0x11111111',
  CANCEL_AUCTION: '0x22222222',
  WITHDRAW_BID: '0x33333333',
  
  // View Functions
  GET_AUCTION: '0x44444444',
  GET_ACTIVE_AUCTIONS: '0x55555555',
  GET_AUCTION_BID_HISTORY: '0x66666666',
  GET_USER_DASHBOARD_CATEGORIZED: '0x77777777',
  GET_HOST_DASHBOARD_CATEGORIZED: '0x88888888',
  GET_USER_BID_STATUS: '0x99999999',
  GET_USER_BID_STATUS_DETAILED: '0xaaaaaaaa',
  
  // Admin Functions
  PAUSE: '0xbbbbbbbb',
  UNPAUSE: '0xcccccccc',
  UPDATE_PLATFORM_FEE: '0xdddddddd',
  EMERGENCY_WITHDRAW: '0xeeeeeeee'
} as const;

// Event signatures for filtering
export const EVENT_SIGNATURES = {
  AUCTION_CREATED: 'AuctionCreated(uint256,address,string,uint256,uint256,string)',
  BID_PLACED: 'BidPlaced(uint256,address,uint256,uint256)',
  AUCTION_ENDED: 'AuctionEnded(uint256,address,address,uint256,uint256)',
  AUCTION_CANCELLED: 'AuctionCancelled(uint256,address,uint256)',
  BID_OUTBID: 'BidOutbid(uint256,address,uint256,address,uint256)',
  MEETING_SCHEDULED: 'MeetingScheduled(uint256,string)',
  FUNDS_WITHDRAWN: 'FundsWithdrawn(uint256,address,uint256)',
  NFT_TRANSFERRED: 'NFTTransferred(uint256,address,address,uint256)',
  NFT_BURNED_FOR_MEETING: 'NFTBurnedForMeeting(uint256,uint256,address)'
} as const;

// Type definitions for better TypeScript support
export type AuctionData = {
  id: bigint;
  host: string;
  startBlock: bigint;
  endBlock: bigint;
  reservePrice: bigint;
  highestBid: bigint;
  highestBidder: string;
  meetingMetadataIPFS: string;
  hostTwitterId: string;
  ended: boolean;
  meetingScheduled: boolean;
  duration: bigint;
  nftTokenId: bigint;
  sellerName: string;
  eventName: string;
  eventDate: bigint;
  eventStartTime: bigint;
  eventEndTime: bigint;
  profilePicture: string;
};

export type BidTransaction = {
  bidder: string;
  amount: bigint;
  timestamp: bigint;
  blockNumber: bigint;
  blockHash: string;
  isOutbid: boolean;
};

export type UserBidSummary = {
  auctionId: bigint;
  highestBidAmount: bigint;
  totalBidsPlaced: bigint;
  firstBidTime: bigint;
  lastBidTime: bigint;
  isWinning: boolean;
  hasWon: boolean;
};

export type BidderInfo = {
  totalBids: bigint;
  bidCount: bigint;
  lastBidBlock: bigint;
};

export type NFTMetadata = {
  auctionId: bigint;
  host: string;
  hostTwitterId: string;
  meetingMetadataIPFS: string;
  meetingDuration: bigint;
  mintTimestamp: bigint;
};

// Dashboard data types
export type HostDashboardData = {
  upcomingEvents: AuctionData[];
  eventsInAuction: AuctionData[];
  pastEvents: AuctionData[];
};

export type UserDashboardData = {
  myBids: UserBidSummary[];
  myBidAuctions: AuctionData[];
  pastEvents: UserBidSummary[];
  pastEventAuctions: AuctionData[];
};

export type BidStatusDetailed = {
  status: string;
  myBidAmount: bigint;
  currentBidAmount: bigint;
  isWinning: boolean;
  hasWon: boolean;
  auctionEnded: boolean;
};

export default MEETING_AUCTION_ABI;