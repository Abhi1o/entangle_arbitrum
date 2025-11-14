/**
 * Event Listener Optimization Tests
 * Tests for duplicate prevention and concurrent listener limits
 * Requirements: 8.2, 8.5
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { EventListenerManagerImpl } from '../event-listener-manager';
import type { EventSubscription } from '../event-listener-manager';

describe('EventListenerManager Optimizations', () => {
  let manager: EventListenerManagerImpl;

  beforeEach(() => {
    manager = new EventListenerManagerImpl();
  });

  afterEach(() => {
    manager.clearAll();
  });

  describe('Duplicate Prevention', () => {
    it('should prevent duplicate subscriptions for same event', () => {
      const handler = () => {};
      const subscription: EventSubscription = {
        eventName: 'ListingCreated',
        handler,
      };

      // Register same subscription twice
      const id1 = manager.register(subscription);
      const id2 = manager.register(subscription);

      // Should return same ID (reuse existing subscription)
      expect(id1).toBe(id2);
      expect(manager.getSubscriptionCount()).toBe(1);
    });

    it('should prevent duplicate subscriptions for same event and tokenId', () => {
      const handler = () => {};
      const subscription: EventSubscription = {
        eventName: 'ListingCreated',
        tokenId: '123',
        handler,
      };

      const id1 = manager.register(subscription);
      const id2 = manager.register(subscription);

      expect(id1).toBe(id2);
      expect(manager.getSubscriptionCount()).toBe(1);
    });

    it('should allow different subscriptions for same event but different tokenIds', () => {
      const handler = () => {};
      
      const subscription1: EventSubscription = {
        eventName: 'ListingCreated',
        tokenId: '123',
        handler,
      };
      
      const subscription2: EventSubscription = {
        eventName: 'ListingCreated',
        tokenId: '456',
        handler,
      };

      const id1 = manager.register(subscription1);
      const id2 = manager.register(subscription2);

      expect(id1).not.toBe(id2);
      expect(manager.getSubscriptionCount()).toBe(2);
    });

    it('should allow different subscriptions for different events', () => {
      const handler = () => {};
      
      const subscription1: EventSubscription = {
        eventName: 'ListingCreated',
        handler,
      };
      
      const subscription2: EventSubscription = {
        eventName: 'OfferCreated',
        handler,
      };

      const id1 = manager.register(subscription1);
      const id2 = manager.register(subscription2);

      expect(id1).not.toBe(id2);
      expect(manager.getSubscriptionCount()).toBe(2);
    });
  });

  describe('Concurrent Listener Limit', () => {
    it('should enforce maximum concurrent listeners', () => {
      const maxListeners = manager.getMaxConcurrentListeners();
      const handler = () => {};

      // Register up to max
      for (let i = 0; i < maxListeners; i++) {
        const subscription: EventSubscription = {
          eventName: `Event${i}`,
          handler,
        };
        manager.register(subscription);
      }

      expect(manager.getSubscriptionCount()).toBe(maxListeners);
      expect(manager.isAtCapacity()).toBe(true);

      // Try to register one more (should throw)
      const extraSubscription: EventSubscription = {
        eventName: 'ExtraEvent',
        handler,
      };

      expect(() => manager.register(extraSubscription)).toThrow();
    });

    it('should allow registration after unregistering', () => {
      const maxListeners = manager.getMaxConcurrentListeners();
      const handler = () => {};

      // Fill to capacity
      const ids: string[] = [];
      for (let i = 0; i < maxListeners; i++) {
        const subscription: EventSubscription = {
          eventName: `Event${i}`,
          handler,
        };
        ids.push(manager.register(subscription));
      }

      expect(manager.isAtCapacity()).toBe(true);

      // Unregister one
      manager.unregister(ids[0]);

      expect(manager.isAtCapacity()).toBe(false);

      // Should be able to register again
      const newSubscription: EventSubscription = {
        eventName: 'NewEvent',
        handler,
      };

      expect(() => manager.register(newSubscription)).not.toThrow();
      expect(manager.getSubscriptionCount()).toBe(maxListeners);
    });

    it('should report correct capacity status', () => {
      const handler = () => {};

      expect(manager.isAtCapacity()).toBe(false);

      // Register some subscriptions
      for (let i = 0; i < 10; i++) {
        const subscription: EventSubscription = {
          eventName: `Event${i}`,
          handler,
        };
        manager.register(subscription);
      }

      expect(manager.isAtCapacity()).toBe(false);
      expect(manager.getSubscriptionCount()).toBe(10);
    });
  });

  describe('Subscription Cleanup', () => {
    it('should clean up subscription key mapping on unregister', () => {
      const handler = () => {};
      const subscription: EventSubscription = {
        eventName: 'ListingCreated',
        tokenId: '123',
        handler,
      };

      const id = manager.register(subscription);
      expect(manager.getSubscriptionCount()).toBe(1);

      manager.unregister(id);
      expect(manager.getSubscriptionCount()).toBe(0);

      // Should be able to register same subscription again
      const newId = manager.register(subscription);
      expect(newId).not.toBe(id); // New ID since old one was cleaned up
      expect(manager.getSubscriptionCount()).toBe(1);
    });

    it('should clear all subscriptions and mappings', () => {
      const handler = () => {};

      // Register multiple subscriptions
      for (let i = 0; i < 5; i++) {
        const subscription: EventSubscription = {
          eventName: `Event${i}`,
          handler,
        };
        manager.register(subscription);
      }

      expect(manager.getSubscriptionCount()).toBe(5);

      manager.clearAll();

      expect(manager.getSubscriptionCount()).toBe(0);

      // Should be able to register again after clear
      const subscription: EventSubscription = {
        eventName: 'Event0',
        handler,
      };

      expect(() => manager.register(subscription)).not.toThrow();
      expect(manager.getSubscriptionCount()).toBe(1);
    });
  });

  describe('Subscription State Tracking', () => {
    it('should track subscription states', () => {
      const handler = () => {};
      const subscription: EventSubscription = {
        eventName: 'ListingCreated',
        tokenId: '123',
        handler,
      };

      const id = manager.register(subscription);
      const states = manager.getSubscriptionStates();

      expect(states).toHaveLength(1);
      expect(states[0].id).toBe(id);
      expect(states[0].eventName).toBe('ListingCreated');
      expect(states[0].tokenId).toBe('123');
      expect(states[0].isActive).toBe(true);
      expect(states[0].eventCount).toBe(0);
    });

    it('should return active subscriptions', () => {
      const handler = () => {};

      for (let i = 0; i < 3; i++) {
        const subscription: EventSubscription = {
          eventName: `Event${i}`,
          handler,
        };
        manager.register(subscription);
      }

      const activeSubscriptions = manager.getActiveSubscriptions();
      expect(activeSubscriptions).toHaveLength(3);
      expect(activeSubscriptions.every(sub => sub.eventName.startsWith('Event'))).toBe(true);
    });
  });
});
