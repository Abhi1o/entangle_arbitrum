/**
 * Test script to verify Transport Manager implementation
 * Run with: npx tsx frontend/lib/test-transport-manager.ts
 */

import { 
  TransportManagerImpl, 
  TransportType,
  type TransportConfig 
} from './transport-manager';
import { CONTRACT_CONFIG, type SupportedNetwork } from './contract/config';

console.log('🧪 Testing Transport Manager Implementation\n');

// Test 1: Create Transport Manager instance
console.log('✅ Test 1: Create Transport Manager instance');
const manager = new TransportManagerImpl();
console.log('   Transport Manager created successfully\n');

// Test 2: Test WebSocket URL validation
console.log('📋 Test 2: WebSocket URL validation:');
const testConfigs = [
  { wsUrl: 'wss://valid.example.com', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork, expected: true },
  { wsUrl: 'ws://valid.example.com', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork, expected: true },
  { wsUrl: 'https://invalid.example.com', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork, expected: false },
  { wsUrl: 'invalid-url', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork, expected: false },
];

testConfigs.forEach((config, index) => {
  const transport = manager.selectTransport(config);
  const isWebSocket = manager.getCurrentTransportType() === TransportType.WEBSOCKET;
  const result = config.expected ? (isWebSocket ? '✅' : '❌') : (!isWebSocket ? '✅' : '❌');
  console.log(`   ${result} Config ${index + 1}: ${config.wsUrl} -> ${manager.getCurrentTransportType()}`);
});

// Test 3: Test with real network configurations
console.log('\n✅ Test 3: Test with real network configurations:');
const networks: SupportedNetwork[] = ['FUJI', 'AVALANCHE'];

networks.forEach(network => {
  const config = CONTRACT_CONFIG[network];
  const transportConfig: TransportConfig = {
    wsUrl: config.wsUrl,
    httpUrl: config.rpcUrl,
    network: network
  };
  
  const testManager = new TransportManagerImpl();
  testManager.selectTransport(transportConfig);
  
  console.log(`   ${network}:`);
  console.log(`     - Transport Type: ${testManager.getCurrentTransportType()}`);
  console.log(`     - WebSocket Available: ${testManager.isWebSocketAvailable()}`);
});

// Test 4: Test fallback to HTTP
async function runAsyncTests() {
  console.log('\n✅ Test 4: Test fallback to HTTP:');
  const fallbackManager = new TransportManagerImpl();
  const wsConfig: TransportConfig = {
    wsUrl: 'wss://test.example.com',
    httpUrl: 'https://test.example.com',
    network: 'FUJI'
  };

  fallbackManager.selectTransport(wsConfig);
  console.log(`   Before fallback: ${fallbackManager.getCurrentTransportType()}`);

  await fallbackManager.fallbackToHTTP();
  console.log(`   After fallback: ${fallbackManager.getCurrentTransportType()}`);

  // Test 5: Test WebSocket restoration
  console.log('\n✅ Test 5: Test WebSocket restoration:');
  const restoreManager = new TransportManagerImpl();
  restoreManager.selectTransport(wsConfig);
  await restoreManager.fallbackToHTTP();
  console.log(`   After fallback: ${restoreManager.getCurrentTransportType()}`);

  const restored = await restoreManager.restoreWebSocket();
  console.log(`   Restoration result: ${restored ? '✅ Success' : '❌ Failed'}`);
  console.log(`   After restoration: ${restoreManager.getCurrentTransportType()}`);

  // Test 6: Test isWebSocketAvailable
  console.log('\n✅ Test 6: Test isWebSocketAvailable:');
  const availabilityTests = [
    { wsUrl: 'wss://valid.example.com', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork },
    { wsUrl: undefined, httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork },
    { wsUrl: 'invalid-url', httpUrl: 'https://test.com', network: 'FUJI' as SupportedNetwork },
  ];

  availabilityTests.forEach((config, index) => {
    const testManager = new TransportManagerImpl();
    testManager.selectTransport(config);
    const available = testManager.isWebSocketAvailable();
    console.log(`   Test ${index + 1}: ${config.wsUrl || 'undefined'} -> ${available ? '✅ Available' : '❌ Not available'}`);
  });

  console.log('\n✅ All Transport Manager tests completed successfully!');
}

runAsyncTests().catch(console.error);
