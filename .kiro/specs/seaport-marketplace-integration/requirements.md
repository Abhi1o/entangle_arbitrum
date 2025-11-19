# Requirements Document: Seaport NFT Marketplace Integration

## Introduction

This document outlines the requirements for integrating OpenSea's Seaport protocol into the Entangle meeting NFT marketplace. The current implementation uses a custom NFT marketplace contract for trading meeting NFTs (ERC721 tokens minted from auction winners). We will replace this with Seaport while maintaining the existing UI and user experience, enabling more advanced trading features and better compatibility with the broader NFT ecosystem.

## Glossary

- **Seaport**: OpenSea's decentralized NFT marketplace protocol for safely and efficiently buying and selling NFTs
- **Meeting NFT**: An ERC721 token minted to auction winners, representing access to a meeting with a creator
- **Creator Token**: An ERC20 token created by meeting hosts, used as the payment currency for NFT trades
- **Trading Window**: The time period between auction end and meeting start when NFTs can be traded
- **Legacy Marketplace**: The existing custom NFT marketplace contract currently in use
- **Order**: A Seaport data structure representing an offer to trade (listing or bid)
- **Consideration**: Items that must be received to fulfill an order (what the buyer pays)
- **Offer**: Items that will be transferred when an order is fulfilled (what the seller provides)
- **Conduit**: A Seaport contract that manages token approvals for efficient transfers
- **Zone**: An optional contract that can enforce additional validation logic on orders
- **Fulfillment**: The act of executing a trade by matching offer and consideration items

## Requirements

### Requirement 1: Seaport Compatibility Analysis

**User Story:** As a developer, I want to verify that our NFTs and tokens are compatible with Seaport, so that I can confidently proceed with the integration.

#### Acceptance Criteria

1. WHEN analyzing the MeetingAuction contract THEN the system SHALL confirm that minted NFTs are standard ERC721 tokens compatible with Seaport
2. WHEN analyzing creator tokens THEN the system SHALL confirm they are standard ERC20 tokens compatible with Seaport
3. WHEN checking Avalanche Fuji network THEN the system SHALL confirm Seaport v1.6 is deployed at address `0x0000000000000068F116a894984e2DB1123eB395`
4. WHEN checking Conduit Controller THEN the system SHALL confirm it is deployed at address `0x00000000F9490004C11Cef243f5400493c00Ad63`
5. WHEN verifying NFT transferability THEN the system SHALL confirm that meeting NFTs can be transferred between addresses without restrictions

### Requirement 2: Seaport Service Implementation

**User Story:** As a developer, I want a comprehensive Seaport service layer, so that the application can interact with Seaport contracts efficiently and safely.

#### Acceptance Criteria

1. WHEN initializing the Seaport service THEN the system SHALL connect to the correct Seaport contract address for Avalanche Fuji
2. WHEN creating orders THEN the system SHALL use the Para wallet integration for transaction signing
3. WHEN handling errors THEN the system SHALL provide user-friendly error messages with suggested actions
4. WHEN managing token approvals THEN the system SHALL check existing allowances before requesting new approvals
5. WHEN processing transactions THEN the system SHALL wait for confirmations and emit appropriate events

### Requirement 3: Listing Creation with Seaport

**User Story:** As an NFT owner, I want to list my meeting NFT for sale using creator tokens, so that other users can purchase it during the trading window.

#### Acceptance Criteria

1. WHEN creating a listing THEN the system SHALL validate that the trading window is active (between auction end and meeting start)
2. WHEN creating a listing THEN the system SHALL request NFT approval for Seaport if not already approved
3. WHEN creating a listing THEN the system SHALL create a Seaport order with the NFT as offer and creator tokens as consideration
4. WHEN creating a listing THEN the system SHALL set the order expiration to the earlier of 24 hours or meeting start time
5. WHEN a listing is created THEN the system SHALL return the order hash for tracking

### Requirement 4: Offer Creation with Seaport

**User Story:** As a user with creator tokens, I want to make an offer on a meeting NFT, so that the owner can accept my offer if they choose.

#### Acceptance Criteria

1. WHEN making an offer THEN the system SHALL validate that the user has sufficient creator token balance
2. WHEN making an offer THEN the system SHALL request creator token approval for Seaport if not already approved
3. WHEN making an offer THEN the system SHALL create a Seaport order with creator tokens as offer and the NFT as consideration
4. WHEN making an offer THEN the system SHALL allow the user to specify an expiration time within the trading window
5. WHEN an offer is created THEN the system SHALL return the order hash for tracking

### Requirement 5: Buy Now Functionality

**User Story:** As a buyer, I want to instantly purchase a listed NFT at the asking price, so that I can secure the meeting access quickly.

#### Acceptance Criteria

1. WHEN buying an NFT THEN the system SHALL validate that the listing order is still active and not expired
2. WHEN buying an NFT THEN the system SHALL check that the buyer has sufficient creator token balance
3. WHEN buying an NFT THEN 