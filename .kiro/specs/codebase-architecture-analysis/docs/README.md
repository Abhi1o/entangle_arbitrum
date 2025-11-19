# Codebase Architecture Analysis Documentation

This directory contains comprehensive documentation for the Carpe Tempus (Entangle) meeting auction platform architecture.

---

## Documentation Index

### Completed Documentation

#### 1. Core Authentication Flow
**Status:** ✅ Completed  
**Location:** `design.md` (Authentication Flow section)  
**Coverage:**
- ProfessionalAuthContext and AuthManager singleton pattern
- Single-check authentication system
- Token refresh mechanism (2-minute periodic verification)
- Para wallet integration and verification token flow

#### 2. API Service Architecture
**Status:** ✅ Completed  
**Files:**
- [`api-service-architecture.md`](./api-service-architecture.md) - Comprehensive documentation
- [`api-service-diagrams.md`](./api-service-diagrams.md) - Visual diagrams
- [`api-service-quick-reference.md`](./api-service-quick-reference.md) - Quick reference guide

**Coverage:**
- Singleton pattern implementation
- Caching strategy (30-second TTL)
- Fallback mechanism for missing endpoints
- Error handling and retry logic
- All API endpoints with request/response formats
- React hooks integration
- TypeScript type definitions
- Best practices and troubleshooting

---

## Quick Navigation

### For Developers

**Getting Started:**
1. Read [`api-service-quick-reference.md`](./api-service-quick-reference.md) for common operations
2. Review [`api-service-diagrams.md`](./api-service-diagrams.md) for visual understanding
3. Reference [`api-service-architecture.md`](./api-service-architecture.md) for deep dive

**Common Tasks:**
- Authentication: See "Authentication Flow" in diagrams
- API Calls: See "Quick Start" in quick reference
- Error Handling: See "Error Handling" section in architecture doc
- Caching: See "Caching Strategy" in architecture doc

### For Architects

**System Understanding:**
1. Review `requirements.md` for system requirements
2. Study `design.md` for overall architecture
3. Examine `api-service-architecture.md` for API layer details
4. Analyze `api-service-diagrams.md` for visual architecture

**Key Patterns:**
- Singleton Pattern: API Service, AuthManager
- Caching Strategy: 30-second TTL for GET requests
- Fallback Mechanism: Graceful degradation
- Error Handling: Comprehensive error categorization

---

## Documentation Structure

```
docs/
├── README.md                           # This file
├── api-service-architecture.md         # Comprehensive API Service documentation
├── api-service-diagrams.md            # Visual diagrams and flowcharts
└── api-service-quick-reference.md     # Quick reference for developers
```

---

## Key Features Documented

### API Service Layer

✅ **Singleton Pattern**
- Single instance management
- Shared cache across components
- Consistent configuration

✅ **Intelligent Caching**
- 30-second TTL for GET requests
- Automatic expiration and cleanup
- Per-user cache isolation

✅ **Graceful Fallback**
- Mock authentication tokens
- Empty arrays for data endpoints
- Frontend works without backend

✅ **Comprehensive Error Handling**
- Network errors
- HTTP status codes
- Validation errors
- Authentication errors

✅ **TypeScript Type Safety**
- Full type coverage
- Request/response interfaces
- Type-safe API calls

✅ **React Hooks Integration**
- useApi, useAuthApi, useAuctionApi, useMeetingApi
- Built-in loading states
- Automatic error handling

---

## API Endpoints Summary

### Authentication (3 endpoints)
- `POST /api/auth/para-auth` - Para wallet authentication
- `POST /api/auth/import-session` - Import Para session
- `GET /api/auth/verify` - Verify JWT token

### Auctions (3 endpoints)
- `POST /api/auctions/created` - Record auction creation
- `GET /api/auctions/active` - Get active auctions
- `GET /api/auctions/user` - Get user's auctions

### Meetings & NFTs (4 endpoints)
- `GET /api/meetings/my-meetings` - Get creator's meetings
- `GET /api/meetings/my-auction-nfts` - Get winner's NFTs
- `POST /api/meetings/access-winner-meeting` - Verify winner access
- `POST /api/meetings/burn-nft-access` - Burn NFT for access

### System (1 endpoint)
- `GET /health` - System health check

**Total: 11 endpoints documented**

---

## Visual Diagrams Available

1. **API Service Class Structure** - Complete class diagram
2. **Request Flow with Caching** - Sequence diagram
3. **Authentication Flow** - Sequence diagram
4. **Token Verification and Refresh** - Sequence diagram
5. **Error Handling Flow** - Flowchart
6. **Caching Strategy** - Flowchart
7. **Fallback Mechanism** - Flowchart
8. **React Hooks Integration** - Component diagram
9. **Singleton Pattern** - Sequence diagram
10. **Cache Lifecycle** - State diagram
11. **Error Decision Tree** - Flowchart
12. **API Service Lifecycle** - Sequence diagram
13. **Type Flow** - Data flow diagram
14. **Performance Optimization** - Flowchart

---

## Requirements Coverage

This documentation addresses the following requirements from `requirements.md`:

### Requirement 8: Transaction Error Handling
- **8.1** ✅ User-friendly error messages for transaction failures
- **8.2** ✅ Insufficient balance detection and display
- **8.3** ✅ Transaction rejection handling
- **8.4** ✅ Transaction error logging with hashes
- **8.5** ✅ Network connectivity error handling with retry

---

## Next Steps

### Pending Documentation Tasks

The following tasks from `tasks.md` are pending:

- [ ] 3. Document Blockchain Integration Layer
- [ ] 4. Document State Management Patterns
- [ ] 5. Document Component Architecture
- [ ] 6. Document Auction Lifecycle
- [ ] 7. Document NFT and Meeting Access Flow
- [ ] 8. Document Error Handling Strategies
- [ ] 9. Document Performance Optimization Techniques
- [ ] 10. Document Security Measures

### Recommended Reading Order

For new developers:
1. `requirements.md` - Understand system requirements
2. `design.md` - Learn overall architecture
3. `api-service-quick-reference.md` - Get started quickly
4. `api-service-diagrams.md` - Visual understanding
5. `api-service-architecture.md` - Deep dive when needed

For experienced developers:
1. `api-service-architecture.md` - Comprehensive details
2. `api-service-diagrams.md` - Visual reference
3. `api-service-quick-reference.md` - Quick lookup

---

## Contributing

When adding new documentation:

1. **Follow the structure:**
   - Overview section
   - Detailed sections with code examples
   - Visual diagrams where helpful
   - Best practices
   - Troubleshooting

2. **Use consistent formatting:**
   - Code blocks with language specification
   - Mermaid diagrams for visuals
   - Tables for reference data
   - Clear headings and sections

3. **Update this README:**
   - Add new documentation to index
   - Update requirements coverage
   - Add to quick navigation

4. **Cross-reference:**
   - Link related documentation
   - Reference source code locations
   - Point to examples

---

## Maintenance

**Last Updated:** November 2024  
**Documentation Version:** 1.0.0  
**Codebase Version:** Next.js 15.2.4, React 19

**Maintainers:**
- Architecture documentation
- API Service layer
- Authentication system
- Error handling

---

## Feedback

For documentation improvements:
1. Review existing documentation
2. Identify gaps or unclear sections
3. Propose improvements
4. Update documentation
5. Update this README

---

## License

This documentation is part of the Carpe Tempus project and follows the same license as the main codebase.
