# Developer Notes - Marketplace Integration

## Important: Address Handling

### Always Normalize Addresses

When working with Ethereum addresses in this codebase, especially when interfacing with external SDKs (like OpenSea), always normalize addresses to lowercase:

```typescript
// ✅ CORRECT
const normalizedAddress = userAddress.toLowerCase();
await sdk.createOffer({ accountAddress: normalizedAddress });

// ❌ INCORRECT - May cause case sensitivity issues
await sdk.createOffer({ accountAddress: userAddress });
```

### Why This Matters

1. **Ethereum addresses are case-insensitive** - `0xABC...` and `0xabc...` refer to the same address
2. **Different systems use different formats**:
   - Para wallet: returns lowercase addresses
   - Some libraries: return checksummed (mixed case) addresses
   - OpenSea SDK: performs strict string comparison
3. **Normalizing prevents mismatches** between wallet providers and SDKs

### Best Practices

1. **Use the address utility functions** (see `lib/address-utils.ts`):
   ```typescript
   import { normalizeAddress, addressesEqual } from '@/lib/address-utils';
   
   const normalized = normalizeAddress(address);
   if (addressesEqual(addr1, addr2)) { /* ... */ }
   ```

2. **Normalize at SDK boundaries**:
   - Before passing addresses to OpenSea SDK
   - Before passing addresses to contract calls
   - When comparing addresses from different sources

3. **Store addresses in lowercase** in your database/state

4. **Use checksummed format only for display** to users (EIP-55)

## Common Pitfalls

### ❌ Don't Do This
```typescript
// Comparing addresses without normalization
if (walletAddress === contractAddress) { /* ... */ }

// Passing addresses directly from user input
await createOffer({ buyerAddress: params.address });
```

### ✅ Do This Instead
```typescript
// Compare with normalization
if (walletAddress.toLowerCase() === contractAddress.toLowerCase()) { /* ... */ }

// Normalize before passing to SDK
await createOffer({ buyerAddress: params.address.toLowerCase() });
```

## Testing Address Handling

When testing, use addresses in different formats to ensure your code handles them correctly:

```typescript
const testAddresses = [
  '0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a', // lowercase
  '0x61Ce0aFC9FDeF4b3248dcbaCEb69373037c8A98a', // checksummed
  '0X61CE0AFC9FDEF4B3248DCBACEB69373037C8A98A', // uppercase
];

// All should be treated as the same address
```

## Related Files

- `frontend/lib/seaport-service.ts` - Seaport integration with address normalization
- `frontend/lib/address-utils.ts` - Address utility functions
- `frontend/ADDRESS_CASE_SENSITIVITY_FIX.md` - Detailed explanation of the fix

## References

- [EIP-55: Mixed-case checksum address encoding](https://eips.ethereum.org/EIPS/eip-55)
- [Ethereum Address Format](https://ethereum.org/en/developers/docs/accounts/)
