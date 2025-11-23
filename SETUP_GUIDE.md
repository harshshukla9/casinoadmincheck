# Setup Guide - Step by Step

This guide will walk you through setting up the Dragon Tower Admin Withdrawal Processor from scratch.

## ⏱️ Estimated Time: 15 minutes

---

## Step 1: Prerequisites Check

Before starting, ensure you have:

- [ ] Node.js 18+ installed (`node --version`)
- [ ] npm installed (`npm --version`)
- [ ] Git installed (optional, for version control)
- [ ] A code editor (VS Code recommended)

```bash
# Check Node.js version
node --version
# Should output v18.0.0 or higher

# Check npm version
npm --version
# Should output 8.0.0 or higher
```

---

## Step 2: Project Setup

### 2.1 Navigate to Project Directory

You're already in the project directory: `/Users/harshshukla/adminwithdrawl/`

### 2.2 Install Dependencies

```bash
npm install
```

This will install:
- `ethers` - Blockchain interaction library
- `dotenv` - Environment variable management
- `winston` - Advanced logging
- `typescript` - TypeScript compiler
- `ts-node` - TypeScript execution
- `@types/node` - Node.js type definitions

**Expected output:**
```
added 150+ packages in 30s
```

---

## Step 3: Configuration

### 3.1 Create Environment File

```bash
cp env.example .env
```

### 3.2 Edit `.env` File

Open `.env` in your editor and fill in these values:

#### A. Game Backend Configuration

```env
GAME_API_URL=https://your-actual-game-domain.com
ADMIN_API_KEY=your-actual-admin-api-key
```

**Where to get these:**
- `GAME_API_URL`: Your Dragon Tower backend URL
- `ADMIN_API_KEY`: Generate from your game backend admin panel

#### B. Blockchain Configuration

```env
RPC_URL=https://your-rpc-provider.com
PRIVATE_KEY=0xyour-64-character-private-key
CHAIN_ID=41454
```

**Where to get these:**

**RPC_URL:**
- Monad: `https://monad-rpc-url.com` (official Monad RPC)
- Ethereum: Use Alchemy, Infura, or QuickNode
- Example: `https://eth-mainnet.g.alchemy.com/v2/YOUR-API-KEY`

**PRIVATE_KEY:**
- Export from MetaMask: Settings → Security & Privacy → Show Private Key
- **⚠️ CRITICAL**: Use a DEDICATED wallet, not your main wallet!
- Must start with `0x`
- Should be 66 characters total

**CHAIN_ID:**
- Monad: `41454`
- Ethereum Mainnet: `1`
- Ethereum Sepolia: `11155111`
- Polygon: `137`
- BSC: `56`

#### C. Processing Settings (Optional)

```env
BATCH_SIZE=10
GAS_LIMIT=21000
MAX_RETRIES=3
```

**Recommended values:**
- `BATCH_SIZE`: Start with `5` for testing, increase to `20` for production
- `GAS_LIMIT`: `21000` for simple transfers, `50000` for contracts
- `MAX_RETRIES`: `3` is good default

#### D. Safety Limits (IMPORTANT!)

```env
MAX_DAILY_WITHDRAWALS=1000
MAX_SINGLE_WITHDRAWAL=100
```

**Start conservatively:**
```env
MAX_DAILY_WITHDRAWALS=10
MAX_SINGLE_WITHDRAWAL=1
```

**Gradually increase after testing:**
```env
MAX_DAILY_WITHDRAWALS=100
MAX_SINGLE_WITHDRAWAL=10
```

#### E. Logging

```env
LOG_LEVEL=info
```

**Available levels:**
- `debug` - Very verbose (use for troubleshooting)
- `info` - Standard (recommended)
- `warn` - Warnings only
- `error` - Errors only

---

## Step 4: Wallet Setup

### 4.1 Create Dedicated Wallet

**NEVER use your personal wallet!**

1. Create new wallet in MetaMask
2. Name it "Dragon Tower Admin Hot Wallet"
3. Export private key
4. Add to `.env` as `PRIVATE_KEY`

### 4.2 Fund the Wallet

Send enough native tokens for:
- Gas fees (estimate 0.001-0.01 ETH per transaction)
- Withdrawal amounts

**Example for 100 withdrawals:**
```
Gas budget: 0.01 ETH × 100 = 1 ETH
Withdrawals: 0.1 ETH × 100 = 10 ETH
Total needed: ~11 ETH
```

**Start with a test amount like 0.5 ETH**

---

## Step 5: Testing

### 5.1 Test Configuration

```bash
npm run typecheck
```

**Expected output:**
```
No errors found.
```

### 5.2 Test on Testnet FIRST

Edit `.env`:
```env
RPC_URL=https://sepolia.infura.io/v3/YOUR-KEY
CHAIN_ID=11155111
MAX_SINGLE_WITHDRAWAL=0.01
```

Get testnet ETH:
- Sepolia: https://sepoliafaucet.com
- Other testnets: https://faucet.quicknode.com

### 5.3 Run First Test

```bash
npm start
```

**What to expect:**

✅ **Success output:**
```
🚀 Starting withdrawal processor...
✓ Configuration validated
✓ Blockchain connection established
  { "balance": "0.5 ETH", "chainId": "11155111" }
✓ API connection verified
📋 Found 2 pending withdrawal(s)
[1/2] Processing withdrawal abc123...
[1/2] ✅ Withdrawal abc123 COMPLETED
  { "txHash": "0x..." }
✨ Processing complete!
```

❌ **Error scenarios:**

```
Error: ADMIN_API_KEY is required
→ Fix: Add ADMIN_API_KEY to .env
```

```
Error: Insufficient balance
→ Fix: Add more tokens to wallet
```

```
API error: 401 Unauthorized
→ Fix: Check ADMIN_API_KEY is correct
```

---

## Step 6: Verify Results

### 6.1 Check Block Explorer

Copy the transaction hash from logs and check:
- Sepolia: https://sepolia.etherscan.io/tx/YOUR-TX-HASH
- Mainnet: https://etherscan.io/tx/YOUR-TX-HASH

Verify:
- ✅ Transaction confirmed
- ✅ Correct recipient address
- ✅ Correct amount
- ✅ Status: Success

### 6.2 Check Game Backend

Log into your game backend and verify:
- Withdrawal status changed to "completed"
- Transaction hash recorded
- User balance updated

### 6.3 Check Logs

```bash
# View recent logs
tail -f logs/combined.log

# View errors only
tail -f logs/error.log

# View transaction history
cat logs/transactions.log | grep "completed"
```

---

## Step 7: Production Deployment

### 7.1 Switch to Mainnet

Edit `.env`:
```env
RPC_URL=https://mainnet-rpc-url.com
CHAIN_ID=1
MAX_SINGLE_WITHDRAWAL=1
MAX_DAILY_WITHDRAWALS=100
```

### 7.2 Test with Small Amounts

**Week 1:**
```env
MAX_SINGLE_WITHDRAWAL=0.1
MAX_DAILY_WITHDRAWALS=10
```

**Week 2:**
```env
MAX_SINGLE_WITHDRAWAL=1
MAX_DAILY_WITHDRAWALS=50
```

**Week 3+:**
```env
MAX_SINGLE_WITHDRAWAL=10
MAX_DAILY_WITHDRAWALS=500
```

### 7.3 Set Up Automation

See **Step 8** below.

---

## Step 8: Automation (Choose One)

### Option A: Cron (Simple)

```bash
# Edit crontab
crontab -e

# Add this line (every 5 minutes)
*/5 * * * * cd /Users/harshshukla/adminwithdrawl && npm start >> logs/cron.log 2>&1
```

**Pros:** Simple, built-in to Unix systems
**Cons:** Less monitoring features

### Option B: PM2 (Recommended)

```bash
# Install PM2
npm install -g pm2

# Start processor
pm2 start src/index.ts \
  --name withdrawal-processor \
  --interpreter ts-node \
  --cron "*/5 * * * *" \
  --no-autorestart

# Setup auto-start on reboot
pm2 startup
pm2 save

# Monitor
pm2 logs withdrawal-processor
pm2 monit
```

**Pros:** Better monitoring, auto-restart, log management
**Cons:** Requires PM2 installation

### Option C: Systemd (Linux Servers)

See README.md for full systemd setup.

**Pros:** Production-grade, OS-level integration
**Cons:** Linux only, more complex setup

---

## Step 9: Monitoring Setup

### 9.1 Set Up Log Rotation

Create `/etc/logrotate.d/dragon-tower-admin`:

```
/Users/harshshukla/adminwithdrawl/logs/*.log {
    daily
    rotate 30
    compress
    delaycompress
    notifempty
    create 0640 youruser yourgroup
    sharedscripts
    postrotate
        # Optional: reload service
    endscript
}
```

### 9.2 Set Up Alerts (Optional)

**Email on errors:**

Create `scripts/alert.sh`:
```bash
#!/bin/bash
ERROR_COUNT=$(grep -c "error" logs/error.log)
if [ $ERROR_COUNT -gt 0 ]; then
    echo "Withdrawal processor has $ERROR_COUNT errors" | mail -s "Alert" you@example.com
fi
```

Add to cron:
```bash
0 * * * * /Users/harshshukla/adminwithdrawl/scripts/alert.sh
```

### 9.3 Monitor Wallet Balance

```bash
# Create balance check script
echo '#!/bin/bash
npm start | grep "balance" | tail -1
' > scripts/check-balance.sh

chmod +x scripts/check-balance.sh
./scripts/check-balance.sh
```

Set alert when balance < 0.5 ETH

---

## Step 10: Security Hardening

### 10.1 File Permissions

```bash
chmod 600 .env
chmod 700 src/
chmod 755 logs/
```

### 10.2 Backup Securely

```bash
# Backup .env securely (encrypted)
gpg -c .env
mv .env.gpg ~/backups/

# Never backup .env unencrypted!
```

### 10.3 Enable Firewall

```bash
# Ubuntu/Debian
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 443/tcp  # If running on server
```

### 10.4 Regular Updates

```bash
# Check for updates weekly
npm outdated

# Update dependencies
npm update

# Audit for vulnerabilities
npm audit
npm audit fix
```

---

## ✅ Checklist

Use this checklist to ensure everything is set up correctly:

**Initial Setup:**
- [ ] Node.js 18+ installed
- [ ] Dependencies installed (`npm install`)
- [ ] `.env` file created and configured
- [ ] All required environment variables set
- [ ] Dedicated wallet created and funded

**Testing:**
- [ ] Tested on testnet successfully
- [ ] Verified transaction on block explorer
- [ ] Checked game backend updates correctly
- [ ] Reviewed logs for errors
- [ ] Tested error scenarios (low balance, etc.)

**Production:**
- [ ] Switched to mainnet configuration
- [ ] Started with conservative limits
- [ ] Automated with cron/PM2/systemd
- [ ] Log rotation configured
- [ ] Monitoring/alerts set up
- [ ] Wallet balance monitoring enabled

**Security:**
- [ ] Using dedicated hot wallet (not personal)
- [ ] Private key stored only in `.env`
- [ ] `.env` added to `.gitignore`
- [ ] File permissions secured
- [ ] Firewall configured
- [ ] Regular security updates planned

**Documentation:**
- [ ] Team trained on monitoring
- [ ] Runbook created for incidents
- [ ] Contact information documented
- [ ] Escalation procedures defined

---

## 🆘 Need Help?

**Common Issues:**
- Configuration errors → Review Step 3
- Connection errors → Check RPC_URL and network
- Transaction failures → Check wallet balance and gas
- API errors → Verify ADMIN_API_KEY

**Still stuck?**
1. Check `logs/error.log`
2. Enable debug logging: `LOG_LEVEL=debug`
3. Review README.md troubleshooting section
4. Contact your system administrator

---

## 🎉 Next Steps

Once everything is working:

1. **Monitor daily** for first week
2. **Gradually increase limits** over time
3. **Set up backups** of configuration
4. **Document your setup** for team
5. **Plan for scaling** if needed

**Congratulations! Your withdrawal processor is live! 🚀**

