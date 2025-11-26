/**
 * 🚀 NFT BURN SERVICE - Professional NFT Gating Integration
 * 
 * This service handles the complete NFT burning flow for meeting access:
 * 1. Check NFT burn eligibility
 * 2. Burn NFT on blockchain
 * 3. Get meeting access after burn
 * 4. Handle all error cases
 */

import { apiService } from './api-service';
import { MeetingAuctionService } from './contract/meeting-auction-service';

export interface BurnResult {
  success: boolean;
  transactionHash?: string;
  tokenId?: string;
  auctionId?: string;
  error?: string;
}

export interface MeetingAccess {
  success: boolean;
  meetingUrl?: string;
  token?: string;
  meeting?: any;
  error?: string;
}

export interface BurnableNFT {
  tokenId: string;
  auctionId: string;
  contract: string;
  meetingReady: boolean;
  imageUrl?: string;
  name?: string;
}

class NFTBurnService {
  private static instance: NFTBurnService;

  private constructor() {
    // Constructor intentionally empty - using MeetingAuctionService for blockchain interactions
  }

  public static getInstance(): NFTBurnService {
    if (!NFTBurnService.instance) {
      NFTBurnService.instance = new NFTBurnService();
    }
    return NFTBurnService.instance;
  }

  /**
   * Get user's burnable NFTs
   */
  public async getBurnableNFTs(userWallet: string): Promise<BurnableNFT[]> {
    try {
      console.log('🔍 NFTBurnService: Getting burnable NFTs for wallet:', userWallet);
      
      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      
      const response = await fetch(`api/contract/nfts/${userWallet}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      
      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Failed to get NFTs');
      }

      const burnableNFTs: BurnableNFT[] = [];
      
      // Check each NFT for burn eligibility
      for (const nft of data.nfts || []) {
        try {
          const canBurn = await this.checkCanBurnNFT(nft.tokenId, userWallet);
          
          if (canBurn.canBurn) {
            burnableNFTs.push({
              tokenId: nft.tokenId,
              auctionId: canBurn.auctionId || '',
              contract: nft.contract || (() => { const { env } = require('./env-config'); return env.getBetaContractAddress(); })(),
              meetingReady: canBurn.meetingReady || false,
              imageUrl: nft.imageUrl,
              name: nft.name || `NFT #${nft.tokenId}`
            });
          }
        } catch (error) {
          console.warn(`Failed to check NFT ${nft.tokenId}:`, error);
        }
      }
      
      console.log(`✅ NFTBurnService: Found ${burnableNFTs.length} burnable NFTs`);
      return burnableNFTs;
      
    } catch (error) {
      console.error('❌ NFTBurnService: Failed to get burnable NFTs:', error);
      return [];
    }
  }

  /**
   * Check if specific NFT can be burned
   */
  public async checkCanBurnNFT(tokenId: string, userWallet: string): Promise<{
    canBurn: boolean;
    reason?: string;
    auctionId?: string;
    meetingReady?: boolean;
  }> {
    try {
      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      
      const response = await fetch(`api/contract/can-burn/${tokenId}/${userWallet}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      
      const data = await response.json();
      return data;
      
    } catch (error) {
      console.error('❌ NFTBurnService: Failed to check burn eligibility:', error);
      return { 
        canBurn: false, 
        reason: 'Check failed' 
      };
    }
  }

  /**
   * Burn NFT for meeting access using Para wallet (same pattern as create auction and place bid)
   */
  public async burnNFTForMeeting(tokenId: string, auctionId: string): Promise<BurnResult> {
    try {
      console.log(`🔥 NFTBurnService: Starting NFT burn for token ${tokenId}...`);
      
      // Get MeetingAuctionService instance (uses Para wallet, same as create auction and bidding)
      const contractService = MeetingAuctionService.getInstance('ARBITRUM_SEPOLIA');
      
      if (!contractService) {
        throw new Error('Contract service not initialized. Please ensure Para wallet is connected.');
      }

      // Call burnNFTForMeeting using Para wallet (same pattern as createAuction and placeBid)
      console.log(`🔥 NFTBurnService: Calling burnNFTForMeeting(${tokenId}) via Para wallet...`);
      const receipt = await contractService.burnNFTForMeeting(BigInt(tokenId));
      
      console.log('🔍 NFTBurnService: Full receipt object:', receipt);
      console.log('✅ NFTBurnService: Burn transaction confirmed:', receipt.transactionHash);
      
      // Extract transaction hash from logs if receipt.transactionHash is undefined
      let actualTransactionHash = receipt.transactionHash;
      if (!actualTransactionHash && receipt.logs && receipt.logs.length > 0) {
        // Try to get transaction hash from the first log
        actualTransactionHash = receipt.logs[0].transactionHash;
        console.log('🔍 NFTBurnService: Using transaction hash from logs:', actualTransactionHash);
      }
      
      if (!actualTransactionHash) {
        console.error('❌ NFTBurnService: No transaction hash found in receipt or logs');
        throw new Error('Transaction hash not found in receipt');
      }
      
      return {
        success: true,
        transactionHash: actualTransactionHash,
        tokenId: tokenId,
        auctionId: auctionId
      };
      
    } catch (error: any) {
      console.error('❌ NFTBurnService: Failed to burn NFT:', error);
      return {
        success: false,
        error: error.message || 'Failed to burn NFT'
      };
    }
  }

  /**
   * Check winner access status before burning NFT
   * Following the flow from COMPLETE_MEETING_ACCESS_FLOW.md
   */
  public async checkWinnerAccess(auctionId: string, userWallet?: string): Promise<{
    success: boolean;
    requiresBurn: boolean;
    meetingExists: boolean;
    nftTokenId?: string;
    meeting?: any;
    error?: string;
  }> {
    try {
      console.log(`🔍 NFTBurnService: Checking winner access for auction ${auctionId}...`);

      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;

      // Debug: Check if token exists and log it
      if (!authToken) {
        console.error('❌ NFTBurnService: No auth token found in localStorage');
        throw new Error('Authentication token not found. Please reconnect your wallet.');
      }

      console.log(`🔑 NFTBurnService: Auth token exists: ${authToken.substring(0, 20)}...`);
      console.log(`🔑 NFTBurnService: Token length: ${authToken.length}`);
      console.log(`🔑 NFTBurnService: Token parts: ${authToken.split('.').length}`);

      // Include wallet address in request body as backend requires it
      const requestBody: any = { auctionId };
      if (userWallet) {
        requestBody.walletAddress = userWallet;
        console.log(`🔑 NFTBurnService: Including wallet address: ${userWallet}`);
      }

      const { env } = require('./env-config');
      const backendUrl = env.getBackendUrl();
      
      console.log(`📡 NFTBurnService: Calling ${backendUrl}/api/meetings/access-winner`);
      console.log(`📦 NFTBurnService: Request body:`, requestBody);

      const response = await fetch(`${backendUrl}/api/meetings/access-winner`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(requestBody)
      });
      
      console.log(`📨 NFTBurnService: Response status: ${response.status}`);

      const data = await response.json();
      console.log(`📨 NFTBurnService: Response data:`, data);

      if (!response.ok) {
        // Handle specific error cases
        if (data.error && data.error.includes('already been burned')) {
          return {
            success: true,
            requiresBurn: false,
            meetingExists: true,
            meeting: data.meeting || null,
            error: 'NFT has already been burned. Meeting may already exist.'
          };
        }

        // Log detailed error for debugging
        console.error('❌ NFTBurnService: Error response:', {
          status: response.status,
          error: data.error,
          hint: data.hint,
          fullResponse: data
        });

        // Return helpful error message
        const errorMessage = data.hint
          ? `${data.error}: ${data.hint}`
          : data.error || 'Failed to check winner access';

        throw new Error(errorMessage);
      }
      
      console.log('✅ NFTBurnService: Winner access check complete:', data);
      return {
        success: true,
        requiresBurn: data.requiresBurn,
        meetingExists: data.meetingExists,
        nftTokenId: data.nftTokenId,
        meeting: data.meeting
      };
      
    } catch (error: any) {
      console.error('❌ NFTBurnService: Failed to check winner access:', error);
      return {
        success: false,
        requiresBurn: false,
        meetingExists: false,
        error: error.message || 'Failed to check winner access'
      };
    }
  }

  /**
   * Get meeting access after NFT burn
   * Following the flow from COMPLETE_MEETING_ACCESS_FLOW.md Step 3
   */
  public async getMeetingAccess(auctionId: string, tokenId: string, burnTransactionHash: string): Promise<MeetingAccess> {
    try {
      console.log(`🎥 NFTBurnService: Getting meeting access for auction ${auctionId}...`);
      
      const authToken = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
      const { env } = require('./env-config');
      const backendUrl = env.getBackendUrl();
      
      const response = await fetch(`${backendUrl}/api/meetings/burn-nft-access`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({
          auctionId: auctionId,
          burnTxHash: burnTransactionHash,
          tokenId: tokenId
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get meeting access');
      }
      
      if (data.success) {
        console.log('✅ NFTBurnService: Meeting access granted');
        return {
          success: true,
          meetingUrl: data.meeting?.url,
          token: data.meeting?.token,
          meeting: data.meeting
        };
      } else {
        throw new Error(data.error || 'Failed to get meeting access');
      }
      
    } catch (error: any) {
      console.error('❌ NFTBurnService: Failed to get meeting access:', error);
      return {
        success: false,
        error: error.message || 'Failed to get meeting access'
      };
    }
  }

  /**
   * Complete NFT burn and meeting access flow
   * Following the complete flow from COMPLETE_MEETING_ACCESS_FLOW.md
   *
   * Flow:
   * 1. Check winner access (Step 1)
   * 2. Burn NFT on blockchain (Step 2)
   * 3. Verify burn and create meeting (Step 3)
   * 4. Return meeting URL for joining (Step 4)
   */
  public async burnNFTAndGetMeetingAccess(tokenId: string, auctionId: string, userWallet?: string): Promise<{
    success: boolean;
    meetingUrl?: string;
    token?: string;
    meeting?: any;
    error?: string;
  }> {
    try {
      console.log(`🚀 NFTBurnService: Starting complete burn and meeting flow for auction ${auctionId}...`);

      // Step 1: Check winner access status
      console.log('📋 Step 1: Checking winner access...');
      const accessCheck = await this.checkWinnerAccess(auctionId, userWallet);
      
      if (!accessCheck.success) {
        return {
          success: false,
          error: accessCheck.error || 'Failed to verify winner access'
        };
      }

      // If meeting already exists, return it directly
      if (accessCheck.meetingExists && accessCheck.meeting) {
        console.log('✅ Meeting already exists, returning meeting access');
        return {
          success: true,
          meetingUrl: accessCheck.meeting.url,
          token: accessCheck.meeting.token,
          meeting: accessCheck.meeting
        };
      }

      // If NFT has already been burned, check if meeting exists
      if (accessCheck.error && accessCheck.error.includes('already been burned')) {
        console.log('⚠️ NFT has already been burned, checking for existing meeting...');
        
        // Try to get existing meeting access
        try {
          const existingMeeting = await this.getMeetingAccess(auctionId, tokenId, 'already-burned');
          if (existingMeeting.success) {
            console.log('✅ Found existing meeting after NFT burn');
            return {
              success: true,
              meetingUrl: existingMeeting.meetingUrl,
              token: existingMeeting.token,
              meeting: existingMeeting.meeting
            };
          }
        } catch (error) {
          console.log('❌ No existing meeting found after NFT burn');
        }
        
        return {
          success: false,
          error: 'NFT has already been burned but no meeting found. Please contact support.'
        };
      }

      // If burn is not required, something is wrong
      if (!accessCheck.requiresBurn) {
        return {
          success: false,
          error: 'NFT burn not required or not available'
        };
      }

      // Step 2: Burn NFT on blockchain
      console.log('🔥 Step 2: Burning NFT on blockchain...');
      const burnResult = await this.burnNFTForMeeting(tokenId, auctionId);
      
      if (!burnResult.success) {
        return {
          success: false,
          error: burnResult.error || 'Failed to burn NFT on blockchain'
        };
      }

      console.log('✅ NFT burned successfully, transaction hash:', burnResult.transactionHash);

      // Step 3: Verify burn and create meeting
      console.log('🎬 Step 3: Verifying burn and creating meeting...');
      const meetingResult = await this.getMeetingAccess(
        auctionId, 
        tokenId, 
        burnResult.transactionHash!
      );

      if (meetingResult.success) {
        console.log('✅ Complete flow successful - Meeting created!');
        return {
          success: true,
          meetingUrl: meetingResult.meetingUrl,
          token: meetingResult.token,
          meeting: meetingResult.meeting
        };
      } else {
        return {
          success: false,
          error: meetingResult.error || 'Failed to create meeting after burn'
        };
      }
      
    } catch (error: any) {
      console.error('❌ NFTBurnService: Complete flow failed:', error);
      return {
        success: false,
        error: error.message || 'Complete flow failed'
      };
    }
  }
}

// Export singleton instance
export const nftBurnService = NFTBurnService.getInstance();
