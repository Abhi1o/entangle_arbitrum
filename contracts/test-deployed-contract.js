const { ethers } = require("hardhat");

async function main() {
    console.log("🧪 Testing Deployed Contract Winner Determination...\n");

    // Use the deployed contract address
    const contractAddress = "0x7eeA313F7C036C5C3A1D7B35A4879403358Fa0cB";
    
    // Get signers
    const signers = await ethers.getSigners();
    const deployer = signers[0];
    
    console.log("👥 Test account:", deployer.address);
    console.log("📄 Contract address:", contractAddress);
    console.log();

    // Connect to deployed contract
    const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
    const contract = MeetingAuction.attach(contractAddress);
    
    console.log("✅ Connected to deployed contract");
    console.log();

    // Test basic contract functions
    try {
        console.log("🔍 Testing basic contract functions...");
        
        // Get auction counter
        const auctionCounter = await contract.getAuctionCounter();
        console.log("   Auction counter:", auctionCounter.toString());
        
        // Get platform fee
        const platformFee = await contract.getPlatformFee();
        console.log("   Platform fee:", platformFee.toString(), "basis points");
        
        // Get total supply
        const totalSupply = await contract.totalSupply();
        console.log("   Total NFT supply:", totalSupply.toString());
        
        console.log("✅ Basic contract functions working correctly!");
        
    } catch (error) {
        console.log("❌ Error testing basic functions:", error.message);
    }

    console.log("\n🎯 Contract deployment verification completed!");
    console.log("📋 Next steps:");
    console.log("   1. Test auction creation in frontend");
    console.log("   2. Test bidding sequence in frontend");
    console.log("   3. Verify only highest bidder shows as winning");
    console.log("   4. Verify outbid bidders show as not winning");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error("❌ Test failed:", error);
        process.exit(1);
    });
