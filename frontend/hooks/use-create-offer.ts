/**
 * useCreateOffer Hook
 *
 * Hook for creating NFT offers using Seaport + Backend orderbook.
 * Combines on-chain order signing with off-chain order storage.
 */

'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { createOffer, type CreateOrderData } from '@/lib/orderbook-api';
import { OrderManager } from '@/lib/seaport-order-manager';
import { ParaSeaportAdapter } from '@/lib/seaport-para-adapter';
import { SeaportSigningService } from '@/lib/seaport-signing-service';
import { getCounterService } from '@/lib/seaport-counter-service';
import { para } from '@/lib/para';
import { ethers } from 'ethers';
import { logError, logInfo } from '@/lib/error-logger';
import { toast } from 'sonner';
import { env } from '@/lib/env-config';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface CreateOfferParams {
  nftContract: string;
  tokenId: string;
  paymentToken: string; // Creator token address
  amount: string; // Human-readable offer amount (e.g., "50.5")
  expirationDays: number; // Number of days until offer expires
}

export interface CreateOfferResult {
  orderHash: string;
  signature: string;
  success: boolean;
}

// ============================================================================
// HOOK
// ============================================================================

export function useCreateOffer() {
  const { walletAddress, account } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Create an offer order
   *
   * Steps:
   * 1. Validate wallet connection
   * 2. Build Seaport order using OrderManager
   * 3. Sign order with Para wallet
   * 4. Send signed order to backend API
   * 5. Backend validates and stores the order
   * 6. Backend broadcasts order creation via WebSocket
   */
  const createOfferOrder = useCallback(
    async (params: CreateOfferParams): Promise<CreateOfferResult | null> => {
      if (!walletAddress) {
        const errorMsg = 'Wallet not connected';
        setError(errorMsg);
        toast.error(errorMsg);
        return null;
      }

      // Get wallet ID from account structure
      const walletId = account.embedded.wallets[0]?.address;
      if (!walletId) {
        const errorMsg = 'Para wallet not initialized';
        setError(errorMsg);
        toast.error(errorMsg);
        return null;
      }

      setIsCreating(true);
      setError(null);

      try {
        logInfo('Creating offer order', 'useCreateOffer', params);

        // Get platform fee configuration
        const PLATFORM_FEE_BASIS_POINTS = parseInt(process.env.NEXT_PUBLIC_PLATFORM_FEE_BPS || '250');
        const PLATFORM_FEE_RECIPIENT = process.env.NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT;

        // Calculate expiration time
        const now = Math.floor(Date.now() / 1000);
        const expirationTime = now + params.expirationDays * 24 * 60 * 60;

        // Calculate platform fee
        const amountInWei = ethers.parseUnits(params.amount, 18); // Assuming 18 decimals
        const platformFeeAmount = (amountInWei * BigInt(PLATFORM_FEE_BASIS_POINTS)) / BigInt(10000);
        const totalAmount = amountInWei + platformFeeAmount;

        // 1. Initialize Para wallet adapter
        const rpcUrl = env.getArbitrumSepoliaRpcUrl();
        const walletAdapter = new ParaSeaportAdapter(rpcUrl);
        await walletAdapter.connect(para, walletId);

        // 2. Get provider and signer
        const provider = walletAdapter.getProvider();
        const signer = walletAdapter.getSigner();

        // 3. Fetch counter from Seaport contract
        const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS!;
        const counterService = getCounterService(seaportAddress, provider);
        const counter = await counterService.getCounter(walletAddress);

        logInfo('Counter fetched from Seaport', 'useCreateOffer', { counter });

        // 4. Build Seaport order
        const orderManager = new OrderManager('arbitrumSepolia');
        const orderComponents = await orderManager.buildOfferOrder({
          nftContract: params.nftContract as `0x${string}`,
          tokenId: params.tokenId,
          amount: params.amount,
          creatorToken: params.paymentToken as `0x${string}`,
          expirationTime,
          buyerAddress: walletAddress as `0x${string}`,
        });

        // Set the fetched counter
        orderComponents.counter = counter;

        logInfo('Order components built', 'useCreateOffer', { orderComponents });

        // 5. Sign order with proper EIP-712 signature
        const chainId = 421614; // Arbitrum Sepolia chain ID
        const signingService = new SeaportSigningService(chainId, seaportAddress);
        const { signature, orderHash } = await signingService.signOrder(signer, orderComponents);

        logInfo('Order signed with EIP-712', 'useCreateOffer', { signature, orderHash });

        // 6. Prepare order data for backend
        const orderData: CreateOrderData = {
          orderHash,
          orderType: 'offer',
          nftContract: params.nftContract,
          tokenId: params.tokenId,
          maker: walletAddress,
          taker: null,
          paymentToken: params.paymentToken,
          price: totalAmount.toString(), // Include platform fee in total
          priceDecimal: params.amount, // Original offer amount
          platformFeeAmount: PLATFORM_FEE_RECIPIENT ? platformFeeAmount.toString() : undefined,
          platformFeeRecipient: PLATFORM_FEE_RECIPIENT || undefined,
          startTime: orderComponents.startTime,
          endTime: orderComponents.endTime,
          orderComponents,
          signature,
        };

        // 7. Send to backend API
        await createOffer(orderData);

        logInfo('Offer created successfully', 'useCreateOffer', { orderHash });
        toast.success('Offer created successfully!');

        setIsCreating(false);
        return {
          orderHash,
          signature,
          success: true,
        };
      } catch (err: any) {
        const errorMsg = err.message || 'Failed to create offer';
        logError('Failed to create offer', 'useCreateOffer', { error: err });
        setError(errorMsg);
        toast.error(errorMsg);
        setIsCreating(false);
        return null;
      }
    },
    [walletAddress, account]
  );

  return {
    createOffer: createOfferOrder,
    isCreating,
    error,
  };
}
