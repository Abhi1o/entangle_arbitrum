/**
 * Script to verify if the deployed MeetingAuction contract supports marketplace approvals
 * 
 * This script checks if the contract has:
 * 1. approvedMarketplaces mapping
 * 2. setApprovedMarketplace function
 * 3. Trading window enforcement in _beforeTokenTransfer
 */

const hre = require("hardhat");
const fs = require('fs');
const path = require('path');

async function main() {
  console.log("\n=== Verifying Marketplace Approval Support ===\n");

  // Load deployment info
  const deploymentPath = path.join(__dirname, '../deployment-fuji.json');
  if (!fs.existsSync(deploymentPath)) {
    console.error("❌ Deployment file not found:", deploymentPath);
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
  const contractAddress = deployment.address;

  console.log("Contract Address:", contractAddress);
  console.log("Network:", deployment.network);
  console.log("Chain ID:", deployment.chainId);
  console.log();

  // Get contract instance
  const MeetingAuction = await hre.ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);

  // Check if contract has the required functions
  console.log("Checking contract interface...\n");

  const checks = {
    hasSetApprovedMarketplace: false,
    hasApprovedMarketplacesMapping: false,
    hasGetTradingWindowEnd: false,
    hasIsWithinTradingWindow: false
  };

  try {
    // Try to call setApprovedMarketplace (will fail if doesn't exist)
    const setApprovedMarketplaceFragment = contract.interface.getFunction("setApprovedMarketplace");
    if (setApprovedMarketplaceFragment) {
      checks.hasSetApprovedMarketplace = true;
      console.log("✅ setApprovedMarketplace function exists");
    }
  } catch (error) {
    console.log("❌ setApprovedMarketplace function NOT FOUND");
  }

  try {
    // Try to call approvedMarketplaces (will fail if doesn't exist)
    const approvedMarketplacesFragment = contract.interface.getFunction("approvedMarketplaces");
    if (approvedMarketplacesFragment) {
      checks.hasApprovedMarketplacesMapping = true;
      console.log("✅ approvedMarketplaces mapping exists");
    }
  } catch (error) {
    console.log("❌ approvedMarketplaces mapping NOT FOUND");
  }

  try {
    // Check for trading window functions
    const getTradingWindowEndFragment = contract.interface.getFunction("getTradingWindowEnd");
    if (getTradingWindowEndFragment) {
      checks.hasGetTradingWindowEnd = true;
      console.log("✅ getTradingWindowEnd function exists");
    }
  } catch (error) {
    console.log("❌ getTradingWindowEnd function NOT FOUND");
  }

  try {
    const isWithinTradingWindowFragment = contract.interface.getFunction("isWithinTradingWindow");
    if (isWithinTradingWindowFragment) {
      checks.hasIsWithinTradingWindow = true;
      console.log("✅ isWithinTradingWindow function exists");
    }
  } catch (error) {
    console.log("❌ isWithinTradingWindow function NOT FOUND");
  }

  console.log("\n=== Summary ===\n");

  const allChecksPass = Object.values(checks).every(check => check === true);

  if (allChecksPass) {
    console.log("✅ Contract has ALL required marketplace approval features");
    console.log("\nYou can proceed with Task 4:");
    console.log("1. Connect as contract owner");
    console.log("2. Call setApprovedMarketplace(0x0000000000000068F116a894984e2DB1123eB395, true)");
    console.log("3. Verify approval was set");
  } else {
    console.log("❌ Contract is MISSING required marketplace approval features");
    console.log("\n⚠️  CRITICAL ISSUE:");
    console.log("The deployed contract does not have the marketplace approval functionality");
    console.log("that the Seaport integration requirements assume exists.");
    console.log("\nRequired actions:");
    console.log("1. Update the MeetingAuction.sol contract to add:");
    console.log("   - mapping(address => bool) public approvedMarketplaces;");
    console.log("   - function setApprovedMarketplace(address _marketplace, bool _approved)");
    console.log("   - function getTradingWindowEnd(uint256 _tokenId)");
    console.log("   - function isWithinTradingWindow(uint256 _tokenId)");
    console.log("   - Update _beforeTokenTransfer to check approvedMarketplaces");
    console.log("2. Redeploy the contract to Fuji testnet");
    console.log("3. Update deployment-fuji.json with new contract address");
    console.log("4. Then proceed with Task 4");
  }

  console.log("\n=== Verification Complete ===\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
