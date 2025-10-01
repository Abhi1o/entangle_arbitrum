const hre = require("hardhat");
const fs = require("fs");

// Usage:
//   TOKEN_NAME=my_simple_token AMOUNT_WEI=1000000000000000000 npx hardhat run scripts/test-creator-tokens-fuji.js --network fuji
//   or
//   TOKEN_NAME=my_simple_token HUMAN_AMOUNT=30 DECIMALS=18 npx hardhat run scripts/test-creator-tokens-fuji.js --network fuji
// Requires PRIVATE_KEY funded on Fuji and FUJI_URL configured.

async function main() {
  const tokenName = process.env.TOKEN_NAME;
  const amountWeiEnv = process.env.AMOUNT_WEI; // raw wei string
  const humanAmountEnv = process.env.HUMAN_AMOUNT; // human-readable, e.g. "30"
  const decimalsEnv = process.env.DECIMALS || "18";

  if (!tokenName) throw new Error("TOKEN_NAME env var is required");

  let amountBN;
  if (humanAmountEnv) {
    amountBN = hre.ethers.utils.parseUnits(humanAmountEnv, parseInt(decimalsEnv, 10));
  } else if (amountWeiEnv) {
    amountBN = hre.ethers.BigNumber.from(amountWeiEnv); // read as string -> BN
  } else {
    throw new Error("Provide AMOUNT_WEI or HUMAN_AMOUNT (+ optional DECIMALS)");
  }

  // Read deployed address
  const deploymentPath = ${__dirname}/../deployment-fuji.json;
  if (!fs.existsSync(deploymentPath)) {
    throw new Error(`deployment-fuji.json not found at ${deploymentPath}. Deploy first.`);
  }
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const address = deployment.address || deployment.contractAddress;
  if (!address) throw new Error("Contract address missing in deployment-fuji.json");

  console.log("\n🚀 Mint on Fuji (Simplified)");
  console.log("Contract:", address);
  console.log("Token Name:", tokenName);
  console.log("Amount (wei):", amountBN.toString());
  console.log("Network:", hre.network.name);

  const [signer] = await hre.ethers.getSigners();
  console.log("Signer:", signer.address);

  const Factory = await hre.ethers.getContractFactory("contracts/MeetingAuction.sol:MeetingAuction");
  const contract = Factory.attach(address).connect(signer);

  // Show current mapping for signer
  const existingName = await contract.creatorTokenName(signer.address);
  console.log("Existing name for creator:", existingName || "<none>");
  if (existingName && existingName.length > 0 && existingName !== tokenName) {
    throw new Error(`Creator already bound to name '${existingName}', cannot mint with '${tokenName}'`);
  }

  console.log("\n🪙 Sending mintCreatorTokens...");
  const tx = await contract.mintCreatorTokens(tokenName, amountBN);
  console.log("Tx:", tx.hash);
  console.log(`Snowtrace: https://testnet.snowtrace.io/tx/${tx.hash}`);

  const rc = await tx.wait(2);
  console.log("✅ Confirmed in block:", rc.blockNumber);

  const balance = await contract.creatorTokenBalances(tokenName);
  const recordedName = await contract.creatorTokenName(signer.address);
  console.log("Balance for token name:", balance.toString());
  console.log("Recorded creator name:", recordedName);

  console.log("\n🎉 Fuji mint completed");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("❌ Fuji mint test failed:", err.message || err);
    process.exit(1);
  });