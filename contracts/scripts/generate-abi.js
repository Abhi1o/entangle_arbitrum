const fs = require('fs');
const path = require('path');

async function main() {
  // Read the compiled contract artifact
  const artifactPath = path.join(__dirname, '../artifacts/contracts/MeetingAuction.sol/MeetingAuction.json');
  const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
  
  // Extract ABI
  const abi = artifact.abi;
  
  // Write ABI to file
  const abiPath = path.join(__dirname, '../MeetingAuction.abi.json');
  fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));
  
  console.log('✅ ABI generated successfully!');
  console.log(`📄 ABI saved to: ${abiPath}`);
  console.log(`📊 ABI contains ${abi.length} functions and events`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('❌ Error generating ABI:', error);
    process.exit(1);
  });
