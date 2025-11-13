# "Get Tokens" Button - Visual Testing Guide

## Quick Reference

This guide shows you exactly where to find and test the "Get Tokens" button functionality.

## 1. MakeOfferModal - Always Visible Button

### Location
Navigate to: **Event Page → Make Offer Button → MakeOfferModal**

### Visual Layout
```
┌─────────────────────────────────────────────────────┐
│  Make an Offer                                   [X]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ Token ID                            #123    │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ 💰 Your Balance          [Get Tokens →]    │  │ ← BUTTON HERE
│  │                                             │  │
│  │ 1234.56 TCT                                 │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  Offer Amount *                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ Enter offer amount                      TCT │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  [25%] [50%] [75%] [Max]                           │
│                                                     │
│                          [Cancel] [Make Offer]     │
└─────────────────────────────────────────────────────┘
```

### What to Test
1. ✅ Button is always visible (even with sufficient balance)
2. ✅ Button is small and ghost-styled
3. ✅ Has external link icon (→)
4. ✅ Clicking navigates to marketplace
5. ✅ URL includes parameters: `?creator=0x...&token=TCT&returnTo=/event/123`

## 2. BuyNowModal - Conditional Button

### Location
Navigate to: **Event Page → Buy Now Button → BuyNowModal**

### Visual Layout (Insufficient Balance)
```
┌─────────────────────────────────────────────────────┐
│  Buy NFT Now                                     [X]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │         Purchase Price                      │  │
│  │                                             │  │
│  │         100.00 TCT                          │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ 💰 Balance Check                            │  │
│  │                                             │  │
│  │ Required:      100.00 TCT                   │  │
│  │ Your Balance:   50.00 TCT                   │  │
│  │ ─────────────────────────────────────────   │  │
│  │ After Purchase: -50.00 TCT ❌               │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ ⚠️ Insufficient Balance                     │  │
│  │                                             │  │
│  │ You need 100.00 TCT but only have 50.00    │  │
│  │ TCT.                                        │  │
│  │                                             │  │
│  │ [Get TCT Tokens →]                          │  │ ← BUTTON HERE
│  └─────────────────────────────────────────────┘  │
│                                                     │
│                          [Cancel] [Buy Now]        │
│                                   (disabled)        │
└─────────────────────────────────────────────────────┘
```

### Visual Layout (Sufficient Balance)
```
┌─────────────────────────────────────────────────────┐
│  Buy NFT Now                                     [X]│
├─────────────────────────────────────────────────────┤
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │         Purchase Price                      │  │
│  │                                             │  │
│  │         100.00 TCT                          │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ┌─────────────────────────────────────────────┐  │
│  │ 💰 Balance Check                            │  │
│  │                                             │  │
│  │ Required:      100.00 TCT                   │  │
│  │ Your Balance:  150.00 TCT                   │  │
│  │ ─────────────────────────────────────────   │  │
│  │ After Purchase:  50.00 TCT ✅               │  │
│  └─────────────────────────────────────────────┘  │
│                                                     │
│  ☑️ I confirm that I want to purchase...           │
│                                                     │
│                          [Cancel] [Buy Now]        │
└─────────────────────────────────────────────────────┘
```
**Note**: Button NOT shown when balance is sufficient

### What to Test
1. ✅ Button only appears when balance < price
2. ✅ Button shows token symbol (e.g., "Get TCT Tokens")
3. ✅ Button is in the insufficient balance warning section
4. ✅ Has external link icon (→)
5. ✅ Clicking navigates to marketplace
6. ✅ Button disappears when balance is sufficient

## 3. Marketplace Page - Token Swap

### Location
After clicking "Get Tokens": **Marketplace Page → TradingDashboard**

### Visual Layout
```
┌─────────────────────────────────────────────────────────────┐
│  Trading Dashboard                                          │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐     │
│  │ Total    │ │ Total    │ │ Active   │ │ Market   │     │
│  │ Volume   │ │ Trades   │ │ Pools    │ │ Cap      │     │
│  │ $12,345  │ │ 150      │ │ 10       │ │ $9,876   │     │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘     │
│                                                             │
│  Trending Creator Coins                                     │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ 👤 Creator Name          TCT    $1.23  +5.2% 📈    │  │ ← Click to swap
│  │ 👤 Another Creator       ACT    $2.45  -1.5% 📉    │  │
│  │ 👤 Third Creator         TRD    $0.89  +12.3% 📈   │  │
│  └─────────────────────────────────────────────────────┘  │
│                                                             │
│  Active Auctions                                            │
│  [Auction cards...]                                         │
└─────────────────────────────────────────────────────────────┘
```

### What to Test
1. ✅ Page loads correctly after clicking "Get Tokens"
2. ✅ URL contains parameters: `?creator=0x...&token=TCT&returnTo=/event/123`
3. ✅ TradingDashboard is visible
4. ✅ Creator tokens are listed
5. ✅ Can click on token to open swap modal
6. ✅ Can swap AVAX for creator tokens
7. ✅ Balance updates after successful swap

## 4. Complete User Flow Test

### Step-by-Step Testing

#### Scenario 1: Make Offer with Insufficient Balance

```
Step 1: Navigate to Event Page
   URL: /event/123
   
Step 2: Click "Make Offer" button
   → MakeOfferModal opens
   
Step 3: Observe "Get Tokens" button
   Location: Next to "Your Balance"
   Status: ✅ Visible
   
Step 4: Enter offer amount > your balance
   Example: Balance = 50 TCT, Enter 100 TCT
   Result: Insufficient balance warning appears
   
Step 5: Click "Get Tokens" button
   → Navigates to marketplace
   URL: /market-place?creator=0x...&token=TCT&returnTo=/event/123
   
Step 6: Find creator token on marketplace
   → Click on token card
   → BuySellSwapModal opens
   
Step 7: Swap AVAX for creator tokens
   → Enter AVAX amount
   → Confirm swap
   → Wait for transaction
   
Step 8: Verify balance updated
   → Check balance display
   → Should show new balance
   
Step 9: Return to event page
   → Use browser back button
   → Or navigate to /event/123
   
Step 10: Open MakeOfferModal again
   → Verify updated balance is shown
   → Can now make offer
```

#### Scenario 2: Buy Now with Insufficient Balance

```
Step 1: Navigate to Event Page with Listed NFT
   URL: /event/123
   
Step 2: Click "Buy Now" button
   → BuyNowModal opens
   
Step 3: Check balance vs price
   Example: Price = 100 TCT, Balance = 50 TCT
   Result: Insufficient balance warning appears
   
Step 4: Observe "Get TCT Tokens" button
   Location: Inside insufficient balance warning
   Status: ✅ Visible
   
Step 5: Click "Get TCT Tokens" button
   → Navigates to marketplace
   
Step 6-10: Same as Scenario 1 steps 6-10
```

## 5. Visual Indicators

### Button States

#### Normal State
```
┌──────────────────┐
│ Get Tokens    → │  ← Ghost button, subtle
└──────────────────┘
```

#### Hover State
```
┌──────────────────┐
│ Get Tokens    → │  ← Slightly highlighted
└──────────────────┘
```

#### Focus State (Keyboard)
```
┌──────────────────┐
│ Get Tokens    → │  ← Blue outline for accessibility
└──────────────────┘
```

### Balance Display Colors

#### Sufficient Balance
```
┌─────────────────────────────┐
│ 💰 Your Balance             │
│                             │
│ 150.00 TCT                  │  ← Green/Primary color
│                             │
│ Required: 100.00 TCT        │
│ Remaining: 50.00 TCT ✅     │  ← Green text
└─────────────────────────────┘
```

#### Insufficient Balance
```
┌─────────────────────────────┐
│ 💰 Your Balance             │
│                             │
│ 50.00 TCT                   │  ← Red/Destructive color
│                             │
│ Required: 100.00 TCT        │
│ Remaining: -50.00 TCT ❌    │  ← Red text
└─────────────────────────────┘
```

## 6. Mobile Testing

### Mobile Layout (MakeOfferModal)
```
┌─────────────────────┐
│ Make an Offer    [X]│
├─────────────────────┤
│                     │
│ Token ID      #123  │
│                     │
│ 💰 Your Balance     │
│ [Get Tokens →]      │ ← Full width on mobile
│                     │
│ 1234.56 TCT         │
│                     │
│ Offer Amount *      │
│ [Enter amount]      │
│                     │
│ [25%] [50%]         │
│ [75%] [Max]         │
│                     │
│ [Cancel]            │
│ [Make Offer]        │
└─────────────────────┘
```

### What to Test on Mobile
1. ✅ Button is easily tappable (min 44x44px)
2. ✅ Text is readable
3. ✅ Icon is visible
4. ✅ Navigation works
5. ✅ Modal scrolls properly
6. ✅ Balance display is clear

## 7. Accessibility Testing

### Keyboard Navigation
```
Tab Order:
1. Close button (X)
2. Amount input field
3. Quick amount buttons (25%, 50%, 75%, Max)
4. Get Tokens button ← Should be focusable
5. Cancel button
6. Submit button
```

### Screen Reader Announcements
```
When focused on "Get Tokens" button:
"Get Tokens button, opens marketplace to acquire creator tokens"

When insufficient balance:
"Warning: Insufficient balance. You need 100 TCT but only have 50 TCT. Get Tokens button available."
```

## 8. Error Scenarios

### Network Error
```
┌─────────────────────────────┐
│ ⚠️ Navigation Failed        │
│                             │
│ Unable to navigate to       │
│ marketplace. Please check   │
│ your connection.            │
│                             │
│ [Try Again]                 │
└─────────────────────────────┘
```

### No Liquidity Pool
```
┌─────────────────────────────┐
│ ⚠️ Token Not Available      │
│                             │
│ This creator token doesn't  │
│ have a liquidity pool yet.  │
│                             │
│ [OK]                        │
└─────────────────────────────┘
```

## Quick Test Checklist

Use this checklist for rapid testing:

### MakeOfferModal
- [ ] Button visible
- [ ] Button clickable
- [ ] Navigation works
- [ ] URL has parameters
- [ ] Balance displayed correctly

### BuyNowModal
- [ ] Button appears when balance < price
- [ ] Button hidden when balance >= price
- [ ] Shows token symbol
- [ ] Navigation works
- [ ] Warning message clear

### Marketplace
- [ ] Page loads
- [ ] TradingDashboard visible
- [ ] Can find creator token
- [ ] Can swap tokens
- [ ] Balance updates

### Accessibility
- [ ] Keyboard navigation
- [ ] Screen reader compatible
- [ ] Color contrast sufficient
- [ ] Focus indicators visible

### Mobile
- [ ] Button tappable
- [ ] Layout responsive
- [ ] Text readable
- [ ] Navigation works

---

**Testing Date**: _______________  
**Tested By**: _______________  
**Issues Found**: _______________  
**Status**: ⬜ Pass  ⬜ Fail  ⬜ Needs Review
