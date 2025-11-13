# Auth Status Indicator - Integration Guide

## Overview

The `AuthStatusIndicator` component provides visual feedback about the current authentication state, helping users understand their connection status at a glance.

## Component States

### 1. ✅ Fully Connected (Green)
```
[✓] Connected
```
- Wallet connected via Para SDK
- Backend authentication successful
- All features available

### 2. ⚠️ Limited Mode (Amber)
```
[!] Limited Mode
```
- Wallet connected
- Backend authentication failed
- Blockchain features work
- Some backend features unavailable

### 3. 📡 Offline (Gray)
```
[⊗] Offline
```
- Backend service unavailable
- Limited functionality

### 4. Not Connected
- Component hidden when wallet not connected

## Integration Examples

### Example 1: In Navigation Bar

```tsx
// components/layout/Navbar.tsx
import { AuthStatusIndicator } from "@/components/auth/AuthStatusIndicator";
import { AuthButton } from "@/components/auth/AuthButton";

export function Navbar() {
  return (
    <nav className="flex items-center justify-between p-4">
      <div className="flex items-center gap-4">
        <Logo />
        <NavLinks />
      </div>
      
      <div className="flex items-center gap-4">
        <AuthStatusIndicator />
        <AuthButton />
      </div>
    </nav>
  );
}
```

### Example 2: In User Menu

```tsx
// components/auth/UserAccountMenu.tsx
import { AuthStatusIndicator } from "@/components/auth/AuthStatusIndicator";

export function UserAccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <Avatar />
      </DropdownMenuTrigger>
      
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <div className="flex items-center justify-between">
            <span>My Account</span>
            <AuthStatusIndicator className="ml-4" />
          </div>
        </DropdownMenuLabel>
        
        <DropdownMenuSeparator />
        {/* Menu items */}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
```

### Example 3: In Dashboard Header

```tsx
// app/dashboard/page.tsx
import { AuthStatusIndicator } from "@/components/auth/AuthStatusIndicator";

export default function DashboardPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <AuthStatusIndicator className="text-base" />
      </div>
      
      {/* Dashboard content */}
    </div>
  );
}
```

### Example 4: Standalone with Tooltip

```tsx
import { AuthStatusIndicator } from "@/components/auth/AuthStatusIndicator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export function StatusWithTooltip() {
  const { isAuthenticated, isWalletConnected } = useAuth();
  
  const tooltipText = isAuthenticated 
    ? "Fully connected - all features available"
    : isWalletConnected
    ? "Wallet connected - some features may be limited"
    : "Not connected";
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <AuthStatusIndicator />
        </TooltipTrigger>
        <TooltipContent>
          <p>{tooltipText}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
```

## Styling Options

### Custom Colors

```tsx
<AuthStatusIndicator className="text-blue-600" />
```

### Custom Size

```tsx
<AuthStatusIndicator className="text-lg" />
```

### Hide Text on Mobile

The component already hides text on small screens using `hidden sm:inline`. To always show text:

```tsx
// Modify the component or create a variant
<div className="flex items-center gap-2">
  <CheckCircle className="h-4 w-4" />
  <span>Connected</span> {/* Remove hidden sm:inline */}
</div>
```

## Conditional Feature Access

Use the status to conditionally enable/disable features:

```tsx
import { useAuth } from "@/hooks/use-auth";
import { AuthStatusIndicator } from "@/components/auth/AuthStatusIndicator";

export function FeatureSection() {
  const { isAuthenticated, isWalletConnected } = useAuth();
  
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2>Premium Features</h2>
        <AuthStatusIndicator />
      </div>
      
      {isAuthenticated ? (
        <PremiumFeatures />
      ) : isWalletConnected ? (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="text-amber-800">
            Some features are limited. Backend authentication will retry automatically.
          </p>
        </div>
      ) : (
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-gray-600">
            Connect your wallet to access features.
          </p>
        </div>
      )}
    </div>
  );
}
```

## Best Practices

### 1. Placement
- Place near authentication controls (login/logout buttons)
- Include in navigation bars or headers
- Show in user account menus

### 2. Visibility
- Always visible when wallet is connected
- Hidden when not connected (to avoid clutter)
- Consider adding tooltips for more context

### 3. Responsive Design
- Text hidden on mobile by default
- Icon always visible
- Adjust size based on container

### 4. User Communication
- Pair with toast notifications for state changes
- Provide clear messaging about limitations
- Link to help documentation if needed

## Accessibility

The component includes:
- Semantic HTML with proper ARIA labels
- Title attributes for hover tooltips
- Color contrast meeting WCAG standards
- Icon + text for multiple sensory channels

## Testing

Test all three states:

```tsx
// Test file
import { render, screen } from '@testing-library/react';
import { AuthStatusIndicator } from './AuthStatusIndicator';

describe('AuthStatusIndicator', () => {
  it('shows nothing when not connected', () => {
    mockAuth({ isWalletConnected: false });
    render(<AuthStatusIndicator />);
    expect(screen.queryByText(/connected/i)).not.toBeInTheDocument();
  });
  
  it('shows limited mode when wallet connected but not authenticated', () => {
    mockAuth({ isWalletConnected: true, isAuthenticated: false });
    render(<AuthStatusIndicator />);
    expect(screen.getByText(/limited mode/i)).toBeInTheDocument();
  });
  
  it('shows connected when fully authenticated', () => {
    mockAuth({ isWalletConnected: true, isAuthenticated: true, isApiAvailable: true });
    render(<AuthStatusIndicator />);
    expect(screen.getByText(/connected/i)).toBeInTheDocument();
  });
});
```

## Summary

The `AuthStatusIndicator` provides:
- ✅ Clear visual feedback
- ✅ Multiple states (connected, limited, offline)
- ✅ Responsive design
- ✅ Easy integration
- ✅ Accessible
- ✅ Customizable

Integrate it wherever users need to understand their authentication status!
