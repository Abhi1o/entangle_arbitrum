# Funds Management Buttons - Usage Guide

## Overview
The FundsManagementButtons component provides easy access to Para SDK's built-in funds management modals for buying, receiving, and withdrawing crypto.

## Component Location
```
frontend/components/funds/FundsManagementButtons.tsx
```

## Features
- ✅ **Buy Crypto** - Opens Para's buy crypto modal
- ✅ **Receive Crypto** - Opens Para's receive crypto modal (shows wallet address, QR code)
- ✅ **Withdraw Crypto** - Opens Para's withdraw crypto modal

## Usage

### 1. Import the Component
```typescript
import { FundsManagementButtons } from "@/components/funds/FundsManagementButtons";
```

### 2. Use in Your Page/Component
```typescript
export default function MyPage() {
  return (
    <div>
      <h1>Manage Your Funds</h1>
      <FundsManagementButtons />
    </div>
  );
}
```

## Example: Add to Dashboard

```typescript
// frontend/app/dashboard/page.tsx
"use client";

import { FundsManagementButtons } from "@/components/funds/FundsManagementButtons";
import Container from "@/components/layout/container";

export default function Dashboard() {
  return (
    <Container>
      <div className="py-8">
        <h1 className="text-3xl font-bold text-white mb-6">Dashboard</h1>
        
        {/* Wallet Balance Section */}
        <div className="bg-gray-800 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">Wallet Balance</h2>
          <p className="text-3xl font-bold text-green-400 mb-6">0.5 AVAX</p>
          
          {/* Funds Management Buttons */}
          <FundsManagementButtons />
        </div>
        
        {/* Other dashboard content */}
      </div>
    </Container>
  );
}
```

## Example: Add to Navbar

```typescript
// frontend/components/layout/navbar.tsx
import { FundsManagementButtons } from "@/components/funds/FundsManagementButtons";
import { useAccount } from "@getpara/react-sdk";

export function Navbar() {
  const account = useAccount();

  return (
    <nav className="bg-gray-900 p-4">
      <div className="flex items-center justify-between">
        <div>Logo</div>
        
        {account.isConnected && (
          <FundsManagementButtons />
        )}
      </div>
    </nav>
  );
}
```

## Example: Add to Event Page

```typescript
// frontend/app/event/[id]/page.tsx
import { FundsManagementButtons } from "@/components/funds/FundsManagementButtons";

export default function EventPage() {
  return (
    <div>
      {/* Event details */}
      
      {/* Add funds section for bidding */}
      <div className="bg-gray-800 rounded-lg p-6 mt-6">
        <h3 className="text-lg font-semibold text-white mb-4">
          Need funds to bid?
        </h3>
        <FundsManagementButtons />
      </div>
    </div>
  );
}
```

## Para SDK Modal Steps

The component uses Para SDK's `openModal` function with these steps:

### 1. ADD_FUNDS_BUY
Opens the buy crypto modal where users can:
- Purchase crypto with credit/debit card
- Select amount and currency
- Complete KYC if required

### 2. ADD_FUNDS_RECEIVE
Opens the receive crypto modal showing:
- Wallet address
- QR code for easy scanning
- Copy address button
- Network information

### 3. ADD_FUNDS_WITHDRAW
Opens the withdraw crypto modal where users can:
- Enter destination address
- Specify amount to withdraw
- Review transaction fees
- Confirm withdrawal

## Styling

The component uses:
- **Blue** for Buy (shopping/purchasing action)
- **Green** for Receive (incoming funds)
- **Purple** for Withdraw (outgoing funds)

### Customization

You can customize the styling by modifying the component:

```typescript
// Custom styling example
<Button
  onClick={() => openModal({ step: "ADD_FUNDS_BUY" })}
  className="your-custom-classes"
>
  Buy Crypto
</Button>
```

## Icons

The component uses Lucide React icons:
- `ShoppingCart` - Buy Crypto
- `ArrowDownToLine` - Receive Crypto
- `ArrowUpFromLine` - Withdraw Crypto

## Responsive Design

The component is fully responsive:
- **Mobile**: Buttons stack vertically
- **Desktop**: Buttons display horizontally

## Requirements

Make sure you have:
1. ✅ Para SDK installed (`@getpara/react-sdk`)
2. ✅ User authenticated with Para wallet
3. ✅ `useModal` hook available from Para SDK

## Error Handling

The Para SDK handles all errors internally. If a modal fails to open:
- Check if user is authenticated
- Check Para SDK version compatibility
- Check browser console for errors

## Testing

Test each button:
```typescript
// Test in browser console
const { openModal } = useModal();

// Test buy modal
openModal({ step: "ADD_FUNDS_BUY" });

// Test receive modal
openModal({ step: "ADD_FUNDS_RECEIVE" });

// Test withdraw modal
openModal({ step: "ADD_FUNDS_WITHDRAW" });
```

## Best Practices

1. **Show only when authenticated**: Hide buttons if user is not logged in
2. **Context-aware placement**: Place near actions that require funds (bidding, purchasing)
3. **Clear labeling**: Use descriptive text so users know what each button does
4. **Responsive layout**: Ensure buttons work well on all screen sizes

## Complete Example with Authentication Check

```typescript
"use client";

import { FundsManagementButtons } from "@/components/funds/FundsManagementButtons";
import { useAccount } from "@getpara/react-sdk";

export default function WalletPage() {
  const account = useAccount();

  if (!account.isConnected) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-400 mb-4">Please connect your wallet</p>
        <button className="px-6 py-3 bg-blue-600 text-white rounded-lg">
          Connect Wallet
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8">
      <h1 className="text-3xl font-bold text-white mb-6">Wallet Management</h1>
      
      {/* Wallet Info */}
      <div className="bg-gray-800 rounded-lg p-6 mb-6">
        <p className="text-gray-400 text-sm mb-2">Wallet Address</p>
        <p className="text-white font-mono text-sm mb-4">
          {account.embedded?.wallets?.[0]?.address}
        </p>
        
        <p className="text-gray-400 text-sm mb-2">Balance</p>
        <p className="text-3xl font-bold text-green-400 mb-6">
          0.5 AVAX
        </p>
        
        {/* Funds Management Buttons */}
        <FundsManagementButtons />
      </div>
      
      {/* Transaction History */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h2 className="text-xl font-semibold text-white mb-4">
          Recent Transactions
        </h2>
        {/* Transaction list */}
      </div>
    </div>
  );
}
```

## Summary

The FundsManagementButtons component provides a clean, professional interface for managing crypto funds using Para SDK's built-in modals. It's:
- ✅ Easy to integrate
- ✅ Fully responsive
- ✅ Styled consistently
- ✅ Uses Para SDK's secure modals
- ✅ No additional backend required

Just import and use wherever you need funds management functionality!
