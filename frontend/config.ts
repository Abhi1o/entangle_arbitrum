const requiredEnvVars = [
    'NEXT_PUBLIC_PARA_API_KEY',
    'NEXT_PUBLIC_AVALANCHE_RPC_URL',

]


requiredEnvVars.forEach((varName) => {
    if (!process.env[varName]) {
        throw new Error(`Environment variable ${varName} is missing`);
    }
});

export const paraApiKey = process.env.NEXT_PUBLIC_PARA_API_KEY;
export const avalancheRpcUrl = process.env.NEXT_PUBLIC_AVALANCHE_RPC_URL;