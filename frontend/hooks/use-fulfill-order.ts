/**
 * useFulfillOrder Hook
 *
 * Hook for fulfilling Seaport orders (buying/selling NFTs).
 * Executes on-chain trade and notifies backend for tracking.
 */

'use client';

import { useState, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { fulfillOrder as notifyFulfillment, type Order, type FulfillmentData } from '@/lib/orderbook-api';
import { ParaSeaportAdapter } from '@/lib/seaport-para-adapter';
import { ethers } from 'ethers';
import { logError, logInfo } from '@/lib/error-logger';
import { toast } from 'sonner';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export interface FulfillOrderResult {
  transactionHash: string;
  blockNumber: number;
  success: boolean;
}

// ============================================================================
// HOOK
// ============================================================================

export function useFulfillOrder() {
  const { walletAddress, paraClient, accountData } = useAuth();
  const [isFulfilling, setIsFulfilling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fulfill an order (buy or accept offer)
   *
   * Steps:
   * 1. Validate wallet connection
   * 2. Approve tokens if needed (ERC20 for offers, NFT for listings)
   * 3. Execute Seaport fulfillOrder transaction
   * 4. Wait for transaction confirmation
   * 5. Notify backend of fulfillment
   * 6. Backend updates order status and broadcasts event
   */
  const fulfill = useCallback(
    async (order: Order): Promise<FulfillOrderResult | null> => {
      if (!walletAddress) {
        const errorMsg = 'Wallet not connected';
        setError(errorMsg);
        toast.error(errorMsg);
        return null;
      }

      if (!paraClient || !accountData) {
        const errorMsg = 'Para client not initialized';
        setError(errorMsg);
        toast.error(errorMsg);
        return null;
      }

      setIsFulfilling(true);
      setError(null);

      try {
        logInfo('Fulfilling order', 'useFulfillOrder', {
          orderHash: order.orderHash,
          orderType: order.orderType,
        });

        // Initialize wallet adapter
        const walletAdapter = new ParaSeaportAdapter(paraClient, accountData);

        // 1. Check and approve tokens if needed
        toast.loading('Checking approvals...');

        if (order.orderType === 'listing') {
          // Buyer needs to approve payment tokens
          const paymentTokenAddress = order.paymentToken as `0x${string}`;
          const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS as `0x${string}`;
          const priceInWei = BigInt(order.price);

          const isApproved = await walletAdapter.checkERC20Approval(
            paymentTokenAddress,
            seaportAddress,
            priceInWei
          );

          if (!isApproved) {
            toast.loading('Approving tokens...');
            await walletAdapter.approveERC20(paymentTokenAddress, seaportAddress, priceInWei);
            toast.success('Tokens approved!');
          }
        } else if (order.orderType === 'offer') {
          // Seller needs to approve NFT
          const nftContractAddress = order.nftContract as `0x${string}`;
          const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS as `0x${string}`;

          const isApproved = await walletAdapter.checkNFTApproval(
            nftContractAddress,
            order.tokenId,
            seaportAddress
          );

          if (!isApproved) {
            toast.loading('Approving NFT...');
            await walletAdapter.approveNFT(nftContractAddress, order.tokenId, seaportAddress);
            toast.success('NFT approved!');
          }
        }

        // 2. Build fulfillment transaction
        toast.loading('Preparing transaction...');

        const seaportAddress = process.env.NEXT_PUBLIC_SEAPORT_ADDRESS!;
        const seaportAbi = [
          {
            name: 'fulfillOrder',
            type: 'function',
            stateMutability: 'payable',
            inputs: [
              {
                name: 'order',
                type: 'tuple',
                components: [
                  { name: 'parameters', type: 'tuple' },
                  { name: 'signature', type: 'bytes' },
                ],
              },
              { name: 'fulfillerConduitKey', type: 'bytes32' },
            ],
            outputs: [{ name: 'fulfilled', type: 'bool' }],
          },
        ];

        const provider = new ethers.BrowserProvider(walletAdapter.getProvider());
        const signer = await provider.getSigner();
        const seaportContract = new ethers.Contract(seaportAddress, seaportAbi, signer);

        // 3. Execute fulfillOrder transaction
        toast.loading('Executing trade...');

        const orderStruct = {
          parameters: order.orderComponents,
          signature: order.signature,
        };

        const tx = await seaportContract.fulfillOrder(
          orderStruct,
          ethers.ZeroHash // fulfillerConduitKey (using default conduit)
        );

        logInfo('Transaction sent', 'useFulfillOrder', { txHash: tx.hash });
        toast.loading('Waiting for confirmation...');

        // 4. Wait for transaction confirmation
        const receipt = await tx.wait();

        logInfo('Transaction confirmed', 'useFulfillOrder', {
          txHash: receipt.hash,
          blockNumber: receipt.blockNumber,
        });

        toast.success('Transaction confirmed!');

        // 5. Notify backend of fulfillment
        toast.loading('Updating orderbook...');

        const fulfillmentData: FulfillmentData = {
          fulfiller: walletAddress,
          transactionHash: receipt.hash,
          blockNumber: receipt.blockNumber,
          amountPaid: order.price,
          platformFeePaid: order.platformFeeAmount,
        };

        await notifyFulfillment(order.orderHash, fulfillmentData);

        logInfo('Backend notified of fulfillment', 'useFulfillOrder', { orderHash: order.orderHash });
        toast.success('Order fulfilled successfully!');

        setIsFulfilling(false);
        return {
          transactionHash: receipt.hash,
          blockNumber: receipt.blockNumber,
          success: true,
        };
      } catch (err: any) {
        let errorMsg = err.message || 'Failed to fulfill order';

        // Handle common errors
        if (err.code === 'ACTION_REJECTED' || err.code === 4001) {
          errorMsg = 'Transaction rejected by user';
        } else if (err.message?.includes('insufficient')) {
          errorMsg = 'Insufficient balance';
        } else if (err.message?.includes('approval')) {
          errorMsg = 'Token approval failed';
        }

        logError('Failed to fulfill order', 'useFulfillOrder', { error: err });
        setError(errorMsg);
        toast.error(errorMsg);
        setIsFulfilling(false);
        return null;
      }
    },
    [walletAddress, paraClient, accountData]
  );

  return {
    fulfillOrder: fulfill,
    isFulfilling,
    error,
  };
}
