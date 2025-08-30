"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useModal, useLogout } from "@getpara/react-sdk";
import { toast } from "sonner";
import { Twitter, Wallet, CheckCircle, XCircle } from "lucide-react";

interface ParaWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
}

const ParaWalletModal = ({ 
  isOpen, 
  onClose, 
  title = "Connect Para Wallet",
  description = "Login with Twitter to access the Meeting Auction platform"
}: ParaWalletModalProps) => {
  const { openModal, isOpen: paraModalOpen } = useModal();
  const { logout, isPending: isLoggingOut } = useLogout();
  const [isConnecting, setIsConnecting] = useState(false);

  const handleTwitterLogin = async () => {
    try {
      setIsConnecting(true);
      
      // Open Para modal for Twitter OAuth
      openModal();
      
      // The modal will handle the OAuth flow
      // User will be redirected back after successful login
      
    } catch (error) {
      console.error('Failed to open Para modal:', error);
      toast.error('Failed to open login modal');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logout({ clearPregenWallets: true });
      toast.success('Successfully logged out');
      onClose();
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    }
  };

  const handleClose = () => {
    if (paraModalOpen) {
      // Don't close if Para modal is open
      return;
    }
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-surface-level2 border border-border-light">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Wallet className="w-5 h-5 text-yellow-400" />
            {title}
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            {description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Benefits Section */}
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-white">Why Para Wallet?</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Seamless Twitter OAuth login
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Automatic AVAX wallet creation
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                No external wallet required
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <CheckCircle className="w-4 h-4 text-green-400" />
                Secure and decentralized
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleTwitterLogin}
              disabled={isConnecting || paraModalOpen}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white"
            >
              <Twitter className="w-4 h-4 mr-2" />
              {isConnecting ? 'Opening...' : paraModalOpen ? 'Modal Open' : 'Login with Twitter'}
            </Button>

            <Button
              onClick={handleLogout}
              disabled={isLoggingOut}
              variant="outline"
              className="w-full border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
            >
              <XCircle className="w-4 h-4 mr-2" />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </Button>
          </div>

          {/* Info Section */}
          <div className="text-xs text-gray-500 text-center">
            <p>By connecting, you agree to our terms of service</p>
            <p className="mt-1">Powered by Para Wallet</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ParaWalletModal;
