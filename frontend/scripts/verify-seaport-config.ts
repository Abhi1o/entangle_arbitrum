/**
 * Seaport Configuration Verification Script
 * 
 * This script verifies that all required Seaport environment variables
 * are properly configured and accessible through the env-config module.
 */

import { env } from '../lib/env-config';

console.log('🔍 Verifying Seaport Configuration...\n');

// Check Seaport Address
const seaportAddress = env.getSeaportAddress();
console.log('✓ Seaport Address:', seaportAddress);
if (seaportAddress !== '0x0000000000000068F116a894984e2DB1123eB395') {
  console.error('❌ ERROR: Seaport address does not match expected canonical address');
  process.exit(1);
}

// Check Conduit Controller Address
const conduitControllerAddress = env.getConduitControllerAddress();
console.log('✓ Conduit Controller Address:', conduitControllerAddress);
if (conduitControllerAddress !== '0x00000000F9490004C11Cef243f5400493c00Ad63') {
  console.error('❌ ERROR: Conduit Controller address does not match expected canonical address');
  process.exit(1);
}

// Check Platform Fee BPS
const platformFeeBps = env.getPlatformFeeBps();
console.log('✓ Platform Fee (BPS):', platformFeeBps);
console.log('  Platform Fee (%):', env.getPlatformFeeDecimal() * 100 + '%');
if (platformFeeBps !== 250) {
  console.warn('⚠️  WARNING: Platform fee is not set to default 250 bps (2.5%)');
}

// Check Platform Fee Recipient
const platformFeeRecipient = env.getPlatformFeeRecipient();
console.log('✓ Platform Fee Recipient:', platformFeeRecipient);
if (platformFeeRecipient === '0x0000000000000000000000000000000000000000') {
  console.warn('⚠️  WARNING: Platform fee recipient is set to zero address. Update before production deployment!');
}

console.log('\n✅ All Seaport configuration variables are properly set!\n');
console.log('📝 Note: Remember to update NEXT_PUBLIC_PLATFORM_FEE_RECIPIENT before production deployment.');
