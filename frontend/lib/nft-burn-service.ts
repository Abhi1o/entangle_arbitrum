/**
 * 🚀 NFT BURN SERVICE - Professional NFT Gating Integration
 * 
 * This service handles the complete NFT burning flow for meeting access:
 * 1. Check NFT burn eligibility
 * 2. Burn NFT on blockchain
 * 3. Get meeting access after burn
 * 4. Handle all error cases
 */

import { ethers } from 'ethers';
import { apiService } from './api-service';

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
  private contractAddress: string;
  private contractABI: any[];

  private constructor() {
    this.contractAddress = process.env.NEXT_PUBLIC_AUCTION_CONTRACT_ADDRESS || '';
    this.contractABI = [
      {
        "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
        "name": "burnNFTForMeeting",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
      },
      {
        "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
        "name": "ownerOf",
        "outputs": [{"internalType": "address", "name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function"
      },
      {
        "inputs": [{"internalType": "uint256", "name": "tokenId", "type": "uint256"}],
        "name": "nftUsedForMeeting",
        "outputs": [{"internalType": "bool", "name": "", "type": "bool"}],
        "stateMutability": "view",
        "type": "function"
      }
    ];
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
      
      const response = await fetch(`/api/contract/nfts/${userWallet}`, {
        headers: {
          'Authorization': `Bearer ${apiService.getAuthToken()}`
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
              auctionId: canBurn.auctionId,
              contract: nft.contract || this.contractAddress,
              meetingReady: canBurn.meetingReady,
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
      const response = await fetch(`/api/contract/can-burn/${tokenId}/${userWallet}`, {
        headers: {
          'Authorization': `Bearer ${apiService.getAuthToken()}`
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
   * Burn NFT for meeting access
   */
  public async burnNFTForMeeting(tokenId: string, auctionId: string): Promise<BurnResult> {
    try {
      console.log(`🔥 NFTBurnService: Starting NFT burn for token ${tokenId}...`);
      
      // Check if MetaMask is available
      if (!window.ethereum) {
        throw new Error('MetaMask not detected. Please install MetaMask.');
      }

      // Get provider and signer
      const provider = new ethers.providers.Web3Provider(window.ethereum);
      const signer = provider.getSigner();
      
      // Create contract instance
      const contract = new ethers.Contract(this.contractAddress, this.contractABI, signer);
      
      // Call burnNFTForMeeting function
      console.log(`🔥 NFTBurnService: Calling burnNFTForMeeting(${tokenId})...`);
      const tx = await contract.burnNFTForMeeting(tokenId);
      console.log('🔥 NFTBurnService: Burn transaction sent:', tx.hash);
      
      // Wait for transaction confirmation
      const receipt = await tx.wait();
      console.log('✅ NFTBurnService: Burn transaction confirmed:', receipt.transactionHash);
      
      return {
        success: true,
        transactionHash: receipt.transactionHash,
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
   * Get meeting access after NFT burn
   */
  public async getMeetingAccess(auctionId: string, tokenId: string, burnTransactionHash: string): Promise<MeetingAccess> {
    try {
      console.log(`🎥 NFTBurnService: Getting meeting access for auction ${auctionId}...`);
      
      const response = await fetch(`/api/meetings/join-gated/${auctionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiService.getAuthToken()}`
        },
        body: JSON.stringify({
          burnTransactionHash: burnTransactionHash,
          tokenId: tokenId
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        console.log('✅ NFTBurnService: Meeting access granted');
        return {
          success: true,
          meetingUrl: data.url,
          token: data.token,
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
   */
  public async burnNFTAndGetMeetingAccess(tokenId: string, auctionId: string): Promise<{
    success: boolean;
    meetingUrl?: string;
    token?: string;
    meeting?: any;
    error?: string;
  }> {
    try {
      console.log(`🚀 NFTBurnService: Starting complete burn and meeting flow...`);
      
      // Step 1: Burn NFT
      const burnResult = await this.burnNFTForMeeting(tokenId, auctionId);
      
      if (!burnResult.success) {
        return {
          success: false,
          error: burnResult.error || 'Failed to burn NFT'
        };
      }

      console.log('✅ NFTBurnService: NFT burned successfully, getting meeting access...');

      // Step 2: Get meeting access
      const meetingResult = await this.getMeetingAccess(
        auctionId, 
        tokenId, 
        burnResult.transactionHash!
      );

      if (meetingResult.success) {
        console.log('✅ NFTBurnService: Complete flow successful');
        return {
          success: true,
          meetingUrl: meetingResult.meetingUrl,
          token: meetingResult.token,
          meeting: meetingResult.meeting
        };
      } else {
        return {
          success: false,
          error: meetingResult.error || 'Failed to get meeting access'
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
