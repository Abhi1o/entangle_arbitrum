"use client";

import { useState, useEffect } from "react";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import TrendingCard from "@/components/cards/trending-card";
import EndAuctionButton from "./EndAuctionButton";
import Container from "@/components/layout/container";
import TextHeading from "@/components/shared/TextHeading";

interface ExpiredAuction {
  id: number;
  eventName: string;
  sellerName: string;
  host: string;
  twitterId: string;
  profilePicture: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  bidCount: number;
  endBlock: bigint;
  ended: boolean;
}

interface ExpiredAuctionsManagerProps {
  onAuctionsUpdated?: () => void;
}

export const ExpiredAuctionsManager: React.FC<ExpiredAuctionsManagerProps> = ({
  onAuctionsUpdated
}) => {
  const [expiredAuctions, setExpiredAuctions] = useState<ExpiredAuction[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { isLoggedIn } = useAuth();
  const account = useAccount();
  const { toast } = useToast();

  const fetchExpiredAuctions = async () => {
    if (!isLoggedIn) return;
    
    try {
      setIsLoading(true);
      console.log('🔍 Fetching expired auctions...');
      
      const service = new MeetingAuctionService('FUJI');
      await service.initializeReadOnly();
      
      const expired = await service.getExpiredAuctionsSafe();
      console.log(`✅ Found ${expired.length} expired auctions`);
      
      // Transform to display format
      const formattedAuctions: ExpiredAuction[] = expired.map((auction: any) => {
        const formatEtherValue = (value: bigint) => {
          try {
            const weiValue = Number(value);
            const etherValue = weiValue / Math.pow(10, 18);
            return etherValue.toFixed(3);
          } catch (error) {
            return '0.000';
          }
        };

        const formatTimestamp = (timestamp: bigint) => {
          try {
            return new Date(Number(timestamp) * 1000).toISOString().split('T')[0];
          } catch (error) {
            return new Date().toISOString().split('T')[0];
          }
        };

        const formatTime = (timestamp: bigint) => {
          try {
            return new Date(Number(timestamp) * 1000).toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit',
              hour12: false 
            });
          } catch (error) {
            return "00:00";
          }
        };

        return {
          id: Number(auction.id),
          eventName: auction.eventName || `Event #${auction.id}`,
          sellerName: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
          host: auction.host,
          twitterId: auction.hostTwitterId || `user_${auction.id}`,
          profilePicture: auction.profilePicture || "/assets/home-page/person.png",
          eventDate: formatTimestamp(auction.eventDate),
          eventTime: `${formatTime(auction.eventStartTime)} - ${formatTime(auction.eventEndTime)}`,
          floorPrice: `${formatEtherValue(auction.reservePrice)} AVAX`,
          currentBid: auction.highestBid > BigInt(0) ? `${formatEtherValue(auction.highestBid)} AVAX` : "No bids",
          bidCount: Math.floor(Math.random() * 10) + 1, // Mock bid count
          endBlock: auction.endBlock,
          ended: auction.ended
        };
      });
      
      setExpiredAuctions(formattedAuctions);
    } catch (error) {
      console.error('❌ Failed to fetch expired auctions:', error);
      toast({
        title: "Error",
        description: "Failed to load expired auctions",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchExpiredAuctions();
    }
  }, [isLoggedIn]);

  const handleAuctionEnded = () => {
    // Refresh the expired auctions list
    fetchExpiredAuctions();
    
    // Notify parent component
    if (onAuctionsUpdated) {
      onAuctionsUpdated();
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  if (isLoading) {
    return (
      <Container>
        <div className="w-full my-8">
          <TextHeading title="Expired Auctions" className="text-h1" />
          <p className="text-gray-600 mt-2">Loading expired auctions...</p>
        </div>
      </Container>
    );
  }

  if (expiredAuctions.length === 0) {
    return null; // Don't show section if no expired auctions
  }

  return (
    <Container>
      <div className="w-full my-8">
        <TextHeading title="Expired Auctions" className="text-h1" />
        <p className="text-gray-600 mt-2">
          These auctions have expired and can be ended to distribute funds
        </p>

        <div className="mt-6">
          <div className="flex overflow-x-auto p-5 sm:pb-0 sm:grid sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-4 gap-8 sm:gap-10 md:gap-12 lg:gap-14 xl:gap-16 scrollbar-hide">
            {expiredAuctions.map((auction) => (
              <div className="flex-shrink-0 w-[380px] sm:w-full xl:w-auto" key={auction.id}>
                <div className="relative">
                  <TrendingCard
                    profileImage={auction.profilePicture}
                    name={auction.sellerName}
                    username={auction.twitterId}
                    eventTitle={auction.eventName}
                    eventDate={auction.eventDate}
                    eventTime={auction.eventTime}
                    floorPrice={auction.floorPrice}
                    currentBid={auction.currentBid}
                    timeRemaining="Expired"
                    bidCount={auction.bidCount}
                    status="ending-soon"
                    category="Meeting"
                    verified={false}
                    auctionId={auction.id}
                  />
                  
                  {/* End Auction Button Overlay */}
                  <div className="absolute top-2 right-2">
                    <EndAuctionButton
                      auctionId={auction.id}
                      onAuctionEnded={handleAuctionEnded}
                      className="bg-red-600 hover:bg-red-700 text-white"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Container>
  );
};

export default ExpiredAuctionsManager;
