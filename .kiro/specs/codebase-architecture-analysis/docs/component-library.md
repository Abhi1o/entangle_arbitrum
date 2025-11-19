# Component Library Documentation

## Overview

This document provides comprehensive documentation for all reusable components in the Carpe Tempus platform. The component library follows modern React patterns with TypeScript, Tailwind CSS, and Radix UI primitives.

## Table of Contents

1. [Card Components](#card-components)
2. [UI Components](#ui-components)
3. [Modal Components](#modal-components)
4. [Shared Components](#shared-components)
5. [Styling Patterns](#styling-patterns)
6. [Theme System](#theme-system)
7. [Accessibility Guidelines](#accessibility-guidelines)

---

## Card Components

### TrendingCard

**Location:** `frontend/components/cards/trending-card.tsx`

**Purpose:** Display auction cards with real-time countdown, bidding information, and dynamic status indicators.

**Props Interface:**
```typescript
interface TrendingCardProps {
  // Basic Information
  profileImage: string;
  name: string;
  username: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  
  // Pricing
  floorPrice: string;
  currentBid: string;
  
  // Optional Enhanced Props
  timeRemaining?: string;
  bidCount?: number;
  status?: "active" | "ending-soon" | "hot" | "new";
  category?: string;
  verified?: boolean;
  followers?: number;
  posts?: number;
  bidderCount?: number;
  
  // Time Calculation
  endTime?: number; // Unix timestamp in milliseconds
  startTime?: number;
  
  // Navigation
  auctionId?: number;
  onBid?: () => void;
}
```

**Usage Example:**
```tsx
<TrendingCard
  profileImage="https://example.com/profile.jpg"
  name="John Doe"
  username="johndoe"
  eventTitle="1-on-1 Strategy Session"
  eventDate="2024-12-15"
  eventTime="2:00 PM"
  floorPrice="5.0 AVAX"
  currentBid="7.5 AVAX"
  endTime={Date.now() + 3600000}
  status="hot"
  auctionId={123}
  onBid={() => console.log('Bid clicked')}
/>
```


**Key Features:**
- Real-time countdown timer with automatic updates
- Dynamic status badges (hot, ending-soon, new, ended)
- Hover animations with smooth transitions
- Automatic image fallback handling
- External URL support for Twitter profile images
- Responsive design with mobile optimization
- Click-through navigation to auction details

**Styling:**
- Dark theme with glassmorphism effects
- Rounded corners (35px border-radius)
- Gradient overlays on hover
- Status-based color coding
- Smooth 600ms transitions

**Accessibility:**
- Semantic HTML structure
- Alt text for images
- Keyboard navigation support
- ARIA labels for interactive elements

---

### EventHorizontalCard

**Location:** `frontend/components/cards/event-horizontal-card.tsx`

**Purpose:** Compact horizontal layout for displaying auction information in list views.

**Props Interface:**
```typescript
interface EventHorizontalCardProps {
  name: string;
  username: string;
  profileImage: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  endTime: number | undefined;
  startTime: number | undefined;
  status?: "active" | "ending-soon" | "hot" | "new";
  biddingDuration?: string;
}
```

**Usage Example:**
```tsx
<EventHorizontalCard
  name="Jane Smith"
  username="janesmith"
  profileImage="/assets/profile.jpg"
  eventTitle="Marketing Consultation"
  eventDate="2024-12-20"
  eventTime="3:00 PM"
  floorPrice="3.0 AVAX"
  currentBid="4.5 AVAX"
  endTime={Date.now() + 7200000}
  status="active"
/>
```

**Key Features:**
- Horizontal layout optimized for list views
- Profile image on left, content on right
- Real-time status updates
- USD conversion display
- Verified badge integration
- Twitter link integration

**Styling:**
- Neutral background (neutral-700/50)
- 25px border-radius
- Compact padding (p-6)
- Responsive grid layout

---

### HorizontalTrendingCard

**Location:** `frontend/components/cards/horizontal-trending-card.tsx`

**Purpose:** Enhanced horizontal card with hover effects and bid button reveal.

**Props Interface:**
```typescript
interface HorizontalTrendingCardProps {
  name: string;
  username: string;
  profileImage: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  floorPrice: string;
  currentBid: string;
  timeLeft: string;
  status: string;
  onBid?: () => void;
  auctionId?: number;
}
```

**Key Features:**
- Split layout (1/3 image, 2/3 content)
- Hover-triggered bid button reveal
- Content slides up on hover
- Blur effect on image during hover
- Framer Motion animations

**Styling:**
- Dark background (#222222)
- 35px border-radius
- Gradient hover effects
- 600ms transition duration

---

### ProfileCard

**Location:** `frontend/components/cards/profile-card.tsx`

**Purpose:** Display creator profiles with follow functionality.

**Props Interface:**
```typescript
interface ProfileCardProps {
  profileImage: string;
  name: string;
  username: string;
  bio: string;
  followers: number;
  posts: number;
  verified?: boolean;
  onFollow?: () => void;
  isFollowing?: boolean;
  className?: string;
}
```

**Usage Example:**
```tsx
<ProfileCard
  profileImage="/assets/creator.jpg"
  name="Alex Johnson"
  username="alexj"
  bio="Tech entrepreneur and startup advisor"
  followers={15000}
  posts={342}
  verified={true}
  onFollow={() => console.log('Follow clicked')}
  isFollowing={false}
/>
```

**Key Features:**
- 1:1 aspect ratio profile image
- Follower and post count display
- Follow/Following button states
- Verification badge
- Hover lift effect
- Shimmer animation on hover

**Styling:**
- Gradient background (gray-800 to gray-900)
- 2xl border-radius
- Shadow effects
- Responsive padding

---

## UI Components

### Button

**Location:** `frontend/components/ui/button.tsx`

**Purpose:** Reusable button component with multiple variants and sizes.

**Props Interface:**
```typescript
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  asChild?: boolean;
}
```

**Variants:**
- `default`: Primary yellow gradient button
- `destructive`: Red button for dangerous actions
- `outline`: Transparent with border
- `secondary`: Gray background
- `ghost`: No background, hover effect only
- `link`: Text link style

**Sizes:**
- `default`: h-10 px-4 py-2
- `sm`: h-9 px-3
- `lg`: h-11 px-8
- `icon`: h-10 w-10 (square)

**Usage Example:**
```tsx
<Button variant="default" size="lg">
  Place Bid
</Button>

<Button variant="outline" size="sm">
  Cancel
</Button>

<Button variant="ghost" size="icon">
  <X className="h-4 w-4" />
</Button>
```

**Styling:**
- Uses class-variance-authority (CVA)
- Tailwind utility classes
- Focus ring on keyboard navigation
- Disabled state styling

---

### Card

**Location:** `frontend/components/ui/card.tsx`

**Purpose:** Container component for grouped content with consistent styling.

**Components:**
- `Card`: Main container
- `CardHeader`: Top section with title
- `CardTitle`: Heading element
- `CardDescription`: Subtitle text
- `CardContent`: Main content area
- `CardFooter`: Bottom section for actions

**Usage Example:**
```tsx
<Card>
  <CardHeader>
    <CardTitle>Auction Details</CardTitle>
    <CardDescription>View auction information</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Content goes here</p>
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>
```

**Styling:**
- Rounded borders
- Shadow effects
- Consistent padding (p-6)
- Background color from theme

---

### Input

**Location:** `frontend/components/ui/input.tsx`

**Purpose:** Text input field with consistent styling.

**Props:** Extends standard HTML input props

**Usage Example:**
```tsx
<Input
  type="number"
  placeholder="Enter bid amount"
  value={bidAmount}
  onChange={(e) => setBidAmount(e.target.value)}
  step="0.01"
  min="0"
/>
```

**Styling:**
- h-10 height
- Rounded borders
- Focus ring effect
- Placeholder text styling
- Disabled state support

---

### Dialog

**Location:** `frontend/components/ui/dialog.tsx`

**Purpose:** Modal dialog component built on Radix UI primitives.

**Components:**
- `Dialog`: Root component
- `DialogTrigger`: Button to open dialog
- `DialogContent`: Modal content container
- `DialogHeader`: Top section
- `DialogTitle`: Modal title
- `DialogDescription`: Subtitle
- `DialogFooter`: Bottom action area
- `DialogClose`: Close button

**Usage Example:**
```tsx
<Dialog>
  <DialogTrigger asChild>
    <Button>Open Modal</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Confirm Action</DialogTitle>
      <DialogDescription>
        Are you sure you want to proceed?
      </DialogDescription>
    </DialogHeader>
    <DialogFooter>
      <Button variant="outline">Cancel</Button>
      <Button>Confirm</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>
```

**Features:**
- Backdrop overlay with blur
- Centered positioning
- Smooth animations (fade, zoom, slide)
- Keyboard navigation (ESC to close)
- Focus trap
- Scroll lock

**Styling:**
- Fixed positioning
- z-50 for layering
- Backdrop blur effect
- Rounded corners
- Shadow effects

---

### Badge

**Location:** `frontend/components/ui/badge.tsx`

**Purpose:** Small status indicator or label.

**Variants:**
- `default`: Primary color
- `secondary`: Gray color
- `destructive`: Red color
- `outline`: Transparent with border

**Usage Example:**
```tsx
<Badge variant="default">Active</Badge>
<Badge variant="secondary">Ended</Badge>
<Badge variant="destructive">Cancelled</Badge>
```

**Styling:**
- Rounded-full shape
- Small text (text-xs)
- Padding (px-2.5 py-0.5)
- Font weight semibold

---

## Modal Components

### NFTBurnModal

**Location:** `frontend/components/modals/NFTBurnModal.tsx`

**Purpose:** Modal for burning NFTs to gain meeting access with multi-step flow.

**Props Interface:**
```typescript
interface NFTBurnModalProps {
  isOpen: boolean;
  onClose: () => void;
  nft: BurnableNFT | null;
  userWallet: string;
  onSuccess: (meetingUrl: string, token: string, meeting: any) => void;
}
```

**Usage Example:**
```tsx
<NFTBurnModal
  isOpen={showBurnModal}
  onClose={() => setShowBurnModal(false)}
  nft={selectedNFT}
  userWallet={walletAddress}
  onSuccess={(url, token, meeting) => {
    router.push(`/meeting/${meeting.roomId}`);
  }}
/>
```

**Key Features:**
- Multi-step flow (confirm → burning → success/error)
- Real-time status updates
- Warning messages
- Loading states with spinners
- Auto-redirect on success
- Error handling with retry

**Steps:**
1. **Confirm**: Display NFT details and warnings
2. **Burning**: Show loading state during transaction
3. **Success**: Confirmation with auto-redirect
4. **Error**: Error message with retry option

**Styling:**
- Dark glassmorphism design
- Backdrop blur effect
- Framer Motion animations
- Status-based color coding
- Rounded corners (3xl)

---

## Shared Components

### EventCard

**Location:** `frontend/components/shared/event-card.tsx`

**Purpose:** Simple event card for basic auction display.

**Props Interface:**
```typescript
interface EventCardProps {
  profileImage: string;
  name: string;
  username: string;
  title: string;
  date: string;
  time: string;
  floorPrice: string;
  currentBid: string;
  href?: string;
}
```

**Usage Example:**
```tsx
<EventCard
  profileImage="/assets/profile.jpg"
  name="Creator Name"
  username="creator"
  title="Event Title"
  date="Dec 15, 2024"
  time="2:00 PM"
  floorPrice="5.0 AVAX"
  currentBid="7.5 AVAX"
  href="/event/123"
/>
```

**Key Features:**
- Simple, clean design
- Profile image with border
- Grid layout for pricing
- Hover scale effect
- Link wrapper for navigation

**Styling:**
- Surface-level2 background
- 3xl border-radius
- Padding (py-12 px-6)
- Transform scale on hover

---

### TextHeading

**Location:** `frontend/components/shared/TextHeading.tsx`

**Purpose:** Consistent heading component with gradient text effect.

**Props Interface:**
```typescript
interface TextHeadingProps {
  title: string;
  className?: string;
}
```

**Usage Example:**
```tsx
<TextHeading title="Featured Auctions" />
<TextHeading title="My Dashboard" className="text-center" />
```

**Styling:**
- Gradient text effect
- Font size: 24px (sm: d2)
- Font weight: 700
- Uses text-gradient-headings utility class

---

### AuctionCard

**Location:** `frontend/components/auction/AuctionCard.tsx`

**Purpose:** Interactive auction card with bidding functionality.

**Props Interface:**
```typescript
interface AuctionCardProps {
  auctionId: number;
  service: MeetingAuctionService;
  onUpdate?: () => void;
}
```

**Usage Example:**
```tsx
<AuctionCard
  auctionId={123}
  service={auctionService}
  onUpdate={() => refreshAuctions()}
/>
```

**Key Features:**
- Real-time auction data loading
- Bid placement functionality
- Bid withdrawal for outbid users
- End auction for hosts
- Pending return display
- Winner information display
- NFT token ID display

**Actions:**
- Place bid (for non-hosts)
- Withdraw bid (if outbid)
- End auction (for hosts only)
- Refresh auction data

**Styling:**
- Card-based layout
- Grid for auction details
- Status badges
- Loading states with skeleton
- Success/error states

---

## Styling Patterns

### Design System

**Color Palette:**
- Primary: Yellow/Gold (#FFD700, #FFDF9E)
- Background: Black (#000000, #0a0a0a)
- Surface: Dark grays (#1a1a1a, #222222, #2a2a2a)
- Text: White with opacity variations
- Accent: Orange (#FF6B35), Red (#FF4757), Green (#00D4AA)

**Typography:**
- Font Family: DM Sans (sans-serif fallback)
- Display 1: 69px
- Display 2: 48px
- Heading 1: 42px
- Heading 2: 36px
- Body Large: 18px
- Body Small: 12px
- Labels: 15px-18px

**Spacing:**
- Base unit: 4px (Tailwind default)
- Common gaps: 3, 4, 6, 8
- Padding: 4, 6, 8, 12
- Margins: 2, 4, 6, 8

**Border Radius:**
- Small: 8px
- Medium: 16px-20px
- Large: 24px-30px
- Extra Large: 35px
- Full: 9999px (rounded-full)

---

### Glassmorphism Effects

**Implementation:**
```css
.glass-card {
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}
```

**Usage:**
- Modal backgrounds
- Card overlays
- Navigation bars
- Floating elements

---

### Gradient Patterns

**Text Gradients:**
```css
.text-gradient-headings {
  background: linear-gradient(
    89.99deg,
    rgba(255, 255, 255, 0.9) 0.01%,
    rgba(251, 248, 252, 0.66) 83%
  );
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
```

**Button Gradients:**
```css
background: linear-gradient(
  to top,
  #FFDF9E,
  #FFDF9E,
  #c9ab73
);
```

**Border Gradients:**
```css
.gradient-border::before {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.3),
    rgba(255, 255, 255, 0.1)
  );
}
```

---

### Animation Patterns

**Fade In:**
```css
@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
```

**Slide In:**
```css
@keyframes slide-in-left {
  from {
    opacity: 0;
    transform: translateX(-30px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
```

**Shimmer:**
```css
@keyframes shimmer {
  0% {
    background-position: -200px 0;
  }
  100% {
    background-position: calc(200px + 100%) 0;
  }
}
```

**Pulse Glow:**
```css
@keyframes pulse-glow {
  0%, 100% {
    box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.1);
  }
  50% {
    box-shadow: 0 0 0 8px rgba(255, 255, 255, 0.05);
  }
}
```

---

### Hover Effects

**Lift Effect:**
```css
.hover-lift {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.hover-lift:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
}
```

**Scale Effect:**
```tsx
<motion.div
  whileHover={{ scale: 1.05 }}
  whileTap={{ scale: 0.95 }}
>
  Content
</motion.div>
```

**Blur Effect:**
```css
.group:hover .group-hover\:blur-\[1px\] {
  filter: blur(1px);
}
```

---

## Theme System

### CSS Variables

**Color Variables:**
```css
:root {
  --primary: 40 100% 81%;
  --background: 0 0% 100%;
  --foreground: 0 0% 3.9%;
  --surface-level-1: 0 0% 10% 0.9;
  --surface-level-2: 0 0% 11%;
  --text-color-high-emphasis: 0 0% 98% 0.9;
  --text-color-medium-emphasis: 0 0% 95% 0.95;
  --border-light: rgba(252, 252, 252, 0.15);
}
```

**Typography Variables:**
```css
:root {
  --font-size-d1: 69px;
  --font-size-d2: 48px;
  --font-size-h1: 42px;
  --font-size-h2: 36px;
  --font-size-bodyl: 18px;
  --font-size-bodys: 12px;
}
```

**Spacing Variables:**
```css
:root {
  --radius: 0.5rem;
  --radius-md-med: 20px;
}
```

---

### Tailwind Configuration

**Custom Colors:**
```typescript
colors: {
  primary: "hsl(var(--primary))",
  surface: {
    level1: "hsla(var(--surface-level-1))",
    level2: "hsl(var(--surface-level-2))",
    level4: "hsl(var(--surface-level-4))",
  },
  text: {
    med: "var(--text-med)",
  },
}
```

**Custom Font Sizes:**
```typescript
fontSize: {
  "d1": "var(--font-size-d1)",
  "d2": "var(--font-size-d2)",
  "h1": "var(--font-size-h1)",
  "bodyl": "var(--font-size-bodyl)",
}
```

---

### Dark Mode

The application uses dark mode by default with the following approach:

**Configuration:**
```typescript
darkMode: ["class"]
```

**Implementation:**
- Dark mode is the default theme
- All components are designed for dark backgrounds
- Light mode variables are defined but not actively used
- Color scheme optimized for dark UI

---

## Accessibility Guidelines

### Keyboard Navigation

**Focus Management:**
- All interactive elements are keyboard accessible
- Focus rings visible on keyboard navigation
- Tab order follows logical flow
- ESC key closes modals and dropdowns

**Implementation:**
```css
.focus-visible\:outline-none:focus-visible {
  outline: 2px solid rgba(255, 215, 0, 0.3);
  outline-offset: 2px;
}
```

---

### Screen Reader Support

**Semantic HTML:**
- Use proper heading hierarchy (h1, h2, h3)
- Button elements for clickable actions
- Link elements for navigation
- Form labels associated with inputs

**ARIA Labels:**
```tsx
<button aria-label="Close modal">
  <X className="h-4 w-4" />
  <span className="sr-only">Close</span>
</button>
```

**Alt Text:**
```tsx
<Image
  src={profileImage}
  alt={`${name}'s profile picture`}
  width={400}
  height={400}
/>
```

---

### Color Contrast

**WCAG AA Compliance:**
- Text on dark backgrounds: White with 90% opacity
- Primary buttons: Black text on yellow background
- Status indicators: High contrast colors
- Minimum contrast ratio: 4.5:1 for normal text

**Status Colors:**
- Success: Green (#00D4AA) on dark background
- Error: Red (#FF4757) on dark background
- Warning: Orange (#FF6B35) on dark background
- Info: Blue (#2BA4F3) on dark background

---

### Motion and Animation

**Reduced Motion:**
```css
@media (prefers-reduced-motion: reduce) {
  * {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

**Best Practices:**
- Animations are decorative, not essential
- Content is accessible without animations
- Transitions are smooth but not too slow
- Loading states provide feedback

---

### Form Accessibility

**Input Labels:**
```tsx
<label htmlFor="bid-amount">Bid Amount</label>
<Input
  id="bid-amount"
  type="number"
  placeholder="Enter amount"
  aria-describedby="bid-help"
/>
<span id="bid-help">Minimum bid: 5.0 AVAX</span>
```

**Error Messages:**
```tsx
<Input
  aria-invalid={hasError}
  aria-describedby="error-message"
/>
{hasError && (
  <span id="error-message" role="alert">
    Please enter a valid amount
  </span>
)}
```

---

### Touch Targets

**Minimum Size:**
- Buttons: 44x44px minimum
- Icons: 40x40px minimum
- Links: Adequate padding for touch

**Implementation:**
```tsx
<Button size="default"> {/* h-10 = 40px */}
  Action
</Button>

<Button size="icon"> {/* h-10 w-10 = 40x40px */}
  <Icon />
</Button>
```

---

## Component Utilities

### cn() Function

**Location:** `frontend/lib/utils.ts`

**Purpose:** Merge Tailwind classes with conditional logic.

**Implementation:**
```typescript
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

**Usage:**
```tsx
<div className={cn(
  "base-class",
  isActive && "active-class",
  className
)}>
  Content
</div>
```

---

### Image Handling

**Fallback Pattern:**
```tsx
const [imageError, setImageError] = useState(false);

const imageSrc = imageError || !profileImage 
  ? "/assets/home-page/person.png" 
  : profileImage;

<Image
  src={imageSrc}
  alt="Profile"
  onError={() => setImageError(true)}
/>
```

**External URLs:**
```tsx
const isExternalUrl = imageSrc.startsWith('http') 
  && !imageSrc.startsWith('/');

{isExternalUrl ? (
  <img src={imageSrc} alt="Profile" />
) : (
  <Image src={imageSrc} alt="Profile" />
)}
```

---

## Best Practices

### Component Structure

1. **Props Interface First:** Define TypeScript interface at the top
2. **State Management:** Use useState for local state
3. **Effects:** Use useEffect for side effects
4. **Event Handlers:** Define handler functions before JSX
5. **Conditional Rendering:** Use early returns for loading/error states
6. **JSX:** Keep JSX clean and readable

### Performance

1. **Lazy Loading:** Use dynamic imports for heavy components
2. **Memoization:** Use React.memo for expensive renders
3. **Image Optimization:** Use Next.js Image component
4. **Code Splitting:** Split by route and component
5. **Debouncing:** Debounce expensive operations

### Styling

1. **Tailwind First:** Use Tailwind utilities when possible
2. **Custom CSS:** Use CSS modules or globals.css for complex styles
3. **Responsive:** Mobile-first responsive design
4. **Dark Mode:** Design for dark theme by default
5. **Consistency:** Use design system variables

### Accessibility

1. **Semantic HTML:** Use proper HTML elements
2. **ARIA Labels:** Add ARIA attributes when needed
3. **Keyboard Nav:** Ensure keyboard accessibility
4. **Focus Management:** Visible focus indicators
5. **Screen Readers:** Test with screen readers

---

## Component Checklist

When creating new components, ensure:

- [ ] TypeScript interface defined
- [ ] Props documented with JSDoc comments
- [ ] Responsive design implemented
- [ ] Dark mode styling applied
- [ ] Accessibility features included
- [ ] Loading states handled
- [ ] Error states handled
- [ ] Hover effects implemented
- [ ] Focus states visible
- [ ] Image fallbacks provided
- [ ] External URL handling
- [ ] Keyboard navigation support
- [ ] ARIA labels added
- [ ] Alt text for images
- [ ] Semantic HTML used

---

## Resources

### Documentation
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Radix UI](https://www.radix-ui.com/docs/primitives)
- [Framer Motion](https://www.framer.com/motion/)
- [Next.js](https://nextjs.org/docs)
- [React](https://react.dev/)

### Tools
- [Tailwind CSS IntelliSense](https://marketplace.visualstudio.com/items?itemName=bradlc.vscode-tailwindcss)
- [TypeScript](https://www.typescriptlang.org/)
- [ESLint](https://eslint.org/)
- [Prettier](https://prettier.io/)

### Design
- [WCAG Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [Material Design](https://material.io/design)
- [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)

---

## Conclusion

This component library provides a comprehensive set of reusable components for building the Carpe Tempus platform. All components follow consistent styling patterns, accessibility guidelines, and best practices for modern React development.

For questions or contributions, refer to the main project documentation or contact the development team.
