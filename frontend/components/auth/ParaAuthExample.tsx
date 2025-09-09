"use client";

import { usePara } from "../providers/para-provider";
import { Button } from "../ui/button";

export function ParaAuthExample() {
  const { 
    isConnected, 
    address, 
    isLoading, 
    error, 
    openModal, 
    closeModal,
    signer,
    provider 
  } = usePara();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-yellow-400"></div>
        <span className="ml-2">Loading Para wallet...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
        <p className="text-red-400">Error: {error}</p>
        <Button onClick={openModal} className="mt-2">
          Try Again
        </Button>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="text-center p-4">
        <h3 className="text-lg font-semibold mb-2">Connect Your Wallet</h3>
        <p className="text-gray-400 mb-4">
          Connect your Para wallet to start using the application
        </p>
        <Button onClick={openModal} className="bg-yellow-500 hover:bg-yellow-400 text-black">
          Connect Wallet
        </Button>
      </div>
    );
  }

  return (
    <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
      <h3 className="text-lg font-semibold text-green-400 mb-2">✅ Wallet Connected</h3>
      <div className="space-y-2">
        <p><strong>Address:</strong> {address}</p>
        <p><strong>Signer:</strong> {signer ? "Available" : "Not available"}</p>
        <p><strong>Provider:</strong> {provider ? "Available" : "Not available"}</p>
      </div>
      <Button 
        onClick={closeModal} 
        variant="outline" 
        className="mt-4 border-red-500/20 text-red-400 hover:bg-red-500/10"
      >
        Disconnect
      </Button>
    </div>
  );
}
