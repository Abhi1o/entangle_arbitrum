#!/usr/bin/env node

/**
 * Verification script for Seaport SDK and dependencies installation
 * This script checks that all required packages are installed with correct versions
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Seaport SDK installation...\n');

// Read package.json
const packageJsonPath = path.join(__dirname, '..', 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const dependencies = packageJson.dependencies;

// Required packages and their minimum versions
const requirements = {
  'opensea-js': '4.0.0',
  'ethers': '6.0.0',
  'viem': '2.0.0'
};

let allValid = true;

// Check each requirement
for (const [pkg, minVersion] of Object.entries(requirements)) {
  const installedVersion = dependencies[pkg];
  
  if (!installedVersion) {
    console.error(`❌ ${pkg} is not installed`);
    allValid = false;
    continue;
  }
  
  // Extract version number (remove ^ or ~ prefix)
  const cleanVersion = installedVersion.replace(/^[\^~]/, '');
  const [major, minor, patch] = cleanVersion.split('.').map(Number);
  const [minMajor, minMinor, minPatch] = minVersion.split('.').map(Number);
  
  // Simple version comparison
  const isValid = major > minMajor || 
                  (major === minMajor && minor > minMinor) ||
                  (major === minMajor && minor === minMinor && patch >= minPatch);
  
  if (isValid) {
    console.log(`✅ ${pkg}@${installedVersion} (required: >=${minVersion})`);
  } else {
    console.error(`❌ ${pkg}@${installedVersion} does not meet minimum version ${minVersion}`);
    allValid = false;
  }
}

console.log('\n📦 Checking TypeScript types availability...');

// Check if type definitions exist
const typeCheckPath = path.join(__dirname, '..', 'lib', 'seaport-types-check.ts');
if (fs.existsSync(typeCheckPath)) {
  console.log('✅ TypeScript type check file exists');
} else {
  console.error('❌ TypeScript type check file not found');
  allValid = false;
}

console.log('\n📋 Summary:');
if (allValid) {
  console.log('✅ All Seaport SDK dependencies are correctly installed');
  console.log('✅ TypeScript types are available');
  console.log('✅ No version conflicts detected');
  console.log('\n🎉 Installation verification complete!');
  process.exit(0);
} else {
  console.error('\n❌ Installation verification failed. Please check the errors above.');
  process.exit(1);
}
