# Developer Guide: L1/L2 Block Numbers on Arbitrum

## Quick Reference

### ❌ DON'T USE (Returns L1 Block Number)
```typescript
// WRONG - Returns L1 block number on Arbitrum
const blockNumber = await publicClient.getBlockNumber();
// Result: ~218,000,000+ (L1 block)
```

### ✅ DO USE (Returns L2 Block Number)
```typescript
// CORRECT - Returns L2 block number on Arbitrum
const block = await publicClient.getBlock({ blockTag: 'latest' });
const l2BlockNumber = block.number;
// Result: ~9,700,000 (L2 block)
```

## Why This Matters

On Arbitrum (and other L2 networks), there are TWO block number systems:

1. **L1 Block Number** - Ethereum mainnet blocks (~218M+)
2. **L2 Block Number** - Arbitrum-specific blocks (~9.7M)

**Solidity's `block.number` uses L2 block numbers**, so your frontend must also use L2 block numbers for consistency.

## Common Mistakes

### Mistake 1: Using getBlockNumber()
```typescript
// ❌ WRONG
const current = await provider.getBlockNumber();
if (current > auction.endBlock) {
  // This will ALWAYS be true because current is L1 (~218M)
  // and endBlock is L2 (~9.7M)
}
```

### Mistake 2: Mixing L1 and L2
```typescript
// ❌ WRONG
const l1Block = await provider.getBlockNumber(); // L1
const auction = await contract.getAuction(id);   // endBlock is L2
const remaining = auction.endBlock - l1Block;    // Nonsense comparison!
```

## Correct Patterns

### Pattern 1: Get Current L2 Block
```typescript
async function getCurrentL2Block() {
  const block = await publicClient.getBlock({ blockTag: 'latest' });
  return block.number; // L2 block number
}
```

### Pattern 2: Compare with Contract Values
```typescript
const currentL2 = await getCurrentL2Block();
const auction = await contract.getAuction(id);

// Both are L2 blocks - comparison is valid
if (currentL2 >= auction.endBlock) {
  console.log('Auction has expired');
}
```

### Pattern 3: Calculate Duration
```typescript
const currentL2 = await getCurrentL2Block();
const auction = await contract.getAuction(id);
const blocksRemaining = auction.endBlock - currentL2;

// Convert blocks to time (Arbitrum: ~0.25 sec/block)
const secondsRemaining = blocksRemaining * 0.25;
const minutesRemaining = secondsRemaining / 60;
```

## Validation

Always validate that you're using L2 block numbers:

```typescript
const block = await publicClient.getBlock({ blockTag: 'latest' });
const blockNumber = block.number;

// Validation: L2 blocks should be < 20M on Arbitrum Sepolia
if (blockNumber > 200_000_000) {
  throw new Error('Block number appears to be L1, expected L2');
}

console.log('✅ Using L2 block number:', blockNumber);
```

## Block Time Reference

| Network | Block Time | Blocks/Hour |
|---------|-----------|-------------|
| Ethereum L1 | ~12 seconds | ~300 |
| Arbitrum L2 | ~0.25 seconds | ~14,400 |

### Duration Examples

For a 1-hour auction on Arbitrum:
```typescript
const BLOCKS_PER_HOUR_ARBITRUM = 14_400;
const durationBlocks = 1 * BLOCKS_PER_HOUR_ARBITRUM; // 14,400 blocks

// Create auction
await contract.createAuction({
  duration: durationBlocks,
  // ... other params
});
```

## Debugging

### Check if Block Number is L1 or L2

```typescript
function isL1Block(blockNumber: bigint): boolean {
  return blockNumber > 200_000_000n;
}

function isL2Block(blockNumber: bigint): boolean {
  return blockNumber < 20_000_000n;
}

// Usage
const block = await publicClient.getBlock({ blockTag: 'latest' });
console.log('Is L1?', isL1Block(block.number)); // Should be false
console.log('Is L2?', isL2Block(block.number)); // Should be true
```

### Log Block Numbers

```typescript
console.log('🔍 Block Number Debug:', {
  blockNumber: block.number.toString(),
  isL1: block.number > 200_000_000n,
  isL2: block.number < 20_000_000n,
  timestamp: new Date(Number(block.timestamp) * 1000).toISOString()
});
```

## Testing

### Unit Test Example

```typescript
import { describe, it, expect } from 'vitest';

describe('Block Number Handling', () => {
  it('should retrieve L2 block number', async () => {
    const block = await publicClient.getBlock({ blockTag: 'latest' });
    
    // On Arbitrum Sepolia, L2 blocks should be < 20M
    expect(block.number).toBeLessThan(20_000_000n);
    
    // Should not be L1 block (>200M)
    expect(block.number).toBeLessThan(200_000_000n);
  });
  
  it('should correctly compare with contract endBlock', async () => {
    const currentL2 = await getCurrentL2Block();
    const auction = await contract.getAuction(1n);
    
    // Both should be in L2 range
    expect(currentL2).toBeLessThan(20_000_000n);
    expect(auction.endBlock).toBeLessThan(20_000_000n);
    
    // Comparison should be meaningful
    const hasExpired = currentL2 >= auction.endBlock;
    expect(typeof hasExpired).toBe('boolean');
  });
});
```

## Verification Scripts

Run these scripts to verify your implementation:

```bash
# Check if block number retrieval is correct
npx tsx frontend/scripts/verify-l2-block-numbers.ts

# Check existing auctions for L1/L2 issues
npx tsx frontend/scripts/check-auction-block-numbers.ts
```

## Common Questions

### Q: Why does getBlockNumber() return L1 blocks?

A: On L2 networks, `getBlockNumber()` returns the L1 block number for compatibility with some tools. Use `getBlock().number` to get the L2 block number.

### Q: How do I know if I'm using L1 or L2 blocks?

A: Check the magnitude:
- L1 blocks: > 200M (currently ~218M)
- L2 blocks: < 20M (currently ~9.7M on Arbitrum Sepolia)

### Q: What happens if I mix L1 and L2 blocks?

A: Comparisons become meaningless. For example, comparing L1 current block (218M) with L2 endBlock (9.7M) will always show the auction as expired.

### Q: Do I need to change my smart contract?

A: No! Smart contracts automatically use L2 block numbers via `block.number`. Only frontend code needs updating.

### Q: What about other L2 networks?

A: The same principle applies to all L2 networks (Optimism, Base, etc.). Always use `getBlock().number` instead of `getBlockNumber()`.

## Best Practices

1. **Always use `getBlock().number`** for L2 networks
2. **Validate block numbers** are in expected range
3. **Log block numbers** during debugging
4. **Test with real network** data
5. **Document L1/L2 distinction** in code comments

## Example: Complete Implementation

```typescript
class AuctionService {
  private publicClient: PublicClient;
  
  /**
   * Get current L2 block number
   * IMPORTANT: Uses getBlock() not getBlockNumber() for L2 compatibility
   */
  async getCurrentL2Block(): Promise<bigint> {
    const block = await this.publicClient.getBlock({ blockTag: 'latest' });
    const l2Block = block.number;
    
    // Validation
    if (l2Block > 200_000_000n) {
      throw new Error('Block number appears to be L1, expected L2');
    }
    
    console.log('📊 Current L2 block:', l2Block.toString());
    return l2Block;
  }
  
  /**
   * Check if auction has expired
   */
  async isAuctionExpired(auctionId: bigint): Promise<boolean> {
    const currentL2 = await this.getCurrentL2Block();
    const auction = await this.contract.getAuction(auctionId);
    
    const hasExpired = currentL2 >= auction.endBlock;
    
    console.log('🔍 Auction expiration check:', {
      auctionId: auctionId.toString(),
      currentL2: currentL2.toString(),
      endBlock: auction.endBlock.toString(),
      hasExpired
    });
    
    return hasExpired;
  }
  
  /**
   * Get time remaining for auction
   */
  async getTimeRemaining(auctionId: bigint): Promise<number> {
    const currentL2 = await this.getCurrentL2Block();
    const auction = await this.contract.getAuction(auctionId);
    
    if (currentL2 >= auction.endBlock) {
      return 0; // Expired
    }
    
    const blocksRemaining = auction.endBlock - currentL2;
    const secondsRemaining = Number(blocksRemaining) * 0.25; // Arbitrum block time
    
    return secondsRemaining;
  }
}
```

## Resources

- [Viem Documentation](https://viem.sh/docs/actions/public/getBlockNumber)
- [Arbitrum Documentation](https://docs.arbitrum.io/)
- [Arbitrum Sepolia Explorer](https://sepolia.arbiscan.io/)
- [L1/L2 Block Number Fix Documentation](./L1_L2_BLOCK_NUMBER_FIX.md)

## Need Help?

If you encounter L1/L2 block number issues:

1. Check console logs for block number values
2. Run verification scripts
3. Ensure you're using `getBlock().number`
4. Validate block numbers are in L2 range (<20M)
5. Review this guide and the fix documentation
