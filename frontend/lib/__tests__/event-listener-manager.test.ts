/**
 * Basic verification tests for EventListenerManager
 * These tests verify core functionality without mocking
 */

import { EventListenerManagerImpl, type EventSubscription } from '../event-listener-manager';

describe('EventListenerManager', () => {
  let manager: EventListenerManagerImpl;

  beforeEach(() => {
    manager = new EventListenerManagerImpl();
  });

  afterEach(() => {
    manager.clearAll();
  });

  test('should register event subscriptions', () => {
    const subscription: EventSubscription = {
      eventName: 'ListingCreated',
      tokenId: '123',
      handler: jest.fn(),
    };

    const id = manager.register(subscription);

    expect(id).toMatch(/^sub_\d+$/);
    expect(manager.getActiveSubscriptions()).toHaveLength(1);
  });

  test('should generate unique subscription IDs', () => {
    const subscription1: EventSubscription = {
      eventName: 'ListingCreated',
      handler: jest.fn(),
    };

    const subscription2: EventSubscription = {
      eventName: 'OfferCreated',
      handler: jest.fn(),
    };

    const id1 = manager.register(subscription1);
    const id2 = manager.register(subscription2);

    expect(id1).not.toBe(id2);
    expect(manager.getActiveSubscriptions()).toHaveLength(2);
  });

  test('should unregister event subscriptions', () => {
    const unsubscribeMock = jest.fn();
    const subscription: EventSubscription = {
      eventName: 'ListingCreated',
      handler: jest.fn(),
      unsubscribe: unsubscribeMock,
    };

    const id = manager.register(subscription);
    expect(manager.getActiveSubscriptions()).toHaveLength(1);

    manager.unregister(id);

    expect(unsubscribeMock).toHaveBeenCalled();
    expect(manager.getActiveSubscriptions()).toHaveLength(0);
  });

  test('should handle unregistering non-existent subscription', () => {
    expect(() => {
      manager.unregister('non-existent-id');
    }).not.toThrow();
  });

  test('should get all active subscriptions', () => {
    const subscription1: EventSubscription = {
      eventName: 'ListingCreated',
      handler: jest.fn(),
    };

    const subscription2: EventSubscription = {
      eventName: 'OfferCreated',
      tokenId: '456',
      handler: jest.fn(),
    };

    manager.register(subscription1);
    manager.register(subscription2);

    const subscriptions = manager.getActiveSubscriptions();

    expect(subscriptions).toHaveLength(2);
    expect(subscriptions[0].eventName).toBe('ListingCreated');
    expect(subscriptions[1].eventName).toBe('OfferCreated');
    expect(subscriptions[1].tokenId).toBe('456');
  });

  test('should track subscription states', () => {
    const subscription: EventSubscription = {
      eventName: 'TradeExecuted',
      tokenId: '789',
      handler: jest.fn(),
    };

    const id = manager.register(subscription);
    const states = manager.getSubscriptionStates();

    expect(states).toHaveLength(1);
    expect(states[0].id).toBe(id);
    expect(states[0].eventName).toBe('TradeExecuted');
    expect(states[0].tokenId).toBe('789');
    expect(states[0].isActive).toBe(true);
    expect(states[0].eventCount).toBe(0);
    expect(states[0].lastEventAt).toBeNull();
    expect(states[0].createdAt).toBeGreaterThan(0);
  });

  test('should clear all subscriptions', () => {
    const unsubscribe1 = jest.fn();
    const unsubscribe2 = jest.fn();

    manager.register({
      eventName: 'ListingCreated',
      handler: jest.fn(),
      unsubscribe: unsubscribe1,
    });

    manager.register({
      eventName: 'OfferCreated',
      handler: jest.fn(),
      unsubscribe: unsubscribe2,
    });

    expect(manager.getActiveSubscriptions()).toHaveLength(2);

    manager.clearAll();

    expect(unsubscribe1).toHaveBeenCalled();
    expect(unsubscribe2).toHaveBeenCalled();
    expect(manager.getActiveSubscriptions()).toHaveLength(0);
    expect(manager.getSubscriptionStates()).toHaveLength(0);
  });

  test('should preserve subscription configuration', () => {
    const handler = jest.fn();
    const subscription: EventSubscription = {
      eventName: 'ListingCreated',
      tokenId: '123',
      handler,
    };

    manager.register(subscription);
    const subscriptions = manager.getActiveSubscriptions();

    expect(subscriptions[0].eventName).toBe('ListingCreated');
    expect(subscriptions[0].tokenId).toBe('123');
    expect(subscriptions[0].handler).toBe(handler);
  });

  test('should handle subscriptions without tokenId', () => {
    const subscription: EventSubscription = {
      eventName: 'ListingCreated',
      handler: jest.fn(),
    };

    const id = manager.register(subscription);
    const subscriptions = manager.getActiveSubscriptions();

    expect(subscriptions[0].tokenId).toBeUndefined();
    
    const states = manager.getSubscriptionStates();
    expect(states[0].tokenId).toBeUndefined();
  });
});
