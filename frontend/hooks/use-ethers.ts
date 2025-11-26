import { useClient, useAccount } from "@getpara/react-sdk";
import { ParaEthersSigner } from "@getpara/ethers-v6-integration";
import { ethers } from "ethers";
import { useMemo } from "react";
import { env } from "@/lib/env-config";

export function useEthers(rpcUrl: string = env.getArbitrumSepoliaRpcUrl()) {
  const para = useClient();
  const { isConnected, embedded } = useAccount();
  
  const clients = useMemo(() => {
    // Create a provider connected to your RPC endpoint
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    
    // Check if Para is initialized and user has wallets
    if (!para || !isConnected || !embedded.wallets?.length) {
      return { provider, signer: null };
    }
    
    // Filter for EVM-compatible wallets
    const evmWallets = embedded.wallets.filter(w => w.type === "EVM");
    if (evmWallets.length === 0) {
      return { provider, signer: null };
    }
    
    // Get the first EVM wallet and its ID
    const evmWallet = evmWallets[0];
    if (!evmWallet.id) {
      console.warn('⚠️ EVM wallet found but no wallet ID available');
      return { provider, signer: null };
    }
    
    // Create Para-enabled signer for transaction signing with wallet ID
    const signer = new ParaEthersSigner(para as any, provider, evmWallet.id);
    return { provider, signer };
  }, [para, isConnected, embedded.wallets, rpcUrl]);
  
  return clients;
}
