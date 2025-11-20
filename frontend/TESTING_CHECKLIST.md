# Testing Checklist - Address Case Sensitivity Fix

## Pre-Testing Setup

- [ ] Ensure you're connected to the correct network (Avalanche Fuji testnet)
- [ ] Verify wallet is connected via Para
- [ ] Check that you have sufficient test tokens for transactions
- [ ] Confirm NFT contract is deployed and accessible

## Core Functionality Tests

### 1. Create Offer ✓ (Primary Fix)
- [ ] Navigate to an NFT listing
- [ ] Click "Make Offer"
- [ ] Enter offer amount
- [ ] Submit offer
- [ ] **Expected**: Offer created successfully without address mismatch error
- [ ] **Verify**: Check console logs for successful offer creation
- [ ] **Verify**: No error: "Specified accountAddress is not available"

### 2. Create Listing
- [ ] Navigate to your owned NFT
- [ ] Click "Create Listing"
- [ ] Enter listing price
- [ ] Submit listing
- [ ] **Expected**: Listing created successfully
- [ ] **Verify**: Listing appears in marketplace

### 3. Cancel Listing
- [ ] Navigate to your active listing
- [ ] Click "Cancel Listing"
- [ ] Confirm cancellation
- [ ] **Expected**: Listing cancelled successfully
- [ ] **Verify**: Listing no longer appears as active

### 4. Cancel Offer
- [ ] Navigate to your active offer
- [ ] Click "Cancel Offer"
- [ ] Confirm cancellation
- [ ] **Expected**: Offer cancelled successfully
- [ ] **Verify**: Offer no longer appears as active

### 5. Buy Now
- [ ] Navigate to an active listing
- [ ] Click "Buy Now"
- [ ] Confirm purchase
- [ ] **Expected**: Purchase completes successfully
- [ ] **Verify**: NFT ownership transferred

### 6. Accept Offer
- [ ] Navigate to an offer on your NFT
- [ ] Click "Accept Offer"
- [ ] Confirm acceptance
- [ ] **Expected**: Offer accepted successfully
- [ ] **Verify**: NFT ownership transferred, tokens received

## Edge Cases

### Address Format Variations
- [ ] Test with wallet returning lowercase addresses
- [ ] Test with wallet returning checksummed addresses
- [ ] Verify all operations work regardless of address format

### Error Handling
- [ ] Test with insufficient balance
- [ ] Test with expired offers/listings
- [ ] Test with unauthorized operations
- [ ] **Verify**: Appropriate error messages displayed

## Console Verification

Check browser console for:
- [ ] No "accountAddress is not available" errors
- [ ] Successful transaction logs
- [ ] Proper address normalization logs (if debug enabled)

## Regression Testing

Ensure existing functionality still works:
- [ ] Wallet connection/disconnection
- [ ] Token approvals
- [ ] NFT approvals
- [ ] Balance checks
- [ ] Transaction signing

## Performance

- [ ] Operations complete in reasonable time
- [ ] No excessive retries due to address issues
- [ ] Smooth user experience

## Documentation

- [ ] Review `ADDRESS_CASE_SENSITIVITY_FIX.md`
- [ ] Review `DEVELOPER_NOTES.md`
- [ ] Understand the fix for future reference

## Sign-off

- [ ] All critical tests passed
- [ ] No regressions identified
- [ ] Ready for production deployment

---

## Notes

Record any issues or observations during testing:

```
Date: ___________
Tester: ___________

Issues Found:
- 

Observations:
- 

```
