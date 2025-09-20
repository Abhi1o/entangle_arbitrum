const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying Fixed MeetingAuction Contract...");

  // Get the contract factory
  const MeetingAuction = await ethers.getContractFactory("MeetingAuction");

  // Deploy the contract
  console.log("📝 Deploying contract...");
  const meetingAuction = await MeetingAuction.deploy();

  // Wait for deployment to complete
  await meetingAuction.deployed();

  console.log("✅ MeetingAuction deployed to:", meetingAuction.address);
  console.log("🔧 Contract owner:", await meetingAuction.owner());
  console.log("📊 Platform fee:", await meetingAuction.platformFee());
  console.log("🎯 Max auctions per Twitter ID:", await meetingAuction.getMaxAuctionsPerTwitterId());

  // Save deployment info
  const deploymentInfo = {
    network: "fuji",
    contractAddress: meetingAuction.address,
    deployer: await meetingAuction.owner(),
    deploymentTime: new Date().toISOString(),
    platformFee: (await meetingAuction.platformFee()).toString(),
    maxAuctionsPerTwitterId: (await meetingAuction.getMaxAuctionsPerTwitterId()).toString(),
    fixes: [
      "Fixed auction limit logic - now decrements count when auctions end",
      "Fixed refund logic - now properly refunds all outbid bidders",
      "Added auto-ending of expired auctions",
      "Added bulk withdrawal of pending returns",
      "Added comprehensive refund tracking"
    ]
  };

  // Write deployment info to file
  const fs = require('fs');
  fs.writeFileSync(
    './deployment-fixed.json',
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("📄 Deployment info saved to deployment-fixed.json");
  console.log("🎉 Deployment completed successfully!");

  return meetingAuction;
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });

