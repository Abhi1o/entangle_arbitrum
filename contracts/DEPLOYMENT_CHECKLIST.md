# NFTMarketplace Production Deployment Checklist

Use this checklist to ensure all steps are completed for a successful mainnet deployment.

## Pre-Deployment Phase

### Security & Testing
- [ ] Smart contract code has been audited by a reputable security firm
- [ ] All unit tests pass (100% coverage on critical functions)
- [ ] Integration tests pass on Fuji testnet
- [ ] Security tests pass (reentrancy, access control, etc.)
- [ ] Gas optimization has been performed
- [ ] Contract has been tested with real user scenarios on testnet

### Environment Setup
- [ ] `.env` file configured with mainnet settings
- [ ] `PRIVATE_KEY` is set (use dedicated deployment wallet)
- [ ] `AVALANCHE_URL` is set to mainnet RPC
- [ ] `AVALANCHE_API_KEY` is set for Snowtrace verification
- [ ] Deployment wallet has at least 0.5 AVAX
- [ ] Backup of private key stored securely offline

### Contract Preparation
- [ ] MeetingAuction contract is deployed on mainnet
- [ ] MeetingAuction address is saved in `deployment-avalanche.json`
- [ ] Deployer is the owner of MeetingAuction contract
- [ ] Platform fee recipient address is determined
- [ ] Contract constructor parameters are verified

## Deployment Phase

### Step 1: Deploy NFTMarketplace
- [ ] Run: `npx hardhat run scripts/deploy-marketplace-mainnet.js --network avalanche`
- [ ] Verify deployment transaction on Snowtrace
- [ ] Confirm contract address in output
- [ ] Save `deployment-marketplace-avalanche.json` file
- [ ] Record deployment transaction hash
- [ ] Wait for 10 block confirmations

### Step 2: Verify Contract
- [ ] Run verification command with correct parameters
- [ ] Confirm contract source code is visible on Snowtrace
- [ ] Verify constructor arguments match deployment
- [ ] Check that contract is marked as verified

### Step 3: Configure Marketplace Approval
- [ ] Run: `npx hardhat run scripts/configure-marketplace-mainnet.js --network avalanche`
- [ ] Verify approval transaction on Snowtrace
- [ ] Confirm marketplace is approved in MeetingAuction
- [ ] Save `marketplace-config-avalanche.json` file
- [ ] Record configuration transaction hash

## Post-Deployment Phase

### Testing on Mainnet
- [ ] Create a test listing with small amount
- [ ] Make a test offer with small amount
- [ ] Execute a test buy now transaction
- [ ] Accept a test offer
- [ ] Verify NFT transfers correctly
- [ ] Verify creator tokens transfer correctly
- [ ] Verify platform fee is collected
- [ ] Test listing cancellation
- [ ] Test offer cancellation
- [ ] Test expired offer withdrawal
- [ ] Verify trading window logic works

### Frontend Integration
- [ ] Update `frontend/.env.local` with marketplace address
- [ ] Update `NEXT_PUBLIC_NFT_MARKETPLACE_ADDRESS`
- [ ] Test frontend marketplace UI on mainnet
- [ ] Verify all marketplace functions work from UI
- [ ] Test error handling and edge cases
- [ ] Verify transaction confirmations display correctly

### Monitoring Setup
- [ ] Run monitoring script to verify events
- [ ] Set up automated monitoring (optional)
- [ ] Configure alerts for unusual activity
- [ ] Set up gas cost tracking
- [ ] Configure transaction failure alerts
- [ ] Set up volume and fee tracking

### Documentation
- [ ] Update README with mainnet addresses
- [ ] Document deployment date and version
- [ ] Record all transaction hashes
- [ ] Update API documentation if needed
- [ ] Create user guide for marketplace features
- [ ] Document any issues encountered

### Communication
- [ ] Notify development team of deployment
- [ ] Notify operations team for monitoring
- [ ] Prepare announcement for users
- [ ] Update status page or dashboard
- [ ] Prepare support documentation for customer service

## Rollback Plan

### Emergency Procedures
- [ ] Document how to pause the contract
- [ ] Document how to remove marketplace approval
- [ ] Prepare rollback script if needed
- [ ] Identify key stakeholders for emergency decisions
- [ ] Test pause functionality on testnet

### Incident Response
- [ ] Define severity levels for issues
- [ ] Create communication plan for incidents
- [ ] Prepare templates for user notifications
- [ ] Document escalation procedures

## Final Verification

### Contract State
- [ ] NFT contract address is correct
- [ ] Platform fee is 2.5% (250 basis points)
- [ ] Fee recipient address is correct
- [ ] Contract owner is correct
- [ ] Contract is not paused
- [ ] Marketplace is approved in MeetingAuction

### Functionality
- [ ] Listings can be created
- [ ] Offers can be made
- [ ] Trades can be executed
- [ ] Fees are collected correctly
- [ ] Trading windows work correctly
- [ ] Expired offers can be withdrawn

### Security
- [ ] No critical vulnerabilities found
- [ ] Access controls working correctly
- [ ] Reentrancy protection active
- [ ] Pausable functionality works
- [ ] Owner functions restricted properly

## Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Developer | | | |
| Security Auditor | | | |
| DevOps | | | |
| Product Manager | | | |

## Deployment Information

```
Deployment Date: _______________
Network: Avalanche Mainnet (C-Chain)
Chain ID: 43114

Contract Addresses:
- MeetingAuction: 0x_______________
- NFTMarketplace: 0x_______________
- Fee Recipient: 0x_______________

Transaction Hashes:
- Deployment: 0x_______________
- Verification: 0x_______________
- Configuration: 0x_______________

Deployer Address: 0x_______________
Gas Used: _______________ AVAX
```

## Notes

Use this section to record any issues, observations, or important information during deployment:

```
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
_______________________________________________________________
```

---

**Deployment Status:** ⬜ Not Started | ⬜ In Progress | ⬜ Completed | ⬜ Rolled Back

**Last Updated:** _______________
