#!/usr/bin/env node

/**
 * Dependency Optimization Script
 * 
 * This script analyzes and optimizes dependencies to reduce bundle size
 */

const fs = require('fs');
const { execSync } = require('child_process');

console.log('🔍 Analyzing dependencies for optimization...\n');

// Read package.json
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };

// Heavy dependencies that can be optimized
const heavyDependencies = {
  // Large libraries that can be replaced
  'moment': 'date-fns', // 67KB vs 13KB
  'lodash': 'lodash-es', // Tree-shakeable version
  'react-hook-form': 'react-hook-form', // Keep but optimize imports
  'zod': 'zod', // Keep but optimize
  'ethers': 'ethers', // Keep but optimize
  '@getpara/react-sdk': '@getpara/react-sdk', // Keep but optimize
  'recharts': 'recharts', // Keep but lazy load
  '@radix-ui/react-icons': '@radix-ui/react-icons', // Optimize imports
  'lucide-react': 'lucide-react', // Optimize imports
};

// Dependencies that might be unused
const potentiallyUnused = [
  '@cosmjs/amino',
  '@cosmjs/cosmwasm-stargate',
  '@cosmjs/launchpad',
  '@cosmjs/proto-signing',
  '@cosmjs/stargate',
  '@cosmjs/tendermint-rpc',
  '@farcaster/mini-app-solana',
  '@farcaster/miniapp-sdk',
  '@farcaster/miniapp-wagmi-connector',
  '@getpara/graz',
  '@getpara/user-management-client',
  '@leapwallet/cosmos-social-login-capsule-provider',
  '@solana-mobile/wallet-adapter-mobile',
  '@solana/wallet-adapter-base',
  '@solana/wallet-adapter-react',
  '@solana/wallet-adapter-walletconnect',
  '@solana/web3.js',
  'starknet',
  'wagmi',
  'viem',
  'long',
  'rlp',
  'critters',
  'install',
  'npm',
];

console.log('📊 Dependency Analysis:');
console.log(`Total dependencies: ${Object.keys(dependencies).length}`);
console.log(`Heavy dependencies: ${Object.keys(heavyDependencies).length}`);
console.log(`Potentially unused: ${potentiallyUnused.length}`);

// Check for unused dependencies
console.log('\n🔍 Checking for unused dependencies...');
const unusedDeps = potentiallyUnused.filter(dep => {
  try {
    execSync(`grep -r "${dep}" src/ app/ components/ --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx"`, { stdio: 'pipe' });
    return false; // Found usage
  } catch {
    return true; // No usage found
  }
});

if (unusedDeps.length > 0) {
  console.log('❌ Potentially unused dependencies:');
  unusedDeps.forEach(dep => console.log(`  - ${dep}`));
} else {
  console.log('✅ All dependencies appear to be used');
}

// Generate optimization recommendations
console.log('\n💡 Optimization Recommendations:');

console.log('\n📦 BUNDLE SIZE OPTIMIZATIONS:');
console.log('\n1. Replace heavy dependencies:');
Object.entries(heavyDependencies).forEach(([old, newDep]) => {
  console.log(`   - ${old} → ${newDep}`);
});

console.log('\n2. Remove unused dependencies:');
unusedDeps.forEach(dep => {
  console.log(`   - npm uninstall ${dep}`);
});

console.log(`
3. Optimize imports:
   - Use specific imports: import { Button } from '@radix-ui/react-button'
   - Avoid: import * as Radix from '@radix-ui/react-button'
   - Use tree-shakeable versions where available

4. Implement lazy loading:
   - Dynamic imports for heavy components
   - Route-based code splitting
   - Component-level lazy loading

5. Webpack optimizations:
   - Enable tree shaking
   - Use sideEffects: false
   - Optimize chunk splitting
   - Enable compression

📈 EXPECTED IMPROVEMENTS:
   - Bundle size: 21MB → 2-3MB
   - Scripting time: 10.6s → <2s
   - Initial load: 18.9s → <3s
`);

// Create optimized package.json suggestions
const optimizedDeps = {
  ...dependencies,
  // Remove unused dependencies
  ...unusedDeps.reduce((acc, dep) => {
    delete acc[dep];
    return acc;
  }, { ...dependencies }),
};

console.log('\n🔧 Next Steps:');
console.log('1. Run: npm run build:analyze to see current bundle');
console.log('2. Remove unused dependencies');
console.log('3. Implement lazy loading for heavy components');
console.log('4. Test performance improvements');
console.log('5. Monitor Core Web Vitals');

console.log('\n✅ Dependency analysis completed!');
