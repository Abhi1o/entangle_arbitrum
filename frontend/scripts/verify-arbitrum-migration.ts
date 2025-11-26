#!/usr/bin/env tsx
/**
 * Arbitrum Sepolia Migration Verification Script
 * 
 * This script verifies that all components of the Arbitrum Sepolia migration
 * have been completed successfully.
 */

import { env } from '../lib/env-config';
import { getSeaportConfig, getCurrentSeaportNetwork, validateSeaportConfig } from '../lib/seaport-config';

interface VerificationResult {
  category: string;
  checks: Array<{
    name: string;
    status: 'PASS' | 'FAIL' | 'WARN';
    message: string;
    expected?: string;
    actual?: string;
  }>;
}

const results: VerificationResult[] = [];

/**
 * Verify environment variables are set correctly
 */
function verifyEnvironmentVariables(): VerificationResult {
  const checks: VerificationResult['checks'] = [];

  // Check RPC URLs
  const arbitrumRpcUrl = env.getArbitrumSepoliaRpcUrl();
  checks.push({
    name: 'Arbitrum Sepolia RPC URL',
    status: arbitrumRpcUrl.includes('arbitrum') ? 'PASS' : 'FAIL',
    message: arbitrumRpcUrl.includes('arbitrum') 
      ? 'Arbitrum Sepolia RPC URL is configured correctly'
      : 'RPC URL does not appear to be for Arbitrum',
    expected: 'https://sepolia-rollup.arbitrum.io/rpc',
    actual: arbitrumRpcUrl
  });

  // Check WebSocket URL (optional)
  const arbitrumWsUrl = env.getArbitrumSepoliaWsUrl();
  checks.push({
    name: 'Arbitrum Sepolia WebSocket URL',
    status: arbitrumWsUrl ? 'PASS' : 'WARN',
    message: arbitrumWsUrl 
      ? 'WebSocket URL is configured'
      : 'WebSocket URL is not configured (optional)',
    actual: arbitrumWsUrl || 'Not configured'
  });

  // Check Explorer URL
  const explorerUrl = env.getArbitrumSepoliaExplorerUrl();
  checks.push({
    name: 'Arbitrum Sepolia Explorer URL',
    status: explorerUrl === 'https://sepolia.arbiscan.io' ? 'PASS' : 'FAIL',
    message: explorerUrl === 'https://sepolia.arbiscan.io'
      ? 'Explorer URL is correct'
      : 'Explorer URL is incorrect',
    expected: 'https://sepolia.arbiscan.io',
    actual: explorerUrl
  });

  // Check Contract Addresses
  const contractAddress = env.getBetaContractAddress();
  checks.push({
    name: 'Meeting Auction Contract Address',
    status: contractAddress === '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486' ? 'PASS' : 'FAIL',
    message: contractAddress === '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486'
      ? 'Contract address is correct'
      : 'Contract address does not match expected value',
    expected: '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486',
    actual: contractAddress
  });

  const poolManager = env.getBetaPoolManager();
  checks.push({
    name: 'Pool Manager Contract Address',
    status: poolManager === '0x9373f792f41DA7085C9bf1EafB2Dfc31e50f3e7E' ? 'PASS' : 'FAIL',
    message: poolManager === '0x9373f792f41DA7085C9bf1EafB2Dfc31e50f3e7E'
      ? 'Pool Manager address is correct'
      : 'Pool Manager address does not match expected value',
    expected: '0x9373f792f41DA7085C9bf1EafB2Dfc31e50f3e7E',
    actual: poolManager
  });

  const creatorToken = env.getBetaCreatorToken();
  checks.push({
    name: 'Creator Token Factory Address',
    status: creatorToken === '0x603D8193Bd2502991Bea5f0779224530fE6602bE' ? 'PASS' : 'FAIL',
    message: creatorToken === '0x603D8193Bd2502991Bea5f0779224530fE6602bE'
      ? 'Creator Token Factory address is correct'
      : 'Creator Token Factory address does not match expected value',
    expected: '0x603D8193Bd2502991Bea5f0779224530fE6602bE',
    actual: creatorToken
  });

  const nftContract = env.getNftContractAddress();
  checks.push({
    name: 'NFT Contract Address',
    status: nftContract === '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486' ? 'PASS' : 'FAIL',
    message: nftContract === '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486'
      ? 'NFT Contract address is correct'
      : 'NFT Contract address does not match expected value',
    expected: '0xC189A7E4Aa1dD9eD9a93758898E64aDe8bda5486',
    actual: nftContract
  });

  // Check Seaport Addresses
  const seaportAddress = env.getSeaportAddress();
  checks.push({
    name: 'Seaport Contract Address',
    status: seaportAddress === '0x0000000000000068F116a894984e2DB1123eB395' ? 'PASS' : 'FAIL',
    message: seaportAddress === '0x0000000000000068F116a894984e2DB1123eB395'
      ? 'Seaport address is correct (canonical Seaport 1.6)'
      : 'Seaport address does not match canonical address',
    expected: '0x0000000000000068F116a894984e2DB1123eB395',
    actual: seaportAddress
  });

  const conduitController = env.getConduitControllerAddress();
  checks.push({
    name: 'Conduit Controller Address',
    status: conduitController === '0x00000000F9490004C11Cef243f5400493c00Ad63' ? 'PASS' : 'FAIL',
    message: conduitController === '0x00000000F9490004C11Cef243f5400493c00Ad63'
      ? 'Conduit Controller address is correct'
      : 'Conduit Controller address does not match canonical address',
    expected: '0x00000000F9490004C11Cef243f5400493c00Ad63',
    actual: conduitController
  });

  return {
    category: 'Environment Variables',
    checks
  };
}

/**
 * Verify Seaport configuration
 */
function verifySeaportConfiguration(): VerificationResult {
  const checks: VerificationResult['checks'] = [];

  try {
    const currentNetwork = getCurrentSeaportNetwork();
    checks.push({
      name: 'Current Seaport Network',
      status: currentNetwork === 'arbitrumSepolia' ? 'PASS' : 'FAIL',
      message: currentNetwork === 'arbitrumSepolia'
        ? 'Current network is set to Arbitrum Sepolia'
        : 'Current network is not set to Arbitrum Sepolia',
      expected: 'arbitrumSepolia',
      actual: currentNetwork
    });

    const config = getSeaportConfig('arbitrumSepolia');
    
    // Verify chain ID
    checks.push({
      name: 'Arbitrum Sepolia Chain ID',
      status: config.network.chainId === 421614 ? 'PASS' : 'FAIL',
      message: config.network.chainId === 421614
        ? 'Chain ID is correct for Arbitrum Sepolia'
        : 'Chain ID is incorrect',
      expected: '421614',
      actual: config.network.chainId.toString()
    });

    // Verify network name
    checks.push({
      name: 'Network Name',
      status: config.network.name === 'Arbitrum Sepolia Testnet' ? 'PASS' : 'FAIL',
      message: config.network.name === 'Arbitrum Sepolia Testnet'
        ? 'Network name is correct'
        : 'Network name is incorrect',
      expected: 'Arbitrum Sepolia Testnet',
      actual: config.network.name
    });

    // Verify RPC URL
    checks.push({
      name: 'Seaport Config RPC URL',
      status: config.network.rpcUrl.includes('arbitrum') ? 'PASS' : 'FAIL',
      message: config.network.rpcUrl.includes('arbitrum')
        ? 'RPC URL is configured for Arbitrum'
        : 'RPC URL does not appear to be for Arbitrum',
      actual: config.network.rpcUrl
    });

    // Verify explorer URL
    checks.push({
      name: 'Seaport Config Explorer URL',
      status: config.network.explorerUrl === 'https://sepolia.arbiscan.io' ? 'PASS' : 'FAIL',
      message: config.network.explorerUrl === 'https://sepolia.arbiscan.io'
        ? 'Explorer URL is correct'
        : 'Explorer URL is incorrect',
      expected: 'https://sepolia.arbiscan.io',
      actual: config.network.explorerUrl
    });

    // Verify chain object
    checks.push({
      name: 'Viem Chain Configuration',
      status: config.network.chain.id === 421614 ? 'PASS' : 'FAIL',
      message: config.network.chain.id === 421614
        ? 'Viem chain is configured correctly for Arbitrum Sepolia'
        : 'Viem chain configuration is incorrect',
      expected: '421614',
      actual: config.network.chain.id.toString()
    });

    // Validate configuration
    const validation = validateSeaportConfig(config);
    checks.push({
      name: 'Seaport Configuration Validation',
      status: validation.isValid ? 'PASS' : 'FAIL',
      message: validation.isValid
        ? 'Seaport configuration is valid'
        : `Seaport configuration has errors: ${validation.errors.join(', ')}`,
      actual: validation.isValid ? 'Valid' : validation.errors.join(', ')
    });

  } catch (error) {
    checks.push({
      name: 'Seaport Configuration',
      status: 'FAIL',
      message: `Failed to load Seaport configuration: ${error instanceof Error ? error.message : String(error)}`,
      actual: 'Error'
    });
  }

  return {
    category: 'Seaport Configuration',
    checks
  };
}

/**
 * Verify no legacy references remain
 */
function verifyNoLegacyReferences(): VerificationResult {
  const checks: VerificationResult['checks'] = [];

  // Check that we're not using old Sepolia (Ethereum) references
  const rpcUrl = env.getArbitrumSepoliaRpcUrl();
  checks.push({
    name: 'No Ethereum Sepolia RPC',
    status: !rpcUrl.includes('eth') && !rpcUrl.includes('sepolia.') ? 'PASS' : 'WARN',
    message: !rpcUrl.includes('eth') && !rpcUrl.includes('sepolia.')
      ? 'RPC URL does not reference Ethereum Sepolia'
      : 'RPC URL may reference Ethereum Sepolia instead of Arbitrum Sepolia',
    actual: rpcUrl
  });

  return {
    category: 'Legacy Reference Check',
    checks
  };
}

/**
 * Print verification results
 */
function printResults(results: VerificationResult[]): void {
  console.log('\n' + '='.repeat(80));
  console.log('ARBITRUM SEPOLIA MIGRATION VERIFICATION REPORT');
  console.log('='.repeat(80) + '\n');

  let totalChecks = 0;
  let passedChecks = 0;
  let failedChecks = 0;
  let warnings = 0;

  for (const result of results) {
    console.log(`\n📋 ${result.category}`);
    console.log('-'.repeat(80));

    for (const check of result.checks) {
      totalChecks++;
      
      let icon = '';
      if (check.status === 'PASS') {
        icon = '✅';
        passedChecks++;
      } else if (check.status === 'FAIL') {
        icon = '❌';
        failedChecks++;
      } else {
        icon = '⚠️';
        warnings++;
      }

      console.log(`\n${icon} ${check.name}`);
      console.log(`   ${check.message}`);
      
      if (check.expected) {
        console.log(`   Expected: ${check.expected}`);
      }
      if (check.actual) {
        console.log(`   Actual:   ${check.actual}`);
      }
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('SUMMARY');
  console.log('='.repeat(80));
  console.log(`Total Checks:  ${totalChecks}`);
  console.log(`✅ Passed:     ${passedChecks}`);
  console.log(`❌ Failed:     ${failedChecks}`);
  console.log(`⚠️  Warnings:   ${warnings}`);
  console.log('='.repeat(80) + '\n');

  if (failedChecks === 0) {
    console.log('🎉 All critical checks passed! Migration appears successful.\n');
  } else {
    console.log('⚠️  Some checks failed. Please review the failures above.\n');
  }
}

/**
 * Main verification function
 */
async function main() {
  console.log('Starting Arbitrum Sepolia migration verification...\n');

  // Run all verification checks
  results.push(verifyEnvironmentVariables());
  results.push(verifySeaportConfiguration());
  results.push(verifyNoLegacyReferences());

  // Print results
  printResults(results);

  // Exit with appropriate code
  const hasFailures = results.some(r => r.checks.some(c => c.status === 'FAIL'));
  process.exit(hasFailures ? 1 : 0);
}

// Run verification
main().catch((error) => {
  console.error('Verification failed with error:', error);
  process.exit(1);
});
