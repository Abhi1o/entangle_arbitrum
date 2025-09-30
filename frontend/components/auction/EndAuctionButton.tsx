"use client";

import { useState } from "react";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface EndAuctionButtonProps {
  auctionId: number;
  onAuctionEnded?: () => void;
  className?: string;
}

export const EndAuctionButton: React.FC<EndAuctionButtonProps> = ({
  auctionId,
  onAuctionEnded,
  className = ""
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const { isLoggedIn } = useAuth();
  const account = useAccount();
  const { toast } = useToast();

  const handleEndAuction = async () => {
    if (!isLoggedIn) {
      toast({
        title: "Authentication Required",
        description: "Please connect your wallet to end auctions.",
        variant: "destructive"
      });
      return;
    }

    if (!account.isConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to end auctions.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsLoading(true);
      
      console.log(`🔄 Ending auction ${auctionId}...`);
      
      // Initialize service with wallet connection
      const service = MeetingAuctionService.getInstance();
      await service.initialize(account.embedded?.wallets?.[0]?.address || '');
      
      // End the auction
      const receipt = await service.endAuction(BigInt(auctionId));
      
      console.log(`✅ Auction ${auctionId} ended successfully:`, receipt);
      
      toast({
        title: "Auction Ended Successfully",
        description: `Auction #${auctionId} has been ended and funds distributed.`,
        variant: "default"
      });
      
      // Callback to refresh the auction list
      if (onAuctionEnded) {
        onAuctionEnded();
      }
      
    } catch (error) {
      console.error(`❌ Failed to end auction ${auctionId}:`, error);
      
      toast({
        title: "Failed to End Auction",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoggedIn || !account.isConnected) {
    return null; // Don't show button if not authenticated
  }

  return (
    <Button
      onClick={handleEndAuction}
      disabled={isLoading}
      variant="destructive"
      size="sm"
      className={`${className}`}
    >
      {isLoading ? "Ending..." : "End Auction"}
    </Button>
  );
};

export default EndAuctionButton;
