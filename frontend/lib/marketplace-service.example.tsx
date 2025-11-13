/**
 * MarketplaceService Usage Examples
 * 
 * This file demonstrates how to use the MarketplaceService in your React components.
 */

import { useEffect, useState } from 'react';
import MarketplaceService, {
  Listing,
  Offer,
  TradeHistory,
  TradingWindow,
  MarketplaceError,
  MarketplaceErrorCode
} from './marketplace-service';
import { useAuth } from '@/hooks/use-auth';
import { toast } from 'sonner';

// ============================================================================
// EXAMPLE 1: Initialize MarketplaceService
// ============================================================================

export function MarketplaceInitExample() {
  const [isReady, setIsReady] = useState(false);
  const marketplaceService = MarketplaceService.getInstance();

  useEffect(() => {
    const init = async () => {
      try {
        await marketplaceService.initialize();
        setIsReady(true);
        console.log('✅ Marketplace service ready');
      } catch (error) {
        console.error('❌ Failed to initialize marketplace:', error);
        toast.error('Failed to initialize marketplace');
      }
    };

    init();
  }, []);

  return (
    <div>
      {isReady ? (
        <p>Marketplace is ready!</p>
      ) : (
        <p>Initializing marketplace...</p>
      )}
    </div>
  );
}

// ============================================================================
// EXAMPLE 2: Create a Listing
// ============================================================================

export function CreateListingExample() {
  const { walletAddress } = useAuth();
  const [isListing, setIsListing] = useState(false);
  const marketplaceService = MarketplaceService.getInstance();

  const handleCreateListing = async () => {
    if (!walletAddress) {
      toast.error('Please connect your wallet');
      return;
    }

    setIsListing(true);
    try {
      const tokenId = '1'; // NFT token ID
      const price = '100'; // Price in creator tokens
      const creatorToken = '0x...' as `0x${string}`; // Creator token address
      const expiresAt = Math.floor(Date.now() / 1000) + 86400; // 24 hours from now

      const receipt = await marketplaceService.createListing(
        tokenId,
        price,
        creatorToken,
        expiresAt
      );

      toast.success('Listing created successfully!');
      console.log('Transaction receipt:', receipt);
    } catch (error) {
      if (error instanceof MarketplaceError) {
        switch (error.code) {
          case MarketplaceErrorCode.NOT_NFT_OWNER:
            toast.error('You do not own this NFT');
            break;
          case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
            toast.error('Trading window has expired');
            break;
          case MarketplaceErrorCode.USER_REJECTED:
            toast.info('Transaction cancelled');
            break;
          default:
            toast.error('Failed to create listing');
        }
      } else {
        toast.error('An unexpected error occurred');
      }
    } finally {
      setIsListing(false);
    }
  };

  return (
    <button onClick={handleCreateListing} disabled={isListing}>
      {isListing ? 'Creating Listing...' : 'List NFT for Sale'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 3: Make an Offer
// ============================================================================

export function MakeOfferExample() {
  const { walletAddress } = useAuth();
  const [isMakingOffer, setIsMakingOffer] = useState(false);
  const marketplaceService = MarketplaceService.getInstance();

  const handleMakeOffer = async () => {
    if (!walletAddress) {
      toast.error('Please connect your wallet');
      return;
    }

    setIsMakingOffer(true);
    try {
      const tokenId = '1'; // NFT token ID
      const amount = '50'; // Offer amount in creator tokens
      const creatorToken = '0x...' as `0x${string}`; // Creator token address
      const expiresAt = Math.floor(Date.now() / 1000) + 86400; // 24 hours from now

      // Check balance first
      const balance = await marketplaceService.checkCreatorTokenBalance(
        walletAddress as `0x${string}`,
        creatorToken
      );

      if (parseFloat(balance) < parseFloat(amount)) {
        toast.error('Insufficient token balance');
        return;
      }

      const receipt = await marketplaceService.makeOffer(
        tokenId,
        amount,
        creatorToken,
        expiresAt
      );

      toast.success('Offer made successfully!');
      console.log('Transaction receipt:', receipt);
    } catch (error) {
      if (error instanceof MarketplaceError) {
        switch (error.code) {
          case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
            toast.error('Insufficient token balance');
            break;
          case MarketplaceErrorCode.TRADING_WINDOW_EXPIRED:
            toast.error('Trading window has expired');
            break;
          case MarketplaceErrorCode.USER_REJECTED:
            toast.info('Transaction cancelled');
            break;
          default:
            toast.error('Failed to make offer');
        }
      } else {
        toast.error('An unexpected error occurred');
      }
    } finally {
      setIsMakingOffer(false);
    }
  };

  return (
    <button onClick={handleMakeOffer} disabled={isMakingOffer}>
      {isMakingOffer ? 'Making Offer...' : 'Make Offer'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 4: Buy Now
// ============================================================================

export function BuyNowExample() {
  const { walletAddress } = useAuth();
  const [isBuying, setIsBuying] = useState(false);
  const marketplaceService = MarketplaceService.getInstance();

  const handleBuyNow = async (listingId: string) => {
    if (!walletAddress) {
      toast.error('Please connect your wallet');
      return;
    }

    setIsBuying(true);
    try {
      const receipt = await marketplaceService.buyNow(listingId);

      toast.success('NFT purchased successfully!');
      console.log('Transaction receipt:', receipt);
    } catch (error) {
      if (error instanceof MarketplaceError) {
        switch (error.code) {
          case MarketplaceErrorCode.INSUFFICIENT_BALANCE:
            toast.error('Insufficient token balance');
            break;
          case MarketplaceErrorCode.LISTING_NOT_ACTIVE:
            toast.error('Listing is no longer active');
            break;
          case MarketplaceErrorCode.USER_REJECTED:
            toast.info('Transaction cancelled');
            break;
          default:
            toast.error('Failed to purchase NFT');
        }
      } else {
        toast.error('An unexpected error occurred');
      }
    } finally {
      setIsBuying(false);
    }
  };

  return (
    <button onClick={() => handleBuyNow('1')} disabled={isBuying}>
      {isBuying ? 'Purchasing...' : 'Buy Now'}
    </button>
  );
}

// ============================================================================
// EXAMPLE 5: Display Listing and Offers
// ============================================================================

export function MarketplaceDisplayExample({ tokenId }: { tokenId: string }) {
  const [listing, setListing] = useState<Listing | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [tradeHistory, setTradeHistory] = useState<TradeHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const marketplaceService = MarketplaceService.getInstance();

  useEffect(() => {
    const loadMarketplaceData = async () => {
      try {
        setLoading(true);

        // Load listing
        const listingData = await marketplaceService.getListing(tokenId);
        setListing(listingData);

        // Load offers
        const offersData = await marketplaceService.getOffers(tokenId);
        setOffers(offersData);

        // Load trade history
        const historyData = await marketplaceService.getTradeHistory(tokenId);
        setTradeHistory(historyData);
      } catch (error) {
        console.error('Failed to load marketplace data:', error);
        toast.error('Failed to load marketplace data');
      } finally {
        setLoading(false);
      }
    };

    loadMarketplaceData();
  }, [tokenId]);

  if (loading) {
    return <div>Loading marketplace data...</div>;
  }

  return (
    <div>
      {/* Listing Display */}
      {listing && (
        <div>
          <h3>Current Listing</h3>
          <p>Price: {listing.price} tokens</p>
          <p>Seller: {listing.seller}</p>
          <p>Expires: {new Date(listing.expiresAt * 1000).toLocaleString()}</p>
        </div>
      )}

      {/* Offers Display */}
      {offers.length > 0 && (
        <div>
          <h3>Active Offers ({offers.length})</h3>
          {offers.map((offer) => (
            <div key={offer.offerId}>
              <p>Amount: {offer.amount} tokens</p>
              <p>Buyer: {offer.buyer}</p>
              <p>Expires: {new Date(offer.expiresAt * 1000).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}

      {/* Trade History */}
      {tradeHistory.length > 0 && (
        <div>
          <h3>Trade History</h3>
          {tradeHistory.map((trade, index) => (
            <div key={index}>
              <p>Price: {trade.price} tokens</p>
              <p>Seller: {trade.seller}</p>
              <p>Buyer: {trade.buyer}</p>
              <p>Date: {new Date(trade.timestamp * 1000).toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// EXAMPLE 6: Real-time Event Listening
// ============================================================================

export function MarketplaceEventsExample({ tokenId }: { tokenId: string }) {
  const marketplaceService = MarketplaceService.getInstance();

  useEffect(() => {
    // Set up event listeners
    marketplaceService.setupEventListeners(
      {
        onListingCreated: (listing) => {
          console.log('New listing created:', listing);
          toast.success('New listing created!');
        },
        onOfferCreated: (offer) => {
          console.log('New offer created:', offer);
          toast.info('New offer received!');
        },
        onTradeExecuted: (trade) => {
          console.log('Trade executed:', trade);
          toast.success('Trade completed!');
        },
        onListingCancelled: (listingId) => {
          console.log('Listing cancelled:', listingId);
          toast.info('Listing cancelled');
        },
        onOfferCancelled: (offerId) => {
          console.log('Offer cancelled:', offerId);
          toast.info('Offer cancelled');
        }
      },
      tokenId // Optional: filter events by tokenId
    );

    // Cleanup on unmount
    return () => {
      marketplaceService.removeEventListeners();
    };
  }, [tokenId]);

  return <div>Listening for marketplace events...</div>;
}

// ============================================================================
// EXAMPLE 7: Trading Window Display
// ============================================================================

export function TradingWindowExample({
  auctionEndTime,
  meetingStartTime
}: {
  auctionEndTime: number;
  meetingStartTime: number;
}) {
  const [tradingWindow, setTradingWindow] = useState<TradingWindow | null>(null);
  const marketplaceService = MarketplaceService.getInstance();

  useEffect(() => {
    const loadTradingWindow = async () => {
      try {
        const window = await marketplaceService.getTradingWindow(
          auctionEndTime,
          meetingStartTime
        );
        setTradingWindow(window);
      } catch (error) {
        console.error('Failed to load trading window:', error);
      }
    };

    loadTradingWindow();

    // Update every minute
    const interval = setInterval(loadTradingWindow, 60000);
    return () => clearInterval(interval);
  }, [auctionEndTime, meetingStartTime]);

  if (!tradingWindow) {
    return <div>Loading trading window...</div>;
  }

  const hours = Math.floor(tradingWindow.timeRemaining / (1000 * 60 * 60));
  const minutes = Math.floor((tradingWindow.timeRemaining % (1000 * 60 * 60)) / (1000 * 60));

  return (
    <div>
      <h3>Trading Window</h3>
      {tradingWindow.isActive ? (
        <p>
          Time Remaining: {hours}h {minutes}m
        </p>
      ) : (
        <p>Trading window has expired</p>
      )}
      <p>Reason: {tradingWindow.reason}</p>
    </div>
  );
}
