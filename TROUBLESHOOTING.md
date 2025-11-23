# Troubleshooting Guide

Common issues and solutions for the Dragon Tower Admin Withdrawal Processor.

---

## 🔧 Configuration Errors

### Error: "PRIVATE_KEY is required"

**Problem:** Environment variable not set or .env file not loaded.

**Solutions:**
1. Ensure `.env` file exists:
   ```bash
   ls -la .env
   ```

2. Check PRIVATE_KEY is set:
   ```bash
   grep PRIVATE_KEY .env
   ```

3. Verify format (should be 66 characters with 0x prefix):
   ```env
   PRIVATE_KEY=0x1234567890abcdef...  # 66 chars total
   ```

---

### Error: "PRIVATE_KEY must start with 0x"

**Problem:** Private key format is incorrect.

**Solution:**
Add `0x` prefix to your private key:
```env
# ❌ Wrong
PRIVATE_KEY=1234567890abcdef...

# ✅ Correct
PRIVATE_KEY=0x1234567890abcdef...
```

---

### Error: "Configuration validation failed"

**Problem:** One or more required environment variables missing or invalid.

**Solution:**
1. Run configuration verification:
   ```bash
   ./scripts/verify-config.sh
   ```

2. Compare your `.env` with `env.example`
3. Ensure all required variables are set and not using placeholder values

---

## 🌐 Connection Errors

### Error: "Failed to fetch withdrawals: API error: 401 Unauthorized"

**Problem:** Invalid or missing API key.

**Solutions:**
1. Verify API key in `.env`:
   ```bash
   grep ADMIN_API_KEY .env
   ```

2. Generate new API key from game backend admin panel

3. Test API connection:
   ```bash
   ./scripts/test-connection.sh
   ```

4. Check if API key has expired

---

### Error: "Request timeout after 30000ms"

**Problem:** Cannot reach game backend API.

**Solutions:**
1. Check API URL is correct:
   ```env
   GAME_API_URL=https://your-actual-domain.com
   ```

2. Verify API is running:
   ```bash
   curl https://your-domain.com/api/health
   ```

3. Check firewall/network settings

4. Try increasing timeout in `src/api-client.ts`

---

### Error: "could not detect network"

**Problem:** Cannot connect to blockchain RPC.

**Solutions:**
1. Verify RPC URL:
   ```bash
   grep RPC_URL .env
   ```

2. Test RPC connection:
   ```bash
   curl -X POST $RPC_URL \
     -H "Content-Type: application/json" \
     -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'
   ```

3. Try alternative RPC provider:
   - Alchemy: https://alchemy.com
   - Infura: https://infura.io
   - QuickNode: https://quicknode.com

4. Check if RPC requires API key in URL

---

## 💰 Transaction Errors

### Error: "Insufficient balance"

**Problem:** Wallet doesn't have enough funds.

**Solutions:**
1. Check current balance:
   ```bash
   ./scripts/check-balance.sh
   ```

2. Send more funds to wallet address

3. Verify you're on correct network (testnet vs mainnet)

---

### Error: "Transaction reverted"

**Problem:** Transaction failed on-chain.

**Solutions:**
1. Check recipient address is valid:
   ```bash
   # Should return true
   node -e "console.log(require('ethers').isAddress('0x...'))"
   ```

2. Increase gas limit:
   ```env
   GAS_LIMIT=50000  # Instead of 21000
   ```

3. Check blockchain network status (check if network is congested)

4. Verify wallet has enough for gas + amount

---

### Error: "Nonce too low"

**Problem:** Nonce synchronization issue.

**Solutions:**
1. Wait 30 seconds and retry (nonce cache auto-resets on error)

2. Check for pending transactions:
   ```bash
   # View on block explorer
   https://etherscan.io/address/YOUR_WALLET_ADDRESS
   ```

3. If persistent, manually reset nonce in `src/blockchain.ts`

---

### Error: "Replacement fee too low"

**Problem:** Trying to replace a pending transaction without enough gas.

**Solutions:**
1. Wait for pending transaction to confirm

2. Increase gas price in code:
   ```typescript
   // In src/blockchain.ts
   const bufferedPrice = (feeData.gasPrice * BigInt(150)) / BigInt(100); // 50% buffer
   ```

3. Clear pending transactions if possible

---

## 🔒 Security Errors

### Error: "Daily withdrawal limit exceeded"

**Problem:** Safety limit reached.

**This is intentional!** Review recent withdrawals before increasing.

**Solutions:**
1. Review transaction logs:
   ```bash
   cat logs/transactions.log | grep "completed" | tail -20
   ```

2. If legitimate, increase limit:
   ```env
   MAX_DAILY_WITHDRAWALS=2000  # Increase carefully
   ```

3. Wait until next day (limits reset at midnight UTC)

---

### Error: "Amount exceeds maximum single withdrawal"

**Problem:** Individual withdrawal too large.

**Solutions:**
1. For legitimate large withdrawal, temporarily increase:
   ```env
   MAX_SINGLE_WITHDRAWAL=500
   ```

2. Consider splitting into multiple smaller withdrawals

3. Use multi-sig for very large amounts

---

## 📊 Runtime Errors

### Error: "Cannot find module 'ethers'"

**Problem:** Dependencies not installed.

**Solution:**
```bash
npm install
```

---

### Error: "Cannot read properties of null"

**Problem:** Blockchain provider returned null.

**Solutions:**
1. Check RPC connection:
   ```bash
   ./scripts/test-connection.sh
   ```

2. Verify transaction hash exists on blockchain

3. Wait and retry (transaction might not be confirmed yet)

---

### Process stops unexpectedly

**Problem:** Unhandled error or crash.

**Solutions:**
1. Check error logs:
   ```bash
   tail -50 logs/error.log
   ```

2. Use PM2 for auto-restart:
   ```bash
   ./scripts/setup-pm2.sh
   ```

3. Enable debug logging:
   ```env
   LOG_LEVEL=debug
   ```

4. Check system resources:
   ```bash
   free -h  # Memory
   df -h    # Disk
   ```

---

## 🐛 Common Issues

### No withdrawals processing

**Possible causes:**
1. No pending withdrawals in database
2. API connection failed
3. Processor not running
4. Configuration error

**Debug steps:**
```bash
# 1. Check if processor is running
ps aux | grep withdrawal

# 2. Check API for pending withdrawals
curl -H "Authorization: Bearer $ADMIN_API_KEY" \
  "$GAME_API_URL/api/admin/withdrawals?status=pending"

# 3. Run processor manually with verbose logs
LOG_LEVEL=debug npm start
```

---

### Gas price too high

**Problem:** Network gas prices are expensive.

**Solutions:**
1. Wait for lower gas prices (check: https://etherscan.io/gastracker)

2. Adjust gas price strategy in `src/blockchain.ts`:
   ```typescript
   // Use lower buffer
   const bufferedPrice = (feeData.gasPrice * BigInt(105)) / BigInt(100); // 5% instead of 10%
   ```

3. Consider layer 2 solutions

---

### Logs filling up disk

**Problem:** Log files growing too large.

**Solutions:**
1. Set up log rotation:
   ```bash
   ./scripts/rotate-logs.sh
   ```

2. Add to cron for automatic rotation:
   ```bash
   0 0 * * * /path/to/scripts/rotate-logs.sh
   ```

3. Adjust log retention in script

---

## 🔍 Debugging Tips

### Enable Debug Mode

```env
LOG_LEVEL=debug
```

Then run:
```bash
npm start 2>&1 | tee debug.log
```

---

### Test Individual Components

**Test API only:**
```bash
node -e "
require('dotenv').config();
const { apiClient } = require('./dist/api-client');
apiClient.fetchPendingWithdrawals().then(console.log).catch(console.error);
"
```

**Test blockchain only:**
```bash
node -e "
require('dotenv').config();
const { blockchain } = require('./dist/blockchain');
blockchain.getBalance().then(b => console.log('Balance:', b)).catch(console.error);
"
```

---

### Check Transaction Status

On Etherscan:
```
https://etherscan.io/tx/YOUR_TX_HASH
```

Using code:
```bash
node -e "
const { ethers } = require('ethers');
const provider = new ethers.JsonRpcProvider('$RPC_URL');
provider.getTransactionReceipt('YOUR_TX_HASH').then(console.log);
"
```

---

## 📞 Getting Help

### Before Asking for Help

1. ✅ Check this troubleshooting guide
2. ✅ Review error logs (`logs/error.log`)
3. ✅ Try debug mode (`LOG_LEVEL=debug`)
4. ✅ Test individual components
5. ✅ Verify configuration (`./scripts/verify-config.sh`)

### Include in Support Request

When asking for help, include:

1. **Error message** (full text)
2. **Log excerpt** (relevant portions)
3. **Configuration** (without secrets!):
   ```bash
   cat .env | sed 's/=.*/=***REDACTED***/'
   ```
4. **Environment info**:
   ```bash
   node --version
   npm --version
   cat /etc/os-release
   ```
5. **Steps to reproduce**

---

## 🔄 Recovery Procedures

### Reset Everything

```bash
# Stop processor
pm2 stop withdrawal-processor

# Clear logs
rm logs/*.log

# Reset nonce cache (automatic on restart)

# Restart
pm2 start withdrawal-processor
```

---

### Restore from Backup

```bash
# Decrypt backup
gpg -d .env.gpg > .env

# Verify configuration
./scripts/verify-config.sh

# Test connections
./scripts/test-connection.sh

# Start processor
npm start
```

---

### Emergency Stop

```bash
# Stop processor
pm2 stop withdrawal-processor

# Or kill process
pkill -f withdrawal-processor

# Disable cron
crontab -e  # Comment out the line
```

---

## 📚 Additional Resources

- [Ethers.js Documentation](https://docs.ethers.org/)
- [Node.js Error Reference](https://nodejs.org/api/errors.html)
- [Winston Logging](https://github.com/winstonjs/winston)
- [PM2 Documentation](https://pm2.keymetrics.io/)

---

**Still having issues? Check the main README.md or contact support.**

