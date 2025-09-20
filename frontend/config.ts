const requiredEnvVars = [
    'NEXT_PUBLIC_PARA_API_KEY',
    'NEXT_PUBLIC_AVALANCHE_RPC_URL',
    'NEXT_PUBLIC_SEPOLIA_RPC_URL',
]


requiredEnvVars.forEach((varName) => {
    if (!process.env[varName]) {
        throw new Error(`Environment variable ${varName} is missing`);
    }
});

export const paraApiKey = process.env.NEXT_PUBLIC_PARA_API_KEY;
export const avalancheRpcUrl = process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL;
export const sepoliaRpcUrl = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL;

// Contract addresses
export const FUJI_CONTRACT_ADDRESS = '0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC';
export const DEFAULT_NETWORK = 'FUJI';