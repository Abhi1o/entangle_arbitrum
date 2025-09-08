# 🤝 Contributing to Entangle

We welcome contributions to Entangle! This document provides guidelines for contributing to the project, whether you're fixing bugs, adding features, or improving documentation.

## 📋 Table of Contents
1. [Code of Conduct](#code-of-conduct)
2. [Getting Started](#getting-started)
3. [Development Setup](#development-setup)
4. [Contributing Guidelines](#contributing-guidelines)
5. [Pull Request Process](#pull-request-process)
6. [Code Style](#code-style)
7. [Testing](#testing)
8. [Documentation](#documentation)
9. [Issue Reporting](#issue-reporting)
10. [Community](#community)

## 📜 Code of Conduct

### Our Pledge
We pledge to make participation in our project a harassment-free experience for everyone, regardless of:
- Age, body size, disability, ethnicity
- Gender identity and expression
- Level of experience, nationality
- Personal appearance, race, religion
- Sexual identity and orientation

### Our Standards
**Positive behavior includes:**
- Using welcoming and inclusive language
- Being respectful of differing viewpoints
- Gracefully accepting constructive criticism
- Focusing on what is best for the community
- Showing empathy towards other community members

**Unacceptable behavior includes:**
- Trolling, insulting/derogatory comments
- Public or private harassment
- Publishing others' private information without permission
- Any conduct which could reasonably be considered inappropriate

### Enforcement
Report unacceptable behavior to [conduct@entangle.club](mailto:conduct@entangle.club). All reports will be reviewed and investigated promptly and fairly.

## 🚀 Getting Started

### Prerequisites
Before contributing, ensure you have:
- **Node.js** v18 or higher
- **npm** or **yarn**
- **Git** for version control
- **MetaMask** or **Para Wallet**
- Basic knowledge of:
  - TypeScript/JavaScript
  - React/Next.js
  - Solidity (for smart contract contributions)
  - Blockchain concepts

### First Contribution
1. **Star the repository** ⭐
2. **Fork the repository** to your GitHub account
3. **Clone your fork** locally
4. **Set up the development environment**
5. **Find a good first issue** labeled `good first issue`
6. **Make your changes**
7. **Submit a pull request**

## 🛠️ Development Setup

### 1. Fork and Clone
```bash
# Fork the repository on GitHub, then clone your fork
git clone https://github.com/YOUR_USERNAME/entangle.git
cd entangle

# Add upstream remote
git remote add upstream https://github.com/original-owner/entangle.git
```

### 2. Install Dependencies
```bash
# Install smart contract dependencies
cd contracts
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Environment Setup
```bash
# Smart contracts environment
cd contracts
cp env.example .env
# Edit .env with your configuration

# Frontend environment
cd ../frontend
cp .env.example .env.local
# Edit .env.local with your configuration
```

### 4. Start Development Servers
```bash
# Terminal 1: Smart contracts (if needed)
cd contracts
npm run compile

# Terminal 2: Frontend
cd frontend
npm run dev
```

### 5. Verify Setup
- Visit `http://localhost:3000`
- Connect your wallet
- Verify no console errors
- Test basic functionality

## 📝 Contributing Guidelines

### Types of Contributions

#### 🐛 Bug Fixes
- Fix existing functionality that isn't working correctly
- Improve error handling
- Address security vulnerabilities

#### ✨ New Features
- Add new functionality to smart contracts
- Implement new UI components
- Integrate additional blockchain networks
- Enhance user experience

#### 📚 Documentation
- Improve existing documentation
- Add code comments
- Create tutorials or guides
- Update API documentation

#### 🎨 Design Improvements
- Enhance UI/UX design
- Improve accessibility
- Optimize performance
- Mobile responsiveness

#### 🧪 Testing
- Add unit tests
- Implement integration tests
- Improve test coverage
- Create testing utilities

### Contribution Workflow

#### 1. Choose an Issue
- Browse [open issues](https://github.com/your-username/entangle/issues)
- Look for `good first issue` or `help wanted` labels
- Comment on the issue to express interest
- Wait for maintainer approval before starting work

#### 2. Create a Branch
```bash
# Create and switch to a new branch
git checkout -b feature/your-feature-name

# Or for bug fixes
git checkout -b fix/bug-description
```

#### 3. Make Changes
- Follow the [code style guidelines](#code-style)
- Write clear, concise commit messages
- Include tests for new functionality
- Update documentation as needed

#### 4. Test Your Changes
```bash
# Test smart contracts
cd contracts
npm test
npm run compile

# Test frontend
cd frontend
npm run build
npm run lint
```

#### 5. Commit Changes
```bash
# Stage your changes
git add .

# Commit with descriptive message
git commit -m "feat: add auction filtering functionality"

# Push to your fork
git push origin feature/your-feature-name
```

## 🔄 Pull Request Process

### Before Submitting
- [ ] Code follows project style guidelines
- [ ] Tests pass locally
- [ ] Documentation is updated
- [ ] Commit messages are clear
- [ ] Branch is up to date with main

### Pull Request Template
When creating a pull request, use this template:

```markdown
## Description
Brief description of changes made.

## Type of Change
- [ ] Bug fix (non-breaking change that fixes an issue)
- [ ] New feature (non-breaking change that adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)
- [ ] Documentation update

## Testing
- [ ] Tests pass locally
- [ ] New tests added for new functionality
- [ ] Manual testing completed

## Screenshots (if applicable)
Add screenshots to help explain your changes.

## Checklist
- [ ] Code follows project style guidelines
- [ ] Self-review completed
- [ ] Comments added for complex code
- [ ] Documentation updated
- [ ] No new warnings introduced
```

### Review Process
1. **Automated checks**: CI/CD pipeline runs tests
2. **Code review**: Maintainers review your code
3. **Feedback**: Address any requested changes
4. **Approval**: Get approval from maintainers
5. **Merge**: Your contribution is merged!

### After Your PR is Merged
```bash
# Switch to main branch
git checkout main

# Pull latest changes
git pull upstream main

# Delete your feature branch
git branch -d feature/your-feature-name
git push origin --delete feature/your-feature-name
```

## 🎨 Code Style

### TypeScript/JavaScript Style

#### General Rules
- Use **TypeScript** for all new code
- Prefer **const** over **let**, avoid **var**
- Use **arrow functions** for inline functions
- Use **async/await** instead of Promises
- Add **JSDoc comments** for public functions

#### Naming Conventions
```typescript
// Variables and functions: camelCase
const userName = "john_doe";
const getUserData = () => {};

// Constants: UPPER_SNAKE_CASE
const API_BASE_URL = "https://api.entangle.club";

// Types and interfaces: PascalCase
interface UserData {
  name: string;
  email: string;
}

// Components: PascalCase
const AuctionCard: React.FC<Props> = () => {};

// Files: kebab-case or PascalCase for components
// auction-card.tsx or AuctionCard.tsx
```

#### Code Examples
```typescript
// ✅ Good
const createAuction = async (data: AuctionData): Promise<AuctionResult> => {
  try {
    const result = await auctionService.create(data);
    return { success: true, data: result };
  } catch (error) {
    console.error('Failed to create auction:', error);
    return { success: false, error: error.message };
  }
};

// ❌ Bad
function createAuction(data) {
  return auctionService.create(data).then(result => {
    return { success: true, data: result };
  }).catch(error => {
    return { success: false, error: error.message };
  });
}
```

### React/Next.js Style

#### Component Structure
```typescript
// ✅ Good component structure
import React from 'react';
import { cn } from '@/lib/utils';

interface AuctionCardProps {
  auction: AuctionData;
  className?: string;
  onBid?: (auctionId: string) => void;
}

export const AuctionCard: React.FC<AuctionCardProps> = ({
  auction,
  className,
  onBid
}) => {
  const handleBidClick = () => {
    onBid?.(auction.id);
  };

  return (
    <div className={cn("auction-card", className)}>
      <h3>{auction.title}</h3>
      <button onClick={handleBidClick}>
        Place Bid
      </button>
    </div>
  );
};
```

#### Hooks Usage
```typescript
// ✅ Good hooks usage
const AuctionPage = () => {
  const { isLoggedIn } = useAuth();
  const { auctions, loading, error } = useAuctions();
  const [selectedAuction, setSelectedAuction] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/');
    }
  }, [isLoggedIn]);

  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorMessage error={error} />;

  return (
    <div>
      {auctions.map(auction => (
        <AuctionCard 
          key={auction.id} 
          auction={auction}
          onBid={setSelectedAuction}
        />
      ))}
    </div>
  );
};
```

### Solidity Style

#### Smart Contract Structure
```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";

/**
 * @title MeetingAuction
 * @dev Smart contract for time-based auctions
 * @author Entangle Team
 */
contract MeetingAuction is ReentrancyGuard {
    // State variables
    uint256 public constant PLATFORM_FEE = 250; // 2.5%
    mapping(uint256 => Auction) public auctions;
    
    // Events
    event AuctionCreated(
        uint256 indexed auctionId,
        address indexed host,
        uint256 reservePrice
    );
    
    /**
     * @dev Creates a new auction
     * @param _reservePrice Minimum bid amount in wei
     * @param _duration Auction duration in blocks
     * @return auctionId The ID of the created auction
     */
    function createAuction(
        uint256 _reservePrice,
        uint256 _duration
    ) external returns (uint256 auctionId) {
        require(_reservePrice > 0, "Reserve price must be positive");
        require(_duration > 0, "Duration must be positive");
        
        // Implementation...
    }
}
```

### CSS/Styling

#### Tailwind CSS Usage
```typescript
// ✅ Good Tailwind usage
<div className={cn(
  "flex items-center justify-between",
  "p-4 rounded-lg border",
  "bg-white dark:bg-gray-800",
  "hover:shadow-lg transition-shadow",
  className
)}>

// ✅ Use semantic class names for complex styles
<div className="auction-card-container">
```

#### CSS Custom Properties
```css
/* ✅ Good CSS custom properties */
.auction-card {
  background: hsl(var(--card-background));
  border: 1px solid hsl(var(--card-border));
  border-radius: var(--radius-lg);
  padding: var(--spacing-4);
}
```

## 🧪 Testing

### Testing Strategy

#### Unit Tests
```typescript
// Example unit test
import { render, screen, fireEvent } from '@testing-library/react';
import { AuctionCard } from './AuctionCard';

describe('AuctionCard', () => {
  const mockAuction = {
    id: '1',
    title: 'Test Auction',
    currentBid: '0.1',
    endTime: new Date('2024-12-31'),
  };

  it('renders auction title', () => {
    render(<AuctionCard auction={mockAuction} />);
    expect(screen.getByText('Test Auction')).toBeInTheDocument();
  });

  it('calls onBid when bid button is clicked', () => {
    const mockOnBid = jest.fn();
    render(<AuctionCard auction={mockAuction} onBid={mockOnBid} />);
    
    fireEvent.click(screen.getByText('Place Bid'));
    expect(mockOnBid).toHaveBeenCalledWith('1');
  });
});
```

#### Smart Contract Tests
```javascript
// Example smart contract test
const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('MeetingAuction', () => {
  let auction, owner, bidder;

  beforeEach(async () => {
    [owner, bidder] = await ethers.getSigners();
    const MeetingAuction = await ethers.getContractFactory('MeetingAuction');
    auction = await MeetingAuction.deploy();
  });

  it('should create auction correctly', async () => {
    const tx = await auction.createAuction(
      ethers.utils.parseEther('0.1'),
      100
    );
    
    expect(tx).to.emit(auction, 'AuctionCreated');
  });
});
```

### Running Tests
```bash
# Frontend tests
cd frontend
npm test
npm run test:watch

# Smart contract tests
cd contracts
npm test
npm run test:coverage
```

## 📚 Documentation

### Code Documentation

#### JSDoc Comments
```typescript
/**
 * Creates a new auction on the blockchain
 * @param auctionData - The auction data to create
 * @param options - Additional options for the transaction
 * @returns Promise that resolves to the transaction result
 * @throws {ValidationError} When auction data is invalid
 * @throws {TransactionError} When blockchain transaction fails
 * @example
 * ```typescript
 * const result = await createAuction({
 *   title: "30-min consultation",
 *   duration: 30,
 *   reservePrice: "0.1"
 * });
 * ```
 */
async function createAuction(
  auctionData: AuctionData,
  options?: TransactionOptions
): Promise<TransactionResult> {
  // Implementation...
}
```

#### README Updates
When adding new features, update relevant README files:
- Main project README
- Component-specific documentation
- API documentation
- Installation guides

### Commit Messages

#### Conventional Commits
Use the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```bash
# Format
<type>[optional scope]: <description>

# Examples
feat(auction): add filtering functionality
fix(wallet): resolve connection timeout issue
docs(api): update authentication endpoints
style(ui): improve button hover states
test(contract): add auction creation tests
refactor(hooks): simplify useAuth implementation
```

#### Types
- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, etc.)
- **refactor**: Code refactoring
- **test**: Adding or updating tests
- **chore**: Maintenance tasks

## 🐛 Issue Reporting

### Bug Reports
When reporting bugs, include:

```markdown
## Bug Description
Clear description of the bug.

## Steps to Reproduce
1. Go to '...'
2. Click on '...'
3. Scroll down to '...'
4. See error

## Expected Behavior
What you expected to happen.

## Actual Behavior
What actually happened.

## Environment
- OS: [e.g., macOS 12.0]
- Browser: [e.g., Chrome 96.0]
- Wallet: [e.g., MetaMask 10.8.1]
- Network: [e.g., Avalanche Fuji]

## Screenshots
Add screenshots if applicable.

## Additional Context
Any other context about the problem.
```

### Feature Requests
When requesting features, include:

```markdown
## Feature Description
Clear description of the desired feature.

## Problem Statement
What problem does this feature solve?

## Proposed Solution
How should this feature work?

## Alternative Solutions
Other ways to solve this problem.

## Additional Context
Any other context or screenshots.
```

## 👥 Community

### Communication Channels
- **GitHub Issues**: Bug reports and feature requests
- **GitHub Discussions**: General questions and ideas
- **Discord**: Real-time chat and community support
- **Twitter**: Updates and announcements

### Getting Help
1. **Check documentation**: README, guides, and API docs
2. **Search existing issues**: Someone might have had the same problem
3. **Ask in discussions**: For general questions
4. **Join Discord**: For real-time help

### Recognition
Contributors are recognized in:
- **CONTRIBUTORS.md**: List of all contributors
- **Release notes**: Major contributions mentioned
- **Social media**: Shoutouts for significant contributions
- **Special badges**: GitHub profile badges for contributors

## 🏆 Contributor Levels

### First-time Contributor
- Completed first merged PR
- Familiar with codebase
- Following contribution guidelines

### Regular Contributor
- Multiple merged PRs
- Helping other contributors
- Participating in discussions

### Core Contributor
- Significant contributions to codebase
- Reviewing other PRs
- Mentoring new contributors

### Maintainer
- Write access to repository
- Final say on PR merges
- Setting project direction

## 📜 License

By contributing to Entangle, you agree that your contributions will be licensed under the same MIT License that covers the project.

---

## 🙏 Thank You!

Thank you for contributing to Entangle! Your contributions help make time trading on the blockchain accessible to everyone.

**Questions?** Feel free to reach out:
- Email: [contributors@entangle.club](mailto:contributors@entangle.club)
- Discord: [Join our community](https://discord.gg/entangle)
- Twitter: [@EntangleTime](https://twitter.com/EntangleTime)

**Happy contributing!** 🚀
