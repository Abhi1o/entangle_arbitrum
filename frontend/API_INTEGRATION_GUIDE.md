# 🚀 COMPLETE API INTEGRATION GUIDE

## 📋 **OVERVIEW**

This guide provides comprehensive documentation for all backend API endpoints, testing commands, and frontend integration patterns for the Meeting Auction platform. The system integrates Para wallet authentication, smart contract operations, and meeting access management.

---

## 🔐 **AUTHENTICATION APIS**

### **1. Basic Para Authentication** (Step 1)
**Endpoint:** `POST /api/auth/para-auth`

**Purpose:** Initial authentication using Para verification token

**Request:**
```bash
curl -X POST http://localhost:5009/api/auth/para-auth \
  -H "Content-Type: application/json" \
  -d '{
    "verificationToken": "mock-verification-token-12345"
  }'
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "paraUserId": "user-123",
    "email": "test@example.com",
    "hasWallet": false
  },
  "note": "Basic authentication complete. Use /import-session for wallet operations."
}
```

**Frontend Integration:**
```typescript
// hooks/use-auth.tsx
const validateSession = useCallback(async (): Promise<boolean> => {
  if (!para || !isLoggedIn) return false;
  
  try {
    const verificationToken = await para.getVerificationToken();
    const response = await fetch(`${BACKEND_URL}/api/auth/para-auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verificationToken })
    });
    
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Session validation error:', error);
    return false;
  }
}, [isLoggedIn, para]);
```

### **2. Full Session Import** (Step 2 - Required for wallet operations)
**Endpoint:** `POST /api/auth/import-session`

**Purpose:** Import complete Para session for wallet operations

**Request:**
```bash
curl -X POST http://localhost:5009/api/auth/import-session \
  -H "Content-Type: application/json" \
  -d '{
    "session": {
      "user": {
        "id": "test-user-id-12345",
        "email": "test@example.com",
        "name": "Test User"
      },
      "wallets": [{
        "id": "wallet-id-12345",
        "type": "EVM",
        "address": "0x161d026cd7855bc783506183546c968cd96b4896",
        "publicKey": "0x04872f..."
      }]
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "walletAddress": "0x161d026cd7855bc783506183546c968cd96b4896",
    "hasWallet": true
  },
  "wallet": {
    "address": "0x161d026cd7855bc783506183546c968cd96b4896",
    "type": "EVM"
  }
}
```

**Frontend Integration:**
```typescript
// lib/session-manager.ts
async exportAndSendSession(paraClient: any, excludeSigners: boolean = true): Promise<BackendSessionResponse | null> {
  try {
    const serializedSession = paraClient.exportSession({ excludeSigners });
    
    const response = await fetch(`${this.BACKEND_URL}/api/auth/import-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: serializedSession })
    });
    
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    
    const data: BackendSessionResponse = await response.json();
    if (data.success) {
      toast.success('Session synced successfully!');
    }
    
    return data;
  } catch (error) {
    console.error('Session export and sync error:', error);
    toast.error('Failed to sync session');
    return null;
  }
}
```

### **3. Verify Token**
**Endpoint:** `GET /api/auth/verify`

**Purpose:** Verify JWT token validity

**Request:**
```bash
curl -X GET http://localhost:5009/api/auth/verify \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "user": {
    "id": 1,
    "paraUserId": "user-123",
    "walletAddress": "0x161d026cd7855bc783506183546c968cd96b4896",
    "hasWallet": true
  }
}
```

**Frontend Integration:**
```typescript
// hooks/use-auth.tsx
const verifyToken = useCallback(async (): Promise<boolean> => {
  const token = localStorage.getItem('auth_token');
  if (!token) return false;
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/verify`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Token verification error:', error);
    return false;
  }
}, []);
```

---

## 🏷️ **AUCTION APIS**

### **4. Record Auction Creation** (After frontend creates on blockchain)
**Endpoint:** `POST /api/auctions/created`

**Purpose:** Record auction creation in backend database after blockchain transaction

**Request:**
```bash
curl -X POST http://localhost:5009/api/auctions/created \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "title": "Test Auction",
    "description": "Testing auction creation",
    "duration": 60,
    "reservePrice": 0.1,
    "meetingDuration": 30,
    "creatorWallet": "0x161d026cd7855bc783506183546c968cd96b4896",
    "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
  }'
```

**Response:**
```json
{
  "success": true,
  "auction": {
    "id": "123",
    "title": "Test Auction",
    "creatorWallet": "0x161d026cd7855bc783506183546c968cd96b4896",
    "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
    "createdAt": "2025-08-31T12:00:00.000Z"
  }
}
```

**Frontend Integration:**
```typescript
// lib/contract.ts - MeetingAuctionService
async createAuction(auctionData: AuctionCreationData): Promise<{ success: boolean; auctionId?: string; error?: string }> {
  try {
    // 1. Create auction on blockchain
    const tx = await this.contract.createAuction(
      auctionData.host,
      auctionData.twitterId,
      auctionData.duration,
      ethers.utils.parseEther(auctionData.reservePrice.toString()),
      auctionData.metadataIPFS,
      auctionData.meetingDuration
    );
    
    const receipt = await tx.wait();
    const auctionId = receipt.events?.find(e => e.event === 'AuctionCreated')?.args?.auctionId;
    
    // 2. Record in backend database
    const backendResponse = await fetch(`${BACKEND_URL}/api/auctions/created`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthToken()}`
      },
      body: JSON.stringify({
        title: auctionData.title,
        description: auctionData.description,
        duration: auctionData.duration,
        reservePrice: auctionData.reservePrice,
        meetingDuration: auctionData.meetingDuration,
        creatorWallet: auctionData.host,
        transactionHash: receipt.transactionHash
      })
    });
    
    const backendResult = await backendResponse.json();
    
    return {
      success: true,
      auctionId: auctionId?.toString()
    };
  } catch (error) {
    console.error('Auction creation error:', error);
    return { success: false, error: error.message };
  }
}
```

### **5. Get Active Auctions** (Public)
**Endpoint:** `GET /api/auctions/active`

**Purpose:** Get all active auctions from backend database

**Request:**
```bash
curl -X GET http://localhost:5009/api/auctions/active
```

**Response:**
```json
{
  "success": true,
  "auctions": [
    {
      "id": "123",
      "title": "Test Auction",
      "description": "Testing auction creation",
      "creatorWallet": "0x161d026cd7855bc783506183546c968cd96b4896",
      "reservePrice": 0.1,
      "duration": 60,
      "meetingDuration": 30,
      "status": "active",
      "createdAt": "2025-08-31T12:00:00.000Z"
    }
  ]
}
```

**Frontend Integration:**
```typescript
// app/(header-footer)/market-place/page.tsx
const fetchAllAuctions = async () => {
  try {
    setLoading(true);
    setError(null);
    
    // Get from backend database
    const response = await fetch(`${BACKEND_URL}/api/auctions/active`);
    const result = await response.json();
    
    if (result.success) {
      setAuctions(result.auctions);
    } else {
      setError('Failed to load auctions');
    }
  } catch (err) {
    console.error('Error fetching auctions:', err);
    setError('Failed to load auctions');
  } finally {
    setLoading(false);
  }
};
```

### **6. Get User's Auctions**
**Endpoint:** `GET /api/auctions/user`

**Purpose:** Get auctions created by authenticated user

**Request:**
```bash
curl -X GET http://localhost:5009/api/auctions/user \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "auctions": [
    {
      "id": "123",
      "title": "My Test Auction",
      "status": "active",
      "createdAt": "2025-08-31T12:00:00.000Z",
      "bidsCount": 5,
      "highestBid": 0.15
    }
  ]
}
```

**Frontend Integration:**
```typescript
// hooks/use-auctions.ts
const fetchUserAuctions = useCallback(async () => {
  const token = localStorage.getItem('auth_token');
  if (!token) return [];
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/auctions/user`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const result = await response.json();
    return result.success ? result.auctions : [];
  } catch (error) {
    console.error('Error fetching user auctions:', error);
    return [];
  }
}, []);
```

---

## 🎬 **MEETING ACCESS APIS**

### **7. Get My Meetings** (Auction Creator Access)
**Endpoint:** `GET /api/meetings/my-meetings`

**Purpose:** Get meetings for auctions created by authenticated user

**Request:**
```bash
curl -X GET http://localhost:5009/api/meetings/my-meetings \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "meetings": [
    {
      "auctionId": "123",
      "title": "Test Auction",
      "meetingUrl": "https://8x8.vc/auction-123-meeting?jwt=creator_token_here",
      "scheduledAt": "2025-08-31T12:00:00.000Z",
      "status": "active"
    }
  ]
}
```

**Frontend Integration:**
```typescript
// components/meeting/MyMeetings.tsx
const fetchMyMeetings = useCallback(async () => {
  const token = localStorage.getItem('auth_token');
  if (!token) return [];
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/meetings/my-meetings`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const result = await response.json();
    return result.success ? result.meetings : [];
  } catch (error) {
    console.error('Error fetching my meetings:', error);
    return [];
  }
}, []);
```

### **8. Get My Auction NFTs** (Winner Check)
**Endpoint:** `GET /api/meetings/my-auction-nfts`

**Purpose:** Get NFTs owned by user that can be burned for meeting access

**Request:**
```bash
curl -X GET http://localhost:5009/api/meetings/my-auction-nfts \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "nfts": [
    {
      "tokenId": "1",
      "auctionId": "123",
      "title": "Test Auction",
      "canBurnForMeeting": true
    }
  ]
}
```

**Frontend Integration:**
```typescript
// components/meeting/MyAuctionNFTs.tsx
const fetchMyAuctionNFTs = useCallback(async () => {
  const token = localStorage.getItem('auth_token');
  if (!token) return [];
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/meetings/my-auction-nfts`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const result = await response.json();
    return result.success ? result.nfts : [];
  } catch (error) {
    console.error('Error fetching my auction NFTs:', error);
    return [];
  }
}, []);
```

### **9. Verify Winner Meeting Access** (Step 1 for winners)
**Endpoint:** `POST /api/meetings/access-winner-meeting`

**Purpose:** Verify NFT ownership and get meeting access details

**Request:**
```bash
curl -X POST http://localhost:5009/api/meetings/access-winner-meeting \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "auctionId": "123",
    "nftTokenId": "1"
  }'
```

**Response:**
```json
{
  "success": true,
  "meeting": {
    "auctionId": "123",
    "nftTokenId": "1",
    "title": "Test Auction",
    "meetingUrl": "https://8x8.vc/auction-123-meeting?jwt=winner_token_here",
    "requiresBurn": true,
    "message": "You can access this meeting. Note: Your NFT will be burned when you join."
  }
}
```

**Frontend Integration:**
```typescript
// components/meeting/WinnerMeetingAccess.tsx
const verifyWinnerAccess = useCallback(async (auctionId: string, nftTokenId: string) => {
  const token = localStorage.getItem('auth_token');
  if (!token) return null;
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/meetings/access-winner-meeting`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ auctionId, nftTokenId })
    });
    
    const result = await response.json();
    return result.success ? result.meeting : null;
  } catch (error) {
    console.error('Error verifying winner access:', error);
    return null;
  }
}, []);
```

### **10. Burn NFT and Get Final Access** (Step 2 for winners)
**Endpoint:** `POST /api/meetings/burn-nft-access`

**Purpose:** Verify NFT burn transaction and provide final meeting access

**Request:**
```bash
curl -X POST http://localhost:5009/api/meetings/burn-nft-access \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "auctionId": "123",
    "nftTokenId": "1",
    "transactionHash": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "NFT burned successfully! You can now access the meeting.",
  "meeting": {
    "auctionId": "123",
    "title": "Test Auction",
    "meetingUrl": "https://8x8.vc/auction-123-meeting?jwt=final_winner_token_here"
  }
}
```

**Frontend Integration:**
```typescript
// components/meeting/WinnerMeetingAccess.tsx
const burnNFTAndAccess = useCallback(async (auctionId: string, nftTokenId: string, transactionHash: string) => {
  const token = localStorage.getItem('auth_token');
  if (!token) return null;
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/meetings/burn-nft-access`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ auctionId, nftTokenId, transactionHash })
    });
    
    const result = await response.json();
    if (result.success) {
      toast.success(result.message);
      return result.meeting;
    } else {
      toast.error('Failed to burn NFT for meeting access');
      return null;
    }
  } catch (error) {
    console.error('Error burning NFT for access:', error);
    toast.error('Failed to burn NFT for meeting access');
    return null;
  }
}, []);
```

---

## 🏥 **SYSTEM APIS**

### **11. Health Check**
**Endpoint:** `GET /health`

**Purpose:** Check system health and service status

**Request:**
```bash
curl -X GET http://localhost:5009/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-08-31T12:00:00.000Z",
  "services": {
    "database": "configured",
    "blockchain": "configured",
    "para": "configured",
    "jitsi": "configured"
  }
}
```

**Frontend Integration:**
```typescript
// lib/health-check.ts
export const checkSystemHealth = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${BACKEND_URL}/health`);
    const result = await response.json();
    return result.status === 'ok';
  } catch (error) {
    console.error('Health check failed:', error);
    return false;
  }
};
```

---

## 🎯 **HOW CREATOR & WINNER ACCESS SAME MEETING**

### **Database Relationships:**

1. **Auctions Table:**
   ```sql
   id | creator_wallet | title | description
   123| 0xCreator...   | Test  | Description
   ```

2. **Meetings Table:**
   ```sql
   auction_id | jitsi_room_id        | creator_access_token | winner_access_token
   123        | auction-123-meeting  | jwt_for_creator      | jwt_for_winner
   ```

3. **Smart Contract:**
   ```solidity
   nftTokenId → auctionId mapping
   Token ID 1 → Auction 123
   ```

### **Access Flow:**

#### **Creator Access:**
- Frontend calls: `GET /api/meetings/my-meetings`
- Backend queries: `SELECT * FROM meetings WHERE auction_id IN (SELECT id FROM auctions WHERE creator_wallet = ?)`
- Returns: Meeting URL with `creator_access_token` (moderator role)

#### **Winner Access:**
- Frontend calls: `GET /api/meetings/my-auction-nfts` 
- Backend queries smart contract: `getNFTsOwnedByUser(userWallet)`
- Returns: NFTs that can be burned for meeting access
- Frontend calls: `POST /api/meetings/access-winner-meeting`
- Backend verifies NFT ownership via contract
- Returns: Meeting details with `winner_access_token` (participant role)
- Frontend burns NFT on blockchain
- Frontend calls: `POST /api/meetings/burn-nft-access`
- Backend verifies burn transaction
- Returns: Final meeting URL with verified access

### **Same Meeting, Different Roles:**
- **Same Jitsi Room**: `auction-123-meeting`
- **Creator**: Moderator role (can control meeting)
- **Winner**: Participant role (join meeting)
- **Different JWT tokens** but **same physical meeting room**

---

## 🧪 **COMPLETE TESTING SCRIPT**

### **Automated Testing Script:**
```bash
#!/bin/bash

# API Testing Script for Meeting Auction Platform
# Usage: ./test-api.sh [backend_url]

BACKEND_URL=${1:-"http://localhost:5009"}
AUTH_TOKEN=""
SESSION_TOKEN=""

echo "🚀 Testing Meeting Auction API at: $BACKEND_URL"
echo "================================================"

# 1. Health Check
echo "1. Testing Health Check..."
curl -s -X GET "$BACKEND_URL/health" | jq '.'

# 2. Basic Para Authentication
echo -e "\n2. Testing Basic Para Authentication..."
AUTH_RESPONSE=$(curl -s -X POST "$BACKEND_URL/api/auth/para-auth" \
  -H "Content-Type: application/json" \
  -d '{"verificationToken": "mock-verification-token-12345"}')

echo "$AUTH_RESPONSE" | jq '.'
AUTH_TOKEN=$(echo "$AUTH_RESPONSE" | jq -r '.token // empty')

if [ -n "$AUTH_TOKEN" ]; then
  echo "✅ Authentication successful"
else
  echo "❌ Authentication failed"
  exit 1
fi

# 3. Session Import
echo -e "\n3. Testing Session Import..."
SESSION_RESPONSE=$(curl -s -X POST "$BACKEND_URL/api/auth/import-session" \
  -H "Content-Type: application/json" \
  -d '{
    "session": {
      "user": {
        "id": "test-user-id-12345",
        "email": "test@example.com",
        "name": "Test User"
      },
      "wallets": [{
        "id": "wallet-id-12345",
        "type": "EVM",
        "address": "0x161d026cd7855bc783506183546c968cd96b4896",
        "publicKey": "0x04872f..."
      }]
    }
  }')

echo "$SESSION_RESPONSE" | jq '.'
SESSION_TOKEN=$(echo "$SESSION_RESPONSE" | jq -r '.token // empty')

if [ -n "$SESSION_TOKEN" ]; then
  echo "✅ Session import successful"
  AUTH_TOKEN="$SESSION_TOKEN"
else
  echo "❌ Session import failed"
fi

# 4. Record Auction Creation
echo -e "\n4. Testing Auction Creation Recording..."
curl -s -X POST "$BACKEND_URL/api/auctions/created" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -d '{
    "title": "Test Auction",
    "description": "Testing auction creation",
    "duration": 60,
    "reservePrice": 0.1,
    "meetingDuration": 30,
    "creatorWallet": "0x161d026cd7855bc783506183546c968cd96b4896",
    "transactionHash": "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef"
  }' | jq '.'

# 5. Get Active Auctions
echo -e "\n5. Testing Get Active Auctions..."
curl -s -X GET "$BACKEND_URL/api/auctions/active" | jq '.'

# 6. Get User's Auctions
echo -e "\n6. Testing Get User Auctions..."
curl -s -X GET "$BACKEND_URL/api/auctions/user" \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq '.'

# 7. Get My Meetings
echo -e "\n7. Testing Get My Meetings..."
curl -s -X GET "$BACKEND_URL/api/meetings/my-meetings" \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq '.'

# 8. Get My Auction NFTs
echo -e "\n8. Testing Get My Auction NFTs..."
curl -s -X GET "$BACKEND_URL/api/meetings/my-auction-nfts" \
  -H "Authorization: Bearer $AUTH_TOKEN" | jq '.'

# 9. Verify Winner Meeting Access
echo -e "\n9. Testing Winner Meeting Access Verification..."
curl -s -X POST "$BACKEND_URL/api/meetings/access-winner-meeting" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -d '{
    "auctionId": "123",
    "nftTokenId": "1"
  }' | jq '.'

# 10. Burn NFT and Get Final Access
echo -e "\n10. Testing NFT Burn and Final Access..."
curl -s -X POST "$BACKEND_URL/api/meetings/burn-nft-access" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $AUTH_TOKEN" \
  -d '{
    "auctionId": "123",
    "nftTokenId": "1",
    "transactionHash": "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890"
  }' | jq '.'

echo -e "\n✅ API Testing Complete!"
```

---

## 🔧 **FRONTEND INTEGRATION PATTERNS**

### **1. API Service Layer**
```typescript
// lib/api-service.ts
class ApiService {
  private baseUrl: string;
  private getAuthToken: () => string | null;

  constructor(baseUrl: string, getAuthToken: () => string | null) {
    this.baseUrl = baseUrl;
    this.getAuthToken = getAuthToken;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const token = this.getAuthToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    };

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Auth methods
  async paraAuth(verificationToken: string) {
    return this.request('/api/auth/para-auth', {
      method: 'POST',
      body: JSON.stringify({ verificationToken })
    });
  }

  async importSession(session: any) {
    return this.request('/api/auth/import-session', {
      method: 'POST',
      body: JSON.stringify({ session })
    });
  }

  // Auction methods
  async recordAuctionCreation(auctionData: any) {
    return this.request('/api/auctions/created', {
      method: 'POST',
      body: JSON.stringify(auctionData)
    });
  }

  async getActiveAuctions() {
    return this.request('/api/auctions/active');
  }

  async getUserAuctions() {
    return this.request('/api/auctions/user');
  }

  // Meeting methods
  async getMyMeetings() {
    return this.request('/api/meetings/my-meetings');
  }

  async getMyAuctionNFTs() {
    return this.request('/api/meetings/my-auction-nfts');
  }

  async verifyWinnerAccess(auctionId: string, nftTokenId: string) {
    return this.request('/api/meetings/access-winner-meeting', {
      method: 'POST',
      body: JSON.stringify({ auctionId, nftTokenId })
    });
  }

  async burnNFTForAccess(auctionId: string, nftTokenId: string, transactionHash: string) {
    return this.request('/api/meetings/burn-nft-access', {
      method: 'POST',
      body: JSON.stringify({ auctionId, nftTokenId, transactionHash })
    });
  }
}

export const apiService = new ApiService(
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:5009',
  () => localStorage.getItem('auth_token')
);
```

### **2. Enhanced Hooks**
```typescript
// hooks/use-api.ts
import { useState, useCallback } from 'react';
import { apiService } from '@/lib/api-service';
import { useToast } from '@/hooks/use-toast';

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleApiCall = useCallback(async <T>(
    apiCall: () => Promise<T>,
    successMessage?: string,
    errorMessage?: string
  ): Promise<T | null> => {
    setLoading(true);
    try {
      const result = await apiCall();
      if (successMessage) {
        toast.success(successMessage);
      }
      return result;
    } catch (error) {
      console.error('API Error:', error);
      toast.error(errorMessage || 'Operation failed');
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  return {
    loading,
    handleApiCall,
    apiService
  };
};
```

### **3. Component Integration**
```typescript
// components/auction/AuctionCreator.tsx
import { useApi } from '@/hooks/use-api';
import { useMeetingAuction } from '@/hooks/useMeetingAuction';

export const AuctionCreator = () => {
  const { loading, handleApiCall } = useApi();
  const { service, isInitialized } = useMeetingAuction();

  const createAuction = async (auctionData: any) => {
    if (!service || !isInitialized) {
      toast.error('Contract service not initialized');
      return;
    }

    // 1. Create on blockchain
    const blockchainResult = await service.createAuction(auctionData);
    
    if (!blockchainResult.success) {
      toast.error(blockchainResult.error || 'Failed to create auction on blockchain');
      return;
    }

    // 2. Record in backend
    await handleApiCall(
      () => apiService.recordAuctionCreation({
        ...auctionData,
        transactionHash: blockchainResult.transactionHash
      }),
      'Auction created successfully!',
      'Failed to record auction in database'
    );
  };

  return (
    <div>
      {/* Auction creation form */}
    </div>
  );
};
```

---

## 🚀 **DEPLOYMENT CONFIGURATION**

### **Environment Variables**
```env
# Frontend (.env.local)
NEXT_PUBLIC_BACKEND_URL=http://localhost:5009
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Backend (.env)
PORT=5009
JWT_SECRET=your_jwt_secret
DATABASE_URL=postgresql://user:pass@localhost:5432/meeting_auction
PARA_API_KEY=your_para_api_key
JITSI_APP_ID=your_jitsi_app_id
JITSI_APP_SECRET=your_jitsi_app_secret
```

### **Production Setup**
```bash
# Backend
cd backend
npm install
npm run build
pm2 start ecosystem.config.js

# Frontend
cd frontend
npm install
npm run build
# Deploy to Vercel/Netlify/etc.
```

---

## 📊 **MONITORING & DEBUGGING**

### **API Response Logging**
```typescript
// lib/api-logger.ts
export const logApiResponse = (endpoint: string, response: any, error?: any) => {
  console.group(`🌐 API Call: ${endpoint}`);
  console.log('Response:', response);
  if (error) console.error('Error:', error);
  console.groupEnd();
};
```

### **Error Tracking**
```typescript
// lib/error-tracker.ts
export const trackApiError = (endpoint: string, error: any, context?: any) => {
  // Send to error tracking service (Sentry, etc.)
  console.error(`API Error in ${endpoint}:`, error, context);
};
```

---

## 🎯 **NEXT STEPS**

1. **Implement API Service Layer** - Create centralized API service
2. **Add Error Handling** - Comprehensive error handling and user feedback
3. **Add Loading States** - Loading indicators for all API calls
4. **Add Caching** - Cache frequently accessed data
5. **Add Retry Logic** - Automatic retry for failed requests
6. **Add Offline Support** - Handle offline scenarios gracefully
7. **Add Real-time Updates** - WebSocket integration for live updates
8. **Add Analytics** - Track API usage and performance

This comprehensive guide provides everything needed to integrate the backend APIs with your frontend while maintaining the existing functionality and logic.
