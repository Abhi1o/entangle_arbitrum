# Para Wallet Transaction Setup Guide

## 🎯 Current Implementation Status

The Meeting Auction platform now uses **Para wallet for authentication** and **MetaMask for transaction signing** until Para SDK exposes their transaction signing API.

## 🔧 How It Works

### **Authentication Flow:**
1. **Para Wallet Login** - Users login with Twitter via Para wallet
2. **Account Verification** - System validates Para wallet connection
3. **Transaction Preparation** - Smart contract calls are prepared
4. **MetaMask Signing** - MetaMask signs transactions for the Para wallet address

### **Transaction Flow:**
```
Para Login → Contract Call → MetaMask Signs → Blockchain → Confirmation
```

## 🛠 Setup Requirements

### **For Users:**
1. **Para Wallet Account** - Login with Twitter via Para wallet
2. **MetaMask Extension** - Install MetaMask browser extension
3. **Account Matching** - Use the same Ethereum address in both Para and MetaMask
4. **AVAX Testnet** - Switch MetaMask to Avalanche Fuji testnet
5. **Test AVAX** - Get testnet AVAX for transaction fees

### **Network Configuration:**
- **Network Name:** Avalanche Fuji Testnet
- **RPC URL:** https://api.avax-test.network/ext/bc/C/rpc
- **Chain ID:** 43113
- **Currency Symbol:** AVAX
- **Explorer:** https://testnet.snowtrace.io

## 🚀 Available Write Operations

All write operations are now implemented with Para wallet authentication + MetaMask signing:

1. **createAuction** - Create new meeting auctions
2. **placeBid** - Place bids on auctions
3. **endAuction** - End active auctions
4. **withdrawBid** - Withdraw failed bids
5. **burnNFTForMeeting** - Burn NFT to access meetings
6. **scheduleMeeting** - Schedule meeting after auction ends

## 📱 User Experience

### **Creating an Auction:**
1. Login with Para wallet (Twitter)
2. Fill out auction form
3. Click "Yes, make it live!"
4. Confirm transaction details
5. MetaMask opens for signing
6. Transaction broadcasts to blockchain
7. Auction goes live

### **Error Handling:**
- **MetaMask Not Installed:** Clear message to install MetaMask
- **Account Mismatch:** Instructions to switch to correct account
- **Insufficient Funds:** Balance check with helpful guidance
- **Transaction Rejection:** User-friendly cancellation message
- **Network Issues:** Retry suggestions

## 🔮 Future Updates

When Para SDK releases their transaction signing API:
- Remove MetaMask dependency
- Direct Para wallet transaction signing
- Seamless single-wallet experience

## 🛡 Security Notes

- Para wallet handles authentication securely
- MetaMask ensures transaction signing security
- Account matching prevents unauthorized transactions
- All transactions are verified on-chain

## 🆘 Troubleshooting

### **Common Issues:**

**"MetaMask is required"**
- Install MetaMask browser extension
- Create/import account with same address as Para wallet

**"Account mismatch"**
- Check Para wallet address in profile
- Switch MetaMask to matching account
- Refresh page and try again

**"Insufficient funds"**
- Get testnet AVAX from faucet
- Check network is Avalanche Fuji
- Wait for balance to update

**"Transaction failed"**
- Check internet connection
- Retry transaction
- Contact support if issue persists

## 📞 Support

For transaction issues:
1. Check console for detailed error messages
2. Verify MetaMask network and account
3. Ensure sufficient AVAX balance
4. Try transaction again

The platform is now fully functional with Para wallet authentication and MetaMask transaction signing! 🎉
