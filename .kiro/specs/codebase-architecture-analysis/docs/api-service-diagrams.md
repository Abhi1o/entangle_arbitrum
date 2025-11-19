# API Service Architecture Diagrams

This document contains visual diagrams illustrating the API Service architecture, request flow, caching strategy, and error handling mechanisms.

---

## 1. API Service Class Structure

```mermaid
classDiagram
    class ApiService {
        -static instance: ApiService
        -baseUrl: string
        -getAuthToken: Function
        -onError: Function
        -requestCache: Map
        -CACHE_TTL: number
        
        +static getInstance() ApiService
        +request(endpoint, options, useCache) Promise
        +clearCache() void
        +getCachedData(key) any
        +setCachedData(key, data, ttl) void
        
        +paraAuth(token, address) Promise~AuthResponse~
        +importSession(session) Promise~AuthResponse~
        +verifyToken() Promise~AuthResponse~
        
        +recordAuctionCreation(data) Promise
        +getActiveAuctions() Promise
        +getUserAuctions() Promise
        
        +getMyMeetings() Promise
        +getMyAuctionNFTs() Promise
        +verifyWinnerAccess(auctionId, tokenId) Promise
        +burnNFTForAccess(auctionId, tokenId, txHash) Promise
        
        +healthCheck() Promise~HealthCheckResponse~
        +isAvailable() Promise~boolean~
        +getAuthStatus() Promise
        
        -generateMockToken(token) string
    }
    
    class AuthResponse {
        +success: boolean
        +token: string
        +user: User
        +wallet: Wallet
        +note: string
        +error: string
    }
    
    class AuctionData {
        +id: string
        +title: string
        +description: string
        +creatorWallet: string
        +reservePrice: number
        +duration: number
        +meetingDuration: number
        +status: string
        +createdAt: string
    }
    
    class MeetingData {
        +auctionId: string
        +title: string
        +meetingUrl: string
        +scheduledAt: string
        +status: string
    }
    
    ApiService --> AuthResponse
    ApiService --> AuctionData
    ApiService --> MeetingData
```

---

## 2. Request Flow with Caching

```mermaid
sequenceDiagram
    participant Component
    participant Hook
    participant ApiService
    participant Cache
    participant Backend
    
    Component->>Hook: Call API method
    Hook->>ApiService: request(endpoint, options)
    
    alt GET Request with Cache Enabled
        ApiService->>Cache: getCachedData(key)
        
        alt Cache Hit
            Cache-->>ApiService: Return cached data
            ApiService-->>Hook: Return data
            Hook-->>Component: Return data
        else Cache Miss
            ApiService->>Backend: fetch(url, options)
            Backend-->>ApiService: Response
            ApiService->>Cache: setCachedData(key, data)
            ApiService-->>Hook: Return data
            Hook-->>Component: Return data
        end
    else POST/PUT/DELETE or Cache Disabled
        ApiService->>Backend: fetch(url, options)
        Backend-->>ApiService: Response
        ApiService-->>Hook: Return data
        Hook-->>Component: Return data
    end
```

---

## 3. Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Component
    participant ApiService
    participant Backend
    participant LocalStorage
    
    User->>Component: Connect Wallet
    Component->>ApiService: paraAuth(token, address)
    
    ApiService->>Backend: POST /api/auth/para-auth
    
    alt Backend Available
        Backend->>Backend: Verify Token
        Backend->>Backend: Create/Update User
        Backend->>Backend: Generate JWT
        Backend-->>ApiService: {success: true, token, user}
        ApiService->>LocalStorage: Store JWT Token
        ApiService-->>Component: AuthResponse
        Component-->>User: Authentication Success
    else Backend Unavailable
        ApiService->>ApiService: Generate Mock Token
        ApiService->>LocalStorage: Store Mock Token
        ApiService-->>Component: Fallback AuthResponse
        Component-->>User: Authentication Success (Fallback)
    end
```

---

## 4. Token Verification and Refresh Flow

```mermaid
sequenceDiagram
    participant AuthManager
    participant ApiService
    participant Backend
    participant Para
    
    Note over AuthManager: Every 2 minutes
    
    AuthManager->>ApiService: verifyToken()
    ApiService->>Backend: GET /api/auth/verify
    
    alt Token Valid
        Backend-->>ApiService: {success: true, user}
        ApiService-->>AuthManager: Token Valid
    else Token Invalid (403)
        Backend-->>ApiService: 403 Forbidden
        ApiService-->>AuthManager: {success: false, error}
        
        AuthManager->>Para: Get New Verification Token
        Para-->>AuthManager: New Token
        
        AuthManager->>ApiService: paraAuth(newToken, address)
        ApiService->>Backend: POST /api/auth/para-auth
        Backend-->>ApiService: {success: true, token, user}
        ApiService-->>AuthManager: New JWT Token
        
        AuthManager->>AuthManager: Update Stored Token
    end
```

---

## 5. Error Handling Flow

```mermaid
flowchart TD
    A[API Request] --> B{Request Type}
    
    B -->|GET| C{Cache Available?}
    C -->|Yes| D[Return Cached Data]
    C -->|No| E[Fetch from Backend]
    
    B -->|POST/PUT/DELETE| E
    
    E --> F{Response Status}
    
    F -->|200 OK| G[Parse JSON]
    G --> H{GET Request?}
    H -->|Yes| I[Cache Response]
    H -->|No| J[Return Response]
    I --> J
    
    F -->|404 Not Found| K{Has Fallback?}
    F -->|403 Forbidden| K
    F -->|500 Server Error| K
    
    K -->|Yes| L[Return Fallback Data]
    K -->|No| M[Throw Error]
    
    F -->|400 Bad Request| M
    F -->|401 Unauthorized| M
    
    M --> N[Call Error Callback]
    N --> O[Log Error]
    O --> P[Throw to Caller]
    
    L --> Q[Log Fallback Usage]
    Q --> J
    
    D --> J
    J --> R[Return to Component]
```

---

## 6. Caching Strategy

```mermaid
flowchart LR
    A[Request] --> B{Method}
    
    B -->|GET| C{useCache param}
    C -->|true| D[Generate Cache Key]
    D --> E[endpoint + auth_state]
    E --> F{Cache Exists?}
    
    F -->|Yes| G{Cache Expired?}
    G -->|No| H[Return Cached Data]
    G -->|Yes| I[Delete Expired Cache]
    I --> J[Fetch from Backend]
    
    F -->|No| J
    J --> K[Store in Cache]
    K --> L[Set TTL: 30s]
    L --> M[Return Data]
    
    C -->|false| J
    B -->|POST/PUT/DELETE| J
    
    H --> M
```

---

## 7. Fallback Mechanism

```mermaid
flowchart TD
    A[API Request] --> B[Try Backend]
    B --> C{Backend Response}
    
    C -->|Success| D[Return Real Data]
    
    C -->|404 Not Found| E{Endpoint Type}
    C -->|403 Forbidden| E
    C -->|500 Server Error| E
    C -->|Network Error| E
    
    E -->|Authentication| F[Generate Mock Token]
    F --> G[Return Mock User Data]
    G --> H[Log Fallback Usage]
    
    E -->|Data Endpoints| I[Return Empty Array]
    I --> J[Maintain Response Structure]
    J --> H
    
    E -->|System Endpoints| K[Return Unknown Status]
    K --> H
    
    E -->|Critical Operations| L[Return Error]
    L --> M[No Fallback]
    M --> N[Throw Error]
    
    H --> O[Allow Frontend to Continue]
```

---

## 8. React Hooks Integration

```mermaid
graph TB
    A[Component] --> B[useApi Hook]
    A --> C[useAuthApi Hook]
    A --> D[useAuctionApi Hook]
    A --> E[useMeetingApi Hook]
    
    B --> F[ApiService Singleton]
    C --> F
    D --> F
    E --> F
    
    B --> G[Loading State]
    B --> H[Error State]
    B --> I[handleApiCall]
    
    C --> J[paraAuth]
    C --> K[importSession]
    C --> L[verifyToken]
    
    D --> M[recordAuctionCreation]
    D --> N[getActiveAuctions]
    D --> O[getUserAuctions]
    
    E --> P[getMyMeetings]
    E --> Q[getMyAuctionNFTs]
    E --> R[verifyWinnerAccess]
    E --> S[burnNFTForAccess]
    
    F --> T[Request Cache]
    F --> U[Auth Token]
    F --> V[Error Handler]
```

---

## 9. Singleton Pattern Implementation

```mermaid
sequenceDiagram
    participant Component1
    participant Component2
    participant ApiService
    participant Instance
    
    Component1->>ApiService: getInstance()
    
    alt First Call
        ApiService->>Instance: new ApiService()
        Instance-->>ApiService: instance
        ApiService->>ApiService: Store in static property
        ApiService-->>Component1: Return instance
    end
    
    Component2->>ApiService: getInstance()
    
    alt Subsequent Call
        ApiService->>ApiService: Return existing instance
        ApiService-->>Component2: Return same instance
    end
    
    Note over Component1,Component2: Both components share same instance
    Note over Instance: Single cache, single configuration
```

---

## 10. Cache Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Empty: Application Start
    
    Empty --> Cached: First Request
    Cached --> Valid: Within TTL
    Valid --> Cached: Cache Hit
    
    Cached --> Expired: TTL Exceeded
    Expired --> Deleted: Auto Cleanup
    Deleted --> Empty: Cache Cleared
    
    Cached --> Invalidated: Manual Clear
    Invalidated --> Empty: clearCache()
    
    Cached --> Cleared: Logout
    Cleared --> Empty: User Session End
    
    Empty --> [*]: Application End
    
    note right of Valid
        Cache TTL: 30 seconds
        Key: endpoint + auth_state
    end note
    
    note right of Cached
        Stored in Map
        {data, timestamp, ttl}
    end note
```

---

## 11. Error Handling Decision Tree

```mermaid
flowchart TD
    A[Error Occurred] --> B{Error Type}
    
    B -->|Network Error| C[Log Error]
    C --> D[Trigger Fallback]
    
    B -->|HTTP 404| E{Endpoint Type}
    E -->|Auth/Data| D
    E -->|Critical| F[Throw Error]
    
    B -->|HTTP 403| G{Token Related?}
    G -->|Yes| H[Return Invalid Token Response]
    G -->|No| D
    
    B -->|HTTP 500| D
    
    B -->|HTTP 400| I[Parse Error Message]
    I --> J[Return Validation Error]
    
    B -->|HTTP 401| K[Clear Auth Token]
    K --> F
    
    D --> L[Generate Fallback Data]
    L --> M[Log Fallback Usage]
    M --> N[Return to Component]
    
    F --> O[Call Error Callback]
    O --> P[Log Error Details]
    P --> Q[Throw to Caller]
    
    H --> R[Trigger Token Refresh]
    R --> N
    
    J --> N
```

---

## 12. API Service Lifecycle

```mermaid
sequenceDiagram
    participant App
    participant ApiService
    participant Cache
    participant Backend
    participant LocalStorage
    
    App->>ApiService: Initialize (App Start)
    ApiService->>ApiService: Create Singleton Instance
    ApiService->>Cache: Initialize Cache Map
    ApiService->>LocalStorage: Get Auth Token
    
    Note over ApiService: Service Ready
    
    loop During Session
        App->>ApiService: Make Requests
        ApiService->>Cache: Check Cache
        ApiService->>Backend: Fetch if Needed
        ApiService->>Cache: Update Cache
    end
    
    App->>ApiService: Logout
    ApiService->>Cache: Clear All Cache
    ApiService->>LocalStorage: Remove Auth Token
    
    Note over ApiService: Service Reset
```

---

## 13. Request/Response Type Flow

```mermaid
graph LR
    A[Component] -->|TypeScript Types| B[API Service]
    
    B -->|AuthResponse| C[Authentication]
    B -->|AuctionData| D[Auctions]
    B -->|MeetingData| E[Meetings]
    B -->|NFTData| F[NFTs]
    B -->|HealthCheckResponse| G[System]
    
    C -->|JWT Token| H[LocalStorage]
    D -->|Auction List| I[UI State]
    E -->|Meeting URLs| I
    F -->|NFT List| I
    G -->|Status Info| I
    
    H -->|Bearer Token| B
    I -->|User Actions| A
    
    style B fill:#4CAF50
    style H fill:#2196F3
    style I fill:#FF9800
```

---

## 14. Performance Optimization Flow

```mermaid
flowchart TD
    A[API Request] --> B{Optimization Check}
    
    B -->|Cached?| C[Return from Cache]
    C --> D[Instant Response]
    
    B -->|Not Cached| E{Singleton?}
    E -->|Yes| F[Use Shared Instance]
    E -->|No| G[Create New Instance]
    
    F --> H{Parallel Requests?}
    G --> H
    
    H -->|Yes| I[Execute Simultaneously]
    H -->|No| J[Execute Sequentially]
    
    I --> K[Reduce Total Time]
    J --> L[Standard Execution]
    
    K --> M[Cache Response]
    L --> M
    
    M --> N{GET Request?}
    N -->|Yes| O[Store for 30s]
    N -->|No| P[No Cache]
    
    O --> Q[Future Requests Faster]
    P --> R[Return Response]
    Q --> R
```

---

## Summary

These diagrams illustrate:

1. **Class Structure:** Complete API Service architecture
2. **Request Flow:** How requests are processed with caching
3. **Authentication:** Para wallet authentication flow
4. **Token Management:** Verification and refresh mechanism
5. **Error Handling:** Comprehensive error handling strategy
6. **Caching:** Intelligent caching with TTL
7. **Fallback:** Graceful degradation mechanism
8. **Hooks Integration:** React hooks architecture
9. **Singleton Pattern:** Single instance management
10. **Cache Lifecycle:** Cache state management
11. **Error Decision Tree:** Error handling logic
12. **Service Lifecycle:** Complete service lifecycle
13. **Type Flow:** TypeScript type safety
14. **Performance:** Optimization strategies

These visual representations complement the detailed documentation and provide a clear understanding of the API Service architecture.
