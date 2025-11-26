#!/usr/bin/env tsx
/**
 * Auction Block Number Checker
 * 
 * This script checks existing auctions to identify L1/L2 block number issues.
 * It compares stored endBlock values with current L2 block numbers.
 * 
 * Usage:
 *   npx tsx frontend/scripts/check-auction-block-numbers.ts
 */

import { createPublicClient, http } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

const MEETING_AUCTION_ABI = [
  {
    name: 'auctionCounter',
    type: 'function',
    stateMutability: 'view',
    inputs: [],
    outputs: [{ type: 'uint256' }]
  },
  {
    name: 'getAuction',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'auctionId', type: 'uint256' }],
    outputs: [{
      type: 'tuple',
      components: [
        { name: 'id', type: 'uint256' },
        { name: 'host', type: 'address' },
        { name: 'endBlock', type: 'uint256' },
        { name: 'reservePrice', type: 'uint256' },
        { name: 'highestBid', type: 'uint256' },
        { name: 'highestBidder', type: 'address' },
        { name: 'metadataIPFS', type: 'string' },
        { name: 'hostTwitterId', type: 'string' },
        { name: 'ended', type: 'bool' },
        { name: 'meetingScheduled', type: 'bool' },
        { name: 'duration', type: 'uint256' },
        { name: 'nftTokenId', type: 'uint256' },
        { name: 'sellerName', type: 'string' },
        { name: 'eventName', type: 'string' },
        { name: 'eventDate', type: 'uint256' },
        { name: 'eventStartTime', type: 'uint256' },
        { name: 'eventEndTime', type: 'uint256' },
        { name: 'profilePicture', type: 'string' }
      ]
    }]
  }
] as const;

async function checkAuctionBlockNumbers() {
  console.log('🔍 Auction Block Number Checker');
  console.log('================================\n');

  const rpcUrl = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL;
  const contractAddress = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_CONTRACT_ADDRESS;

  if (!rpcUrl || !contractAddress) {
    console.error('❌ Error: Required environment variables not found');
    console.error('Please set NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL and NEXT_PUBLIC_ARBITRUM_SEPOLIA_CONTRACT_ADDRESS');
    process.exit(1);
  }

  console.log('📡 RPC URL:', rpcUrl);
  console.log('📋 Contract:', contractAddress);
  console.log();

  const client = createPublicClient({
    chain: arbitrumSepolia,
    transport: http(rpcUrl)
  });

  try {
    // Get current L2 block number
    console.log('📊 Getting current L2 block number...');
    const block = await client.getBlock({ blockTag: 'latest' });
    const currentL2Block = block.number;
    console.log('✅ Current L2 Block:', currentL2Block.toString());
    console.log('📅 Block Timestamp:', new Date(Number(block.timestamp) * 1000).toISOString());
    console.log();

    // Get auction counter
    console.log('📊 Getting auction counter...');
    const auctionCounter = await client.readContract({
      address: contractAddress as `0x${string}`,
      abi: MEETING_AUCTION_ABI,
      functionName: 'auctionCounter'
    });
    console.log('✅ Total Auctions:', auctionCounter.toString());
    console.log();

    if (auctionCounter === 0n) {
      console.log('ℹ️  No auctions found');
      return;
    }

    // Check each auction
    console.log('🔍 Checking auctions for L1/L2 block number issues...');
    console.log('='.repeat(80));
    console.log();

    let bugCount = 0;
    let validCount = 0;
    let errorCount = 0;

    for (let i = 1; i <= Number(auctionCounter); i++) {
      try {
        const auction = await client.readContract({
          address: contractAddress as `0x${string}`,
          abi: MEETING_AUCTION_ABI,
          functionName: 'getAuction',
          args: [BigInt(i)]
        });

        const endBlock = auction.endBlock;
        const difference = endBlock - currentL2Block;
        const isL1Block = endBlock > 200000000n;
        const hasExpired = currentL2Block >= endBlock;

        console.log(`Auction #${i}:`);
        console.log(`  End Block: ${endBlock.toString()}`);
        console.log(`  Current Block: ${currentL2Block.toString()}`);
        console.log(`  Difference: ${difference.toString()} blocks`);
        console.log(`  Status: ${auction.ended ? 'Ended' : 'Active'}`);
        console.log(`  Has Expired: ${hasExpired ? 'Yes' : 'No'}`);

        if (isL1Block) {
          console.log(`  🚨 BUG DETECTED: endBlock appears to be L1 block number (>200M)!`);
          console.log(`  Expected: L2 block number (<20M)`);
          bugCount++;
        } else if (endBlock < currentL2Block && !auction.ended) {
          console.log(`  ⚠️  WARNING: Auction expired but not ended`);
          console.log(`  Blocks overdue: ${(currentL2Block - endBlock).toString()}`);
          validCount++;
        } else {
          console.log(`  ✅ Block number looks correct (L2)`);
          validCount++;
        }

        console.log();

      } catch (error) {
        console.log(`Auction #${i}:`);
        console.log(`  ❌ Error reading auction:`, error instanceof Error ? error.message : 'Unknown error');
        console.log();
        errorCount++;
      }
    }

    // Summary
    console.log('='.repeat(80));
    console.log('📊 Summary:');
    console.log(`  Total Auctions: ${auctionCounter.toString()}`);
    console.log(`  ✅ Valid (L2 blocks): ${validCount}`);
    console.log(`  🚨 Bugs (L1 blocks): ${bugCount}`);
    console.log(`  ❌ Errors: ${errorCount}`);
    console.log();

    if (bugCount > 0) {
      console.log('🚨 ACTION REQUIRED:');
      console.log(`  ${bugCount} auction(s) have L1 block numbers stored instead of L2`);
      console.log('  This causes auctions to appear expired immediately');
      console.log('  The fix has been applied to prevent new auctions from having this issue');
      console.log();
    } else {
      console.log('✅ All auctions have correct L2 block numbers!');
      console.log();
    }

  } catch (error) {
    console.error('❌ Error during check:', error);
    process.exit(1);
  }
}

// Run the check
checkAuctionBlockNumbers().catch((error) => {
  console.error('❌ Fatal error:', error);
  process.exit(1);
});
