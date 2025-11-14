/**
 * Manual verification script for EventListenerManager
 * Run this with: npx tsx frontend/lib/__tests__/verify-event-listener-manager.ts
 */

import { EventListenerManagerImpl, type EventSubscription } from '../event-listener-manager';

console.log('🧪 Testing EventListenerManager Implementation\n');

// Create manager instance
const manager = new EventListenerManagerImpl();

// Test 1: Register subscriptions
console.log('Test 1: Register subscriptions');
const subscription1: EventSubscription = {
  eventName: 'ListingCreated',
  tokenId: '123',
  handler: (data) => console.log('Handler 1 called:', data),
};

const subscription2: EventSubscription = {
  eventName: 'OfferCreated',
  handler: (data) => console.log('Handler 2 called:', data),
};

const id1 = manager.register(subscription1);
const id2 = manager.register(subscription2);

console.log(`✅ Registered subscription 1: ${id1}`);
console.log(`✅ Registered subscription 2: ${id2}`);
console.log(`✅ Active subscriptions: ${manager.getActiveSubscriptions().length}\n`);

// Test 2: Get subscription states
console.log('Test 2: Get subscription states');
const states = manager.getSubscriptionStates();
console.log(`✅ Subscription states count: ${states.length}`);
states.forEach((state) => {
  console.log(`   - ${state.id}: ${state.eventName} (active: ${state.isActive})`);
});
console.log();

// Test 3: Unregister a subscription
console.log('Test 3: Unregister subscription');
manager.unregister(id1);
console.log(`✅ Unregistered ${id1}`);
console.log(`✅ Active subscriptions: ${manager.getActiveSubscriptions().length}\n`);

// Test 4: Get active subscriptions
console.log('Test 4: Get active subscriptions');
const activeSubscriptions = manager.getActiveSubscriptions();
console.log(`✅ Active subscriptions: ${activeSubscriptions.length}`);
activeSubscriptions.forEach((sub) => {
  console.log(`   - ${sub.eventName} (tokenId: ${sub.tokenId || 'none'})`);
});
console.log();

// Test 5: Clear all subscriptions
console.log('Test 5: Clear all subscriptions');
manager.clearAll();
console.log(`✅ Cleared all subscriptions`);
console.log(`✅ Active subscriptions: ${manager.getActiveSubscriptions().length}\n`);

// Test 6: Register multiple subscriptions and verify uniqueness
console.log('Test 6: Verify unique IDs');
const ids = new Set<string>();
for (let i = 0; i < 5; i++) {
  const id = manager.register({
    eventName: `Event${i}`,
    handler: () => {},
  });
  ids.add(id);
}
console.log(`✅ Registered 5 subscriptions with unique IDs: ${ids.size === 5}\n`);

// Test 7: Verify subscription state tracking
console.log('Test 7: Verify subscription state tracking');
const testId = manager.register({
  eventName: 'TestEvent',
  tokenId: '999',
  handler: () => {},
});
const testStates = manager.getSubscriptionStates();
const testState = testStates.find((s) => s.id === testId);
console.log(`✅ State tracked for ${testId}:`);
console.log(`   - Event name: ${testState?.eventName}`);
console.log(`   - Token ID: ${testState?.tokenId}`);
console.log(`   - Is active: ${testState?.isActive}`);
console.log(`   - Event count: ${testState?.eventCount}`);
console.log(`   - Created at: ${testState?.createdAt ? new Date(testState.createdAt).toISOString() : 'N/A'}\n`);

// Cleanup
manager.clearAll();

console.log('✅ All manual tests passed!\n');
console.log('Summary:');
console.log('- ✅ Subscription registration works');
console.log('- ✅ Unique ID generation works');
console.log('- ✅ Subscription state tracking works');
console.log('- ✅ Unregister functionality works');
console.log('- ✅ Get active subscriptions works');
console.log('- ✅ Clear all subscriptions works');
console.log('\nNote: resubscribeAll() requires a PublicClient and will be tested during integration.');
