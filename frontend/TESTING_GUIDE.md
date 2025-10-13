# Creator Token Integration - Testing Guide

## 🎯 Overview
This guide provides step-by-step instructions for testing the Creator Token integration, including pool creation and swap functionality.

## 🚀 Quick Start Testing

### **Step 1: Access the Marketplace**
1. Navigate to `/market-place` page
2. You should see the "Trending Creator Coins" section at the top
3. Look for the "Create Demo Pool" button

### **Step 2: Create a Demo Pool**
1. Click the "Create Demo Pool" button
2. A modal will open with pre-filled values:
   - **Token Address**: `0x84c30c7b7CB3ce9f075550A26E6485958FbD2Ee7` (your address)
   - **Initial Token Amount**: `1000`
   - **Initial AVAX Amount**: `0.1`
3. Click "Create Pool"
4. Wait for transaction confirmation
5. You should see a success message

### **Step 3: Test the Swap**
1. After pool creation, you should see creators in the "Trending Creator Coins" section
2. Click on any creator card to open the swap modal
3. The swap modal should show:
   - Real-time price chart
   - Buy/Sell toggle
   - Amount input fields
   - Action button (should be enabled if pool exists)

## 🔍 Detailed Testing Scenarios

### **Scenario 1: Pool Creation Testing**

#### **Test Case 1.1: Successful Pool Creation**
- **Input**: Default values (your address, 1000 tokens, 0.1 AVAX)
- **Expected**: Transaction succeeds, success toast appears
- **Verify**: Check console for "✅ Demo pool created successfully" message

#### **Test Case 1.2: Invalid Token Address**
- **Input**: Invalid address like `0x0000000000000000000000000000000000000000`
- **Expected**: Transaction fails with appropriate error
- **Verify**: Error toast appears with clear message

#### **Test Case 1.3: Insufficient Funds**
- **Input**: Very high AVAX amount (e.g., 100 AVAX)
- **Expected**: Transaction fails due to insufficient balance
- **Verify**: Error message about insufficient funds

### **Scenario 2: Swap Functionality Testing**

#### **Test Case 2.1: Buy Tokens**
- **Steps**:
  1. Open swap modal for a creator with pool
  2. Ensure "Buy" tab is selected
  3. Enter amount (e.g., 0.01 AVAX)
  4. Click "Buy [Token]" button
- **Expected**: Transaction succeeds, tokens received
- **Verify**: Success toast with token amount received

#### **Test Case 2.2: Sell Tokens**
- **Steps**:
  1. Open swap modal for a creator with pool
  2. Switch to "Sell" tab
  3. Enter token amount (e.g., 10 tokens)
  4. Click "Sell [Token]" button
- **Expected**: Transaction succeeds, AVAX received
- **Verify**: Success toast with AVAX amount received

#### **Test Case 2.3: No Pool Available**
- **Steps**:
  1. Open swap modal for a creator without pool
  2. Try to enter amounts
- **Expected**: Button shows "No Pool Available", swap is disabled
- **Verify**: Clear error message about missing pool

### **Scenario 3: UI/UX Testing**

#### **Test Case 3.1: Loading States**
- **Steps**:
  1. Open swap modal
  2. Observe button states during initialization
- **Expected**: 
  - "Service Loading..." → "Wallet Not Ready" → "No Pool Available" → "Buy/Sell [Token]"
- **Verify**: Smooth transitions between states

#### **Test Case 3.2: Error Handling**
- **Steps**:
  1. Try to swap without wallet connection
  2. Try to swap with invalid amounts
  3. Try to swap with insufficient funds
- **Expected**: Clear, user-friendly error messages
- **Verify**: No technical jargon in error messages

## 🐛 Common Issues and Solutions

### **Issue 1: "No pool" Error**
- **Cause**: Trying to swap with a token that doesn't have a pool
- **Solution**: Create a demo pool first using the "Create Demo Pool" button
- **Prevention**: UI shows "No Pool Available" for creators without pools

### **Issue 2: "Wallet client not available" Error**
- **Cause**: Para wallet not properly connected
- **Solution**: 
  1. Ensure Para wallet is connected
  2. Check browser console for connection status
  3. Try reconnecting the wallet

### **Issue 3: BigNumberish Error**
- **Cause**: Invalid amount format in pool creation
- **Solution**: Use the default values in the demo pool creator
- **Prevention**: Input validation in the UI

### **Issue 4: Transaction Reverted**
- **Cause**: Insufficient funds or invalid parameters
- **Solution**: 
  1. Check AVAX balance
  2. Use smaller amounts for testing
  3. Verify token address is correct

## 📊 Expected Console Output

### **Successful Pool Creation:**
```
🏗️ Creating demo pool for token 0x84c30c7b7CB3ce9f075550A26E6485958FbD2Ee7...
📊 Pool parameters: { tokenAddress: "0x84c30c7b7CB3ce9f075550A26E6485958FbD2Ee7", tokenAmount: "1000", nativeAmount: "0.1" }
📊 Parsed amounts: { tokenAmount: "1000000000000000000000", nativeAmount: "100000000000000000" }
✅ Demo pool created successfully: 0x[transaction_hash]
```

### **Successful Swap:**
```
🔄 Buying tokens...
💰 Buying tokens with 0.01 AVAX...
✅ Buy transaction successful: 0x[transaction_hash]
✅ Buy successful: { receipt: {...}, tokensReceived: "123.456789" }
```

### **Service Initialization:**
```
🔧 Initializing CreatorTokenService in read-only mode...
✅ CreatorTokenService initialized in read-only mode
🔧 Reinitializing CreatorTokenService with wallet for write operations...
✅ ParaEthersSigner recreated for write operations
✅ Signer address: 0x84c30c7b7CB3ce9f075550A26E6485958FbD2Ee7
```

## 🎯 Success Criteria

### **✅ Pool Creation Success:**
- [ ] Demo pool creator modal opens
- [ ] Default values are pre-filled correctly
- [ ] Transaction executes without BigNumberish error
- [ ] Success toast appears
- [ ] Console shows successful creation message

### **✅ Swap Functionality Success:**
- [ ] Creators with pools show in trending section
- [ ] Swap modal opens when clicking creator cards
- [ ] Real-time quotes are calculated
- [ ] Buy transactions execute successfully
- [ ] Sell transactions execute successfully
- [ ] Success toasts show correct amounts

### **✅ Error Handling Success:**
- [ ] Creators without pools show "No Pool Available"
- [ ] Wallet connection errors are handled gracefully
- [ ] Invalid amounts show appropriate error messages
- [ ] Transaction failures show user-friendly messages

## 🔧 Troubleshooting

### **If Pool Creation Fails:**
1. Check wallet connection
2. Verify AVAX balance (need at least 0.1 AVAX)
3. Check console for specific error messages
4. Try with smaller amounts

### **If Swap Fails:**
1. Ensure pool was created successfully
2. Check if creator has `hasPool: true`
3. Verify wallet connection
4. Check console for transaction errors

### **If UI Doesn't Update:**
1. Refresh the page
2. Check browser console for errors
3. Verify service initialization
4. Check network connection

## 📝 Test Results Template

### **Test Date**: [Date]
### **Tester**: [Name]
### **Environment**: [Browser/Device]

#### **Pool Creation Tests:**
- [ ] Default values work
- [ ] Custom values work
- [ ] Error handling works
- [ ] Success feedback works

#### **Swap Tests:**
- [ ] Buy functionality works
- [ ] Sell functionality works
- [ ] Quote calculations work
- [ ] Error handling works

#### **UI/UX Tests:**
- [ ] Loading states work
- [ ] Button states work
- [ ] Error messages are clear
- [ ] Success feedback is clear

#### **Overall Result**: [Pass/Fail]
#### **Notes**: [Any issues or observations]

---

## 🎉 Conclusion

This testing guide ensures that the Creator Token integration is working correctly. Follow the steps above to verify all functionality and report any issues found during testing.

The integration should now provide a smooth, error-free experience for creating pools and executing swaps with proper validation and user feedback.
