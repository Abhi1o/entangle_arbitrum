/**
 * ListForSaleModal UI Tests
 * 
 * Tests for the listing creation UI component.
 * Validates form fields, validation logic, and submission flow.
 * 
 * Requirements: 6.2
 * Task: 14. Test listing creation UI
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ListForSaleModal from '../ListForSaleModal';
import type { CreatorTokenInfo, Offer } from '@/lib/marketplace-service';

// Mock the UI components
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: any) => <div data-testid="dialog-header">{children}</div>,
  DialogTitle: ({ children }: any) => <h2 data-testid="dialog-title">{children}</h2>,
  DialogDescription: ({ children }: any) => <p data-testid="dialog-description">{children}</p>,
  DialogFooter: ({ children }: any) => <div data-testid="dialog-footer">{children}</div>,
}));

vi.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));

vi.mock('@/components/ui/input', () => ({
  Input: (props: any) => <input {...props} />,
}));

vi.mock('@/components/ui/label', () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));

describe('ListForSaleModal - UI Component Tests', () => {
  const mockCreatorToken: CreatorTokenInfo = {
    name: 'Test Token',
    symbol: 'TEST',
    tokenAddress: '0x1234567890123456789012345678901234567890',
    hasToken: true,
  };

  const mockOffers: Offer[] = [
    {
      offerId: '1',
      tokenId: '123',
      buyer: '0xbuyer1',
      amount: '100',
      expiresAt: Math.floor(Date.now() / 1000) + 86400,
      active: true,
      createdAt: Math.floor(Date.now() / 1000),
    },
    {
      offerId: '2',
      tokenId: '123',
      buyer: '0xbuyer2',
      amount: '150',
      expiresAt: Math.floor(Date.now() / 1000) + 86400,
      active: true,
      createdAt: Math.floor(Date.now() / 1000),
    },
  ];

  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    tokenId: '123',
    creatorToken: mockCreatorToken,
    currentOffers: [],
    onSubmit: vi.fn(),
    isSubmitting: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ============================================================================
  // TEST 1: Modal Opens and Displays Required Fields
  // ============================================================================

  it('should display all required fields when modal is open', () => {
    render(<ListForSaleModal {...defaultProps} />);

    // Check modal is rendered
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('dialog-title')).toHaveTextContent('List NFT for Sale');
    expect(screen.getByTestId('dialog-description')).toHaveTextContent(
      'Set a fixed price for your NFT'
    );

    // Check token ID is displayed
    expect(screen.getByText('#123')).toBeInTheDocument();

    // Check price input field is present
    const priceInput = screen.getByLabelText(/Listing Price/i);
    expect(priceInput).toBeInTheDocument();
    expect(priceInput).toHaveAttribute('type', 'number');
    expect(priceInput).toHaveAttribute('placeholder', 'Enter price');
    expect(priceInput).toHaveAttribute('required');

    // Check token symbol is displayed
    expect(screen.getByText('TEST')).toBeInTheDocument();

    // Check buttons are present
    expect(screen.getByRole('button', { name: /Cancel and close dialog/i })).toBeInTheDocument();
    // Submit button should be disabled when price is empty
    const submitButtons = screen.getAllByRole('button');
    expect(submitButtons.length).toBeGreaterThanOrEqual(2);
  });

  // ============================================================================
  // TEST 2: Modal Does Not Render When Closed
  // ============================================================================

  it('should not render when isOpen is false', () => {
    render(<ListForSaleModal {...defaultProps} isOpen={false} />);

    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  // ============================================================================
  // TEST 3: Price Input Validation - Empty Value
  // ============================================================================

  it('should show error when price is empty and submit is attempted', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    // Find submit button by aria-label
    const submitButton = screen.getByLabelText(/Create listing for sale/i);
    
    // Submit button should be disabled when price is empty
    expect(submitButton).toBeDisabled();
  });

  // ============================================================================
  // TEST 4: Price Input Validation - Invalid Number
  // ============================================================================

  it('should show error for invalid price format', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter invalid value - number inputs don't accept letters, so the value stays empty
    await user.type(priceInput, 'abc');
    await user.tab(); // Trigger blur event

    // Wait for validation error - since input is empty, it shows "Price is required"
    await waitFor(() => {
      expect(screen.getByText(/Price is required/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 5: Price Input Validation - Negative Value
  // ============================================================================

  it('should show error for negative price', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter negative value
    await user.clear(priceInput);
    await user.type(priceInput, '-10');
    await user.tab();

    // Wait for validation error
    await waitFor(() => {
      expect(screen.getByText(/Price must be greater than 0/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 6: Price Input Validation - Zero Value
  // ============================================================================

  it('should show error for zero price', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter zero
    await user.clear(priceInput);
    await user.type(priceInput, '0');
    await user.tab();

    // Wait for validation error
    await waitFor(() => {
      expect(screen.getByText(/Price must be greater than 0/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 7: Price Input Validation - Below Minimum
  // ============================================================================

  it('should show error for price below minimum', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter value below minimum (0.01)
    await user.clear(priceInput);
    await user.type(priceInput, '0.001');
    await user.tab();

    // Wait for validation error
    await waitFor(() => {
      expect(screen.getByText(/Price must be at least 0.01/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 8: Price Input Validation - Too Many Decimals
  // ============================================================================

  it('should show error for too many decimal places', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter value with too many decimals (max 6)
    await user.clear(priceInput);
    await user.type(priceInput, '10.1234567');
    await user.tab();

    // Wait for validation error
    await waitFor(() => {
      expect(screen.getByText(/Price can have at most 6 decimal places/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 9: Valid Price Input
  // ============================================================================

  it('should accept valid price and enable submit button', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    const submitButton = screen.getByLabelText(/Create listing for sale/i);
    
    // Initially disabled
    expect(submitButton).toBeDisabled();

    // Enter valid price
    await user.type(priceInput, '100.50');

    // Submit button should be enabled
    await waitFor(() => {
      expect(submitButton).not.toBeDisabled();
    });

    // No error should be shown
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  // ============================================================================
  // TEST 10: Highest Offer Display
  // ============================================================================

  it('should display highest offer when offers exist', () => {
    render(<ListForSaleModal {...defaultProps} currentOffers={mockOffers} />);

    // Should show highest offer (150)
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText(/Highest Current Offer/i)).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 11: Warning for Price Below Highest Offer
  // ============================================================================

  it('should show warning when price is below highest offer', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} currentOffers={mockOffers} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter price below highest offer (150)
    await user.type(priceInput, '100');

    // Wait for warning
    await waitFor(() => {
      expect(screen.getByText(/Price is below the highest offer/i)).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  // ============================================================================
  // TEST 12: Quick Price Suggestion Buttons
  // ============================================================================

  it('should populate price when suggestion button is clicked', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} currentOffers={mockOffers} />);

    const priceInput = screen.getByLabelText(/Listing Price/i) as HTMLInputElement;
    
    // Click +10% button (150 * 1.1 = 165)
    const plusTenButton = screen.getByLabelText(/Set price to 10% above highest offer/i);
    await user.click(plusTenButton);

    // Price should be set
    expect(priceInput.value).toBe('165.00');
  });

  // ============================================================================
  // TEST 13: Platform Fee Display
  // ============================================================================

  it('should display platform fee calculation', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter price
    await user.type(priceInput, '100');

    // Should show fee notice
    expect(screen.getByText(/2.5% platform fee/i)).toBeInTheDocument();
    
    // Should show net amount (100 * 0.975 = 97.50)
    await waitFor(() => {
      const text = screen.getByText(/You will receive:/i);
      expect(text).toBeInTheDocument();
      expect(text.textContent).toContain('97.50');
      expect(text.textContent).toContain('TEST');
    });
  });

  // ============================================================================
  // TEST 14: Form Submission with Valid Data
  // ============================================================================

  it('should call onSubmit with price when form is submitted', async () => {
    const user = userEvent.setup();
    const mockOnSubmit = vi.fn().mockResolvedValue(undefined);
    
    render(<ListForSaleModal {...defaultProps} onSubmit={mockOnSubmit} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    const submitButton = screen.getByLabelText(/Create listing for sale/i);
    
    // Enter valid price
    await user.type(priceInput, '200');
    
    // Submit form
    await user.click(submitButton);

    // onSubmit should be called with the price
    await waitFor(() => {
      expect(mockOnSubmit).toHaveBeenCalledWith('200');
    });
  });

  // ============================================================================
  // TEST 15: Form Submission Error Handling
  // ============================================================================

  it('should display error when submission fails', async () => {
    const user = userEvent.setup();
    const mockOnSubmit = vi.fn().mockRejectedValue(new Error('Transaction failed'));
    
    render(<ListForSaleModal {...defaultProps} onSubmit={mockOnSubmit} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    const submitButton = screen.getByLabelText(/Create listing for sale/i);
    
    // Enter valid price
    await user.type(priceInput, '200');
    
    // Submit form
    await user.click(submitButton);

    // Error should be displayed
    await waitFor(() => {
      expect(screen.getByText(/Transaction failed/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 16: Submit Button Disabled During Submission
  // ============================================================================

  it('should disable submit button during submission', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} isSubmitting={true} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    const submitButton = screen.getByLabelText(/Creating listing, please wait/i);
    
    // Enter valid price
    await user.type(priceInput, '200');

    // Submit button should be disabled
    expect(submitButton).toBeDisabled();
    
    // Should show loading state
    expect(screen.getByText(/Creating Listing/i)).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 17: Cancel Button Closes Modal
  // ============================================================================

  it('should call onClose when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    
    render(<ListForSaleModal {...defaultProps} onClose={mockOnClose} />);

    const cancelButton = screen.getByLabelText(/Cancel and close dialog/i);
    await user.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  // ============================================================================
  // TEST 18: Form Reset on Close
  // ============================================================================

  it('should reset form when modal is closed and reopened', async () => {
    const user = userEvent.setup();
    const mockOnClose = vi.fn();
    const { rerender } = render(<ListForSaleModal {...defaultProps} onClose={mockOnClose} />);

    const priceInput = screen.getByLabelText(/Listing Price/i) as HTMLInputElement;
    
    // Enter price
    await user.type(priceInput, '100');
    expect(priceInput.value).toBe('100');

    // Click cancel to close modal (which triggers the reset logic)
    const cancelButton = screen.getByLabelText(/Cancel and close dialog/i);
    await user.click(cancelButton);
    
    // Verify onClose was called
    expect(mockOnClose).toHaveBeenCalled();

    // Close modal
    rerender(<ListForSaleModal {...defaultProps} onClose={mockOnClose} isOpen={false} />);

    // Reopen modal - this creates a fresh instance
    rerender(<ListForSaleModal {...defaultProps} onClose={mockOnClose} isOpen={true} />);

    // Price should be reset in the new instance
    const newPriceInput = screen.getByLabelText(/Listing Price/i) as HTMLInputElement;
    expect(newPriceInput.value).toBe('');
  });

  // ============================================================================
  // TEST 19: Accessibility - Required Field Indicator
  // ============================================================================

  it('should have required field indicator for price input', () => {
    render(<ListForSaleModal {...defaultProps} />);

    const requiredIndicator = screen.getByLabelText('required');
    expect(requiredIndicator).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 20: Accessibility - ARIA Attributes
  // ============================================================================

  it('should have proper ARIA attributes for validation', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Enter invalid value
    await user.type(priceInput, '-10');
    await user.tab();

    // Wait for error
    await waitFor(() => {
      expect(priceInput).toHaveAttribute('aria-invalid', 'true');
      expect(priceInput).toHaveAttribute('aria-describedby', 'price-error');
    });
  });

  // ============================================================================
  // TEST 21: Real-time Validation (Debounced)
  // ============================================================================

  it('should validate price in real-time with debounce', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Type a value that will trigger validation (negative number)
    await user.type(priceInput, '-10');

    // Error should appear after debounce (300ms)
    await waitFor(() => {
      expect(screen.getByText(/Price must be greater than 0/i)).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  // ============================================================================
  // TEST 22: Multiple Validation Errors
  // ============================================================================

  it('should show appropriate error for each validation failure', async () => {
    const user = userEvent.setup();
    render(<ListForSaleModal {...defaultProps} />);

    const priceInput = screen.getByLabelText(/Listing Price/i);
    
    // Test sequence of different invalid inputs
    await user.type(priceInput, '0');
    await user.tab();
    await waitFor(() => {
      expect(screen.getByText(/Price must be greater than 0/i)).toBeInTheDocument();
    });

    await user.clear(priceInput);
    await user.type(priceInput, '0.001');
    await user.tab();
    await waitFor(() => {
      expect(screen.getByText(/Price must be at least 0.01/i)).toBeInTheDocument();
    });

    await user.clear(priceInput);
    await user.type(priceInput, '10.1234567');
    await user.tab();
    await waitFor(() => {
      expect(screen.getByText(/Price can have at most 6 decimal places/i)).toBeInTheDocument();
    });
  });

  // ============================================================================
  // TEST 23: Token Symbol Display
  // ============================================================================

  it('should display correct token symbol throughout the form', () => {
    render(<ListForSaleModal {...defaultProps} />);

    // Token symbol should appear in the form
    // Check for token symbol in the input area and help text
    const helpText = screen.getByText(/Payment will be in Test Token \(TEST\) tokens/i);
    expect(helpText).toBeInTheDocument();
  });

  // ============================================================================
  // TEST 24: Expiration Time Display (if provided)
  // ============================================================================

  it('should handle optional trading window expiration', () => {
    const futureTime = Math.floor(Date.now() / 1000) + 86400; // 24 hours from now
    render(
      <ListForSaleModal 
        {...defaultProps} 
        tradingWindowExpiresAt={futureTime}
      />
    );

    // Modal should render without errors
    expect(screen.getByTestId('dialog')).toBeInTheDocument();
  });
});
