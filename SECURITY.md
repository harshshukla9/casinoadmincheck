# Security Guide

This document outlines security best practices and considerations for the Dragon Tower Admin Withdrawal Processor.

## 🔒 Critical Security Principles

### 1. Principle of Least Privilege
- Use dedicated wallets with only necessary funds
- Generate unique API keys per service
- Limit access to production systems

### 2. Defense in Depth
- Multiple layers of security controls
- Don't rely on a single security mechanism
- Monitor and alert at every layer

### 3. Fail Securely
- Reject transactions on errors (don't auto-approve)
- Log all failures for audit
- Alert on suspicious patterns

---

## 🔐 Wallet Security

### Hot Wallet Strategy

**DO:**
- ✅ Create a dedicated wallet ONLY for withdrawals
- ✅ Fund with limited amounts (refill regularly)
- ✅ Use hardware wallet for storing backup keys
- ✅ Rotate wallets periodically (quarterly)
- ✅ Monitor transactions 24/7

**DON'T:**
- ❌ Use your personal wallet
- ❌ Store large amounts in hot wallet
- ❌ Share private keys via email/chat
- ❌ Commit private keys to git
- ❌ Store unencrypted backups

### Private Key Management

**Storage:**
```bash
# ✅ GOOD: Environment variable only
PRIVATE_KEY=0x... in .env file

# ❌ BAD: Hardcoded in code
const privateKey = "0x1234..."; // NEVER DO THIS

# ❌ BAD: In version control
git commit -m "Add private key" # NEVER

# ❌ BAD: In logs
console.log(`Key: ${privateKey}`); // NEVER
```

**Backup Strategy:**
```bash
# Encrypt the .env file
gpg --symmetric --cipher-algo AES256 .env

# Store encrypted backup securely
mv .env.gpg ~/secure-backups/

# Multiple encrypted copies in different locations:
# 1. Encrypted USB drive (stored in safe)
# 2. Encrypted cloud backup (password manager)
# 3. Paper backup (in bank safe deposit box)
```

### Multi-Signature Option

For large amounts, consider multi-sig:

```typescript
// Example: Gnosis Safe integration
// Requires 2 of 3 signatures for withdrawals
const MULTISIG_ADDRESS = "0x...";
const REQUIRED_CONFIRMATIONS = 2;
```

---

## 🔑 API Security

### API Key Generation

Generate strong API keys:

```bash
# Generate secure random key
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Output: 64-character hex string
```

**Best Practices:**
- 32+ bytes (64+ characters hex)
- Truly random (use crypto.randomBytes)
- Unique per service/environment
- Rotated every 90 days

### API Key Storage

**Server Side (Game Backend):**
```typescript
// ✅ GOOD: Hash the API key
import bcrypt from 'bcrypt';
const hashedKey = await bcrypt.hash(apiKey, 10);
// Store hashedKey in database

// Verify on request
const isValid = await bcrypt.compare(providedKey, hashedKey);
```

**Client Side (This Processor):**
```bash
# ✅ GOOD: Environment variable
ADMIN_API_KEY=your-secret-key

# ❌ BAD: Hardcoded
const API_KEY = "secret123"; // NEVER
```

### Rate Limiting

Implement on your game backend:

```typescript
// Example: Express rate limiter
import rateLimit from 'express-rate-limit';

const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each API key to 100 requests per window
  message: 'Too many requests',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/admin', adminLimiter);
```

### IP Whitelisting

**Recommended for production:**

```typescript
// Game backend: IP whitelist middleware
const ALLOWED_IPS = [
  '192.168.1.100',  // Office IP
  '10.0.0.50',      // Server IP
];

function ipWhitelist(req, res, next) {
  const clientIp = req.ip;
  if (!ALLOWED_IPS.includes(clientIp)) {
    return res.status(403).json({ error: 'IP not allowed' });
  }
  next();
}

app.use('/api/admin', ipWhitelist);
```

---

## 🚨 Safety Limits

### Daily Withdrawal Limits

Prevent catastrophic losses:

```env
# Conservative limits
MAX_DAILY_WITHDRAWALS=100     # Max 100 ETH per day
MAX_SINGLE_WITHDRAWAL=10      # Max 10 ETH per transaction

# For high-value operations
MAX_DAILY_WITHDRAWALS=1000
MAX_SINGLE_WITHDRAWAL=100

# Alert thresholds
ALERT_THRESHOLD_DAILY=50      # Alert at 50% of daily limit
ALERT_THRESHOLD_SINGLE=5      # Alert for withdrawals > 5 ETH
```

### Velocity Checks

Monitor for suspicious patterns:

```typescript
// Example: Detect unusual activity
interface VelocityCheck {
  addressWithdrawalCount: Map<string, number>;
  lastHourTotal: number;
  lastDayTotal: number;
}

function checkVelocity(withdrawal: Withdrawal): boolean {
  // Alert if:
  // - Same address withdrawing > 3x per hour
  // - Hourly total > 10 ETH
  // - Daily total approaching limit
  
  const hourlyCount = getHourlyCount(withdrawal.walletAddress);
  if (hourlyCount > 3) {
    logger.warn('Velocity check failed', { 
      address: withdrawal.walletAddress,
      hourlyCount 
    });
    return false;
  }
  
  return true;
}
```

---

## 🛡️ Infrastructure Security

### Server Hardening

**Minimal Surface Area:**
```bash
# Only install what's needed
apt install nodejs npm

# Don't install:
# - Development tools on production
# - Unnecessary services
# - GUI components
```

**Firewall Configuration:**
```bash
# Ubuntu/Debian
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp      # SSH only
sudo ufw enable

# Rate limit SSH
sudo ufw limit 22/tcp
```

**SSH Hardening:**
```bash
# /etc/ssh/sshd_config
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
Port 2222  # Non-standard port
AllowUsers admin  # Specific user only

# Restart SSH
sudo systemctl restart sshd
```

### Process Isolation

Run with dedicated user:

```bash
# Create dedicated user
sudo useradd -r -s /bin/bash -d /opt/dragon-admin withdrawal-processor

# Set ownership
sudo chown -R withdrawal-processor:withdrawal-processor /opt/dragon-admin

# Run as user
sudo -u withdrawal-processor npm start
```

### Environment Isolation

Use separate environments:

```bash
# Development
/home/dev/dragon-admin-dev/
GAME_API_URL=https://dev.yourgame.com
RPC_URL=https://sepolia.infura.io/...

# Staging
/home/staging/dragon-admin-staging/
GAME_API_URL=https://staging.yourgame.com
RPC_URL=https://goerli.infura.io/...

# Production
/opt/dragon-admin/
GAME_API_URL=https://yourgame.com
RPC_URL=https://mainnet.infura.io/...
```

---

## 📊 Monitoring & Alerting

### What to Monitor

**1. Wallet Balance**
```bash
# Alert when balance < 0.5 ETH
if [ $(check_balance) < 0.5 ]; then
  send_alert "Low wallet balance"
fi
```

**2. Failed Transactions**
```bash
# Alert on 3+ failures in 1 hour
FAILURES=$(grep -c "failed" logs/error.log)
if [ $FAILURES -gt 3 ]; then
  send_alert "High failure rate"
fi
```

**3. Unusual Patterns**
```typescript
// Alert on:
// - Large single withdrawal (> 80% of limit)
// - Rapid successive withdrawals
// - Unknown wallet addresses
// - Off-hours activity
```

**4. System Health**
```bash
# Monitor processor uptime
# Alert if not running
if ! pgrep -f "withdrawal-processor"; then
  send_alert "Processor not running"
fi
```

### Alerting Channels

**Email:**
```bash
echo "Alert: $MESSAGE" | mail -s "Withdrawal Alert" admin@yourgame.com
```

**Slack:**
```bash
curl -X POST $SLACK_WEBHOOK \
  -H 'Content-Type: application/json' \
  -d '{"text":"Alert: '"$MESSAGE"'"}'
```

**SMS (Twilio):**
```bash
curl -X POST "https://api.twilio.com/2010-04-01/Accounts/$ACCOUNT_SID/Messages.json" \
  --data-urlencode "To=+1234567890" \
  --data-urlencode "From=+0987654321" \
  --data-urlencode "Body=$MESSAGE" \
  -u $ACCOUNT_SID:$AUTH_TOKEN
```

**PagerDuty:**
```typescript
import { Event } from '@pagerduty/pdjs';

await Event.send({
  routing_key: process.env.PAGERDUTY_KEY,
  event_action: 'trigger',
  payload: {
    summary: 'Withdrawal processor alert',
    severity: 'critical',
    source: 'withdrawal-processor',
  }
});
```

---

## 🔍 Audit & Compliance

### Transaction Audit Trail

All transactions are logged in `logs/transactions.log`:

```json
{
  "timestamp": "2025-01-15T14:32:10.000Z",
  "withdrawalId": "abc123",
  "action": "completed",
  "transactionHash": "0x...",
  "amount": "0.5",
  "recipient": "0x...",
  "blockNumber": 1234567,
  "gasUsed": "21000"
}
```

**Retention:**
- Keep logs for minimum 1 year
- Archive after 90 days
- Compress old logs
- Backup to secure storage

### Regular Audits

**Weekly:**
- Review error logs
- Check for unusual patterns
- Verify wallet balance
- Test backup recovery

**Monthly:**
- Full transaction audit
- Security patch updates
- Access review
- Incident review

**Quarterly:**
- Penetration testing
- Key rotation
- Disaster recovery drill
- Security training

### Compliance Requirements

Depending on jurisdiction:
- Know Your Customer (KYC) on game backend
- Anti-Money Laundering (AML) checks
- Transaction reporting (> $10k USD)
- Data retention policies
- Privacy compliance (GDPR, CCPA)

---

## 🚨 Incident Response

### Suspected Compromise

**Immediate Actions:**
1. **Stop the processor** (`pm2 stop withdrawal-processor`)
2. **Rotate API keys** (invalidate old key on backend)
3. **Transfer funds** from hot wallet to cold storage
4. **Review logs** for unauthorized transactions
5. **Document everything** for forensics

### Wallet Compromise

If private key is exposed:

```bash
# 1. IMMEDIATE: Transfer all funds to safe wallet
# Use MetaMask or another tool to send remaining balance

# 2. Generate new wallet
# Create new private key and wallet address

# 3. Update configuration
# Edit .env with new PRIVATE_KEY

# 4. Revoke old wallet
# Mark old address as compromised in your systems

# 5. Investigate
# Review logs to determine how compromise occurred
```

### API Key Compromise

```bash
# 1. Invalidate key on game backend
# DELETE /api/admin/keys/{keyId}

# 2. Generate new key
# POST /api/admin/keys/generate

# 3. Update .env
ADMIN_API_KEY=new-key-here

# 4. Review recent API calls
# Check for unauthorized access
```

### Post-Incident

1. **Root cause analysis**
2. **Update security procedures**
3. **Implement additional controls**
4. **Team training**
5. **Public disclosure** (if required)

---

## ✅ Security Checklist

### Initial Setup
- [ ] Dedicated wallet created
- [ ] Private key stored securely
- [ ] Strong API key generated
- [ ] .env file permissions set (600)
- [ ] .gitignore includes .env
- [ ] Tested on testnet first

### Ongoing Operations
- [ ] Daily log review
- [ ] Weekly security updates
- [ ] Monthly access audit
- [ ] Quarterly key rotation
- [ ] Annual penetration test

### Emergency Preparedness
- [ ] Incident response plan documented
- [ ] Emergency contacts listed
- [ ] Backup recovery tested
- [ ] Team trained on procedures
- [ ] Communication plan ready

---

## 📚 Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks/)
- [NIST Cybersecurity Framework](https://www.nist.gov/cyberframework)
- [Ethereum Security Best Practices](https://consensys.github.io/smart-contract-best-practices/)

---

## 📞 Security Contacts

**Report Security Issues:**
- Email: security@yourgame.com
- PGP Key: [Your PGP public key]
- Response time: 24 hours

**Emergency Contact:**
- Phone: [Emergency number]
- Available: 24/7

---

**Remember: Security is not a one-time setup, it's an ongoing process. Stay vigilant! 🛡️**

