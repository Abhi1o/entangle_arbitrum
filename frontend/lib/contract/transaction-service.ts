import { ethers } from 'ethers';
import { ParaEthersSigner } from '@getpara/ethers-v6-integration';
import type { TransactionRequest, TransactionReceipt } from 'viem';
import type { ParaClient, ParaAccount } from './types';
import { ErrorFactory, ParaWalletError, TransactionError } from './errors';
import { getNetworkConfig, type SupportedNetwork } from './config';

/**
 * Transaction service for handling Para wallet transactions
 */
export class TransactionService {
  private paraClient: ParaClient;
  private accountData: ParaAccount;
  private network: SupportedNetwork;

  constructor(
    paraClient: ParaClient,
    accountData: ParaAccount,
    network: SupportedNetwork
  ) {
    this.paraClient = paraClient;
    this.accountData = accountData;
    this.network = network;
  }

  /**
   * Check if wallet is connected
   */
  isWalletConnected(): boolean {
    return !!(
      this.accountData?.isConnected && 
      this.accountData?.embedded?.wallets?.length > 0
    );
  }

  /**
   * Get wallet address
   */
  getWalletAddress(): string | null {
    return this.accountData?.embedded?.wallets?.[0]?.address || null;
  }

  /**
   * Sign and send transaction using Para wallet
   */
  async signAndSendTransaction(transaction: TransactionRequest): Promise<TransactionReceipt> {
    if (!this.isWalletConnected()) {
      throw ErrorFactory.create(
        'PARA_WALLET',
        'Wallet not connected',
        { operation: 'signAndSendTransaction' }
      );
    }

    const config = getNetworkConfig(this.network);

    try {
      console.log('🚀 Starting SIMPLIFIED transaction (like working example)...');

      // Create Para provider (same as working example)
      const ethersProvider = new ethers.JsonRpcProvider(config.rpcUrl);
      
      // Get wallet ID from account data
      const walletId = this.accountData.embedded?.wallets?.[0]?.id;
      if (!walletId) {
        throw ErrorFactory.create(
          'PARA_WALLET',
          'Wallet ID not found in account data',
          { operation: 'signAndSendTransaction' }
        );
      }
      
      // Create ParaEthersSigner with wallet ID (same as working example)
      const ethersSigner = new ParaEthersSigner(this.paraClient as any, ethersProvider, walletId);
      console.log('🔧 ParaEthersSigner created successfully with wallet ID:', walletId);
      
      // Create ethers contract with ParaEthersSigner (SAME AS WORKING EXAMPLE)
      const ethersContract = new ethers.Contract(
        config.contractAddress,
        [], // ABI will be provided by the calling service
        ethersSigner
      );
      
      console.log('📤 Using SIMPLIFIED approach - direct contract call like working example');
      
      // Decode transaction to get function name and args
      if (transaction.data) {
        try {
          // This will be handled by the calling service with proper ABI
          const tx = await ethersSigner.sendTransaction({
            to: transaction.to || config.contractAddress,
            data: transaction.data,
            value: transaction.value || BigInt(0)
          });
          
          console.log('✅ Transaction sent via direct contract call:', tx.hash);
          
          // Wait for confirmation
          const receipt = await tx.wait();
          console.log('✅ Transaction confirmed:', receipt?.hash);
          
          // Convert to Viem format
          return this.convertEthersReceiptToViem(receipt);
          
        } catch (error) {
          console.error('❌ Transaction failed:', error);
          throw ErrorFactory.create(
            'TRANSACTION',
            ErrorFactory.getUserFriendlyMessage(error as Error),
            { operation: 'signAndSendTransaction' },
            error as Error
          );
        }
      } else {
        throw ErrorFactory.create(
          'TRANSACTION',
          'No transaction data provided',
          { operation: 'signAndSendTransaction' }
        );
      }
      
    } catch (error) {
      if (error instanceof ParaWalletError || error instanceof TransactionError) {
        throw error;
      }
      
      throw ErrorFactory.create(
        'PARA_WALLET',
        ErrorFactory.getUserFriendlyMessage(error as Error),
        { operation: 'signAndSendTransaction' },
        error as Error
      );
    }
  }

  /**
   * Convert Ethers receipt to Viem receipt format
   */
  private convertEthersReceiptToViem(ethersReceipt: any): TransactionReceipt {
    return {
      transactionHash: ethersReceipt.transactionHash as `0x${string}`,
      status: ethersReceipt.status === 1 ? 'success' : 'reverted',
      blockNumber: BigInt(ethersReceipt.blockNumber),
      blockHash: ethersReceipt.blockHash as `0x${string}`,
      contractAddress: ethersReceipt.contractAddress as `0x${string}` | null,
      cumulativeGasUsed: BigInt(ethersReceipt.cumulativeGasUsed.toString()),
      effectiveGasPrice: BigInt(ethersReceipt.effectiveGasPrice?.toString() || '0'),
      from: ethersReceipt.from as `0x${string}`,
      gasUsed: BigInt(ethersReceipt.gasUsed.toString()),
      logs: ethersReceipt.logs.map((log: any) => ({
        address: log.address as `0x${string}`,
        topics: log.topics as [`0x${string}`, ...`0x${string}`[]],
        data: log.data as `0x${string}`,
        blockNumber: BigInt(log.blockNumber),
        transactionHash: log.transactionHash as `0x${string}`,
        transactionIndex: log.transactionIndex,
        blockHash: log.blockHash as `0x${string}`,
        logIndex: log.logIndex,
        removed: log.removed
      })),
      logsBloom: ethersReceipt.logsBloom as `0x${string}`,
      to: ethersReceipt.to as `0x${string}` | null,
      transactionIndex: ethersReceipt.transactionIndex,
      type: 'eip1559'
    };
  }

  /**
   * Create contract instance with Para signer
   */
  createContractInstance(abi: any[]) {
    const config = getNetworkConfig(this.network);
    const ethersProvider = new ethers.JsonRpcProvider(config.rpcUrl);
    
    // Get wallet ID from account data
    const walletId = this.accountData.embedded?.wallets?.[0]?.id;
    if (!walletId) {
      throw ErrorFactory.create(
        'PARA_WALLET',
        'Wallet ID not found in account data',
        { operation: 'createContractInstance' }
      );
    }
    
    const ethersSigner = new ParaEthersSigner(this.paraClient as any, ethersProvider, walletId);
    
    return new ethers.Contract(
      config.contractAddress,
      abi,
      ethersSigner
    );
  }
}
