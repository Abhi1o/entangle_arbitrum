"use client"
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CreatorTokenService } from '@/lib/contract/creator-token-service';
import { usePara } from '@/components/providers/para-provider';
import { toast } from 'sonner';
import { Plus, Loader2 } from 'lucide-react';

interface DemoPoolCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onPoolCreated?: () => void;
}

const DemoPoolCreator: React.FC<DemoPoolCreatorProps> = ({ 
  isOpen, 
  onClose, 
  onPoolCreated 
}) => {
  const { isConnected, address, paraClient } = usePara();
  const [isCreating, setIsCreating] = useState(false);
  const [tokenAddress, setTokenAddress] = useState('0x84c30c7b7CB3ce9f075550A26E6485958FbD2Ee7');
  const [tokenAmount, setTokenAmount] = useState('1000');
  const [nativeAmount, setNativeAmount] = useState('0.1');

  const handleCreatePool = async () => {
    if (!isConnected) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!tokenAddress || !tokenAmount || !nativeAmount) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsCreating(true);
    try {
      console.log('🏗️ Creating demo pool...');
      
      // Initialize service with wallet
      const tokenService = CreatorTokenService.getInstance();
      
      // Create mock account data for the service
      const accountData = {
        embedded: {
          wallets: [{
            id: 'demo-wallet',
            address: address,
            type: 'embedded'
          }]
        }
      };
      
      await tokenService.reinitializeWithWallet(paraClient, accountData);
      
      // Create the demo pool
      const result = await tokenService.createDemoPool(
        tokenAddress as `0x${string}`,
        tokenAmount,
        nativeAmount
      );
      
      console.log('✅ Demo pool created:', result);
      toast.success('Demo pool created successfully!');
      
      if (onPoolCreated) {
        onPoolCreated();
      }
      
      onClose();
    } catch (error: any) {
      console.error('❌ Failed to create demo pool:', error);
      toast.error(`Failed to create demo pool: ${error.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-black/40 backdrop-blur-2xl border border-white/5 rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Plus className="w-5 h-5 text-yellow-400" />
            Create Demo Pool
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Create a test pool for demonstration purposes. This will allow you to test the swap functionality.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="tokenAddress" className="text-white/80 text-sm font-medium">
              Token Address
            </Label>
            <Input
              id="tokenAddress"
              value={tokenAddress}
              onChange={(e) => setTokenAddress(e.target.value)}
              placeholder="0x1234567890123456789012345678901234567890"
              className="bg-black/40 border-white/10 text-white placeholder:text-white/40"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tokenAmount" className="text-white/80 text-sm font-medium">
              Initial Token Amount
            </Label>
            <Input
              id="tokenAmount"
              type="number"
              value={tokenAmount}
              onChange={(e) => setTokenAmount(e.target.value)}
              placeholder="1000"
              className="bg-black/40 border-white/10 text-white placeholder:text-white/40"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="nativeAmount" className="text-white/80 text-sm font-medium">
              Initial AVAX Amount
            </Label>
            <Input
              id="nativeAmount"
              type="number"
              value={nativeAmount}
              onChange={(e) => setNativeAmount(e.target.value)}
              placeholder="1.0"
              className="bg-black/40 border-white/10 text-white placeholder:text-white/40"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <Button
              onClick={handleCreatePool}
              disabled={isCreating || !isConnected}
              className="flex-1 bg-gradient-to-r from-[#FEDE9D] to-[#E5C784] hover:from-[#FFE5A8] hover:to-[#EDD094] text-black font-semibold"
            >
              {isCreating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Pool
                </>
              )}
            </Button>
            
            <Button
              onClick={onClose}
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              Cancel
            </Button>
          </div>

          {!isConnected && (
            <div className="text-center">
              <p className="text-yellow-400 text-sm">
                ⚠️ Please connect your wallet to create demo pools
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default DemoPoolCreator;
