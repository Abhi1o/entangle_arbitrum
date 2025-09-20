const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Analyzing deployed contract functions...");
  
  const contractAddress = "0xB5D6eaD3f2b302ab38D59617C179a2f61a4ca0EC";
  const MeetingAuction = await ethers.getContractFactory("MeetingAuction");
  const contract = MeetingAuction.attach(contractAddress);
  
  console.log("📋 Contract Address:", contractAddress);
  console.log("🌐 Network: Fuji Testnet");
  console.log("=" * 60);
  
  // Get contract interface
  const contractInterface = contract.interface;
  const functions = contractInterface.functions;
  
  console.log("\n📋 AVAILABLE CONTRACT FUNCTIONS:");
  console.log("=" * 60);
  
  // Categorize functions
  const categories = {
    "Auction Management": [],
    "Bidding": [],
    "Refunds & Withdrawals": [],
    "NFT Management": [],
    "Meeting Management": [],
    "Dashboard & Queries": [],
    "Admin Functions": [],
    "View Functions": [],
    "Events": []
  };
  
  // Categorize each function
  Object.keys(functions).forEach(funcName => {
    const func = functions[funcName];
    const funcType = func.type;
    
    if (funcType === "function") {
      const stateMutability = func.stateMutability;
      const inputs = func.inputs;
      const outputs = func.outputs;
      
      let category = "View Functions";
      
      // Categorize based on function name and purpose
      if (funcName.includes("create") || funcName.includes("end") || funcName.includes("cancel")) {
        category = "Auction Management";
      } else if (funcName.includes("bid") || funcName.includes("place")) {
        category = "Bidding";
      } else if (funcName.includes("withdraw") || funcName.includes("refund") || funcName.includes("pending")) {
        category = "Refunds & Withdrawals";
      } else if (funcName.includes("nft") || funcName.includes("mint") || funcName.includes("burn")) {
        category = "NFT Management";
      } else if (funcName.includes("meeting") || funcName.includes("schedule")) {
        category = "Meeting Management";
      } else if (funcName.includes("dashboard") || funcName.includes("get") || funcName.includes("user") || funcName.includes("auction")) {
        category = "Dashboard & Queries";
      } else if (funcName.includes("pause") || funcName.includes("unpause") || funcName.includes("emergency") || funcName.includes("update")) {
        category = "Admin Functions";
      }
      
      categories[category].push({
        name: funcName,
        stateMutability,
        inputs: inputs.map(input => `${input.type} ${input.name}`).join(", "),
        outputs: outputs.map(output => `${output.type} ${output.name}`).join(", "),
        payable: func.payable || false
      });
    } else if (funcType === "event") {
      categories["Events"].push({
        name: funcName,
        inputs: func.inputs.map(input => `${input.type} ${input.name}`).join(", ")
      });
    }
  });
  
  // Display categorized functions
  Object.keys(categories).forEach(category => {
    if (categories[category].length > 0) {
      console.log(`\n📂 ${category.toUpperCase()}:`);
      console.log("-" * 40);
      
      categories[category].forEach(func => {
        if (func.inputs) {
          // Function
          const mutability = func.stateMutability !== "nonpayable" ? ` (${func.stateMutability})` : "";
          const payable = func.payable ? " [payable]" : "";
          console.log(`  🔧 ${func.name}(${func.inputs})${mutability}${payable}`);
          if (func.outputs) {
            console.log(`      → Returns: ${func.outputs}`);
          }
        } else {
          // Event
          console.log(`  📢 ${func.name}(${func.inputs})`);
        }
      });
    }
  });
  
  console.log("\n" + "=" * 60);
  console.log("📊 SUMMARY:");
  console.log(`  Total Functions: ${Object.keys(functions).filter(name => functions[name].type === "function").length}`);
  console.log(`  Total Events: ${Object.keys(functions).filter(name => functions[name].type === "event").length}`);
  console.log("=" * 60);
  
  // Test specific functions that might be missing
  console.log("\n🧪 TESTING SPECIFIC FUNCTIONS:");
  console.log("-" * 40);
  
  const testFunctions = [
    "canCreateAuction",
    "getTwitterIdAuctionCount", 
    "getAllPendingReturns",
    "withdrawAllPendingReturns",
    "checkAndEndExpiredAuctions"
  ];
  
  for (const funcName of testFunctions) {
    try {
      if (functions[funcName]) {
        console.log(`  ✅ ${funcName} - Available`);
      } else {
        console.log(`  ❌ ${funcName} - NOT FOUND`);
      }
    } catch (error) {
      console.log(`  ❌ ${funcName} - ERROR: ${error.message}`);
    }
  }
  
  console.log("\n🎯 RECOMMENDATIONS:");
  console.log("-" * 40);
  console.log("1. Update frontend to use correct contract address");
  console.log("2. Check which functions are actually available");
  console.log("3. Implement fallback logic for missing functions");
  console.log("4. Test all functions before production deployment");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

