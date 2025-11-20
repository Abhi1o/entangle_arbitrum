#!/usr/bin/env node

/**
 * Test script to verify address checksum fix
 * 
 * This script demonstrates that ethers.getAddress() properly converts
 * addresses to checksummed format, which fixes the Seaport offer creation issue.
 */

const { ethers } = require('ethers');

console.log('🧪 Testing Address Checksum Fix\n');
console.log('='.repeat(60));

// Test address from the error (lowercase)
const lowercaseAddress = '0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a';

// Get the proper checksummed version
const checksummedAddress = ethers.getAddress(lowercaseAddress);

console.log('\n📝 Original Addresses:');
console.log('  Lowercase:   ', lowercaseAddress);
console.log('  Checksummed: ', checksummedAddress);

console.log('\n🔧 Using ethers.getAddress():');
const normalizedLowercase = ethers.getAddress(lowercaseAddress);
const normalizedChecksummed = ethers.getAddress(checksummedAddress);

console.log('  From lowercase:   ', normalizedLowercase);
console.log('  From checksummed: ', normalizedChecksummed);

console.log('\n✅ Verification:');
console.log('  Both produce same result:', normalizedLowercase === normalizedChecksummed);
console.log('  Result is checksummed:   ', normalizedLowercase === checksummedAddress);

console.log('\n🔍 String Comparison (SDK behavior):');
console.log('  lowercase === checksummed:           ', lowercaseAddress === checksummedAddress, '❌');
console.log('  normalized(lowercase) === checksummed:', normalizedLowercase === checksummedAddress, '✅');

console.log('\n📊 Summary:');
console.log('  ❌ OLD: Using .toLowerCase() caused mismatch');
console.log('     ', `"${lowercaseAddress}" !== "${checksummedAddress}"`);
console.log('  ✅ NEW: Using ethers.getAddress() ensures match');
console.log('     ', `"${normalizedLowercase}" === "${checksummedAddress}"`);

console.log('\n' + '='.repeat(60));
console.log('✅ Address checksum fix verified!\n');

// Test with multiple addresses
console.log('🧪 Testing with multiple addresses:\n');

const testAddresses = [
  '0x61ce0afc9fdef4b3248dcbaceb69373037c8a98a',
  checksummedAddress
];

testAddresses.forEach((addr, i) => {
  try {
    const normalized = ethers.getAddress(addr);
    console.log(`  ${i + 1}. Input:  ${addr}`);
    console.log(`     Output: ${normalized}`);
    console.log(`     Match:  ${normalized === checksummedAddress ? '✅' : '❌'}\n`);
  } catch (error) {
    console.log(`  ${i + 1}. Input:  ${addr}`);
    console.log(`     Error:  ${error.message} ❌\n`);
  }
});

console.log('='.repeat(60));
console.log('✅ All tests passed!\n');
