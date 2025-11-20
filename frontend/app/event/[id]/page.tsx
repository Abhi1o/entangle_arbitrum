"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useParams } from "next/navigation";
import Image from "next/image";
import { MeetingAuctionService } from "@/lib/contract";
import { useAccount, useClient } from "@getpara/react-sdk";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";
import { ethers } from "ethers";
import { motion } from "framer-motion";
import Link from "next/link";

import { Check, Cross, CrossIcon, Share2, Trash, X, Flame } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormInput } from "@/components/ui/form-input";
import { FormButton } from "@/components/ui/form-button";

import Container from "@/components/layout/container";
import EventHorizontalCard from "@/components/cards/event-horizontal-card";
import DivTable from "@/components/shared/div-table";
import TextHeading from "@/components/shared/TextHeading";
import ShareModal from "@/components/shared/share-modal";
import CancelAuctionModal from "@/components/ui/cancel-auction-modal";
import NFTBurnModal from "@/components/modals/NFTBurnModal";
import CreatorMeetingAccessModal from "@/components/modals/CreatorMeetingAccessModal";
import { nftBurnService, BurnableNFT } from "@/lib/nft-burn-service";
import MarketplaceSection from "@/components/marketplace/MarketplaceSection";
import { formatUTCToLocal, formatUTCToLocalDate, formatUTCToLocalTime } from "@/lib/timezone-utils";

// Transaction history interface
interface BidTransaction {
  bidder: string;
  amount: bigint;
  timestamp: bigint;
  blockNumber?: bigint;
  isOutbid?: boolean;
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
  profileImage?: string; // Add profileImage field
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
        const service = MeetingAuctionService.getInstance('FUJI');
        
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

// Cancel Event Modal Component - using the new CancelAuctionModal
interface CancelEventModalProps {
  isOpen: boolean;
  onClose: () => void;
  auctionId: number;
  contractService: MeetingAuctionService | null;
  onCancelSuccess: () => void;
  auctionData?: {
    id: string;
    title: string;
    currentBid: string;
    bidCount: number;
    timeLeft: string;
  };
}

const CancelEventModal = ({ isOpen, onClose, auctionId, contractService, onCancelSuccess, auctionData }: CancelEventModalProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const account = useAccount();

  // Handle cancel confirmation
  const handleConfirmCancel = async () => {
    if (!contractService || !account.embedded.wallets?.[0]?.address) {
      toast.error('Please connect your wallet first');
      return;
    }

    setIsLoading(true);

    try {
      const tx = await contractService.cancelAuction(BigInt(auctionId));
      
      toast.success('Auction cancelled successfully!');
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
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CancelAuctionModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={handleConfirmCancel}
      auctionData={auctionData}
      isLoading={isLoading}
    />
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
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [auctionModalData, setAuctionModalData] = useState<{
    id: string;
    title: string;
    currentBid: string;
    bidCount: number;
    timeLeft: string;
  } | null>(null);
  const [isWinnerWithNFT, setIsWinnerWithNFT] = useState(false);
  
  // NFT Burn Modal states
  const [isNFTBurnModalOpen, setIsNFTBurnModalOpen] = useState(false);
  const [selectedNFT, setSelectedNFT] = useState<BurnableNFT | null>(null);
  
  // Creator Meeting Access Modal states
  const [isCreatorMeetingModalOpen, setIsCreatorMeetingModalOpen] = useState(false);

  const auctionId = searchParams.get("auctionId") || params.id;
  
  // Debug logging for production issues
  useEffect(() => {
    console.log('🔍 Event Page Debug Info:', {
      auctionId,
      searchParams: searchParams.toString(),
      params: params,
      pathname: window.location.pathname,
      href: window.location.href
    });
  }, [auctionId, searchParams, params]);
  
  // More robust host verification with address normalization
  const isHost = (() => {
    if (!auctionData?.host || !account.embedded?.wallets?.[0]?.address) {
      return false;
    }
    // Normalize addresses to lowercase for comparison
    const auctionHost = auctionData.host.toLowerCase();
    const currentWalletAddress = account.embedded.wallets[0].address.toLowerCase();
    return auctionHost === currentWalletAddress;
  })();
  
  // Debug: Log host verification details
  console.log('🔍 Host Verification Debug:', {
    auctionData: auctionData,
    auctionHost: auctionData?.host,
    accountConnected: account.isConnected,
    accountWallets: account.embedded?.wallets,
    currentWalletAddress: account.embedded?.wallets?.[0]?.address,
    isHost: isHost,
    comparison: auctionData?.host === account.embedded.wallets?.[0]?.address,
    contractService: contractService,
    isContractInitialized: isContractInitialized
  });

  // Initialize contract service and fetch auction data with Para wallet
  useEffect(() => {
    const initContract = async () => {
      if (!account.isConnected || !account.embedded?.wallets?.length || !paraClient) {
        // For read operations, we can still initialize without Para wallet
        try {
          const service = MeetingAuctionService.getInstance('FUJI');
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
        const service = MeetingAuctionService.getInstance('FUJI');
        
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

  // Check if current user is winner and has NFT
  useEffect(() => {
    const checkWinnerWithNFT = async () => {
      console.log('🔍 Checking winner with NFT status:', {
        auctionData: auctionData,
        userAddress: account.embedded?.wallets?.[0]?.address,
        contractService: !!contractService
      });

      if (!auctionData || !account.embedded?.wallets?.[0]?.address || !contractService) {
        console.log('❌ Missing required data for winner check');
        setIsWinnerWithNFT(false);
        return;
      }

      try {
        // Check if auction has ended
        if (!auctionData.isEnded) {
          console.log('❌ Auction has not ended yet');
          setIsWinnerWithNFT(false);
          return;
        }

        // Check if current user is the winner
        const currentUserAddress = account.embedded.wallets[0].address.toLowerCase();
        const winnerAddress = auctionData.highestBidder.toLowerCase();
        
        console.log('🔍 Winner check:', {
          currentUser: currentUserAddress,
          winner: winnerAddress,
          isWinner: currentUserAddress === winnerAddress
        });
        
        if (currentUserAddress !== winnerAddress) {
          console.log('❌ User is not the winner');
          setIsWinnerWithNFT(false);
          return;
        }

        // Check if winner has the NFT token
        if (!auctionData.nftTokenId || auctionData.nftTokenId <= 0) {
          console.log('❌ No NFT token ID found');
          setIsWinnerWithNFT(false);
          return;
        }

        console.log('🔍 NFT Token ID:', auctionData.nftTokenId);

        // Verify NFT ownership using ownerOf function
        try {
          const nftOwner = await contractService.ownerOf(BigInt(auctionData.nftTokenId));
          console.log('🔍 NFT Owner check:', {
            nftOwner: nftOwner.toLowerCase(),
            currentUser: currentUserAddress,
            isOwner: nftOwner.toLowerCase() === currentUserAddress
          });
          
          if (nftOwner.toLowerCase() === currentUserAddress) {
            setIsWinnerWithNFT(true);
            console.log('✅ User is winner with NFT ownership verified');
          } else {
            setIsWinnerWithNFT(false);
            console.log('❌ User is winner but does not own the NFT');
          }
        } catch (error) {
          console.error('Error checking NFT ownership:', error);
          // Fallback: If NFT ownership check fails but user is winner and has nftTokenId, assume they own it
          console.log('⚠️ NFT ownership check failed, using fallback logic');
          setIsWinnerWithNFT(true);
        }
      } catch (error) {
        console.error('Error checking winner status:', error);
        setIsWinnerWithNFT(false);
      }
    };

    checkWinnerWithNFT();
  }, [auctionData, account.embedded?.wallets, contractService]);

  const fetchAuctionData = async (service: MeetingAuctionService) => {
    try {
      // Validate auction ID before proceeding
      if (!auctionId || auctionId === 'undefined' || auctionId === 'null') {
        console.error('❌ Invalid auction ID:', auctionId);
        setAuctionData(null);
        return;
      }
      
      // For read operations, we need to initialize with basic provider
      if (!service.isInitialized()) {
        // Initialize contract for read operations only
        await service.initializeReadOnly();
      }
      
      // Use the safe method to get auction data without corrupted boolean fields
      const auction = await service.getAuctionSafeWithoutBooleans(BigInt(parseInt(auctionId as string)));
      console.log('📊 Fetched auction data:', auction);
      
      // If no auction data is returned, show error
      if (!auction) {
        console.log('❌ No auction data returned from contract');
        setAuctionData(null);
        return;
      }
      
      if (auction) {
        // Check if auction data is valid (more lenient validation)
        const isAuctionValid = (
          auction.id > BigInt(0) &&
          auction.host !== "0x0000000000000000000000000000000000000000" &&
          auction.host !== "" &&
          auction.endBlock > BigInt(0) &&
          auction.reservePrice > BigInt(0) &&
          auction.duration > BigInt(0)
        );

        if (!isAuctionValid) {
          console.log('🚫 Invalid auction data detected:', {
            id: auction.id,
            host: auction.host,
            startBlock: auction.startBlock,
            endBlock: auction.endBlock,
            reservePrice: auction.reservePrice,
            duration: auction.duration,
            eventName: auction.eventName,
            sellerName: auction.sellerName,
            hostTwitterId: auction.hostTwitterId
          });
          setAuctionData(null);
          return;
        }

        // Parse metadata from IPFS string
        let parsedMetadata = {
          eventName: auction.eventName || `Event #${auction.id}`,
          sellerName: auction.sellerName || `Host ${auction.host.slice(0, 6)}...${auction.host.slice(-4)}`,
          dateOfEvent: auction.eventDate ? new Date(Number(auction.eventDate) * 1000).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          startTime: auction.eventStartTime ? new Date(Number(auction.eventStartTime) * 1000).toTimeString().slice(0, 5) : "00:00",
          endTime: auction.eventEndTime ? new Date(Number(auction.eventEndTime) * 1000).toTimeString().slice(0, 5) : "01:00",
          floorPrice: "0",
          meetingDuration: Number(auction.duration)
        };

        try {
          if (auction.metadataIPFS && auction.metadataIPFS.startsWith('data:application/json;base64,')) {
            const base64Data = auction.metadataIPFS.replace('data:application/json;base64,', '');
            const jsonString = atob(base64Data);
            parsedMetadata = { ...parsedMetadata, ...JSON.parse(jsonString) };
          } else if (auction.metadataIPFS && auction.metadataIPFS.length > 0 && !auction.metadataIPFS.startsWith('Qm')) {
            // Handle corrupted or incomplete metadata (not a valid IPFS hash or base64)
            console.warn(`⚠️ Auction ${auction.id} has corrupted or incomplete metadata: ${auction.metadataIPFS}`);
            // Metadata will use default values from parsedMetadata initialization
          }
          // Note: Valid IPFS hashes (starting with 'Qm') would need IPFS gateway fetch
          // Currently not implemented - would require additional IPFS integration
        } catch (error) {
          console.warn(`⚠️ Error parsing auction ${auction.id} metadata:`, error);
          // Metadata will use default values from parsedMetadata initialization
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
          startTime: Number(auction.eventStartTime || auction.eventDate || 0), // Use event start time
          endTime: Number(auction.eventEndTime || auction.eventDate || 0), // Use event end time
          duration: Number(auction.duration),
          reservePrice: (Number(auction.reservePrice) / Math.pow(10, 18)).toFixed(3),
          highestBid: auction.highestBid > BigInt(0) ? (Number(auction.highestBid) / Math.pow(10, 18)).toFixed(3) : (Number(auction.reservePrice) / Math.pow(10, 18)).toFixed(3),
          highestBidder: auction.highestBidder,
          meetingDuration: parsedMetadata.meetingDuration || Number(auction.duration),
          metadataIPFS: auction.metadataIPFS || "",
          isActive: !auction.ended && auction.endBlock > BigInt(0),
          isEnded: auction.ended,
          nftTokenId: auction.nftTokenId > BigInt(0) ? Number(auction.nftTokenId) : undefined,
          // Add parsed metadata for display
          eventName: parsedMetadata.eventName,
          sellerName: parsedMetadata.sellerName,
          dateOfEvent: parsedMetadata.dateOfEvent,
          startTimeFormatted: parsedMetadata.startTime,
          endTimeFormatted: parsedMetadata.endTime,
          profileImage: auction.profilePicture || "/assets/home-page/person.png",
          // Add endTime in milliseconds for real-time calculation
          endTimeMs: await calculateTimeRemaining(auction.endBlock),
          startTimeMs: await calculateTimeRemaining(auction.endBlock) // Use endBlock for both since we don't have startBlock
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
      const formattedRows = bidHistory.map((tx: any) => {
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
  
  const handleOpenCancelModal = async () => {
    if (!auctionData || !contractService) {
      setIsCancelModalOpen(true);
      return;
    }

    try {
      // Get bid count from contract
      const bidCount = await contractService.getAuctionBidCount(BigInt(auctionData.id));
      
      // Calculate time left
      let timeLeftText = "Unknown";
      if (auctionData.isEnded) {
        timeLeftText = "Expired";
      } else {
        try {
          const currentBlock = await contractService.getCurrentBlockNumber();
          const endBlock = Number(auctionData.endTime); // This should be endBlock from contract
          const blocksRemaining = endBlock - Number(currentBlock);
          
          if (blocksRemaining > 0) {
            const timeLeftMs = blocksRemaining * 2000; // 2 seconds per block
            const days = Math.floor(timeLeftMs / (1000 * 60 * 60 * 24));
            const hours = Math.floor((timeLeftMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeftMs % (1000 * 60 * 60)) / (1000 * 60));
            
            if (days > 0) {
              timeLeftText = `${days} day${days > 1 ? 's' : ''}`;
            } else if (hours > 0) {
              timeLeftText = `${hours} hour${hours > 1 ? 's' : ''}`;
            } else if (minutes > 0) {
              timeLeftText = `${minutes} minute${minutes > 1 ? 's' : ''}`;
            } else {
              timeLeftText = "Less than 1 minute";
            }
          } else {
            timeLeftText = "Expired";
          }
        } catch (error) {
          console.warn('Error calculating time left:', error);
          timeLeftText = "Unknown";
        }
      }

      setAuctionModalData({
        id: auctionData.id.toString(),
        title: auctionData.eventName || `Event #${auctionData.id}`,
        currentBid: auctionData.highestBid,
        bidCount: Number(bidCount),
        timeLeft: timeLeftText
      });
    } catch (error) {
      console.error('Error preparing auction modal data:', error);
      // Set fallback data
      setAuctionModalData({
        id: auctionData.id.toString(),
        title: auctionData.eventName || `Event #${auctionData.id}`,
        currentBid: auctionData.highestBid,
        bidCount: 0,
        timeLeft: "Unknown"
      });
    }

    setIsCancelModalOpen(true);
  };
  
  const handleCloseCancelModal = () => {
    setIsCancelModalOpen(false);
  };

  const handleOpenShareModal = () => {
    setIsShareModalOpen(true);
  };

  const handleCloseShareModal = () => {
    setIsShareModalOpen(false);
  };

  const handleListForSale = () => {
    // TODO: Implement list for sale functionality
    // For now, just show a toast message
    toast.success('List for Sale functionality coming soon!');
    console.log('List for sale clicked for auction:', auctionData?.id);
  };

  // Handle NFT burn for meeting access (Winner flow)
  const handleBurnNFTForMeeting = () => {
    if (!auctionData || !auctionData.nftTokenId) {
      toast.error('NFT information not available');
      return;
    }

    const nft: BurnableNFT = {
      tokenId: auctionData.nftTokenId.toString(),
      auctionId: auctionData.id.toString(),
      contract: process.env.NEXT_PUBLIC_FUJI_CONTRACT_ADDRESS || '',
      meetingReady: true,
      name: auctionData.eventName || `Event #${auctionData.id}`
    };

    setSelectedNFT(nft);
    setIsNFTBurnModalOpen(true);
  };

  // Handle successful NFT burn
  const handleNFTBurnSuccess = (meetingUrl: string, token: string, meeting: any) => {
    console.log('✅ NFT burned successfully, redirecting to meeting:', meetingUrl);
    toast.success('NFT burned! Redirecting to meeting...');
    
    // Redirect to meeting
    setTimeout(() => {
      window.location.href = meetingUrl;
    }, 1000);
  };

  // Handle creator joining meeting - Schedule meeting first, then open modal
  const handleCreatorJoinMeeting = async () => {
    if (!auctionData) {
      toast.error('Auction information not available');
      return;
    }

    if (!contractService) {
      toast.error('Contract service not available');
      return;
    }

    try {
      // Step 1: Schedule meeting on smart contract (sets meetingScheduled = true)
      console.log('📅 Host: Scheduling meeting for auction', auctionData.id);
      toast.info('Scheduling meeting...');

      const meetingAccessHash = `meeting_${auctionData.id}_${Date.now()}`;
      const receipt = await contractService.scheduleMeeting(BigInt(auctionData.id), meetingAccessHash);

      console.log('✅ Host: Meeting scheduled successfully:', receipt.transactionHash);
      toast.success('Meeting scheduled! Winner can now burn NFT to join.');

      // Step 2: Open creator meeting modal
      setIsCreatorMeetingModalOpen(true);

    } catch (error: any) {
      console.error('❌ Host: Failed to schedule meeting:', error);

      // Check if error is "Already scheduled"
      if (error.message && error.message.includes('Already scheduled')) {
        console.log('ℹ️ Meeting already scheduled, checking for existing meeting...');
        toast.info('Meeting already scheduled. Checking for access...');

        // Fallback: Try to access the meeting using /access-creator
        try {
          const { creatorMeetingService } = await import('@/lib/creator-meeting-service');
          const accessResult = await creatorMeetingService.checkCreatorMeetingAccess(auctionData.id.toString());

          if (accessResult.success && accessResult.meetingExists && accessResult.meeting) {
            // Meeting exists, redirect user to it
            console.log('✅ Found existing meeting, redirecting...');
            toast.success('Redirecting you to the scheduled meeting...');

            // Redirect to meeting after a short delay
            setTimeout(() => {
              window.location.href = accessResult.meeting!.url;
            }, 1500);
          } else {
            // Meeting scheduled but not created yet, open modal to wait
            console.log('ℹ️ Meeting scheduled but not created yet, opening modal...');
            toast.info('Meeting scheduled. Waiting for winner to burn NFT...');
            setIsCreatorMeetingModalOpen(true);
          }
        } catch (fallbackError: any) {
          console.error('❌ Fallback failed:', fallbackError);
          toast.error('Meeting already scheduled but unable to access. Please refresh the page.');
        }
      } else {
        // Other errors
        toast.error('Failed to schedule meeting: ' + (error.message || 'Unknown error'));
      }
    }
  };

  const handleBidSuccess = () => {
    // Refresh auction data after successful bid
    if (contractService) {
      fetchAuctionData(contractService);
    }
  };

  const handleCancelSuccess = () => {
    // Show success message
    toast.success('Auction cancelled successfully!');
    
    // Redirect to marketplace page after a short delay
    setTimeout(() => {
      window.location.href = '/market-place';
    }, 1500);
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
        return etherValue.toFixed(3);
      } catch (error) {
        console.warn('Error formatting ether value:', value, error);
        return '0.000';
      }
    };
    
    return {
      profileImage: auction.profileImage || "/assets/home-page/person.png",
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
      currentBid: (() => {
        const hasActualBids = auction.highestBid && Number(auction.highestBid) > Number(auction.reservePrice);
        if (hasActualBids) {
          return `${formatEtherValue(auction.highestBid)} AVAX`;
        } else {
          return "No bids yet";
        }
      })(),
      // Time calculation props for real-time updates
      endTime: auction.endTimeMs,
      startTime: auction.startTimeMs,
      status: "active" as const
    };
  };

  if (isLoading) {
    return (
      <div className="w-full font-sans">
        <Container className="w-full mt-4 md:mt-6">
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="text-center"
          >
            {/* Minimalistic loading animation */}
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              {/* Main loading orb */}
              <motion.div
                className="relative mb-8"
                animate={{ 
                  scale: [1, 1.05, 1],
                  opacity: [0.8, 1, 0.8]
                }}
                transition={{ 
                  duration: 2, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
              >
                {/* Outer glow ring */}
                <motion.div
                  className="absolute inset-0 w-24 h-24 border border-white/20 rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
                
                {/* Inner pulsing circle */}
                <motion.div
                  className="w-20 h-20 bg-gradient-to-br from-white/10 to-white/5 rounded-full backdrop-blur-sm border border-white/30"
                  animate={{ 
                    scale: [1, 1.1, 1],
                    boxShadow: [
                      "0 0 20px rgba(255, 255, 255, 0.1)",
                      "0 0 40px rgba(255, 255, 255, 0.2)",
                      "0 0 20px rgba(255, 255, 255, 0.1)"
                    ]
                  }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                />
                
                {/* Center dot */}
                <motion.div
                  className="absolute top-1/2 left-1/2 w-2 h-2 bg-white rounded-full transform -translate-x-1/2 -translate-y-1/2"
                  animate={{ 
                    scale: [1, 1.5, 1],
                    opacity: [0.6, 1, 0.6]
                  }}
                  transition={{ 
                    duration: 1.5, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                />
              </motion.div>

              {/* Loading text with typewriter effect */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.8 }}
              >
                <h2 className="text-2xl md:text-3xl font-light text-white/90 mb-2">
                  Syncing with blockchain
                </h2>
                <motion.p
                  className="text-white/60 text-sm md:text-base font-light"
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                >
                  Loading active auctions...
                </motion.p>
              </motion.div>

              {/* Progress indicator */}
              <motion.div
                className="mt-8 w-64 h-0.5 bg-white/10 rounded-full overflow-hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1, duration: 0.5 }}
              >
                <motion.div
                  className="h-full bg-gradient-to-r from-white/20 to-white/60 rounded-full"
                  animate={{ x: ["-100%", "100%"] }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                />
              </motion.div>
            </div>
          </motion.div>
        </Container>
      </div>
    );
  }

  if (!auctionData) {
    return (
      <div className="w-full font-sans">
        <Container className="w-full mt-4 md:mt-6 ">
        <div className="flex items-center justify-center min-h-screen py-12">
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-center max-w-2xl mx-auto"
          >
            {/* Main empty state icon */}
            <motion.div
              className="relative mb-20"
              animate={{ 
                scale: [1, 1.02, 1],
                opacity: [0.9, 1, 0.9]
              }}
              transition={{ 
                duration: 3, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            >
              {/* Outer glow rings */}
              <motion.div
                className="absolute inset-0 w-32 h-32 border border-white/10 rounded-full mx-auto"
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              />
              <motion.div
                className="absolute inset-0 w-24 h-24 border border-white/20 rounded-full mx-auto"
                animate={{ rotate: -360 }}
                transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
              />
              
              {/* Central empty state icon */}
              <motion.div
                className="w-20 h-20 bg-gradient-to-br from-white/5 to-white/2 rounded-full backdrop-blur-sm border border-white/20 mx-auto flex items-center justify-center"
                animate={{ 
                  boxShadow: [
                    "0 0 20px rgba(255, 255, 255, 0.05)",
                    "0 0 40px rgba(255, 255, 255, 0.1)",
                    "0 0 20px rgba(255, 255, 255, 0.05)"
                  ]
                }}
                transition={{ 
                  duration: 4, 
                  repeat: Infinity, 
                  ease: "easeInOut" 
                }}
              >
                <motion.div
                  animate={{ 
                    scale: [1, 1.1, 1],
                    opacity: [0.6, 1, 0.6]
                  }}
                  transition={{ 
                    duration: 2, 
                    repeat: Infinity, 
                    ease: "easeInOut" 
                  }}
                >
                  <svg className="w-8 h-8 text-white/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </motion.div>
              </motion.div>
            </motion.div>

            {/* Main content */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            >
              <h1 className="text-3xl md:text-4xl font-light text-white/90 m-4">
                Auction Not Found
              </h1>
              <motion.p
                className="text-white/60 text-lg md:text-xl font-light mb-8 max-w-lg mx-auto leading-relaxed"
                animate={{ opacity: [0.6, 1, 0.6] }}
                transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              >
                The auction you are looking for does not exist or has been removed.
                {auctionId && (
                  <span className="block mt-2 text-sm text-white/40">
                    Auction ID: {auctionId}
                  </span>
                )}
              </motion.p>
            </motion.div>

            {/* Action buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
              className="flex flex-col sm:flex-row gap-4 justify-center items-center"
            >
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Link 
                  href="/market-place"
                  className="group relative px-8 py-4 bg-gradient-to-r from-white/10 to-white/5 backdrop-blur-xl border border-white/20 rounded-2xl text-white font-medium hover:from-white/20 hover:to-white/10 transition-all duration-300 overflow-hidden"
                >
                  Browse Auctions
                </Link>
              </motion.div>

              <motion.button
                onClick={() => window.history.back()}
                className="group px-6 py-4 text-white/60 hover:text-white/90 font-medium transition-all duration-300 flex items-center gap-2"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </motion.div>
                Refresh
              </motion.button>
            </motion.div>

            {/* Subtle hint */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1, duration: 0.8 }}
              className="mt-12 text-center"
            >
              <p className="text-white/30 text-sm font-light">
                Connect your wallet to create and manage auctions
              </p>
            </motion.div>
          </motion.div>
        </div>
        </Container>
      </div>
    );
  }

  const cardData = formatAuctionForCard(auctionData);

  return (
    <div className="w-full font-sans">
      <Container className="w-full mt-4 md:mt-6">
        <div className="w-full flex items-center justify-center mb-28">
          <div className="w-full flex flex-col lg:flex-row gap-8 lg:gap-20 justify-center items-center lg:items-start max-w-4xl">
            <div className="w-full  max-w-lg">
              <EventHorizontalCard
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
                status={cardData.status}
              />
            </div>

            {isHost ? (
              <div className="flex flex-col gap-3 w-full lg:w-1/4 max-w-xs">
                {/* Host buttons - active auction */}
                {!auctionData.isEnded && (
                  <>
                    <Button
                      onClick={handleOpenShareModal}
                      className="text-black rounded-md-med px-4 text-sm w-full"
                    >
                      Share This auction
                      <Share2 className="h-4 w-4 ml-2" />
                    </Button>

                    <Button
                      variant="outline"
                      className="rounded-md-med text-sm border-action-primary hover:bg-action-primary hover:text-black bg-transparent text-action-primary px-4"
                      onClick={handleOpenCancelModal}
                      disabled={!isContractInitialized || !contractService}
                    >
                      <Trash className="h-4 w-4 mr-2" />
                      Cancel this auction
                    </Button>
                    
                    {(!isContractInitialized || !contractService) && (
                      <p className="text-xs text-gray-400 text-center">
                        Para wallet connection required for cancellation
                      </p>
                    )}
                  </>
                )}

                {/* Host buttons - ended auction */}
                {auctionData.isEnded && (() => {
                  // Check if meeting time has passed
                  const isMeetingConcluded = () => {
                    if (!auctionData.dateOfEvent || !auctionData.endTimeFormatted) {
                      console.log('❌ Missing date or time data:', { 
                        dateOfEvent: auctionData.dateOfEvent, 
                        endTimeFormatted: auctionData.endTimeFormatted 
                      });
                      return false;
                    }
                    
                    try {
                      // Combine date and end time to create meeting end datetime
                      const dateTimeString = `${auctionData.dateOfEvent}T${auctionData.endTimeFormatted}`;
                      const meetingEndDateTime = new Date(dateTimeString);
                      const now = new Date();
                      
                      // Debug logging
                      console.log('🕐 Meeting Time Check:', {
                        dateTimeString,
                        meetingEndDateTime: meetingEndDateTime.toISOString(),
                        now: now.toISOString(),
                        isPast: now > meetingEndDateTime,
                        difference: (meetingEndDateTime.getTime() - now.getTime()) / 1000 / 60 + ' minutes'
                      });
                      
                      // Meeting is concluded if current time is past the meeting end time
                      return now > meetingEndDateTime;
                    } catch (error) {
                      console.error('Error checking meeting time:', error);
                      return false;
                    }
                  };

                  const meetingConcluded = isMeetingConcluded();

                  return (
                    <>
                      <Button
                        onClick={meetingConcluded ? undefined : handleCreatorJoinMeeting}
                        disabled={meetingConcluded}
                        className={`rounded-md-med px-4 text-sm w-full ${
                          meetingConcluded 
                            ? 'bg-gray-600 text-gray-300 cursor-not-allowed hover:bg-gray-600' 
                            : 'bg-primary text-black hover:bg-primary/90'
                        }`}
                      >
                        {meetingConcluded ? 'Meeting Concluded' : 'Join Meeting'}
                      </Button>
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="flex flex-col gap-3 w-full lg:w-1/4 max-w-xs">
                {/* Winner buttons - ended auction with NFT */}
                {isWinnerWithNFT && auctionData.isEnded ? (() => {
                  // Check if meeting time has passed
                  const isMeetingConcluded = () => {
                    if (!auctionData.dateOfEvent || !auctionData.endTimeFormatted) {
                      console.log('❌ Missing date or time data:', { 
                        dateOfEvent: auctionData.dateOfEvent, 
                        endTimeFormatted: auctionData.endTimeFormatted 
                      });
                      return false;
                    }
                    
                    try {
                      // Combine date and end time to create meeting end datetime
                      const dateTimeString = `${auctionData.dateOfEvent}T${auctionData.endTimeFormatted}`;
                      const meetingEndDateTime = new Date(dateTimeString);
                      const now = new Date();
                      
                      // Debug logging
                      console.log('🕐 Meeting Time Check (Winner):', {
                        dateTimeString,
                        meetingEndDateTime: meetingEndDateTime.toISOString(),
                        now: now.toISOString(),
                        isPast: now > meetingEndDateTime,
                        difference: (meetingEndDateTime.getTime() - now.getTime()) / 1000 / 60 + ' minutes'
                      });
                      
                      // Meeting is concluded if current time is past the meeting end time
                      return now > meetingEndDateTime;
                    } catch (error) {
                      console.error('Error checking meeting time:', error);
                      return false;
                    }
                  };

                  const meetingConcluded = isMeetingConcluded();

                  return (
                    <>
                      <Button
                        className={`rounded-md-med px-4 text-sm w-full flex items-center justify-center gap-2 font-bold shadow-none border-0 transition-all duration-150 ${
                          meetingConcluded
                            ? 'bg-gray-600 text-gray-300 cursor-not-allowed hover:bg-gray-600'
                            : 'bg-action-primary hover:bg-action-primary/70 text-black'
                        }`}
                        style={meetingConcluded ? {} : { boxShadow: "0 1px 8px 0 rgba(246,219,82,0.12)" }}
                        onClick={meetingConcluded ? undefined : handleBurnNFTForMeeting}
                        disabled={meetingConcluded}
                      >
                        {meetingConcluded ? (
                          'Meeting Concluded'
                        ) : (
                          <>
                            <Flame className="h-4 w-4 mr-1" />
                            Burn NFT to Join Meeting
                          </>
                        )}
                      </Button>
                      {!meetingConcluded && (
                        <>
                          <Button
                            className="rounded-md-med px-4 text-sm w-full flex items-center justify-center gap-2 font-semibold bg-black border-2 border-action-primary text-action-primary hover:bg-zinc-900 hover:border-action-primary transition-all duration-150"
                            style={{ boxShadow: "0 0px 6px 0 rgba(255,255,0,0.04)" }}
                            onClick={() => {
                              toast.info('List for sale feature coming soon!');
                            }}
                          >
                            List for Sale
                          </Button>
                          <p className="text-xs mt-1 text-action-primary text-center font-medium tracking-wide">
                            You won this auction! Burn your NFT to access the meeting.
                          </p>
                        </>
                      )}
                      {meetingConcluded && (
                        <p className="text-xs mt-1 text-gray-400 text-center font-medium tracking-wide">
                          This meeting has concluded.
                        </p>
                      )}
                    </>
                  );
                })() : !auctionData.isEnded ? (
                  /* Bidder buttons - active auction */
                  <>
                    <Button
                      className="rounded-md-med px-4 text-sm w-full"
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
                  </>
                ) : (
                  /* Non-winner - ended auction */
                  <p className="text-sm text-gray-400 text-center">
                    Auction has ended
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Marketplace Section - Show only if auction ended and NFT exists */}
        {auctionData.isEnded && auctionData.nftTokenId && (
          <div className="my-6 md:my-12 w-full">
            <center className="my-6 md:my-8">
              <TextHeading
                className="text-xl md:text-h2"
                title="NFT Marketplace"
              />
              <p className="text-sm text-gray-400 mt-2">
                Trade this NFT using {auctionData.sellerName || 'creator'}'s tokens before the meeting starts
              </p>
            </center>
            <div className="w-full flex items-center justify-center my-6 md:my-8">
              <div className="w-[90%] md:w-[80%] max-w-6xl">
                {(() => {
                  // FIX: auctionData.endTime is meeting END time, not auction end time!
                  // We need to use a time in the past for auctionEndTime
                  const now = Math.floor(Date.now() / 1000);
                  const meetingStartTime = auctionData.startTime; // Meeting start (22:00)
                  const auctionEndTime = Math.min(now - 3600, meetingStartTime - 3600); // At least 1 hour ago
                  
                  console.log('🔍 [EVENT PAGE] Marketplace Timestamps:', {
                    now,
                    nowDate: new Date(now * 1000).toLocaleString(),
                    auctionEndTime,
                    auctionEndDate: new Date(auctionEndTime * 1000).toLocaleString(),
                    meetingStartTime,
                    meetingStartDate: new Date(meetingStartTime * 1000).toLocaleString(),
                    meetingEndTime: auctionData.endTime,
                    meetingEndDate: new Date(auctionData.endTime * 1000).toLocaleString(),
                    shouldBeActive: now >= auctionEndTime && now < meetingStartTime,
                    hoursUntilMeeting: ((meetingStartTime - now) / 3600).toFixed(2)
                  });
                  
                  return (
                    <MarketplaceSection
                      tokenId={auctionData.nftTokenId.toString()}
                      auctionId={auctionData.id.toString()}
                      auctionEndTime={auctionEndTime}
                      meetingStartTime={meetingStartTime}
                      creatorToken={{
                        hasToken: false,
                        tokenAddress: undefined,
                        name: undefined,
                        symbol: undefined,
                        tokenName: undefined,
                        totalSupply: undefined,
                        tokensInContract: undefined
                      }}
                      creatorAddress={auctionData.host}
                      userAddress={account.embedded?.wallets?.[0]?.address || null}
                      nftOwnerAddress={auctionData.highestBidder}
                      isConnected={account.isConnected && isLoggedIn}
                    />
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        <div className="my-6 md:my-12 w-full">
          <center className="my-6 md:my-8">
            <TextHeading
              className="text-xl md:text-h2"
              title="Transaction History"
            />
          </center>
          <div className="w-full flex items-center justify-center my-6 md:my-8">
            <div className="w-[90%] md:w-[70%]">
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
              currentBid={auctionData.highestBid}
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
        auctionData={auctionModalData || undefined}
      />

      {/* Share Modal */}
      <ShareModal 
        isOpen={isShareModalOpen}
        onClose={handleCloseShareModal}
        auctionData={auctionData ? {
          id: auctionData.id,
          eventTitle: auctionData.eventName || `Event #${auctionData.id}`,
          sellerName: auctionData.sellerName || "Host",
          eventDate: auctionData.dateOfEvent || new Date().toISOString().split('T')[0],
          eventTime: `${auctionData.startTime || "00:00"} - ${auctionData.endTime || "01:00"}`,
          floorPrice: auctionData.reservePrice,
          currentBid: auctionData.highestBid,
          profileImage: auctionData.profileImage || "/assets/home-page/person.png"

        } : undefined}
      />

      {/* NFT Burn Modal - Winner Flow */}
      <NFTBurnModal
        isOpen={isNFTBurnModalOpen}
        onClose={() => setIsNFTBurnModalOpen(false)}
        nft={selectedNFT}
        userWallet={account.embedded?.wallets?.[0]?.address || ''}
        onSuccess={handleNFTBurnSuccess}
      />

      {/* Creator Meeting Access Modal - Host Flow */}
      <CreatorMeetingAccessModal
        isOpen={isCreatorMeetingModalOpen}
        onClose={() => setIsCreatorMeetingModalOpen(false)}
        auctionId={auctionData?.id.toString() || ''}
        auctionTitle={auctionData?.eventName || `Event #${auctionData?.id}`}
      />
    </div>

  );
};

export default HostEventDetails;
