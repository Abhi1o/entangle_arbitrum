/**
 * Arbitrum Sepolia Seaport Verification Script
 * 
 * This script verifies that Seaport protocol contracts are properly deployed
 * on Arbitrum Sepolia testnet and are functional.
 * 
 * Verifies:
 * - Seaport contract exists at canonical address
 * - Conduit Controller contract exists at canonical address
 * - Seaport contract is functional (responds to method calls)
 * - Contract bytecode exists at expected addresses
 */

import { readFileSync } from 'fs';
import { resolve } from 'path';
import { createPublicClient, http, type Address } from 'viem';
import { arbitrumSepolia } from 'viem/chains';

// Load environment variables from .env.local
function loadEnvFile() {
  try {
    const envPath = resolve(__dirname, '../.env.local');
    const envContent = readFileSync(envPath, 'utf-8');
    
    // Parse .env file
    envContent.split('\n').forEach(line => {
      // Skip comments and empty lines
      if (line.trim().startsWith('#') || !line.trim()) {
        return;
      }
      
      // Parse KEY=VALUE
      const match = line.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim();
        // Set environment variable if not already set
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });
  } catch (error) {
    console.warn('⚠️  Could not load .env.local file. Using existing environment variables.');
  }
}

// Load environment variables
loadEnvFile();

// Canonical Seaport 1.6 addresses (same across all networks)
const SEAPORT_ADDRESS: Address = '0x0000000000000068F116a894984e2DB1123eB395';
const CONDUIT_CONTROLLER_ADDRESS: Address = '0x00000000F9490004C11Cef243f5400493c00Ad63';

// Seaport contract ABI (minimal - just the information() method)
const SEAPORT_ABI = [
  {
    inputs: [],
    name: 'information',
    outputs: [
      { name: 'version', type: 'string' },
      { name: 'domainSeparator', type: 'bytes32' },
      { name: 'conduitController', type: 'address' }
    ],
    stateMutability: 'view',
    type: 'function'
  }
] as const;

interface VerificationResult {
  success: boolean;
  message: string;
  details?: any;
}

interface VerificationReport {
  network: string;
  chainId: number;
  rpcUrl: string;
  timestamp: string;
  results: {
    seaportContractExists: VerificationResult;
    conduitControllerExists: VerificationResult;
    seaportFunctional: VerificationResult;
  };
  summary: {
    allChecksPass: boolean;
    totalChecks: number;
    passedChecks: number;
    failedChecks: number;
  };
}

/**
 * Get Arbitrum Sepolia RPC URL from environment
 */
function getArbitrumSepoliaRpcUrl(): string {
  const rpcUrl = process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL;
  
  if (!rpcUrl) {
    throw new Error('NEXT_PUBLIC_ARBITRUM_SEPOLIA_RPC_URL is not configured in .env.local');
  }
  
  return rpcUrl;
}

/**
 * Get Arbitrum Sepolia Explorer URL from environment
 */
function getArbitrumSepoliaExplorerUrl(): string {
  return process.env.NEXT_PUBLIC_ARBITRUM_SEPOLIA_EXPLORER_URL || 'https://sepolia.arbiscan.io';
}

/**
 * Create a public client for Arbitrum Sepolia
 */
function createArbitrumSepoliaClient() {
  const rpcUrl = getArbitrumSepoliaRpcUrl();

  return createPublicClient({
    chain: arbitrumSepolia,
    transport: http(rpcUrl)
  });
}

/**
 * Check if a contract exists at the given address
 */
async function checkContractExists(
  client: ReturnType<typeof createPublicClient>,
  address: Address,
  contractName: string
): Promise<VerificationResult> {
  try {
    console.log(`\n🔍 Checking ${contractName} at ${address}...`);
    
    const bytecode = await client.getBytecode({ address });
    
    if (!bytecode || bytecode === '0x') {
      return {
        success: false,
        message: `${contractName} not found at ${address}`,
        details: { address, bytecode: null }
      };
    }

    const bytecodeLength = bytecode.length;
    console.log(`✅ ${contractName} exists`);
    console.log(`   Bytecode length: ${bytecodeLength} characters`);
    
    return {
      success: true,
      message: `${contractName} exists at ${address}`,
      details: {
        address,
        bytecodeLength,
        bytecodePreview: bytecode.slice(0, 66) + '...'
      }
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`❌ Error checking ${contractName}:`, errorMessage);
    
    return {
      success: false,
      message: `Error checking ${contractName}: ${errorMessage}`,
      details: { address, error: errorMessage }
    };
  }
}

/**
 * Verify Seaport contract is functional by calling information() method
 */
async function verifySeaportFunctional(
  client: ReturnType<typeof createPublicClient>
): Promise<VerificationResult> {
  try {
    console.log(`\n🔍 Verifying Seaport contract functionality...`);
    
    const result = await client.readContract({
      address: SEAPORT_ADDRESS,
      abi: SEAPORT_ABI,
      functionName: 'information'
    });

    const [version, domainSeparator, conduitController] = result;
    
    console.log(`✅ Seaport contract is functional`);
    console.log(`   Version: ${version}`);
    console.log(`   Domain Separator: ${domainSeparator}`);
    console.log(`   Conduit Controller: ${conduitController}`);
    
    // Verify that the conduit controller matches expected address
    const conduitControllerMatches = conduitController.toLowerCase() === CONDUIT_CONTROLLER_ADDRESS.toLowerCase();
    
    if (!conduitControllerMatches) {
      console.warn(`⚠️  WARNING: Conduit Controller address mismatch`);
      console.warn(`   Expected: ${CONDUIT_CONTROLLER_ADDRESS}`);
      console.warn(`   Got: ${conduitController}`);
    }
    
    return {
      success: true,
      message: 'Seaport contract is functional',
      details: {
        version,
        domainSeparator,
        conduitController,
        conduitControllerMatches
      }
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`❌ Error calling Seaport information():`, errorMessage);
    
    return {
      success: false,
      message: `Seaport contract is not functional: ${errorMessage}`,
      details: { error: errorMessage }
    };
  }
}

/**
 * Main verification function
 */
async function verifySeaportDeployment(): Promise<VerificationReport> {
  console.log('🚀 Arbitrum Sepolia Seaport Verification\n');
  console.log('=' .repeat(60));
  
  // Get network configuration
  const rpcUrl = getArbitrumSepoliaRpcUrl();
  const chainId = arbitrumSepolia.id;
  
  console.log(`\n📡 Network Configuration:`);
  console.log(`   Network: Arbitrum Sepolia Testnet`);
  console.log(`   Chain ID: ${chainId}`);
  console.log(`   RPC URL: ${rpcUrl}`);
  console.log(`   Explorer: ${getArbitrumSepoliaExplorerUrl()}`);
  
  console.log(`\n📋 Contract Addresses to Verify:`);
  console.log(`   Seaport: ${SEAPORT_ADDRESS}`);
  console.log(`   Conduit Controller: ${CONDUIT_CONTROLLER_ADDRESS}`);
  
  // Create client
  const client = createArbitrumSepoliaClient();
  
  // Run verification checks
  const seaportExists = await checkContractExists(client, SEAPORT_ADDRESS, 'Seaport Contract');
  const conduitControllerExists = await checkContractExists(client, CONDUIT_CONTROLLER_ADDRESS, 'Conduit Controller');
  const seaportFunctional = await verifySeaportFunctional(client);
  
  // Calculate summary
  const results = {
    seaportContractExists: seaportExists,
    conduitControllerExists: conduitControllerExists,
    seaportFunctional: seaportFunctional
  };
  
  const totalChecks = 3;
  const passedChecks = Object.values(results).filter(r => r.success).length;
  const failedChecks = totalChecks - passedChecks;
  const allChecksPass = passedChecks === totalChecks;
  
  const report: VerificationReport = {
    network: 'Arbitrum Sepolia Testnet',
    chainId,
    rpcUrl,
    timestamp: new Date().toISOString(),
    results,
    summary: {
      allChecksPass,
      totalChecks,
      passedChecks,
      failedChecks
    }
  };
  
  return report;
}

/**
 * Print verification report
 */
function printReport(report: VerificationReport): void {
  console.log('\n' + '='.repeat(60));
  console.log('📊 VERIFICATION REPORT');
  console.log('='.repeat(60));
  
  console.log(`\n⏰ Timestamp: ${report.timestamp}`);
  console.log(`🌐 Network: ${report.network} (Chain ID: ${report.chainId})`);
  
  console.log(`\n📈 Summary:`);
  console.log(`   Total Checks: ${report.summary.totalChecks}`);
  console.log(`   Passed: ${report.summary.passedChecks} ✅`);
  console.log(`   Failed: ${report.summary.failedChecks} ❌`);
  
  if (report.summary.allChecksPass) {
    console.log(`\n✅ ALL CHECKS PASSED!`);
    console.log(`\n🎉 Seaport protocol is properly deployed and functional on Arbitrum Sepolia.`);
    console.log(`   You can proceed with marketplace integration.`);
  } else {
    console.log(`\n❌ SOME CHECKS FAILED`);
    console.log(`\n⚠️  Seaport protocol may not be fully functional on Arbitrum Sepolia.`);
    console.log(`   Please review the failed checks above.`);
    
    // Provide recommendations
    console.log(`\n💡 Recommendations:`);
    
    if (!report.results.seaportContractExists.success) {
      console.log(`   - Seaport contract not found. Verify the canonical address is correct.`);
      console.log(`   - Check if Seaport 1.6 is deployed on Arbitrum Sepolia.`);
    }
    
    if (!report.results.conduitControllerExists.success) {
      console.log(`   - Conduit Controller not found. Verify the canonical address is correct.`);
    }
    
    if (!report.results.seaportFunctional.success) {
      console.log(`   - Seaport contract exists but is not responding to calls.`);
      console.log(`   - Check RPC connectivity and try again.`);
      console.log(`   - Verify the contract ABI matches the deployed version.`);
    }
    
    console.log(`\n🔗 Useful Links:`);
    console.log(`   - Seaport Documentation: https://docs.opensea.io/reference/seaport-overview`);
    console.log(`   - Arbitrum Sepolia Explorer: ${report.rpcUrl}`);
  }
  
  console.log('\n' + '='.repeat(60));
}

/**
 * Main execution
 */
async function main() {
  try {
    const report = await verifySeaportDeployment();
    printReport(report);
    
    // Exit with appropriate code
    process.exit(report.summary.allChecksPass ? 0 : 1);
  } catch (error) {
    console.error('\n❌ Fatal Error:', error);
    console.error('\nVerification failed due to an unexpected error.');
    process.exit(1);
  }
}

// Run the script
main();
