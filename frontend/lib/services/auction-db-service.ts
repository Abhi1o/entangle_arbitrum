/**
 * Auction Database Service
 * Professional service layer for fetching auction data from backend database
 */

import { env } from '../env-config';

const API_BASE_URL = env.getBackendUrl(); // Already normalized without trailing slash

// Debug logging
if (typeof window !== 'undefined') {
  console.log('🔍 Auction DB Service - API_BASE_URL:', API_BASE_URL);
  console.log('🔍 Auction DB Service - Raw env var:', process.env.NEXT_PUBLIC_BACKEND_URL);
}

export interface DBAuction {
  id: number;
  title: string;
  sellerName: string | null;
  twitterId: string | null;
  profilePicture: string | null;
  eventDate: string | null;
  eventStartTime: string | null;
  eventEndTime: string | null;
  price: string; // Already formatted price (e.g., "0.010")
  priceLabel: string; // "Floor Price" or "Highest Bid"
  priceRaw: string; // Raw wei value
  timeLeft: string; // Already formatted (e.g., "2h 45m")
  timeLeftSeconds: number;
  blocksRemaining: number;
  badge: string; // "LIVE" or "HOT" or "ENDED"
  hasHighestBid: boolean;
  highestBidder: string | null;
  ended: boolean;
  createdAt: string;
  // Additional fields
  description?: string;
  duration?: number;
  meetingDuration?: number;
  creatorWallet?: string;
  transactionHash?: string;
  hasWinner?: boolean;
  winner?: string | null;
  endedAt?: string | null;
}

export interface AuctionResponse {
  success: boolean;
  auctions: DBAuction[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}

export interface AuctionError {
  success: false;
  error: string;
  details?: string;
}

/**
 * Fetch active auctions from database
 */
export async function fetchActiveAuctions(
  limit: number = 20,
  offset: number = 0
): Promise<AuctionResponse | AuctionError> {
  try {
    const url = `${API_BASE_URL}/api/auctions/active/db?limit=${limit}&offset=${offset}`;
    console.log('🔄 Fetching active auctions from DB:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store', // Disable caching for real-time data
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Active auctions fetched:', data.auctions?.length || 0);

    return data;
  } catch (error) {
    console.error('❌ Error fetching active auctions:', error);
    return {
      success: false,
      error: 'Failed to fetch active auctions',
      details: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Fetch ended auctions from database
 */
export async function fetchEndedAuctions(
  limit: number = 20,
  offset: number = 0
): Promise<AuctionResponse | AuctionError> {
  try {
    const url = `${API_BASE_URL}/api/auctions/ended/db?limit=${limit}&offset=${offset}`;
    console.log('🔄 Fetching ended auctions from DB:', url);

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store', // Disable caching for real-time data
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('✅ Ended auctions fetched:', data.auctions?.length || 0);

    return data;
  } catch (error) {
    console.error('❌ Error fetching ended auctions:', error);
    return {
      success: false,
      error: 'Failed to fetch ended auctions',
      details: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Transform database auction to frontend format
 */
export function transformDBAuctionToFrontend(auction: DBAuction): any {
  // Calculate time remaining in milliseconds
  // If auction has ended or timeLeftSeconds is 0 or negative, set to 0
  const timeRemainingMs = auction.ended || auction.timeLeftSeconds <= 0 ? 0 : auction.timeLeftSeconds * 1000;

  // Determine status badge based on API badge
  const getStatusBadge = (): 'active' | 'ending-soon' | 'hot' | 'new' => {
    if (auction.ended) return 'active'; // Ended auctions show as inactive
    if (auction.badge === 'HOT') return 'hot';
    if (auction.badge === 'LIVE') return 'active';
    if (timeRemainingMs <= 30 * 60 * 1000) return 'ending-soon'; // Less than 30 minutes
    return 'active';
  };

  // Format event date
  const formatEventDate = () => {
    if (!auction.eventDate) return new Date().toLocaleDateString('en-US', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
    
    return new Date(auction.eventDate).toLocaleDateString('en-US', { 
      day: 'numeric', 
      month: 'long', 
      year: 'numeric' 
    });
  };

  // Format event time
  const formatEventTime = () => {
    if (!auction.eventStartTime || !auction.eventEndTime) {
      return '00:00 - 01:00';
    }
    
    const startTime = new Date(auction.eventStartTime).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    
    const endTime = new Date(auction.eventEndTime).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
    
    return `${startTime} - ${endTime}`;
  };

  // Format ended ago time
  const formatEndedAgo = () => {
    if (!auction.endedAt) return 'Recently';
    
    const endedTime = new Date(auction.endedAt).getTime();
    const now = Date.now();
    const diffMs = now - endedTime;
    
    const minutes = Math.floor(diffMs / (1000 * 60));
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    return `${minutes}m ago`;
  };

  return {
    id: auction.id,
    host: auction.creatorWallet || '0x0000000000000000000000000000000000000000',
    twitterId: auction.twitterId || `user_${auction.id}`,
    startTime: auction.createdAt ? new Date(auction.createdAt).getTime() : Date.now(),
    endTime: Date.now() + timeRemainingMs,
    duration: auction.duration || 60,
    reservePrice: auction.price, // Already formatted by API
    highestBid: auction.hasHighestBid ? auction.price : auction.price,
    highestBidder: auction.highestBidder || '0x0000000000000000000000000000000000000000',
    meetingDuration: auction.meetingDuration || 60,
    metadataIPFS: '',
    isActive: !auction.ended,
    isEnded: auction.ended,
    eventName: auction.title || `Event #${auction.id}`,
    sellerName: auction.sellerName || `Host ${auction.id}`,
    dateOfEvent: formatEventDate(),
    startTimeFormatted: auction.eventStartTime ? new Date(auction.eventStartTime).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    }) : '00:00',
    endTimeFormatted: auction.eventEndTime ? new Date(auction.eventEndTime).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    }) : '01:00',
    profilePicture: auction.profilePicture || '/assets/home-page/person.png',
    // If auction has ended, set endTimeMs to past time to ensure "Ended" is displayed
    endTimeMs: auction.ended || timeRemainingMs === 0 ? Date.now() - 1000 : Date.now() + timeRemainingMs,
    startTimeMs: auction.createdAt ? new Date(auction.createdAt).getTime() : Date.now(),
    // Additional fields for card display
    timeRemaining: auction.ended ? 'Ended' : auction.timeLeft, // Force "Ended" for ended auctions
    bidCount: 0, // Not provided by API
    status: getStatusBadge(),
    category: 'Meeting',
    verified: false,
    followers: 0,
    posts: 0,
    bidderCount: 0,
    endedAgo: auction.ended ? formatEndedAgo() : undefined,
    hasWinner: auction.hasWinner || false,
    winner: auction.winner || null,
  };
}
