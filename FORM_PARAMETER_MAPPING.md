# 🎯 Create ERC20 Listing - Form Parameter Mapping

## 📋 Form Analysis

Based on the screenshot and codebase analysis, here's the complete mapping of form inputs to smart contract parameters and their sources.

---

## ✅ IDENTIFIED PARAMETERS

### 1. **NFT Contract** 
```
Form Label: "NFT Contract"
Placeholder: "0x..."
```

**Mapping:**
- **Smart Contract Parameter:** Not directly used in `createListing()`
- **Purpose:** The NFT contract address is set at marketplace deployment
- **Source:** `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS` environment variable
- **Contract Reference:** `nftContract` (immutable state variable)
- **Value:** `0xC42A8d4f912f20B60de89b3F7507cACf1c3Ca9d9` (Fuji Testnet)

**Smart Contract Code:**
```solidity
IERC721 public immutable nftContract;

constructor(address _nftContract, address _feeRecipient) Ownable() {
    require(_nftContract != address(0), "Invalid NFT contract");
    nftContract = IERC721(_nftContract);
}
```

**Status:** ✅ **FOUND** - This is the MeetingAuction NFT contract address
**Note:** This field should be pre-filled and read-only as it's set at marketplace deployment

---

### 2. **Token ID**
```
Form Label: "Token ID"
Placeholder: "e.g., 1"
```

**Mapping:**
- **Smart Contract Parameter:** `tokenId` (uint256)
- **Function:** `createListing(uint256 tokenId, ...)`
- **Purpose:** The unique identifier of the NFT to list
- **Validation:** Must be owned by the caller
- **Type:** Unsigned integer (uint256)

**Smart Contract Code:**
```solidity
function createListing(
    uint256 tokenId,  // ← THIS PARAMETER
    uint256 price,
    address creatorToken,
    uint256 expiresAt
) external nonReentrant whenNotPaused returns (uint256) {
    // Verify NFT ownership
    address owner = nftContract.ownerOf(tokenId);
    if (owner != msg.sender) {
        revert NotNFTOwner(msg.sender, owner);
    }
    // ...
}
```

**Status:** ✅ **FOUND**
**Source:** User's owned NFTs from auction wins
**Example Values:** 1, 2, 3, 4, etc.

---

### 3. **Accepted ERC20**
```
Form Label: "Accepted ERC20"
Placeholder: "0x... (WETH/USDC)"
```

**Mapping:**
- **Smart Contract Parameter:** `creatorToken` (address)
- **Function:** `createListing(..., address creatorToken, ...)`
- **Purpose:** The ERC20 token address that buyers must use for payment
- **Type:** Ethereum address (address)
- **Format:** 0x followed by 40 hexadecimal characters

**Smart Contract Code:**
```solidity
function createListing(
    uint256 tokenId,
    uint256 price,
    address creatorToken,  // ← THIS PARAMETER
    uint256 expiresAt
) external nonReentrant whenNotPaused returns (uint256) {
    // ...
    listings[listingId] = Listing({
        listingId: listingId,
        tokenId: tokenId,
        seller: msg.sender,
        creatorToken: creatorToken,  // Stored in listing
        price: price,
        expiresAt: expiresAt,
        active: true
    });
    // ...
}
```

**Status:** ✅ **FOUND**
**Important:** According to the marketplace design, this should be the **Creator Token** from the auction, NOT arbitrary ERC20 tokens
**Source:** `auction.creatorToken` from the auction that minted this NFT
**Example:** Creator token address from the specific auction

**⚠️ CRITICAL NOTE:** The form label "Accepted ERC20" is misleading. According to the NFTMarketplace design document:
- **Requirement 2.1:** "THE Marketplace SHALL accept only creator tokens as payment"
- **Requirement 2.2:** "THE Marketplace SHALL reject transactions using other ERC20 tokens"
- This should be automatically populated from the auction's creator token, not user-selectable

---

### 4. **ERC20 Decimals**
```
Form Label: "ERC20 Decimals"
Placeholder: "0"
Default Value: 0
```

**Mapping:**
- **Smart Contract Parameter:** NOT USED in `createListing()`
- **Purpose:** For frontend display and price conversion
- **Type:** Unsigned integer (typically 18 for most ERC20 tokens)

**Status:** ⚠️ **NOT FOUND IN SMART CONTRACT**

**Explanation:**
The smart contract does NOT take decimals as a parameter. This is a **frontend-only** parameter used for:
1. Converting human-readable prices to wei/smallest unit
2. Displaying prices correctly in the UI

**Frontend Usage:**
```typescript
// Convert user input "100 tokens" to wei
const priceInWei = parseUnits(userInput, decimals);

// Example with 18 decimals:
parseUnits("100", 18) // Returns: 100000000000000000000n
```

**How to Get Decimals:**
```typescript
// Query the ERC20 token contract
const decimals = await erc20Contract.read.decimals();
```

**Status:** ✅ **FOUND** - Frontend utility parameter, not smart contract parameter
**Typical Value:** 18 (standard for most ERC20 tokens)

---

### 5. **Price (in ERC20 units)**
```
Form Label: "Price (in ERC20 units)"
Placeholder: (empty)
```

**Mapping:**
- **Smart Contract Parameter:** `price` (uint256)
- **Function:** `createListing(..., uint256 price, ...)`
- **Purpose:** The listing price in creator token smallest units (wei)
- **Type:** Unsigned integer (uint256)
- **Validation:** Must be greater than 0

**Smart Contract Code:**
```solidity
function createListing(
    uint256 tokenId,
    uint256 price,  // ← THIS PARAMETER (in wei/smallest units)
    address creatorToken,
    uint256 expiresAt
) external nonReentrant whenNotPaused returns (uint256) {
    // Validate price
    if (price == 0) {
        revert InvalidPrice(price);
    }
    // ...
}
```

**Status:** ✅ **FOUND**

**Important Conversion:**
```typescript
// User enters: "100" tokens
// With 18 decimals, smart contract receives:
const priceInWei = parseUnits("100", 18);
// Result: 100000000000000000000 (100 * 10^18)
```

**Example Values:**
- User Input: "100" tokens
- Smart Contract: "100000000000000000000" (with 18 decimals)
- User Input: "0.5" tokens  
- Smart Contract: "500000000000000000" (with 18 decimals)

---

### 6. **Fee (bps)**
```
Form Label: "Fee (bps)"
Placeholder: "0"
Current Value: 0
```

**Mapping:**
- **Smart Contract Parameter:** NOT USED in `createListing()`
- **Purpose:** Platform fee in basis points (1 bps = 0.01%)
- **Type:** Unsigned integer (uint256)

**Status:** ⚠️ **NOT FOUND IN SMART CONTRACT FUNCTION**

**Explanation:**
The fee is NOT a parameter of `createListing()`. It's a **global marketplace setting** set by the contract owner.

**Smart Contract Code:**
```solidity
// State variable (not function parameter)
uint256 public platformFee = 250; // 2.5% = 250 basis points

// Only owner can update
function updatePlatformFee(uint256 _newFee) external onlyOwner {
    require(_newFee <= 1000, "Fee too high"); // Max 10%
    platformFee = _newFee;
    emit PlatformFeeUpdated(_newFee);
}
```

**Current Value:** 250 basis points = 2.5%

**Status:** ❌ **NOT A LISTING PARAMETER** - This is a marketplace-wide setting
**Note:** This field should be removed from the listing form or made read-only to display the current platform fee

---

### 7. **Fee Recipient**
```
Form Label: "Fee recipient"
Placeholder: "0x..."
```

**Mapping:**
- **Smart Contract Parameter:** NOT USED in `createListing()`
- **Purpose:** Address that receives platform fees
- **Type:** Ethereum address (address)

**Status:** ❌ **NOT FOUND IN SMART CONTRACT FUNCTION**

**Explanation:**
The fee recipient is NOT a parameter of `createListing()`. It's a **global marketplace setting** set by the contract owner.

**Smart Contract Code:**
```solidity
// State variable (not function parameter)
address public feeRecipient;

constructor(address _nftContract, address _feeRecipient) Ownable() {
    require(_feeRecipient != address(0), "Invalid fee recipient");
    feeRecipient = _feeRecipient;
}

// Only owner can update
function updateFeeRecipient(address _newRecipient) external onlyOwner {
    require(_newRecipient != address(0), "Invalid recipient");
    feeRecipient = _newRecipient;
    emit FeeRecipientUpdated(_newRecipient);
}
```

**Status:** ❌ **NOT A LISTING PARAMETER** - This is a marketplace-wide setting
**Note:** This field should be removed from the listing form

---

## 📊 SUMMARY TABLE

| Form Field | Smart Contract Parameter | Status | Notes |
|------------|-------------------------|--------|-------|
| NFT Contract | `nftContract` (immutable) | ✅ Found | Pre-filled, read-only |
| Token ID | `tokenId` (uint256) | ✅ Found | User's owned NFT |
| Accepted ERC20 | `creatorToken` (address) | ✅ Found | Should be auto-filled from auction |
| ERC20 Decimals | N/A | ⚠️ Frontend Only | For price conversion |
| Price (in ERC20 units) | `price` (uint256) | ✅ Found | In smallest units (wei) |
| Fee (bps) | `platformFee` (global) | ❌ Not Parameter | Marketplace setting |
| Fee recipient | `feeRecipient` (global) | ❌ Not Parameter | Marketplace setting |

---

## 🔧 ACTUAL SMART CONTRACT FUNCTION

```solidity
function createListing(
    uint256 tokenId,        // ✅ Form: "Token ID"
    uint256 price,          // ✅ Form: "Price (in ERC20 units)" - converted to wei
    address creatorToken,   // ✅ Form: "Accepted ERC20" - should be auto-filled
    uint256 expiresAt       // ❌ MISSING FROM FORM!
) external nonReentrant whenNotPaused returns (uint256)
```

---

## ⚠️ MISSING PARAMETER

### **expiresAt** (uint256)
**Status:** ❌ **MISSING FROM FORM**

**Purpose:** Unix timestamp when the listing expires
**Type:** Unsigned integer (uint256)
**Validation:** Must be in the future and within trading window

**Smart Contract Code:**
```solidity
function createListing(
    uint256 tokenId,
    uint256 price,
    address creatorToken,
    uint256 expiresAt  // ← MISSING FROM FORM!
) external nonReentrant whenNotPaused returns (uint256) {
    // Validate trading window
    if (block.timestamp >= expiresAt) {
        revert TradingWindowExpired(tokenId, expiresAt);
    }
    // ...
}
```

**How to Calculate:**
```typescript
// Trading window: 24 hours after auction OR meeting start (whichever is earlier)
const auctionEndTime = auction.endTime;
const meetingStartTime = auction.meetingStartTime;
const twentyFourHoursAfterAuction = auctionEndTime + (24 * 60 * 60);

const expiresAt = Math.min(twentyFourHoursAfterAuction, meetingStartTime);
```

**Requirements:**
- **Requirement 1.1:** Trading window expires 24 hours after auction ends
- **Requirement 1.2:** Trading window expires when meeting starts
- **Requirement 1.3:** Use minimum of both times

---

## 🎯 RECOMMENDED FORM CHANGES

### Fields to Keep:
1. ✅ **Token ID** - User selects from their owned NFTs
2. ✅ **Price** - User enters desired price in tokens
3. ✅ **ERC20 Decimals** - Auto-filled from token contract

### Fields to Auto-Fill:
1. 🔄 **NFT Contract** - Pre-filled with marketplace NFT contract
2. 🔄 **Accepted ERC20** - Auto-filled from auction's creator token
3. 🔄 **Expiration** - Auto-calculated from trading window rules

### Fields to Remove:
1. ❌ **Fee (bps)** - This is a marketplace setting, not listing parameter
2. ❌ **Fee recipient** - This is a marketplace setting, not listing parameter

### Fields to Add:
1. ➕ **Expiration Date/Time** - Display calculated expiration (read-only)
2. ➕ **Trading Window Warning** - Show time remaining in trading window

---

## 💡 CORRECT FORM IMPLEMENTATION

```typescript
interface CreateListingFormData {
  // User inputs
  tokenId: string;              // ✅ User selects from dropdown
  price: string;                // ✅ User enters (e.g., "100")
  
  // Auto-filled (read-only)
  nftContract: string;          // 🔄 From marketplace config
  creatorToken: string;         // 🔄 From auction data
  decimals: number;             // 🔄 From token contract
  expiresAt: number;            // 🔄 Calculated from trading window
  
  // Display only (not submitted)
  platformFee: number;          // 📊 Show current fee (2.5%)
  expirationDate: Date;         // 📊 Human-readable expiration
  timeRemaining: string;        // 📊 "23 hours remaining"
}

// Form submission
async function handleSubmit(formData: CreateListingFormData) {
  // Convert price to wei
  const priceInWei = parseUnits(formData.price, formData.decimals);
  
  // Call smart contract
  await marketplaceService.createListing(
    formData.tokenId,
    priceInWei.toString(),
    formData.creatorToken as Address,
    formData.expiresAt
  );
}
```

---

## 🔍 DATA SOURCES

### Where to Get Each Parameter:

1. **tokenId**
   - Source: User's wallet NFTs
   - Query: `nftContract.tokensOfOwner(userAddress)`
   - Filter: Only NFTs from completed auctions

2. **price**
   - Source: User input
   - Validation: Must be > 0
   - Format: Human-readable (e.g., "100")

3. **creatorToken**
   - Source: Auction data
   - Query: `auctionContract.getAuction(auctionId)`
   - Field: `auction.creatorToken`

4. **decimals**
   - Source: ERC20 token contract
   - Query: `erc20Contract.decimals()`
   - Typical: 18

5. **expiresAt**
   - Source: Calculated from auction data
   - Formula: `min(auctionEndTime + 24h, meetingStartTime)`
   - Type: Unix timestamp (seconds)

6. **nftContract**
   - Source: Environment variable
   - Value: `NEXT_PUBLIC_BETA_CONTRACT_ADDRESS`
   - Example: `0x6fD65aE833C9679cBC571581CE0f5Cd73D565796`

---

## ✅ VALIDATION RULES

```typescript
// Price validation
if (parseFloat(price) <= 0) {
  throw new Error("Price must be greater than 0");
}

// Token ID validation
const owner = await nftContract.ownerOf(tokenId);
if (owner !== userAddress) {
  throw new Error("You don't own this NFT");
}

// Trading window validation
const now = Math.floor(Date.now() / 1000);
if (now >= expiresAt) {
  throw new Error("Trading window has expired");
}

// Creator token validation
if (!isValidAddress(creatorToken)) {
  throw new Error("Invalid creator token address");
}
```

---

## 📚 RELATED DOCUMENTATION

- Smart Contract: `contracts/contracts/NFTMarketplace.sol`
- Service: `frontend/lib/marketplace-service.ts`
- Design Doc: `.kiro/specs/opensea-nft-marketplace-integration/design.md`
- Requirements: `.kiro/specs/opensea-nft-marketplace-integration/requirements.md`

---

## 🎉 CONCLUSION

### Parameters Found: 4/4 Required
- ✅ tokenId
- ✅ price
- ✅ creatorToken
- ✅ expiresAt (missing from form but can be calculated)

### Parameters Not Found: 3 (Should be removed)
- ❌ Fee (bps) - Marketplace setting
- ❌ Fee recipient - Marketplace setting
- ❌ NFT Contract - Should be pre-filled

### Frontend-Only Parameters: 1
- ⚠️ ERC20 Decimals - For price conversion

**Status:** All smart contract parameters identified. Form needs restructuring to match actual contract interface.

