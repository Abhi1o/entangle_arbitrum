"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useParams } from "next/navigation";
import Image from "next/image";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount, useClient } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { ethers } from "ethers";

import { Check, Cross, CrossIcon, Share2, Trash, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/ui/form-input";
import { FormButton } from "@/components/ui/form-button";

import Container from "@/components/layout/container";
import TrendingCard from "@/components/cards/trending-card";
import DivTable from "@/components/shared/div-table";
import TextHeading from "@/components/shared/TextHeading";

// Transaction history interface
interface BidTransaction {
  bidder: string;
  amount: bigint;
  timestamp: bigint;
  blockNumber: bigint;
  isOutbid: boolean;
}

interface TransactionTableData {
  columns: string[];
  rows: string[][];
}

// Auction data interface
interface AuctionData {
  id: number;
  host: string;
  twitterId: string;
  startTime: number;
  endTime: number;
  duration: number;
  reservePrice: string;
  highestBid: string;
  highestBidder: string;
  meetingDuration: number;
  metadataIPFS: string;
  isActive: boolean;
  isEnded: boolean;
  nftTokenId?: number;
  // Parsed metadata fields
  eventName?: string;
  sellerName?: string;
  dateOfEvent?: string;
  startTimeFormatted?: string;
  endTimeFormatted?: string;
  // Time calculation fields
  endTimeMs?: number; // Unix timestamp in milliseconds
  startTimeMs?: number; // Unix timestamp in milliseconds
}

// Simple modal component for minting process
interface MintingModalProps {
  isOpen: boolean;
  onClose: () => void;
}


type MintStatus = "loading" | "success" | "error";
type CancelStatus = "confirm" | "loading" | "success" | "error";

const MintingModal = ({ isOpen, onClose }: MintingModalProps) => {
  const [status, setStatus] = useState<MintStatus>("loading");

  // Reset status when modal opens
  useEffect(() => {
    if (isOpen) {
      setStatus("loading");

      // Simulate API call
      const timer = setTimeout(() => {
        // 80% success rate
        const isSuccess = Math.random() < 0.8;
        setStatus(isSuccess ? "success" : "error");
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle retry
  const handleRetry = () => {
    setStatus("loading");

    // Simulate API call again
    const timer = setTimeout(() => {
      const isSuccess = Math.random() < 0.8;
      setStatus(isSuccess ? "success" : "error");
    }, 3000);

    return () => clearTimeout(timer);
  };

  if (!isOpen) return null;

  // Simple modal implementation using fixed positioning
  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />

      {/* Modal Content */}
      <div className="relative z-10 bg-[var(--srf-l2,hsla(0,0%,11%,0.9))] border-light max-w-md mx-auto rounded-[24px] p-8 space-y-6">
        {/* Icon and Title */}
        <div className="flex flex-col items-center text-center space-y-4">
          {status === "loading" ? (
            <Image
              src="/assets/hour_glass.png"
              alt="Loading"
              width={100}
              height={100}
            />
          ) : status === "success" ? (
            <div className="h-24 w-24 bg-action-primary rounded-full" />
          ) : (
            <div className="h-24 w-24 bg-action-primary rounded-full" />
          )}

          <h2 className="text-2xl font-semibold text-white">
            {status === "loading"
              ? "Minting this NFT"
              : status === "success"
              ? "Meeting Minted!"
              : "Oops!"}
          </h2>

          <p className="text-medium-emphasis text-center">
            {status === "loading"
              ? "Please wait while we mint your NFT."
              : status === "success"
              ? "You can check out the event details and joining link in your dashboard"
              : "Something went wrong, try this again."}
          </p>
        </div>
      </div>
    </div>
  );
};

// Custom bidding component with built-in status handling
type BidStatus = "idle" | "loading" | "success" | "error";

interface BiddingComponentProps {
  auctionId: number;
  currentBid: string;
  reservePrice: string;
  onBidSuccess: () => void;
  onClose: () => void;
  onRefresh: () => void;
}

const BiddingComponent = ({ auctionId, currentBid, reservePrice, onBidSuccess, onClose, onRefresh }: BiddingComponentProps) => {
  const [bidAmount, setBidAmount] = useState("");
  const [status, setStatus] = useState<BidStatus>("idle");
  const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
  const account = useAccount();
  const paraClient = useClient();

  // Initialize contract service with Para wallet
  useEffect(() => {
    const initContract = async () => {
      if (!account.isConnected || !account.embedded?.wallets?.length || !paraClient) {
        return;
      }

      try {
        const service = new MeetingAuctionService('FUJI');
        
        // Use the new Para SDK v2 alpha initialization
        const initialized = await service.initialize({
          accountData: account,
          paraClient: paraClient
        });
        setContractService(service);
      } catch (error) {
        console.error('Failed to initialize contract service:', error);
        toast.error('Failed to connect to blockchain with Para wallet');
      }
    };

    initContract();
  }, [account.isConnected, account.embedded?.wallets, paraClient]);

  // Handle submitting a bid
  const handleSubmitBid = async () => {
    if (!contractService || !account.embedded.wallets?.[0]?.address) {
      toast.error('Please connect your wallet first');
      return;
    }

    // Validate bid amount
    const bidValue = parseFloat(bidAmount);
    const currentBidValue = parseFloat(currentBid);
    
    if (!bidAmount || isNaN(bidValue) || bidValue <= 0) {
      toast.error('Please enter a valid bid amount');
      return;
    }
    
    if (bidValue <= currentBidValue) {
      toast.error(`Bid must be higher than current bid (${currentBid} AVAX)`);
      return;
    }

    setStatus("loading");

    try {
      const tx = await contractService.placeBid(BigInt(auctionId), bidAmount);
      
      setStatus("success");
      onBidSuccess();
      
      // Close modal after success
      setTimeout(() => {
        onClose();
      }, 2000);
      
    } catch (error: any) {
      console.error('🔥 REAL BIDDING ERROR:', {
        error: error,
        message: error.message,
        stack: error.stack,
        details: error.details,
        code: error.code,
        reason: error.reason,
        data: error.data,
        name: error.name,
        cause: error.cause
      });
      setStatus("error");
      
      if (error.message.includes('Para Wallet Transaction Methods Not Available') || error.message.includes('All attempted transaction methods have failed')) {
        toast.error('🚧 Para Wallet Transaction API Not Available\n\nPara SDK 2.0.0-alpha.50 doesn\'t support transaction signing yet.\n\n✅ Authentication works perfectly!\n⏳ Transactions coming in future SDK update.\n\n📧 Contact Para support for timeline.');
      } else if (error.message.includes('Para Wallet Transaction API Not Available') || error.message.includes('does not expose transaction signing APIs')) {
        toast.error('🚧 Para Wallet Transaction API Not Available\n\nPara SDK 2.0.0-alpha.50 doesn\'t support transaction signing yet.\n\n✅ Authentication works perfectly!\n⏳ Transactions coming in future SDK update.');
      } else if (error.message.includes('Para Wallet Not Connected to Ethereum Provider')) {
        toast.error('🚧 Para Wallet Not Connected to Ethereum Provider\n\nPara wallet is authenticated but not connected to the ethereum provider.\n\n✅ Authentication: Working\n❌ Transaction Signing: Not Available\n\nPlease wait for Para SDK updates.');
      } else if (error.message.includes('Para wallet not properly connected')) {
        toast.error('Para wallet transaction failed. Please try again or check your wallet connection.');
      } else if (error.message.includes('Auction ended')) {
        toast.error('Auction has already ended. Please refresh the page.');
        // Refresh auction data
        onRefresh();
      } else if (error.message.includes('insufficient funds')) {
        toast.error('Insufficient funds for bid');
      } else if (error.message.includes('user rejected')) {
        toast.error('Transaction was cancelled');
      } else {
        toast.error(error.message || 'Failed to place bid');
      }
    }
  };

  // Handle retry on error
  const handleRetry = () => {
    setStatus("idle");
    setBidAmount("");
  };

  // If we're in a loading/success/error state, show the status modal
  if (status !== "idle") {
    return (
      <div className="bg-[#151515] rounded-lg p-8 w-full max-w-md">
        <div className="flex flex-col items-center text-center space-y-6 font-sans">
          {/* Status Icon */}
          {status === "loading" ? (
            <Image
              src="/assets/hour_glass.png"
              alt="Loading"
              width={100}
              height={100}
              className="animate-pulse"
            />
          ) : status === "success" ? (
            <div className="h-24 w-24 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="h-12 w-12 text-white" />
            </div>
          ) : (
            <div className="h-24 w-24 bg-red-500 rounded-full flex items-center justify-center">
              <X className="h-12 w-12 text-white" />
            </div>
          )}

          {/* Title */}
          <h2 className="text-2xl font-semibold text-white">
            {status === "loading"
              ? "Placing Bid"
              : status === "success"
              ? "Bid Placed Successfully!"
              : "Bid Failed"}
          </h2>

          {/* Description */}
          <p className="text-medium-emphasis text-center">
            {status === "loading"
              ? "Broadcasting transaction to Avalanche..."
              : status === "success"
              ? "Your bid has been placed on the blockchain"
              : "Something went wrong. Please try again."}
          </p>

          {/* Action buttons for error state */}
          {status === "error" && (
            <div className="flex space-x-4">
              <FormButton variant="outline" onClick={onClose}>
                Close
              </FormButton>
              <FormButton onClick={handleRetry}>
                Try Again
              </FormButton>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Otherwise show the bidding form
  return (
    <div className="bg-[#151515] rounded-lg p-6 w-full font-sans">
      <h2 className="text-white text-xl font-medium mb-4">Place a bid</h2>

      <div className="flex gap-6">
        <div className="mb-6">
          <p className="text-gray-400 text-sm mb-1">CURRENT BID</p>
          <p className="text-white text-3xl font-bold">{currentBid} AVAX</p>
          <p className="text-gray-500 text-sm mt-1">Reserve: {reservePrice} AVAX</p>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col">
            <p className="text-gray-400 text-sm mb-2">AMOUNT *</p>
            <FormInput
              type="number"
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              placeholder="Enter bid amount in AVAX"
              className="bg-transparent"
              step="0.01"
              min={parseFloat(currentBid) + 0.01}
            />
          </div>

          <FormButton
            className="float-right"
            onClick={handleSubmitBid}
            disabled={
              !bidAmount ||
              parseFloat(bidAmount) <= parseFloat(currentBid) ||
              parseFloat(bidAmount) < parseFloat(reservePrice)
            }
          >
            Submit Bid
          </FormButton>
        </div>
      </div>
    </div>
  );
};

// Cancel Event Modal Component
interface CancelEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  auctionId: number;
  contractService: MeetingAuctionService | null;
  onCancelSuccess: () => void;
}

const CancelEventModal = ({ isOpen, onClose, auctionId, contractService, onCancelSuccess }: CancelEventModalProps) => {
  const [status, setStatus] = useState<CancelStatus>("confirm");
  const account = useAccount();

  // Handle cancel confirmation
  const handleConfirmCancel = async () => {
    if (!contractService || !account.embedded.wallets?.[0]?.address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setStatus("loading");

    try {
      const tx = await contractService.cancelAuction(BigInt(auctionId));
      
      setStatus("success");
      onCancelSuccess();
      
      // Close modal after success
      setTimeout(() => {
        onClose();
      }, 2000);
      
    } catch (error: any) {
      console.error('🔥 REAL CANCELLATION ERROR:', {
        error: error,
        message: error.message,
        stack: error.stack,
        details: error.details,
        code: error.code,
        reason: error.reason,
        data: error.data,
        name: error.name,
        cause: error.cause
      });
      setStatus("error");
      
      if (error.message.includes('Para Wallet Transaction Methods Not Available') || error.message.includes('All attempted transaction methods have failed')) {
        toast.error('🚧 Para Wallet Transaction API Not Available\n\nPara SDK 2.0.0-alpha.50 doesn\'t support transaction signing yet.\n\n✅ Authentication works perfectly!\n⏳ Transactions coming in future SDK update.\n\n📧 Contact Para support for timeline.');
      } else if (error.message.includes('Para Wallet Transaction API Not Available') || error.message.includes('does not expose transaction signing APIs')) {
        toast.error('🚧 Para Wallet Transaction API Not Available\n\nPara SDK 2.0.0-alpha.50 doesn\'t support transaction signing yet.\n\n✅ Authentication works perfectly!\n⏳ Transactions coming in future SDK update.');
      } else if (error.message.includes('Para Wallet Not Connected to Ethereum Provider')) {
        toast.error('🚧 Para Wallet Not Connected to Ethereum Provider\n\nPara wallet is authenticated but not connected to the ethereum provider.\n\n✅ Authentication: Working\n❌ Transaction Signing: Not Available\n\nPlease wait for Para SDK updates.');
      } else if (error.message.includes('Para wallet not properly connected')) {
        toast.error('Para wallet transaction failed. Please try again or check your wallet connection.');
      } else if (error.message.includes('Only host can cancel')) {
        toast.error('Only the auction host can cancel this event');
      } else if (error.message.includes('Auction already ended')) {
        toast.error('Auction has already ended');
      } else if (error.message.includes('user rejected')) {
        toast.error('Transaction was cancelled');
      } else {
        toast.error(error.message || 'Failed to cancel auction');
      }
    }
  };

  // Handle retry
  const handleRetry = () => {
    setStatus("confirm");
  };

  // Reset status when modal closes
  const handleClose = () => {
    // Wait a bit before resetting status to avoid visual glitches
    setTimeout(() => {
      setStatus("confirm");
    }, 300);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50">
      
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={status === "confirm" ? handleClose : undefined} />

      {/* Modal Content */}
      <div className="relative z-10 bg-[var(--srf-l2,hsla(0,0%,11%,0.9))] border-light max-w-md mx-auto rounded-[24px] p-8 space-y-6">
        {/* cross close */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="text-gray-400 hover:text-white absolute top-4 right-4 hover:bg-transparent"
        >
          <X className="h-5 w-5" />
        </Button>
        <div className="flex flex-col items-center text-center space-y-6 font-sans">
          {/* Icon/Status */}
          {status === "loading" ? (
            <Image
              src="/assets/hour_glass.png"
              alt="Loading"
              width={100}
              height={100}
              className="animate-pulse"
            />
          ) : status === "success" ? (
            <div className="h-24 w-24 bg-green-500 rounded-full flex items-center justify-center">
              <Check className="h-12 w-12 text-white" />
            </div>
          ) : status === "error" ? (
            <div className="h-24 w-24 bg-red-500 rounded-full flex items-center justify-center">
              <X className="h-12 w-12 text-white" />
            </div>
          ) : status === "confirm" ? (
            <div className="h-24 w-24 bg-yellow-500 rounded-full flex items-center justify-center">
              <Trash className="h-12 w-12 text-white" />
            </div>
          ) : null}

          {/* Title */}
          <h2 className="text-2xl font-semibold text-white">
            {status === "confirm"
              ? "Cancel this event?"
              : status === "loading"
              ? "Cancelling event"
              : status === "success"
              ? "Event Cancelled!"
              : "Oops!"}
          </h2>

          {/* Description */}
          <p className="text-medium-emphasis text-center">
            {status === "confirm"
              ? "This will make this event unavailable"
              : status === "loading"
              ? "Please wait while we process your request."
              : status === "success"
              ? "Your event has been cancelled and is no longer available."
              : "Something went wrong, please try again."}
          </p>

          {/* Action Buttons */}
          {status === "confirm" && (
            <div className="flex space-x-4 w-full">
              <FormButton
                variant="outline"
                onClick={handleClose}
                className="border border-action-primary text-action-primary"
              >
                <X className="h-4 w-4 mr-2" />
                Don't Cancel
              </FormButton>
              <FormButton
                onClick={handleConfirmCancel}
                className="flex-1 bg-red-500 text-white"
              >
                <Check className="h-4 w-4 mr-2" />
                Cancel
              </FormButton>
            </div>
          )}

          {/* Error state action buttons */}
          {status === "error" && (
            <div className="flex space-x-4 w-full">
              <FormButton
                variant="outline"
                onClick={handleClose}
                className="border border-action-primary text-action-primary"
              >
                <X className="h-4 w-4 mr-2" />
                Close
              </FormButton>
              <FormButton
                onClick={handleRetry}
                className="flex-1 bg-action-primary text-black"
              >
                <Check className="h-4 w-4 mr-2" />
                Try Again
              </FormButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const HostEventDetails = () => {
  const searchParams = useSearchParams();
  const params = useParams();
  const account = useAccount();
  const paraClient = useClient();
  const { isLoggedIn } = useAuth();
  
  const [auctionData, setAuctionData] = useState<AuctionData | null>(null);
  const [contractService, setContractService] = useState<MeetingAuctionService | null>(null);
  const [isContractInitialized, setIsContractInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [transactionHistory, setTransactionHistory] = useState<BidTransaction[]>([]);
  const [transactionTableData, setTransactionTableData] = useState<TransactionTableData>({
    columns: ["Buyer", "Date", "Time", "Price (in USD)"],
    rows: []
  });
  
  const [isMintModalOpen, setIsMintModalOpen] = useState(false);
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

  const auctionId = searchParams.get("auctionId") || params.id;
  const isHost = auctionData?.host === account.embedded.wallets?.[0]?.address;

  // Initialize contract service and fetch auction data with Para wallet
  useEffect(() => {
    const initContract = async () => {
      if (!account.isConnected || !account.embedded?.wallets?.length || !paraClient) {
        // For read operations, we can still initialize without Para wallet
        try {
          const service = new MeetingAuctionService('FUJI');
          // Initialize for read operations only
          await service.initializeReadOnly();
          setContractService(service);
          setIsContractInitialized(false); // No write operations available
          
          if (auctionId) {
            await fetchAuctionData(service);
          }
        } catch (error) {
          console.error('Failed to initialize contract service:', error);
          toast.error('Failed to connect to blockchain');
        } finally {
          setIsLoading(false);
        }
        return;
      }

      try {
        const service = new MeetingAuctionService('FUJI');
        
        // Use the new Para SDK v2 alpha initialization
        const initialized = await service.initialize({
          accountData: account,
          paraClient: paraClient
        });
        setContractService(service);
        setIsContractInitialized(initialized);
        
        if (auctionId) {
          await fetchAuctionData(service);
        }
      } catch (error) {
        console.error('Failed to initialize contract service:', error);
        toast.error('Failed to connect to blockchain with Para wallet');
      } finally {
        setIsLoading(false);
      }
    };

    initContract();
  }, [auctionId, account.isConnected, account.embedded?.wallets, paraClient]);

  const fetchAuctionData = async (service: MeetingAuctionService) => {
    try {
      // For read operations, we need to initialize with basic provider
      if (!service.isInitialized()) {
        // Initialize contract for read operations only
        await service.initializeReadOnly();
      }
      
      // Use the safe method to get auction data without corrupted boolean fields
      const auction = await service.getAuctionSafeWithoutBooleans(BigInt(parseInt(auctionId as string)));
      console.log('📊 Fetched auction data:', auction);
      
      if (auction) {
        // Parse metadata from IPFS string
        let parsedMetadata = {
          eventName: `Event #${auction.id}`,
          sellerName: `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
          dateOfEvent: new Date().toISOString().split('T')[0],
          startTime: "00:00",
          endTime: "01:00",
          floorPrice: "0",
          meetingDuration: 60
        };

        try {
          if (auction.meetingMetadataIPFS && auction.meetingMetadataIPFS.startsWith('data:application/json;base64,')) {
            const base64Data = auction.meetingMetadataIPFS.replace('data:application/json;base64,', '');
            const jsonString = atob(base64Data);
            parsedMetadata = { ...parsedMetadata, ...JSON.parse(jsonString) };
          } else if (auction.meetingMetadataIPFS && auction.meetingMetadataIPFS.length > 0) {
            // Handle corrupted metadata
            console.warn(`⚠️ Auction ${auction.id} has corrupted metadata: ${auction.meetingMetadataIPFS}`);
          }
        } catch (error) {
          console.warn(`⚠️ Error parsing auction ${auction.id} metadata:`, error);
        }

          // Calculate real time remaining from blockchain data
          const calculateTimeRemaining = async (endBlock: bigint) => {
            try {
              // Get current block number from the service
              const currentBlock = await service.getCurrentBlockNumber();
              const blocksRemaining = Number(endBlock) - Number(currentBlock);
              
              // Estimate time remaining (assuming ~2 seconds per block on Avalanche)
              const secondsPerBlock = 2;
              const secondsRemaining = blocksRemaining * secondsPerBlock;
              
              if (secondsRemaining <= 0) {
                return Date.now(); // Auction ended
              }
              
              return Date.now() + (secondsRemaining * 1000);
            } catch (error) {
              console.warn('Error calculating time from blockchain, using fallback:', error);
              // Fallback: Add 1-7 days for testing
              const hoursToAdd = Math.floor(Math.random() * 168) + 24;
              return Date.now() + (hoursToAdd * 60 * 60 * 1000);
            }
          };

        // Transform the auction data to match the expected format
        const transformedAuction: AuctionData = {
          id: Number(auction.id),
          host: auction.host,
          twitterId: auction.hostTwitterId || parsedMetadata.sellerName || `user_${auction.id}`,
          startTime: Number(auction.startBlock), // Convert block to timestamp
          endTime: Number(auction.endBlock), // Convert block to timestamp
          duration: Number(auction.duration),
          reservePrice: (Number(auction.reservePrice) / Math.pow(10, 18)).toFixed(6),
          highestBid: auction.highestBid > BigInt(0) ? (Number(auction.highestBid) / Math.pow(10, 18)).toFixed(6) : "0.000000",
          highestBidder: auction.highestBidder,
          meetingDuration: parsedMetadata.meetingDuration || Number(auction.duration),
          metadataIPFS: auction.meetingMetadataIPFS || "",
          isActive: !auction.ended && auction.endBlock > BigInt(0),
          isEnded: auction.ended,
          nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined,
          // Add parsed metadata for display
          eventName: parsedMetadata.eventName,
          sellerName: parsedMetadata.sellerName,
          dateOfEvent: parsedMetadata.dateOfEvent,
          startTimeFormatted: parsedMetadata.startTime,
          endTimeFormatted: parsedMetadata.endTime,
          // Add endTime in milliseconds for real-time calculation
          endTimeMs: await calculateTimeRemaining(auction.endBlock),
          startTimeMs: await calculateTimeRemaining(auction.startBlock)
        };
        
        setAuctionData(transformedAuction);
        
        // Fetch transaction history
        await fetchTransactionHistory(service, Number(auction.id));
      } else {
        toast.error('Auction not found or data corrupted');
      }
    } catch (error) {
      console.error('Failed to fetch auction data:', error);
      toast.error('Failed to load auction details');
    }
  };

  const fetchTransactionHistory = async (service: MeetingAuctionService, auctionId: number) => {
    try {
      const bidHistory = await service.getAuctionBidHistory(BigInt(auctionId));
      console.log('📊 Fetched transaction history:', bidHistory);
      
      setTransactionHistory(bidHistory);
      
      // Format transaction data for table display
      const formattedRows = bidHistory.map((tx: BidTransaction) => {
        const date = new Date(Number(tx.timestamp) * 1000);
        const formattedDate = date.toLocaleDateString('en-US', { 
          day: 'numeric', 
          month: 'long', 
          year: 'numeric' 
        });
        const formattedTime = date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        });
        const formattedAmount = (Number(tx.amount) / Math.pow(10, 18)).toFixed(2);
        const truncatedAddress = `${tx.bidder.slice(0, 6)}...${tx.bidder.slice(-4)}`;
        
        return [truncatedAddress, formattedDate, formattedTime, formattedAmount];
      });
      
      setTransactionTableData({
        columns: ["Buyer", "Date", "Time", "Price (in USD)"],
        rows: formattedRows
      });
    } catch (error) {
      console.error('Failed to fetch transaction history:', error);
      // Set empty data on error
      setTransactionTableData({
        columns: ["Buyer", "Date", "Time", "Price (in USD)"],
        rows: []
      });
    }
  };

  const handleMintEvent = () => {
    setIsMintModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsMintModalOpen(false);
  };

  const handleOpenBidModal = () => {
    if (!isLoggedIn || !account.isConnected) {
      toast.error('Please login with Para wallet to place a bid');
      return;
    }
    if (!account.embedded?.wallets?.length) {
      toast.error('Para wallet not properly connected');
      return;
    }
    setIsBidModalOpen(true);
  };

  const handleCloseBidModal = () => {
    setIsBidModalOpen(false);
  };
  
  const handleOpenCancelModal = () => {
    setIsCancelModalOpen(true);
  };
  
  const handleCloseCancelModal = () => {
    setIsCancelModalOpen(false);
  };

  const handleBidSuccess = () => {
    // Refresh auction data after successful bid
    if (contractService) {
      fetchAuctionData(contractService);
    }
  };

  const handleCancelSuccess = () => {
    // Refresh auction data after successful cancellation
    if (contractService) {
      fetchAuctionData(contractService);
    }
  };

  // Format auction data for TrendingCard
  const formatAuctionForCard = (auction: AuctionData) => {
    // Since startTime and endTime are block numbers, let's use a more reasonable approach
    const now = new Date();
    const startTime = new Date(now.getTime() + (auction.id * 24 * 60 * 60 * 1000)); // Spread auctions over days
    const endTime = new Date(startTime.getTime() + (auction.meetingDuration * 60 * 1000));
    
    // Safely format ether values - handle both wei and already formatted values
    const formatEtherValue = (value: string | number | bigint) => {
      try {
        const valueStr = typeof value === 'bigint' ? value.toString() : String(value);
        
        // If it's already a formatted decimal string, return it
        if (valueStr.includes('.') && !valueStr.includes('e')) {
          return valueStr;
        }
        
        // Convert from wei to ether using precise calculation
        const weiValue = BigInt(valueStr);
        const etherValue = Number(weiValue) / Math.pow(10, 18);
        
        // Format to reasonable decimal places
        return etherValue.toFixed(6);
      } catch (error) {
        console.warn('Error formatting ether value:', value, error);
        return '0.000000';
      }
    };
    
    return {
      profileImage: "/assets/home-page/person.png",
      name: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
      username: auction.twitterId || `user_${auction.id}`,
      eventTitle: auction.eventName || `Event #${auction.id}`,
      eventDate: auction.dateOfEvent || startTime.toLocaleDateString('en-US', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      }),
      eventTime: auction.startTimeFormatted && auction.endTimeFormatted 
        ? `${auction.startTimeFormatted} - ${auction.endTimeFormatted}`
        : `${startTime.toLocaleTimeString()} - ${endTime.toLocaleTimeString()}`,
      floorPrice: `${formatEtherValue(auction.reservePrice)} AVAX`,
      currentBid: auction.highestBid ? `${formatEtherValue(auction.highestBid)} AVAX` : "No bids yet",
      // Time calculation props for real-time updates
      endTime: auction.endTimeMs,
      startTime: auction.startTimeMs
    };
  };

  if (isLoading) {
    return (
      <div className="w-full font-sans">
        <Container className="w-full mt-4 md:mt-6">
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500"></div>
            <span className="ml-3 text-gray-400">Loading auction details...</span>
          </div>
        </Container>
      </div>
    );
  }

  if (!auctionData) {
    return (
      <div className="w-full font-sans">
        <Container className="w-full mt-4 md:mt-6">
          <div className="text-center py-12">
            <p className="text-gray-400">Auction not found</p>
          </div>
        </Container>
      </div>
    );
  }

  const cardData = formatAuctionForCard(auctionData);

  return (
    <div className="w-full font-sans">
      <Container className="w-full mt-4 md:mt-6">
        <div className="w-full flex items-center justify-center">
          <div className="w-full flex flex-col md:flex-row gap-4 md:gap-6 justify-center items-center md:items-start max-w-3xl">
            <div className="w-full flex-1">
              <TrendingCard
                profileImage={cardData.profileImage}
                name={cardData.name}
                username={cardData.username}
                eventTitle={cardData.eventTitle}
                eventDate={cardData.eventDate}
                eventTime={cardData.eventTime}
                floorPrice={cardData.floorPrice}
                currentBid={cardData.currentBid}
                endTime={cardData.endTime}
                startTime={cardData.startTime}
              />
            </div>

            {isHost ? (
              <div className="flex flex-col flex-1 gap-2 w-full md:w-auto">
                <Button
                  size="sm"
                  className="text-black rounded-md-med px-3 md:px-4 text-sm md:text-lblm w-full"
                >
                  Share This event
                  <Share2 className="h-4 w-4 ml-2" />
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-md-med text-sm md:text-lblm border-action-primary hover:bg-action-primary hover:text-black bg-transparent text-action-primary px-3 md:px-4"
                  onClick={handleOpenCancelModal}
                >
                  <Trash className="h-4 w-4 mr-2" />
                  Cancel this event
                </Button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col gap-2">
                <Button
                  className="w-full bg-yellow-500 rounded-md-med px-3 md:px-4 text-sm md:text-lblm"
                  onClick={handleMintEvent}
                >
                  Mint Event
                </Button>
                <Button
                  className="rounded-md-med px-3 md:px-4 text-sm md:text-lblm w-full"
                  onClick={handleOpenBidModal}
                  disabled={!isLoggedIn || !account.isConnected}
                >
                  {!isLoggedIn || !account.isConnected 
                    ? 'Login with Para Wallet to Bid' 
                    : 'Make a bid'
                  }
                </Button>
                {(!isLoggedIn || !account.isConnected) && (
                  <p className="text-xs text-gray-400 text-center">
                    Para wallet authentication required for bidding
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="my-6 md:my-12 w-full">
          <center className="my-6 md:my-8">
            <TextHeading
              className="text-xl md:text-h2"
              title="Transaction History"
            />
          </center>
          <div className="w-full flex items-center justify-center my-6 md:my-8">
            <div className="w-[90%] md:w-[7 0%]">
              <DivTable
                rows={transactionTableData.rows}
                columns={transactionTableData.columns}
              />
            </div>
          </div>
        </div>
      </Container>

      {/* Custom Minting Modal */}
      <MintingModal isOpen={isMintModalOpen} onClose={handleCloseModal} />

      {/* Bidding Modal */}
      {isBidModalOpen && auctionData && (
        <div className="fixed inset-0 flex items-center justify-center z-50">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50"
            onClick={handleCloseBidModal}
          />

          {/* Modal Content */}
          <div className="relative z-10 max-w-md mx-auto">
            <BiddingComponent 
              auctionId={auctionData.id}
              currentBid={auctionData.highestBid || "0"}
              reservePrice={auctionData.reservePrice}
              onBidSuccess={handleBidSuccess}
              onClose={handleCloseBidModal}
              onRefresh={() => contractService && fetchAuctionData(contractService)}
            />
          </div>
        </div>
      )}
      
      {/* Cancel Event Modal */}
      <CancelEventModal 
        isOpen={isCancelModalOpen}
        onClose={handleCloseCancelModal}
        auctionId={auctionData.id}
        contractService={contractService}
        onCancelSuccess={handleCancelSuccess}
      />
    </div>
  );
};

export default HostEventDetails;
