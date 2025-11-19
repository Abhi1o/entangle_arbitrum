# Developer Onboarding Guide

Welcome to the Carpe Tempus (Entangle) development team! This guide will help you set up your development environment and get started with contributing to the platform.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Initial Setup](#initial-setup)
3. [Local Development Workflow](#local-development-workflow)
4. [Common Development Tasks](#common-development-tasks)
5. [Troubleshooting Guide](#troubleshooting-guide)
6. [Best Practices](#best-practices)
7. [Getting Help](#getting-help)

---

## Prerequisites

Before you begin, ensure you have the following installed on your machine:

### Required Software

- **Node.js**: v18.x or higher (v20.x recommended)
  - Check version: `node --version`
  - Download: https://nodejs.org/

- **npm**: v9.x or higher (comes with Node.js)
  - Check version: `npm --version`

- **Git**: Latest version
  - Check version: `git --version`
  - Download: https://git-scm.com/

### Recommended Tools

- **VS Code**: Recommended IDE with extensions:
  - ESLint
  - Prettier
  - Tailwind CSS IntelliSense
  - Solidity (for smart contract development)
  
- **MetaMask** or **Para Wallet**: For blockchain interactions
  - MetaMask: https://metamask.io/
  - Para: https://para.space/

### Knowledge Requirements

- **JavaScript/TypeScript**: Intermediate to advanced
- **React**: Good understanding of hooks and context
- **Next.js**: Familiarity with App Router (v13+)
- **Blockchain Basics**: Understanding of wallets, transactions, and smart contracts
- **Solidity**: Basic understanding (for contract development)

---

## Initial Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd <repository-name>
```

### 2. Frontend Setup

Navigate to the frontend directory and install dependencies:

```bash
cd frontend
npm install
```

### 3. Environment Configuration

Create a `.env.local` file in the `frontend` directory:

```bash
cp .env.example .env.local
```

Edit `.env.local` and add the following variables:

```env
# Para SDK Configuration
NEXT_PUBLIC_PARA_API_KEY=your_para_api_key_here

# Blockchain RPC URLs
NEXT_PUBLIC_AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
NEXT_PUBLIC_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
NEXT_PUBLIC_SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY

# Backend API
NEXT_PUBLIC_BACKEND_URL=http://localhost:3001

# Smart Contract Addresses
NEXT_PUBLIC_MEETING_AUCTION_ADDRESS_FUJI=0x...
NEXT_PUBLIC_MEETING_AUCTION_ADDRESS_AVALANCHE=0x...

# Optional: Jitsi Configuration
NEXT_PUBLIC_JITSI_DOMAIN=meet.jit.si

# Optional: IPFS Gateway
NEXT_PUBLIC_IPFS_GATEWAY=https://ipfs.io/ipfs/
```

**Getting API Keys:**

- **Para API Key**: Sign up at https://para.space/ and create a project
- **Infura Key**: Sign up at https://infura.io/ for Ethereum RPC access
- **Contract Addresses**: Check `contracts/deployment-fuji.json` for testnet addresses

### 4. Smart Contract Setup (Optional)

If you're working on smart contracts:

```bash
cd contracts
npm install
```

Create a `.env` file in the `contracts` directory:

```bash
cp env.example .env
```

Edit `.env` and add:

```env
# Deployment Private Key (NEVER commit this!)
PRIVATE_KEY=your_private_key_here

# RPC URLs
AVALANCHE_RPC_URL=https://api.avax.network/ext/bc/C/rpc
FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc

# Snowtrace API Key (for contract verification)
SNOWTRACE_API_KEY=your_snowtrace_api_key_here
```

**⚠️ Security Warning**: Never commit your `.env` file or private keys to version control!

### 5. Verify Installation

Run the following commands to verify everything is set up correctly:

```bash
# Frontend
cd frontend
npm run build  # Should complete without errors

# Contracts (if applicable)
cd contracts
npx hardhat compile  # Should compile contracts successfully
```

---

## Local Development Workflow

### Starting the Development Server

#### Frontend Development

```bash
cd frontend
npm run dev
```

The application will be available at `http://localhost:3000`

**Hot Reload**: The development server supports hot module replacement (HMR), so changes will reflect immediately.

#### Backend Development

If you're running the backend locally:

```bash
cd backend  # (if backend is in the repo)
npm run dev
```

The backend API will be available at `http://localhost:3001`

### Development Workflow

1. **Create a Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make Changes**
   - Edit files in your IDE
   - Save changes (auto-reload will update the browser)

3. **Test Your Changes**
   - Manual testing in the browser
   - Run unit tests: `npm test`
   - Check TypeScript: `npm run type-check`
   - Lint code: `npm run lint`

4. **Commit Changes**
   ```bash
   git add .
   git commit -m "feat: add your feature description"
   ```

5. **Push and Create PR**
   ```bash
   git push origin feature/your-feature-name
   ```

### Code Quality Checks

Before committing, run these commands:

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Fix linting issues automatically
npm run lint:fix

# Format code
npm run format
```

---

## Common Development Tasks

### Task 1: Adding a New Page

1. Create a new directory in `frontend/app/`:
   ```bash
   mkdir frontend/app/my-new-page
   ```

2. Create a `page.tsx` file:
   ```typescript
   // frontend/app/my-new-page/page.tsx
   export default function MyNewPage() {
     return (
       <div>
         <h1>My New Page</h1>
       </div>
     );
   }
   ```

3. (Optional) Create a layout:
   ```typescript
   // frontend/app/my-new-page/layout.tsx
   export default function MyNewPageLayout({
     children,
   }: {
     children: React.ReactNode;
   }) {
     return <div className="container mx-auto">{children}</div>;
   }
   ```

4. Navigate to `http://localhost:3000/my-new-page`

### Task 2: Creating a New Component

1. Create a component file:
   ```bash
   touch frontend/components/my-component/MyComponent.tsx
   ```

2. Implement the component:
   ```typescript
   // frontend/components/my-component/MyComponent.tsx
   interface MyComponentProps {
     title: string;
     description?: string;
   }

   export function MyComponent({ title, description }: MyComponentProps) {
     return (
       <div className="p-4 border rounded-lg">
         <h2 className="text-xl font-bold">{title}</h2>
         {description && <p className="text-gray-600">{description}</p>}
       </div>
     );
   }
   ```

3. Export from index file (if using barrel exports):
   ```typescript
   // frontend/components/my-component/index.ts
   export { MyComponent } from './MyComponent';
   ```

### Task 3: Adding a New API Endpoint

1. Create a route handler:
   ```bash
   mkdir -p frontend/app/api/my-endpoint
   touch frontend/app/api/my-endpoint/route.ts
   ```

2. Implement the handler:
   ```typescript
   // frontend/app/api/my-endpoint/route.ts
   import { NextRequest, NextResponse } from 'next/server';

   export async function GET(request: NextRequest) {
     try {
       // Your logic here
       const data = { message: 'Success' };
       return NextResponse.json(data);
     } catch (error) {
       return NextResponse.json(
         { error: 'Internal Server Error' },
         { status: 500 }
       );
     }
   }

   export async function POST(request: NextRequest) {
     try {
       const body = await request.json();
       // Your logic here
       return NextResponse.json({ success: true });
     } catch (error) {
       return NextResponse.json(
         { error: 'Bad Request' },
         { status: 400 }
       );
     }
   }
   ```

3. Test the endpoint:
   ```bash
   curl http://localhost:3000/api/my-endpoint
   ```

### Task 4: Adding a Smart Contract Function

1. Edit the contract:
   ```solidity
   // contracts/contracts/MeetingAuction.sol
   function myNewFunction(uint256 param) external {
       // Your logic here
   }
   ```

2. Compile the contract:
   ```bash
   cd contracts
   npx hardhat compile
   ```

3. Update the ABI:
   ```bash
   npm run generate-abi
   ```

4. Copy the new ABI to frontend:
   ```bash
   cp contracts/MeetingAuction.abi.json frontend/lib/contract/
   ```

5. Update TypeScript types in `frontend/lib/contract/types.ts`

### Task 5: Connecting to the Blockchain

Example of reading data from the contract:

```typescript
import { useMeetingAuction } from '@/hooks/useMeetingAuction';

function MyComponent() {
  const { service, isInitialized } = useMeetingAuction();

  const fetchAuction = async (auctionId: number) => {
    if (!service || !isInitialized) return;
    
    try {
      const auction = await service.getAuction(BigInt(auctionId));
      console.log('Auction data:', auction);
    } catch (error) {
      console.error('Error fetching auction:', error);
    }
  };

  return (
    <button onClick={() => fetchAuction(1)}>
      Fetch Auction
    </button>
  );
}
```

Example of writing data to the contract:

```typescript
import { useViemAuction } from '@/hooks/useViemAuction';

function CreateAuctionComponent() {
  const { createAuction, isLoading } = useViemAuction();

  const handleCreate = async () => {
    try {
      const result = await createAuction({
        title: 'My Auction',
        description: 'Auction description',
        reservePrice: '0.1', // in AVAX
        duration: 3600, // in seconds
        meetingDuration: 30, // in minutes
      });
      
      console.log('Transaction hash:', result.hash);
    } catch (error) {
      console.error('Error creating auction:', error);
    }
  };

  return (
    <button onClick={handleCreate} disabled={isLoading}>
      {isLoading ? 'Creating...' : 'Create Auction'}
    </button>
  );
}
```

### Task 6: Working with Authentication

Example of using the authentication context:

```typescript
import { useAuth } from '@/hooks/use-auth';

function MyAuthComponent() {
  const {
    isAuthenticated,
    walletAddress,
    userInfo,
    authenticateWithPara,
    clearSession,
  } = useAuth();

  if (!isAuthenticated) {
    return (
      <button onClick={authenticateWithPara}>
        Connect Wallet
      </button>
    );
  }

  return (
    <div>
      <p>Connected: {walletAddress}</p>
      <button onClick={clearSession}>Disconnect</button>
    </div>
  );
}
```

### Task 7: Making API Calls

Example using the ApiService:

```typescript
import { ApiService } from '@/lib/api-service';

async function fetchUserAuctions() {
  try {
    const apiService = ApiService.getInstance();
    const auctions = await apiService.getUserAuctions();
    return auctions;
  } catch (error) {
    console.error('Error fetching auctions:', error);
    throw error;
  }
}
```

### Task 8: Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage

# Run specific test file
npm test -- MyComponent.test.tsx
```

### Task 9: Building for Production

```bash
# Frontend
cd frontend
npm run build

# Test production build locally
npm run start

# Contracts
cd contracts
npx hardhat compile
```

### Task 10: Deploying Smart Contracts

```bash
cd contracts

# Deploy to Fuji testnet
npx hardhat run scripts/deploy-avalanche.js --network fuji

# Deploy to Avalanche mainnet
npx hardhat run scripts/deploy-avalanche.js --network avalanche

# Verify contract on Snowtrace
npx hardhat verify --network fuji <CONTRACT_ADDRESS> <CONSTRUCTOR_ARGS>
```

---

## Troubleshooting Guide

### Common Issues and Solutions

#### Issue 1: "Module not found" Error

**Symptom**: Import errors when running the dev server

**Solution**:
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Next.js cache
rm -rf .next
npm run dev
```

#### Issue 2: TypeScript Errors

**Symptom**: Type errors in the IDE or during build

**Solution**:
```bash
# Regenerate TypeScript declarations
npm run type-check

# If using VS Code, reload the TypeScript server:
# Cmd+Shift+P (Mac) or Ctrl+Shift+P (Windows)
# Type: "TypeScript: Restart TS Server"
```

#### Issue 3: Para Wallet Connection Fails

**Symptom**: Wallet doesn't connect or authentication fails

**Solutions**:
1. Check that `NEXT_PUBLIC_PARA_API_KEY` is set correctly
2. Clear browser localStorage:
   ```javascript
   // In browser console
   localStorage.clear();
   location.reload();
   ```
3. Ensure you're on the correct network (Fuji testnet for development)
4. Check browser console for specific error messages

#### Issue 4: Transaction Fails

**Symptom**: Blockchain transactions revert or fail

**Solutions**:
1. Check wallet has sufficient AVAX for gas fees
2. Verify contract address is correct in `.env.local`
3. Check network connection (RPC URL)
4. Review transaction parameters (amounts, addresses)
5. Check contract state (auction active, valid bid amount, etc.)

**Debug transaction errors**:
```typescript
try {
  await service.placeBid(auctionId, bidAmount);
} catch (error: any) {
  console.error('Transaction error:', error);
  console.error('Error message:', error.message);
  console.error('Error code:', error.code);
  
  // Check for specific error types
  if (error.message.includes('insufficient funds')) {
    // Handle insufficient funds
  } else if (error.message.includes('user rejected')) {
    // Handle user rejection
  }
}
```

#### Issue 5: API Calls Fail

**Symptom**: API requests return errors or timeout

**Solutions**:
1. Verify backend is running: `curl http://localhost:3001/health`
2. Check `NEXT_PUBLIC_BACKEND_URL` in `.env.local`
3. Verify JWT token is valid:
   ```javascript
   // In browser console
   localStorage.getItem('auth_token');
   ```
4. Check network tab in browser DevTools for request details
5. Review backend logs for error messages

#### Issue 6: Build Fails

**Symptom**: `npm run build` fails with errors

**Solutions**:
```bash
# Clear all caches
rm -rf .next node_modules package-lock.json
npm install
npm run build

# Check for TypeScript errors
npm run type-check

# Check for linting errors
npm run lint
```

#### Issue 7: Slow Development Server

**Symptom**: Hot reload is slow or pages take long to load

**Solutions**:
1. Reduce the number of open browser tabs
2. Clear Next.js cache: `rm -rf .next`
3. Disable browser extensions
4. Check system resources (CPU, memory)
5. Consider using `npm run dev -- --turbo` (if available)

#### Issue 8: Contract Compilation Fails

**Symptom**: Hardhat compilation errors

**Solutions**:
```bash
# Clear Hardhat cache
npx hardhat clean

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Check Solidity version in hardhat.config.js matches contract pragma
```

#### Issue 9: Environment Variables Not Loading

**Symptom**: `process.env.NEXT_PUBLIC_*` is undefined

**Solutions**:
1. Ensure variable names start with `NEXT_PUBLIC_` for client-side access
2. Restart the dev server after changing `.env.local`
3. Check for typos in variable names
4. Verify `.env.local` is in the `frontend` directory
5. Don't use quotes around values in `.env.local`

#### Issue 10: CORS Errors

**Symptom**: API calls blocked by CORS policy

**Solutions**:
1. Ensure backend has CORS enabled for `http://localhost:3000`
2. Check `NEXT_PUBLIC_BACKEND_URL` doesn't have trailing slash
3. Use Next.js API routes as a proxy if needed
4. Verify request headers include proper authentication

### Getting Unstuck

If you're still experiencing issues:

1. **Check the logs**:
   - Browser console (F12)
   - Terminal running dev server
   - Backend logs (if applicable)

2. **Search existing issues**:
   - Check GitHub issues
   - Search team Slack/Discord

3. **Isolate the problem**:
   - Create a minimal reproduction
   - Test in a clean environment
   - Disable extensions/plugins

4. **Ask for help** (see [Getting Help](#getting-help))

---

## Best Practices

### Code Style

1. **Use TypeScript**: Always type your code properly
   ```typescript
   // Good
   interface User {
     id: string;
     name: string;
   }
   
   function getUser(id: string): User {
     // ...
   }
   
   // Avoid
   function getUser(id: any): any {
     // ...
   }
   ```

2. **Follow naming conventions**:
   - Components: PascalCase (`MyComponent.tsx`)
   - Functions: camelCase (`getUserData`)
   - Constants: UPPER_SNAKE_CASE (`MAX_RETRIES`)
   - Files: kebab-case for utilities (`api-service.ts`)

3. **Use functional components with hooks**:
   ```typescript
   // Preferred
   function MyComponent() {
     const [state, setState] = useState();
     return <div>...</div>;
   }
   ```

4. **Keep components small and focused**:
   - One component per file
   - Extract reusable logic into hooks
   - Separate concerns (UI vs logic)

### Git Workflow

1. **Commit messages**: Follow conventional commits
   ```
   feat: add auction creation form
   fix: resolve wallet connection issue
   docs: update API documentation
   refactor: simplify authentication logic
   test: add tests for auction service
   ```

2. **Branch naming**:
   ```
   feature/auction-creation
   fix/wallet-connection-bug
   docs/api-documentation
   refactor/auth-simplification
   ```

3. **Pull requests**:
   - Write clear descriptions
   - Reference related issues
   - Request reviews from relevant team members
   - Ensure CI passes before merging

### Performance

1. **Optimize images**: Use Next.js Image component
   ```typescript
   import Image from 'next/image';
   
   <Image
     src="/path/to/image.jpg"
     alt="Description"
     width={500}
     height={300}
     priority={false}
   />
   ```

2. **Lazy load components**:
   ```typescript
   import dynamic from 'next/dynamic';
   
   const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
     loading: () => <p>Loading...</p>,
   });
   ```

3. **Memoize expensive computations**:
   ```typescript
   const expensiveValue = useMemo(() => {
     return computeExpensiveValue(data);
   }, [data]);
   ```

4. **Debounce user input**:
   ```typescript
   const debouncedSearch = useMemo(
     () => debounce((value: string) => {
       performSearch(value);
     }, 300),
     []
   );
   ```

### Security

1. **Never commit secrets**:
   - Use `.env.local` for sensitive data
   - Add `.env.local` to `.gitignore`
   - Use environment variables in CI/CD

2. **Validate user input**:
   ```typescript
   function validateBidAmount(amount: string): boolean {
     const numAmount = parseFloat(amount);
     return !isNaN(numAmount) && numAmount > 0;
   }
   ```

3. **Sanitize data before display**:
   ```typescript
   import DOMPurify from 'dompurify';
   
   const cleanHTML = DOMPurify.sanitize(userInput);
   ```

4. **Use HTTPS in production**:
   - All API calls should use HTTPS
   - Verify SSL certificates

### Testing

1. **Write tests for critical paths**:
   - Authentication flow
   - Transaction signing
   - Data validation

2. **Test user interactions**:
   ```typescript
   import { render, fireEvent } from '@testing-library/react';
   
   test('button click triggers action', () => {
     const { getByText } = render(<MyComponent />);
     const button = getByText('Click me');
     fireEvent.click(button);
     // Assert expected behavior
   });
   ```

3. **Mock external dependencies**:
   ```typescript
   jest.mock('@/lib/api-service');
   ```

---

## Getting Help

### Resources

1. **Documentation**:
   - Next.js: https://nextjs.org/docs
   - React: https://react.dev/
   - Viem: https://viem.sh/
   - Para SDK: https://docs.para.space/
   - Tailwind CSS: https://tailwindcss.com/docs

2. **Internal Documentation**:
   - Architecture Design: `.kiro/specs/codebase-architecture-analysis/design.md`
   - Requirements: `.kiro/specs/codebase-architecture-analysis/requirements.md`
   - API Documentation: `.kiro/specs/codebase-architecture-analysis/docs/api-documentation.md`

3. **Team Communication**:
   - Slack: #dev-team channel
   - Discord: Development server
   - GitHub: Issues and discussions

### Asking for Help

When asking for help, provide:

1. **Context**: What are you trying to accomplish?
2. **What you've tried**: Steps you've already taken
3. **Error messages**: Full error text and stack traces
4. **Environment**: OS, Node version, browser
5. **Code snippets**: Relevant code (use code blocks)

**Good example**:
```
I'm trying to create an auction but getting a transaction error.

What I've tried:
- Verified wallet has AVAX
- Checked contract address in .env.local
- Tested on Fuji testnet

Error message:
```
Error: execution reverted: "Auction duration must be greater than 0"
```

Environment:
- macOS 13.0
- Node v20.10.0
- Chrome 120

Code:
```typescript
const result = await createAuction({
  title: 'Test',
  duration: 0, // <-- This might be the issue?
  reservePrice: '0.1'
});
```
```

### Office Hours

- **Daily standup**: 10:00 AM (discuss blockers)
- **Code review sessions**: Tuesdays and Thursdays, 2:00 PM
- **Architecture discussions**: Fridays, 3:00 PM

---

## Next Steps

Now that you're set up, here are some suggested next steps:

1. **Explore the codebase**:
   - Read through the main components
   - Understand the authentication flow
   - Review the smart contract

2. **Run the application**:
   - Start the dev server
   - Connect your wallet
   - Create a test auction
   - Place a test bid

3. **Pick up a task**:
   - Check the project board for "Good First Issue" labels
   - Start with documentation or small bug fixes
   - Gradually work on more complex features

4. **Set up your IDE**:
   - Install recommended extensions
   - Configure linting and formatting
   - Set up debugging

5. **Join team meetings**:
   - Attend standup
   - Participate in code reviews
   - Ask questions

Welcome to the team! 🎉

---

**Last Updated**: November 8, 2025
**Maintained By**: Development Team
**Questions?**: Contact the team lead or post in #dev-team
