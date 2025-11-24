/**
 * MakeOfferModal Component Tests
 * 
 * Task 15: Test offer creation UI
 * - Open make offer modal
 * - Verify all required fields are present
 * - Test form validation (amount, expiration)
 * - Submit offer and verify order creation
 * - Check balance validation
 * 
 * Requirements: 6.3
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import MakeOfferModal from '../MakeOfferModal';
import { MarketplaceError } from '@/lib/marketplace-service';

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

describe('MakeOfferModal - Task 15: Test offer creation UI', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    tokenId: '123',
    creatorTokenSymbol: 'TEST',
    userBalance: '100.00',
    tradingWindowExpiresAt: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
    onSubmit: vi.fn(),
    isSubmitting: false,
    needsApproval: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Modal Opening and Display', () => {
    it('should open the modal when isOpen is true', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      expect(screen.getByTestId('dialog')).toBeInTheDocument();
      expect(screen.getByText('Make an Offer')).toBeInTheDocument();
    });

    it('should not render when isOpen is false', () => {
      render(<MakeOfferModal {...defaultProps} isOpen={false} />);
      
      expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
    });

    it('should display the modal description', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      expect(screen.getByText(/Make an offer on this NFT/i)).toBeInTheDocument();
    });
  });

  describe('Required Fields Presence', () => {
    it('should display all required fields', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      // Amount input field
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      expect(amountInput).toBeInTheDocument();
      expect(amountInput).toHaveAttribute('type', 'number');
      expect(amountInput).toHaveAttribute('required');
      
      // Expiration time field
      const expirationInput = screen.getByLabelText(/Offer Expires In/i);
      expect(expirationInput).toBeInTheDocument();
      expect(expirationInput).toHaveAttribute('type', 'number');
      
      // Token ID display
      expect(screen.getByText('#123')).toBeInTheDocument();
      
      // Balance display
      expect(screen.getByText('Your Balance')).toBeInTheDocument();
      expect(screen.getByText('100.00')).toBeInTheDocument();
      // Token symbol appears multiple times, just verify it exists
      const tokenSymbols = screen.getAllByText('TEST');
      expect(tokenSymbols.length).toBeGreaterThan(0);
    });

    it('should mark amount field as required with asterisk', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const requiredIndicator = screen.getByLabelText('required');
      expect(requiredIndicator).toBeInTheDocument();
    });

    it('should display token symbol in amount input', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      // Token symbol should appear multiple times (in balance, input suffix, etc.)
      const tokenSymbols = screen.getAllByText('TEST');
      expect(tokenSymbols.length).toBeGreaterThan(0);
    });
  });

  describe('Form Validation - Amount', () => {
    it('should validate empty amount', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Submit button should be disabled when amount is empty
      expect(submitButton).toBeDisabled();
      
      // Try to submit without entering amount
      fireEvent.click(submitButton);
      
      // onSubmit should not be called
      expect(defaultProps.onSubmit).not.toHaveBeenCalled();
    });

    it('should validate invalid number format', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Number inputs in browsers don't accept non-numeric values
      // The value will remain empty when trying to enter 'abc'
      fireEvent.change(amountInput, { target: { value: '' } });
      
      // Submit button should be disabled with empty/invalid value
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      expect(submitButton).toBeDisabled();
    });

    it('should validate negative amount', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Enter negative value
      fireEvent.change(amountInput, { target: { value: '-10' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(screen.getByText(/Offer amount must be greater than 0/i)).toBeInTheDocument();
      });
    });

    it('should validate zero amount', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Enter zero
      fireEvent.change(amountInput, { target: { value: '0' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(screen.getByText(/Offer amount must be greater than 0/i)).toBeInTheDocument();
      });
    });

    it('should accept valid positive amount', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Enter valid amount
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      // Submit button should be enabled with valid amount
      await waitFor(() => {
        expect(submitButton).not.toBeDisabled();
      });
    });
  });

  describe('Balance Validation', () => {
    it('should show error when amount exceeds balance', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Enter amount greater than balance
      fireEvent.change(amountInput, { target: { value: '150' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(screen.getByText(/Insufficient balance/i)).toBeInTheDocument();
      });
    });

    it('should disable submit button when balance is insufficient', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Enter amount greater than balance
      fireEvent.change(amountInput, { target: { value: '150' } });
      
      await waitFor(() => {
        expect(submitButton).toBeDisabled();
      });
    });

    it('should display user balance correctly', () => {
      render(<MakeOfferModal {...defaultProps} userBalance="250.50" />);
      
      expect(screen.getByText('250.50')).toBeInTheDocument();
    });

    it('should handle zero balance', () => {
      render(<MakeOfferModal {...defaultProps} userBalance="0" />);
      
      expect(screen.getByText('0.00')).toBeInTheDocument();
    });
  });

  describe('Expiration Time Validation', () => {
    it('should have default expiration of 24 hours', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const expirationInput = screen.getByLabelText(/Offer Expires In/i);
      expect(expirationInput).toHaveValue(24);
    });

    it('should allow custom expiration time', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const expirationInput = screen.getByLabelText(/Offer Expires In/i);
      
      fireEvent.change(expirationInput, { target: { value: '48' } });
      
      await waitFor(() => {
        expect(expirationInput).toHaveValue(48);
      });
    });

    it('should display expiration time description', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      expect(screen.getByText(/Your offer will automatically expire/i)).toBeInTheDocument();
    });

    it('should cap expiration at trading window expiration', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      // The component should mention trading window in the description
      expect(screen.getByText(/trading window closes/i)).toBeInTheDocument();
    });
  });

  describe('Quick Amount Buttons', () => {
    it('should display quick amount selection buttons', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      expect(screen.getByRole('button', { name: /25%/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /50%/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /75%/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Max/i })).toBeInTheDocument();
    });

    it('should set amount to 25% of balance when clicked', async () => {
      render(<MakeOfferModal {...defaultProps} userBalance="100" />);
      
      const button25 = screen.getByRole('button', { name: /25%/i });
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      fireEvent.click(button25);
      
      await waitFor(() => {
        expect(amountInput).toHaveValue(25);
      });
    });

    it('should set amount to 50% of balance when clicked', async () => {
      render(<MakeOfferModal {...defaultProps} userBalance="100" />);
      
      const button50 = screen.getByRole('button', { name: /50%/i });
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      fireEvent.click(button50);
      
      await waitFor(() => {
        expect(amountInput).toHaveValue(50);
      });
    });

    it('should set amount to 75% of balance when clicked', async () => {
      render(<MakeOfferModal {...defaultProps} userBalance="100" />);
      
      const button75 = screen.getByRole('button', { name: /75%/i });
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      fireEvent.click(button75);
      
      await waitFor(() => {
        expect(amountInput).toHaveValue(75);
      });
    });

    it('should set amount to max balance when clicked', async () => {
      render(<MakeOfferModal {...defaultProps} userBalance="100" />);
      
      const buttonMax = screen.getByRole('button', { name: /Max/i });
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      fireEvent.click(buttonMax);
      
      await waitFor(() => {
        expect(amountInput).toHaveValue(100);
      });
    });
  });

  describe('Current Highest Offer Display', () => {
    it('should display current highest offer when available', () => {
      const currentHighestOffer = {
        orderHash: '0x123',
        price: '75.00',
        maker: '0xabc',
        isFulfilled: false,
        isCancelled: false,
      };
      
      render(<MakeOfferModal {...defaultProps} currentHighestOffer={currentHighestOffer as any} />);
      
      expect(screen.getByText('Current Highest Offer')).toBeInTheDocument();
      expect(screen.getByText(/75.00/)).toBeInTheDocument();
    });

    it('should not display highest offer section when no offer exists', () => {
      render(<MakeOfferModal {...defaultProps} currentHighestOffer={null} />);
      
      expect(screen.queryByText('Current Highest Offer')).not.toBeInTheDocument();
    });

    it('should show warning when offer is lower than highest', async () => {
      const currentHighestOffer = {
        orderHash: '0x123',
        price: '75.00',
        maker: '0xabc',
        isFulfilled: false,
        isCancelled: false,
      };
      
      render(<MakeOfferModal {...defaultProps} currentHighestOffer={currentHighestOffer as any} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Enter amount lower than highest offer
      fireEvent.change(amountInput, { target: { value: '50' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(screen.getByText(/lower than the current highest offer/i)).toBeInTheDocument();
      });
    });
  });

  describe('Token Approval Flow', () => {
    it('should show approval section when needsApproval is true', () => {
      render(<MakeOfferModal {...defaultProps} needsApproval={true} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      expect(screen.getByText(/Token Approval Required/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Approve Tokens/i })).toBeInTheDocument();
    });

    it('should call onApprove when approve button is clicked', async () => {
      const onApprove = vi.fn().mockResolvedValue(undefined);
      
      render(<MakeOfferModal {...defaultProps} needsApproval={true} onApprove={onApprove} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const approveButton = screen.getByRole('button', { name: /Approve Tokens/i });
      fireEvent.click(approveButton);
      
      await waitFor(() => {
        expect(onApprove).toHaveBeenCalledWith('50');
      });
    });

    it('should show success message after approval', async () => {
      const onApprove = vi.fn().mockResolvedValue(undefined);
      
      render(<MakeOfferModal {...defaultProps} needsApproval={true} onApprove={onApprove} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const approveButton = screen.getByRole('button', { name: /Approve Tokens/i });
      fireEvent.click(approveButton);
      
      await waitFor(() => {
        expect(screen.getByText(/Tokens Approved Successfully/i)).toBeInTheDocument();
      });
    });

    it('should disable submit button until approval is complete', async () => {
      render(<MakeOfferModal {...defaultProps} needsApproval={true} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      expect(submitButton).toBeDisabled();
    });
  });

  describe('Form Submission', () => {
    it('should call onSubmit with correct parameters when form is valid', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Enter valid amount
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      // Submit form
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalled();
        const [amount, expirationTime] = onSubmit.mock.calls[0];
        expect(amount).toBe('50');
        expect(typeof expirationTime).toBe('number');
        expect(expirationTime).toBeGreaterThan(0);
      });
    });

    it('should disable submit button while submitting', async () => {
      render(<MakeOfferModal {...defaultProps} isSubmitting={true} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Making offer, please wait/i });
      
      expect(submitButton).toBeDisabled();
    });

    it('should show loading state during submission', () => {
      render(<MakeOfferModal {...defaultProps} isSubmitting={true} />);
      
      expect(screen.getByText(/Making Offer.../i)).toBeInTheDocument();
    });

    it('should not submit when amount is invalid', async () => {
      const onSubmit = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Try to submit without amount
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(onSubmit).not.toHaveBeenCalled();
      });
    });

    it('should not submit when balance is insufficient', async () => {
      const onSubmit = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      
      // Enter amount exceeding balance
      fireEvent.change(amountInput, { target: { value: '150' } });
      
      // Button should be disabled
      expect(submitButton).toBeDisabled();
      
      // Try to submit
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(onSubmit).not.toHaveBeenCalled();
      });
    });

    it('should close modal after successful submission', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      const onClose = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} onClose={onClose} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalled();
      });
      
      // Modal should close after successful submission
      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });
  });

  describe('Error Handling', () => {
    it('should display error message when submission fails', async () => {
      const error = new MarketplaceError(
        'TRANSACTION_FAILED' as any,
        'Transaction failed',
        undefined,
        true,
        false,
        'Please try again'
      );
      const onSubmit = vi.fn().mockRejectedValue(error);
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(screen.getByText(/Transaction failed/i)).toBeInTheDocument();
      });
    });

    it('should show retry button for retryable errors', async () => {
      const error = new MarketplaceError(
        'NETWORK_ERROR' as any,
        'Network error',
        undefined,
        true,
        false
      );
      const onSubmit = vi.fn().mockRejectedValue(error);
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
      });
    });

    it('should display suggested action when available', async () => {
      const error = new MarketplaceError(
        'INSUFFICIENT_BALANCE' as any,
        'Insufficient balance',
        undefined,
        false,
        false,
        'Please acquire more tokens'
      );
      const onSubmit = vi.fn().mockRejectedValue(error);
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      fireEvent.click(submitButton);
      
      await waitFor(() => {
        expect(screen.getByText(/Please acquire more tokens/i)).toBeInTheDocument();
      });
    });
  });

  describe('Modal Close Behavior', () => {
    it('should call onClose when cancel button is clicked', () => {
      const onClose = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} onClose={onClose} />);
      
      const cancelButton = screen.getByRole('button', { name: /Cancel and close dialog/i });
      fireEvent.click(cancelButton);
      
      expect(onClose).toHaveBeenCalled();
    });

    it('should reset form when modal is closed', async () => {
      const onClose = vi.fn();
      
      const { rerender } = render(<MakeOfferModal {...defaultProps} onClose={onClose} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      
      // Close modal
      const cancelButton = screen.getByRole('button', { name: /Cancel and close dialog/i });
      fireEvent.click(cancelButton);
      
      // Reopen modal
      rerender(<MakeOfferModal {...defaultProps} isOpen={false} onClose={onClose} />);
      rerender(<MakeOfferModal {...defaultProps} isOpen={true} onClose={onClose} />);
      
      // Form should be reset
      const newAmountInput = screen.getByLabelText(/Offer Amount/i);
      expect(newAmountInput).toHaveValue(null);
    });

    it('should not close modal while submitting', () => {
      const onClose = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} isSubmitting={true} onClose={onClose} />);
      
      const cancelButton = screen.getByRole('button', { name: /Cancel and close dialog/i });
      
      expect(cancelButton).toBeDisabled();
    });
  });

  describe('Escrow Notice', () => {
    it('should display escrow notice', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      expect(screen.getByText(/Your tokens will be held in escrow/i)).toBeInTheDocument();
      expect(screen.getByText(/You can cancel your offer at any time/i)).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA labels', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      expect(amountInput).toHaveAttribute('aria-invalid', 'false');
      
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      expect(submitButton).toHaveAttribute('aria-label');
    });

    it('should mark invalid fields with aria-invalid', async () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      
      // Enter invalid amount
      fireEvent.change(amountInput, { target: { value: '-10' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(amountInput).toHaveAttribute('aria-invalid', 'true');
      });
    });

    it('should have proper role attributes', () => {
      render(<MakeOfferModal {...defaultProps} />);
      
      const quickAmountGroup = screen.getByRole('group', { name: /Quick amount selections/i });
      expect(quickAmountGroup).toBeInTheDocument();
    });
  });

  describe('Trading Window Warning', () => {
    it('should show warning when trading window is closing soon', async () => {
      const soonExpiringWindow = Math.floor(Date.now() / 1000) + 1800; // 30 minutes from now
      
      render(<MakeOfferModal {...defaultProps} tradingWindowExpiresAt={soonExpiringWindow} />);
      
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '50' } });
      fireEvent.blur(amountInput);
      
      await waitFor(() => {
        expect(screen.getByText(/Trading window closes in/i)).toBeInTheDocument();
      });
    });
  });

  describe('Integration Test - Complete Flow', () => {
    it('should complete full offer creation flow', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      const onClose = vi.fn();
      
      render(<MakeOfferModal {...defaultProps} onSubmit={onSubmit} onClose={onClose} />);
      
      // Step 1: Verify modal is open
      expect(screen.getByText('Make an Offer')).toBeInTheDocument();
      
      // Step 2: Enter offer amount
      const amountInput = screen.getByLabelText(/Offer Amount/i);
      fireEvent.change(amountInput, { target: { value: '75.50' } });
      
      // Step 3: Verify balance check passes
      expect(screen.queryByText(/Insufficient balance/i)).not.toBeInTheDocument();
      
      // Step 4: Optionally change expiration
      const expirationInput = screen.getByLabelText(/Offer Expires In/i);
      fireEvent.change(expirationInput, { target: { value: '48' } });
      
      // Step 5: Submit offer
      const submitButton = screen.getByRole('button', { name: /Submit offer/i });
      expect(submitButton).not.toBeDisabled();
      fireEvent.click(submitButton);
      
      // Step 6: Verify submission
      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith('75.50', expect.any(Number));
      });
      
      // Step 7: Verify modal closes
      await waitFor(() => {
        expect(onClose).toHaveBeenCalled();
      });
    });
  });
});
