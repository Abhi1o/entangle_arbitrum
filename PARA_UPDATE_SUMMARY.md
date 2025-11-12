# Para SDK Update Summary

## Update Completed: November 10, 2025

### Packages Updated

All Para packages have been updated to their latest alpha versions:

| Package | Old Version | New Version |
|---------|-------------|-------------|
| `@getpara/react-sdk` | 2.0.0-alpha.53 | **2.0.0-alpha.70** |
| `@getpara/core-sdk` | 2.0.0-alpha.53 | **2.0.0-alpha.70** |
| `@getpara/ethers-v6-integration` | 2.0.0-alpha.53 | **2.0.0-alpha.70** |
| `@getpara/user-management-client` | 2.0.0-alpha.53 | **2.0.0-alpha.70** |
| `@getpara/graz` | 2.0.0-alpha.15 | **2.0.0-alpha.21** |
| `graz` | ❌ Not installed | **0.4.2** (peer dependency) |

### Version Jump
- **17 versions** ahead (from alpha.53 to alpha.70)
- This includes potential bug fixes and improvements

### Known Issue Status

**AddFunds Component Bug (Line 62):**
- ❌ **Still present in alpha.70**
- The unsafe property access `embedded.wallets.length` without null check remains
- Workaround in place: `isWalletReady()` check before opening modal

### Next Steps

1. **Test the application** to ensure the update didn't introduce breaking changes
2. **Monitor for the bug** - it may still occur despite the wallet readiness check
3. **Consider using ACCOUNT_MAIN step** as a more stable alternative if issues persist
4. **Report to Para support** if the bug continues to cause problems

### Commands Used
```bash
# Main Para packages
npm install @getpara/react-sdk@2.0.0-alpha.70 @getpara/core-sdk@2.0.0-alpha.70 @getpara/ethers-v6-integration@2.0.0-alpha.70 @getpara/user-management-client@2.0.0-alpha.70

# Graz integration
npm install @getpara/graz@2.0.0-alpha.21

# Graz peer dependency (required by cosmos-wallet-connectors)
npm install graz@latest
```

### Verification
Run this command to verify versions:
```bash
npm list @getpara/react-sdk @getpara/core-sdk @getpara/ethers-v6-integration @getpara/user-management-client @getpara/graz
```

---

## 📝 Summary

- **5 Para packages** updated to latest alpha versions
- **1 peer dependency** added (`graz` v0.4.2)
- **Added:** 204 packages total
- **Changed:** 38 packages total
- All updates completed successfully

## ⚠️ Important Note

The `graz` package (standalone) is required as a peer dependency by `@getpara/cosmos-wallet-connectors`. This is separate from `@getpara/graz` and both are needed for Cosmos wallet support.

**Note:** Some peer dependency warnings may appear but are expected with alpha versions.
