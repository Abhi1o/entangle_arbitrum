# Marketplace Components - Styling & Accessibility Guide

## Overview

This document outlines the styling improvements and accessibility features implemented for the NFT marketplace components. All components follow the existing design system and WCAG 2.1 AA accessibility standards.

## Design System Consistency

### Color Palette
- **Primary Actions**: Green buttons (`bg-green-600 hover:bg-green-700`) for positive actions (Buy Now, Accept Offer)
- **Destructive Actions**: Red/destructive variant for cancellations and warnings
- **Status Indicators**:
  - Green: Active/Normal state
  - Yellow: Caution (2-7 hours remaining)
  - Orange: Warning (1-2 hours remaining)
  - Red: Critical (<30 minutes) or Expired

### Typography
- **Headings**: Consistent use of `text-lg` to `text-2xl` with `font-semibold`
- **Body Text**: `text-sm` with `text-muted-foreground` for secondary information
- **Monospace**: `font-mono` for addresses and token IDs
- **Large Numbers**: `text-3xl` to `text-4xl` with `font-bold` for prices and amounts

### Spacing & Layout
- **Card Padding**: `p-4 sm:p-6` for responsive padding
- **Gap Spacing**: `gap-2` to `gap-4` for consistent element spacing
- **Responsive Breakpoints**: Mobile-first with `sm:` breakpoint for tablet/desktop

## Responsive Design

### Mobile Optimization (< 640px)
- **Stacked Layouts**: Flex columns for better mobile readability
- **Full-Width Buttons**: Buttons expand to full width on mobile
- **Reduced Padding**: Smaller padding values for compact mobile view
- **Horizontal Scroll**: Tables use horizontal scroll with minimum width

### Tablet/Desktop (≥ 640px)
- **Flex Rows**: Side-by-side layouts for better space utilization
- **Fixed-Width Buttons**: Buttons return to auto width
- **Increased Padding**: More generous spacing for larger screens
- **Multi-Column Grids**: 2-column layouts for listing/offers display

### Key Responsive Classes
```tsx
// Padding
className="p-4 sm:p-6"

// Flex Direction
className="flex flex-col sm:flex-row"

// Text Size
className="text-3xl sm:text-4xl"

// Width
className="w-full sm:w-auto"

// Overflow
className="overflow-x-auto -mx-2 sm:mx-0"
```

## Accessibility Features

### ARIA Labels & Roles

#### Semantic HTML
- `<time>` elements with `dateTime` attributes for dates
- `<nav>` for pagination controls
- Proper heading hierarchy (`<h3>` for card titles)

#### ARIA Attributes
```tsx
// Region landmarks
role="region" aria-label="NFT Marketplace"

// Status updates
role="status" aria-live="polite" aria-atomic="true"

// Lists
role="list" aria-label="List of offers"
role="listitem"

// Tables
role="table" aria-label="Trade history table"
<th scope="col">

// Buttons
aria-label="Accept offer of 100 CREATOR tokens"
aria-expanded={showAll}
aria-controls="offers-list"

// Form inputs
aria-invalid={!!error}
aria-describedby="price-error"
aria-required="true"
```

### Keyboard Navigation

#### Focus Management
- All interactive elements are keyboard accessible
- Visible focus indicators with `focus:ring-2 focus:ring-primary`
- Logical tab order maintained throughout components

#### Focus Styles
```tsx
// Buttons
className="focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"

// Links
className="focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded"

// Checkboxes
className="focus:ring-primary focus:ring-offset-2"
```

### Screen Reader Support

#### Hidden Visual Elements
```tsx
// Icons
<Icon className="w-5 h-5" aria-hidden="true" />

// Decorative elements
<div aria-hidden="true">...</div>
```

#### Screen Reader Only Text
```tsx
<span className="sr-only">Close</span>
<span className="sr-only">Trading window closes on </span>
```

#### Descriptive Labels
- All form inputs have associated `<label>` elements
- Complex interactions have descriptive `aria-label` attributes
- Status changes announced via `aria-live` regions

### Form Accessibility

#### Input Validation
```tsx
<Input
  id="price"
  aria-invalid={!!error}
  aria-describedby={error ? 'price-error' : 'price-help'}
  required
/>
{error && (
  <div id="price-error" role="alert">
    {error}
  </div>
)}
```

#### Required Fields
- Visual indicator: `<span className="text-destructive">*</span>`
- Semantic: `required` attribute on inputs
- Screen reader: `aria-label="required"` on asterisk

## Animation & Transitions

### Hover Effects
```tsx
// Scale on hover
className="transition-all hover:scale-105"
className="transition-all hover:scale-[1.02]"

// Shadow on hover
className="transition-shadow hover:shadow-md"

// Background on hover
className="hover:bg-muted/50 transition-colors"
```

### Loading States
```tsx
// Spinner
<div 
  className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" 
  aria-hidden="true"
/>

// Pulse animation
<Icon className="animate-pulse" />
```

### Smooth Transitions
- `transition-all` for comprehensive property transitions
- `transition-colors` for color-only transitions
- `transition-shadow` for shadow-only transitions
- `duration-200` to `duration-300` for timing

## Component-Specific Styling

### TradingWindowDisplay
- **Urgency Colors**: Dynamic border and background colors based on time remaining
- **Countdown Timer**: Large, bold monospace font for readability
- **Status Badge**: Color-coded badge indicating active/closed state
- **Responsive Layout**: Stacks vertically on mobile, horizontal on desktop

### ListingDisplay
- **Price Emphasis**: Large 3xl font for listing price
- **Action Buttons**: Full-width on mobile, color-coded by action type
- **Empty State**: Centered with icon and helpful text
- **Hover Effects**: Subtle shadow on hover for interactivity

### OffersDisplay
- **Offer Cards**: Highlighted border for highest offer
- **Expired Offers**: Red tint with expired badge
- **Collapsible List**: Show more/less functionality for long lists
- **Action Buttons**: Context-aware (Accept for owner, Withdraw for creator)

### TradeHistoryTable
- **Responsive Table**: Horizontal scroll on mobile with minimum width
- **Hover Rows**: Background highlight on row hover
- **Pagination**: Accessible navigation with page indicators
- **External Links**: Clear visual indicator with icon

### Modals (All)
- **Consistent Layout**: Header, content area, footer structure
- **Form Validation**: Real-time validation with error messages
- **Balance Checks**: Visual indicators for sufficient/insufficient funds
- **Confirmation Steps**: Checkbox confirmation for critical actions
- **Loading States**: Disabled state with spinner during submission

## Testing Checklist

### Visual Testing
- ✅ Components match existing design system
- ✅ Consistent spacing and typography
- ✅ Proper color usage for different states
- ✅ Smooth animations and transitions
- ✅ No layout shifts or jumps

### Responsive Testing
- ✅ Mobile (320px - 639px): Stacked layouts, full-width buttons
- ✅ Tablet (640px - 1023px): Optimized two-column layouts
- ✅ Desktop (1024px+): Full multi-column layouts
- ✅ No horizontal scroll (except intentional table scroll)
- ✅ Touch targets minimum 44x44px on mobile

### Accessibility Testing
- ✅ Keyboard navigation works throughout
- ✅ Focus indicators visible on all interactive elements
- ✅ Screen reader announces all important information
- ✅ ARIA labels present and accurate
- ✅ Form validation errors announced
- ✅ Color contrast meets WCAG AA standards (4.5:1 for text)
- ✅ No reliance on color alone for information

### Browser Testing
- ✅ Chrome/Edge (Chromium)
- ✅ Firefox
- ✅ Safari (macOS/iOS)
- ✅ Mobile browsers (iOS Safari, Chrome Mobile)

## Performance Considerations

### CSS Optimization
- Tailwind CSS classes for minimal CSS bundle size
- No custom CSS required
- Purged unused styles in production

### Animation Performance
- Hardware-accelerated transforms (`scale`, `translate`)
- Efficient transitions on specific properties
- Reduced motion support via Tailwind's motion-safe variants

### Image & Icon Optimization
- SVG icons from lucide-react (tree-shakeable)
- No external image dependencies
- Icons sized appropriately for context

## Future Enhancements

### Potential Improvements
1. **Dark Mode Optimization**: Enhanced color schemes for dark mode
2. **Reduced Motion**: Respect `prefers-reduced-motion` media query
3. **High Contrast Mode**: Support for Windows High Contrast mode
4. **Internationalization**: RTL language support
5. **Advanced Animations**: Framer Motion for complex interactions
6. **Loading Skeletons**: Skeleton screens for better perceived performance

### Accessibility Enhancements
1. **Keyboard Shortcuts**: Quick actions via keyboard shortcuts
2. **Voice Commands**: Integration with voice control systems
3. **Focus Trapping**: Modal focus management improvements
4. **Announcement Regions**: More granular live region updates

## Resources

### Design System
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [shadcn/ui Components](https://ui.shadcn.com/)
- [Radix UI Primitives](https://www.radix-ui.com/)

### Accessibility
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [WebAIM Resources](https://webaim.org/)

### Testing Tools
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [WAVE Browser Extension](https://wave.webaim.org/extension/)
- [Lighthouse Accessibility Audit](https://developers.google.com/web/tools/lighthouse)
- [NVDA Screen Reader](https://www.nvaccess.org/)
- [VoiceOver (macOS/iOS)](https://www.apple.com/accessibility/voiceover/)

## Maintenance

### Code Review Checklist
- [ ] New components follow established patterns
- [ ] ARIA labels added where appropriate
- [ ] Keyboard navigation tested
- [ ] Responsive breakpoints implemented
- [ ] Color contrast verified
- [ ] Loading states included
- [ ] Error states handled
- [ ] Focus management implemented

### Regular Audits
- Run Lighthouse accessibility audit monthly
- Test with screen readers quarterly
- Review WCAG compliance annually
- Update documentation as patterns evolve

---

**Last Updated**: November 2024
**Maintained By**: Development Team
**Version**: 1.0.0
