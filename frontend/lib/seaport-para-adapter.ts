/**
 * Para Wallet Adapter for Seaport
 * 
 * Bridges Para wallet with Seaport SDK for transaction signing and approvals.
 * Handles NFT and token approvals, balance checks, and order signing.
 */

import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
import { ethers } from 'ethers';
import type { TransactionReceipt, TransactionRequest } from 'ethers';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export type Address = `0x${string}`;

export interface OrderComponents {
  offerer: string;
  zone: string;
  offer: OfferItem[];
  consideration: ConsiderationItem[];
  orderType: number;
  startTime: number;
  endTime: number;
  zoneHash: string;
  salt: string;
  conduitKey: string;
  counter: number;
}

export interface OfferItem {
  itemType: number;
  token: string;
  identifierOrCriteria: string;
  startAmount: string;
  endAmount: string;
}

export interface ConsiderationItem {
  itemType: number;
  token: string;
  identifierOrCriteria: string;
  startAmount: string;
  endAmount: string;
  recipient: string;
}

export interface Signature {
  v: number;
  r: string;
  s: string;
}

// ============================================================================
// CONTRACT ABIs
// ============================================================================

const ERC721_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'to', type: 'address' },
      { name: 'tokenId', type: 'uint256' }
    ],
    outputs: []
  },
  {
    name: 'setApprovalForAll',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'operator', type: 'address' },
      { name: 'approved', type: 'bool' }
    ],
    outputs: []
  },
  {
    name: 'getApproved',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }]
  },
  {
    name: 'isApprovedForAll',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'operator', type: 'address' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'ownerOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'tokenId', type: 'uint256' }],
    outputs: [{ name: '', type: 'address' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  }
];

const ERC20_ABI = [
  {
    name: 'approve',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'spender', type: 'address' },
      { name: 'amount', type: 'uint256' }
    ],
    outputs: [{ name: '', type: 'bool' }]
  },
  {
    name: 'allowance',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'owner', type: 'address' },
      { name: 'spender', type: 'address' }
    ],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'balanceOf',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'account', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }]
  },
  {
    name: 'decimals',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ name: '', type: 'uint8' }]
  }
];

// ============================================================================
// PARA SEAPORT ADAPTER
// ============================================================================

export class ParaSeaportAdapter {
  private paraClient: any;
  private walletId: string | null = null;
  private provider: ethers.JsonRpcProvider;
  private signer: ParaEthersSigner | null = null;
  private address: Address | null = null;

  constructor(rpcUrl: string) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
  }

  // ============================================================================
  // WALLET CONNECTION
  // ============================================================================

  /**
   * Connect Para wallet and initialize signer
   * 
   * @param paraClient - Para client instance
   * @param walletId - EVM wallet ID from Para
   * @throws Error if wallet connection fails
   */
  async connect(paraClient: any, walletId: string): Promise<void> {
    if (!paraClient) {
      throw new Error('Para client is required');
    }

    if (!walletId) {
      throw new Error('Wallet ID is required');
    }

    this.paraClient = paraClient;
    this.walletId = walletId;

    // Create Para-enabled signer
    const baseSigner = new ParaEthersSigner(paraClient, this.provider, walletId);

    // Get wallet address - store BOTH lowercase and checksummed versions
    const rawAddress = await baseSigner.getAddress();
    const lowercaseAddress = rawAddress.toLowerCase();
    const checksummedAddress = ethers.getAddress(rawAddress); // EIP-55 checksum

    // Store checksummed version (OpenSea SDK expects this)
    this.address = checksummedAddress as Address;

    console.log('🔍 [DEBUG] Address formats:', {
      raw: rawAddress,
      lowercase: lowercaseAddress,
      checksummed: checksummedAddress,
      stored: this.address
    });

    // Wrap the signer to override getAddress() and provider.listAccounts()
    // This ensures the OpenSea SDK's account validation works correctly
    this.signer = new Proxy(baseSigner, {
      get: (target, prop) => {
        // Override getAddress to return checksummed address
        if (prop === 'getAddress') {
          console.log('🔍 [DEBUG] Signer.getAddress() called, returning:', this.address);
          return async () => this.address;
        }

        // Override provider - DON'T wrap in Proxy as it breaks ethers v6 instanceof checks
        // Just return the original provider, ethers will handle it correctly
        if (prop === 'provider') {
          const originalProvider = (target as any).provider;

          // If listAccounts exists on the provider, override it directly
          if (originalProvider && typeof originalProvider.listAccounts === 'function') {
            originalProvider.listAccounts = async () => {
              console.log('🔍 [DEBUG] Provider.listAccounts() called');
              const accounts = [this.address]; // Return checksummed address
              console.log('🔍 [DEBUG] Provider.listAccounts() returning:', accounts);
              return accounts;
            };
          }

          return originalProvider;
        }

        return (target as any)[prop];
      }
    }) as ParaEthersSigner;

    console.log('✅ Para wallet connected for Seaport:', this.address);
    console.log('   (Using EIP-55 checksummed address format)');
  }

  /**
   * Disconnect wallet and clear state
   */
  disconnect(): void {
    this.paraClient = null;
    this.walletId = null;
    this.signer = null;
    this.address = null;
    console.log('🔌 Para wallet disconnected from Seaport');
  }

  /**
   * Check if wallet is connected
   * 
   * @returns true if wallet is connected
   */
  isConnected(): boolean {
    return !!(this.signer && this.address && this.walletId);
  }

  /**
   * Get connected wallet address
   * 
   * @returns Wallet address
   * @throws Error if wallet is not connected
   */
  getAddress(): Address {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }
    return this.address;
  }

  /**
   * Get Para ethers signer
   * 
   * @returns ParaEthersSigner instance
   * @throws Error if wallet is not connected
   */
  getSigner(): ParaEthersSigner {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }
    return this.signer;
  }

  /**
   * Get blockchain provider
   * 
   * @returns JsonRpcProvider instance
   */
  getProvider(): ethers.JsonRpcProvider {
    return this.provider;
  }

  // ============================================================================
  // TRANSACTION SIGNING
  // ============================================================================

  /**
   * Sign a message with the connected wallet
   * 
   * @param message - Message to sign
   * @returns Signature string
   * @throws Error if wallet is not connected or signing fails
   */
  async signMessage(message: string): Promise<string> {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }

    try {
      const signature = await this.signer.signMessage(message);
      console.log('✅ Message signed');
      return signature;
    } catch (error: any) {
      console.error('❌ Failed to sign message:', error);
      throw new Error(`Message signing failed: ${error.message}`);
    }
  }

  /**
   * Sign Seaport order components
   * 
   * @param orderComponents - Order components to sign
   * @returns Signature object with v, r, s
   * @throws Error if signing fails
   */
  async signOrder(orderComponents: OrderComponents): Promise<Signature> {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }

    try {
      // Create EIP-712 typed data for Seaport order
      const domain = {
        name: 'Seaport',
        version: '1.6',
        chainId: (await this.provider.getNetwork()).chainId,
        verifyingContract: orderComponents.zone // Seaport contract address
      };

      const types = {
        OrderComponents: [
          { name: 'offerer', type: 'address' },
          { name: 'zone', type: 'address' },
          { name: 'offer', type: 'OfferItem[]' },
          { name: 'consideration', type: 'ConsiderationItem[]' },
          { name: 'orderType', type: 'uint8' },
          { name: 'startTime', type: 'uint256' },
          { name: 'endTime', type: 'uint256' },
          { name: 'zoneHash', type: 'bytes32' },
          { name: 'salt', type: 'uint256' },
          { name: 'conduitKey', type: 'bytes32' },
          { name: 'counter', type: 'uint256' }
        ],
        OfferItem: [
          { name: 'itemType', type: 'uint8' },
          { name: 'token', type: 'address' },
          { name: 'identifierOrCriteria', type: 'uint256' },
          { name: 'startAmount', type: 'uint256' },
          { name: 'endAmount', type: 'uint256' }
        ],
        ConsiderationItem: [
          { name: 'itemType', type: 'uint8' },
          { name: 'token', type: 'address' },
          { name: 'identifierOrCriteria', type: 'uint256' },
          { name: 'startAmount', type: 'uint256' },
          { name: 'endAmount', type: 'uint256' },
          { name: 'recipient', type: 'address' }
        ]
      };

      // Sign typed data
      const signature = await this.signer.signTypedData(domain, types, orderComponents);

      // Parse signature into v, r, s components
      const sig = ethers.Signature.from(signature);

      return {
        v: sig.v,
        r: sig.r,
        s: sig.s
      };
    } catch (error: any) {
      console.error('❌ Failed to sign order:', error);
      throw new Error(`Order signing failed: ${error.message}`);
    }
  }

  /**
   * Send transaction (alias for signTransaction for compatibility)
   * 
   * @param tx - Transaction request
   * @returns Transaction response
   * @throws Error if transaction fails
   */
  async sendTransaction(tx: TransactionRequest): Promise<ethers.TransactionResponse> {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }

    try {
      const txResponse = await this.signer.sendTransaction(tx);
      console.log('📝 Transaction sent:', txResponse.hash);
      return txResponse;
    } catch (error: any) {
      console.error('❌ Transaction failed:', error);
      throw new Error(`Transaction failed: ${error.message}`);
    }
  }

  /**
   * Sign and send transaction (returns transaction hash)
   * 
   * @param tx - Transaction request
   * @returns Transaction hash
   * @throws Error if transaction fails
   */
  async signTransaction(tx: TransactionRequest): Promise<string> {
    const txResponse = await this.sendTransaction(tx);
    return txResponse.hash;
  }

  // ============================================================================
  // NFT APPROVALS
  // ============================================================================

  /**
   * Approve NFT for Seaport contract
   * 
   * @param nftAddress - NFT contract address
   * @param tokenId - Token ID to approve
   * @param seaportAddress - Seaport contract address
   * @returns Transaction receipt
   * @throws Error if approval fails
   */
  async approveNFT(
    nftAddress: Address,
    tokenId: string,
    seaportAddress: Address
  ): Promise<TransactionReceipt> {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }

    try {
      const nftContract = new ethers.Contract(nftAddress, ERC721_ABI, this.signer);

      // Use setApprovalForAll for better UX (approve all tokens at once)
      const tx = await nftContract.setApprovalForAll(seaportAddress, true);
      console.log('📝 NFT approval transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('✅ NFT approved for Seaport');

      return receipt;
    } catch (error: any) {
      console.error('❌ NFT approval failed:', error);
      throw new Error(`NFT approval failed: ${error.message}`);
    }
  }

  /**
   * Check if NFT is approved for Seaport
   * 
   * @param nftAddress - NFT contract address
   * @param tokenId - Token ID to check
   * @param seaportAddress - Seaport contract address
   * @returns true if approved
   */
  async checkNFTApproval(
    nftAddress: Address,
    tokenId: string,
    seaportAddress: Address
  ): Promise<boolean> {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }

    try {
      const nftContract = new ethers.Contract(nftAddress, ERC721_ABI, this.provider);

      // Check if operator is approved for all tokens
      const isApprovedForAll = await nftContract.isApprovedForAll(
        this.address,
        seaportAddress
      );

      if (isApprovedForAll) {
        return true;
      }

      // Check if specific token is approved
      const approvedAddress = await nftContract.getApproved(tokenId);
      return approvedAddress.toLowerCase() === seaportAddress.toLowerCase();
    } catch (error: any) {
      console.error('❌ Failed to check NFT approval:', error);
      return false;
    }
  }

  // ============================================================================
  // TOKEN APPROVALS
  // ============================================================================

  /**
   * Approve ERC20 tokens for Seaport contract
   * 
   * @param tokenAddress - Token contract address
   * @param amount - Amount to approve (in wei)
   * @param seaportAddress - Seaport contract address
   * @returns Transaction receipt
   * @throws Error if approval fails
   */
  async approveToken(
    tokenAddress: Address,
    amount: bigint,
    seaportAddress: Address
  ): Promise<TransactionReceipt> {
    if (!this.signer) {
      throw new Error('Wallet not connected');
    }

    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.signer);

      const tx = await tokenContract.approve(seaportAddress, amount);
      console.log('📝 Token approval transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('✅ Tokens approved for Seaport');

      return receipt;
    } catch (error: any) {
      console.error('❌ Token approval failed:', error);
      throw new Error(`Token approval failed: ${error.message}`);
    }
  }

  /**
   * Check if tokens are approved for Seaport
   * 
   * @param tokenAddress - Token contract address
   * @param amount - Amount to check (in wei)
   * @param seaportAddress - Seaport contract address
   * @returns true if sufficient allowance exists
   */
  async checkTokenApproval(
    tokenAddress: Address,
    amount: bigint,
    seaportAddress: Address
  ): Promise<boolean> {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }

    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);

      const allowance = await tokenContract.allowance(this.address, seaportAddress);

      return allowance >= amount;
    } catch (error: any) {
      console.error('❌ Failed to check token approval:', error);
      return false;
    }
  }

  // ============================================================================
  // BALANCE CHECKS
  // ============================================================================

  /**
   * Get NFT balance (number of tokens owned)
   * 
   * @param nftAddress - NFT contract address
   * @returns Array of token IDs owned (simplified - returns balance count)
   */
  async getNFTBalance(nftAddress: Address): Promise<string[]> {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }

    try {
      const nftContract = new ethers.Contract(nftAddress, ERC721_ABI, this.provider);

      const balance = await nftContract.balanceOf(this.address);

      // Note: ERC721 doesn't have a standard way to enumerate tokens
      // This returns the count as a string array for compatibility
      // In practice, you'd need to track token IDs separately or use enumerable extension
      return [balance.toString()];
    } catch (error: any) {
      console.error('❌ Failed to get NFT balance:', error);
      return [];
    }
  }

  /**
   * Get ERC20 token balance
   * 
   * @param tokenAddress - Token contract address
   * @returns Balance in wei
   */
  async getTokenBalance(tokenAddress: Address): Promise<bigint> {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }

    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);

      const balance = await tokenContract.balanceOf(this.address);

      return balance;
    } catch (error: any) {
      console.error('❌ Failed to get token balance:', error);
      return BigInt(0);
    }
  }

  /**
   * Get token decimals
   * 
   * @param tokenAddress - Token contract address
   * @returns Number of decimals
   */
  async getTokenDecimals(tokenAddress: Address): Promise<number> {
    try {
      const tokenContract = new ethers.Contract(tokenAddress, ERC20_ABI, this.provider);

      const decimals = await tokenContract.decimals();

      return Number(decimals);
    } catch (error: any) {
      console.error('❌ Failed to get token decimals:', error);
      return 18; // Default to 18 decimals
    }
  }

  /**
   * Check if address owns specific NFT
   * 
   * @param nftAddress - NFT contract address
   * @param tokenId - Token ID to check
   * @returns true if address owns the NFT
   */
  async ownsNFT(nftAddress: Address, tokenId: string): Promise<boolean> {
    if (!this.address) {
      throw new Error('Wallet not connected');
    }

    try {
      const nftContract = new ethers.Contract(nftAddress, ERC721_ABI, this.provider);

      const owner = await nftContract.ownerOf(tokenId);

      return owner.toLowerCase() === this.address.toLowerCase();
    } catch (error: any) {
      console.error('❌ Failed to check NFT ownership:', error);
      return false;
    }
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default ParaSeaportAdapter;
