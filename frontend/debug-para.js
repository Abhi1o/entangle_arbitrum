// Debug script to check Para wallet availability
console.log('=== Para Wallet Debug ===');
console.log('window.para:', typeof window.para);
console.log('window.paraClient:', typeof window.paraClient);
console.log('window.getpara:', typeof window.getpara);
console.log('window.ethereum:', typeof window.ethereum);

// Check if Para objects have transaction methods
if (typeof window.para === 'object' && window.para) {
  console.log('Para methods:', Object.keys(window.para));
  console.log('Para.transfer:', typeof window.para.transfer);
  console.log('Para.request:', typeof window.para.request);
}

if (typeof window.ethereum === 'object' && window.ethereum) {
  console.log('Ethereum provider available');
  console.log('Ethereum methods:', Object.keys(window.ethereum));
}
