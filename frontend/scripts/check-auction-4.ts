/**
 * Script to check auction #4 status on Arbitrum Sepolia blockchain
 */

import { createPublicClient, http } from 'viem';
import { arbitrumSepolia } from 'viem/chains';
import { MEETING_AUCTION_ABI } from '../lib/contract/abi';

const CONTRACT_ADDRESS = '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486' as `0x${string}`;
const RPC_URL = 'https://sepolia-rollup.arbitrum.io/rpc';

async function checkAuction4() {
  console.log('🔍 Checking Auction #4 on Arbitrum Sepolia');
  console.log('📍 Contract Address:', CONTRACT_ADDRESS);
  console.log('🌐 RPC URL:', RPC_URL);
  console.log('');

  // Create public client
  const publicClient = createPublicClient({
    chain: arbitrumSepolia,
    transport: http(RPC_URL)
  });

  try {
    // Get current block number
    const currentBlock = await publicClient.getBlockNumber();
    console.log('📦 Current Block Number:', currentBlock.toString());
    console.log('');

    // Read auction data
    const auctionData = await publicClient.readContract({
      address: CONTRACT_ADDRESS,
      abi: MEETING_AUCTION_ABI,
      functionName: 'auctions',
      args: [BigInt(4)]
    }) as any;

    console.log('📊 Auction #4 Data:');
    console.log('  ID:', auctionData[0]?.toString());
    console.log('  Host:', auctionData[1]);
    console.log('  Start Block:', auctionData[2]?.toString());
    console.log('  End Block:', auctionData[3]?.toString());
    console.log('  Duration:', auctionData[4]?.toString());
    console.log('  Reserve Price (wei):', auctionData[5]?.toString());
    console.log('  Highest Bid (wei):', auctionData[6]?.toString());
    console.log('  Highest Bidder:', auctionData[7]);
    console.log('  Meeting Duration:', auctionData[8]?.toString());
    console.log('  Metadata IPFS:', auctionData[9]);
    console.log('  Ended:', auctionData[10]);
    console.log('');

    // Calculate blocks remaining
    const endBlock = BigInt(auctionData[3]?.toString() || '0');
    const blocksRemaining = Number(endBlock) - Number(currentBlock);
    
    console.log('⏰ Time Calculation:');
    console.log('  Blocks Remaining:', blocksRemaining);
    
    if (blocksRemaining > 0) {
      // Arbitrum Sepolia: ~0.25 seconds per block
      const secondsRemaining = blocksRemaining * 10;
      const minutesRemaining = Math.floor(secondsRemaining / 60);
      const hoursRemaining = Math.floor(minutesRemaining / 60);
      
      console.log('  Seconds Remaining:', secondsRemaining.toFixed(0));
      console.log('  Minutes Remaining:', minutesRemaining);
      console.log('  Hours Remaining:', hoursRemaining);
      console.log('  Status: ✅ ACTIVE');
    } else {
      console.log('  Status: ❌ ENDED (', Math.abs(blocksRemaining), 'blocks ago)');
    }
    console.log('');

    // Check if auction is marked as ended in contract
    console.log('📝 Contract Status:');
    console.log('  Marked as Ended:', auctionData[10] ? '✅ Yes' : '❌ No');
    console.log('');

  } catch (error) {
    console.error('❌ Error checking auction:', error);
  }
}

// Run the check
checkAuction4().catch(console.error);
