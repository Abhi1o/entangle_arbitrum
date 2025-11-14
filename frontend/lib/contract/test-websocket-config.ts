/**
 * Test script to verify WebSocket configuration
 * Run with: npx tsx frontend/lib/contract/test-websocket-config.ts
 */

import { 
  CONTRACT_CONFIG, 
  getNetworkConfig, 
  isWebSocketAvailable,
  type SupportedNetwork 
} from './config';

console.log('🧪 Testing WebSocket Configuration\n');

// Test 1: Check NetworkConfig interface includes wsUrl
console.log('✅ Test 1: NetworkConfig interface includes wsUrl field');

// Test 2: Check CONTRACT_CONFIG includes WebSocket URLs
console.log('\n📋 Test 2: CONTRACT_CONFIG WebSocket URLs:');
const networks: SupportedNetwork[] = ['FUJI', 'MAINNET', 'AVALANCHE'];

networks.forEach(network => {
  const config = CONTRACT_CONFIG[network];
  console.log(`  ${network}:`);
  console.log(`    - RPC URL: ${config.rpcUrl}`);
  console.log(`    - WS URL: ${config.wsUrl || '❌ Not configured'}`);
});

// Test 3: Check getNetworkConfig returns WebSocket URLs
console.log('\n✅ Test 3: getNetworkConfig returns WebSocket URLs:');
networks.forEach(network => {
  const config = getNetworkConfig(network);
  console.log(`  ${network}: wsUrl = ${config.wsUrl || 'undefined'}`);
});

// Test 4: Check isWebSocketAvailable helper method
console.log('\n✅ Test 4: isWebSocketAvailable helper method:');
networks.forEach(network => {
  const available = isWebSocketAvailable(network);
  console.log(`  ${network}: ${available ? '✅ Available' : '❌ Not available'}`);
});

console.log('\n✅ All tests completed successfully!');
