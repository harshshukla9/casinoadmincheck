#!/bin/bash

# Check wallet balance
# Usage: ./scripts/check-balance.sh

cd "$(dirname "$0")/.."

echo "🔍 Checking wallet balance..."
echo ""

# Run the processor with a simple balance check
node -e "
require('dotenv').config();
const { ethers } = require('ethers');

async function checkBalance() {
  try {
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    const balance = await provider.getBalance(wallet.address);
    const balanceEth = ethers.formatEther(balance);
    
    console.log('Wallet Address:', wallet.address);
    console.log('Balance:', balanceEth, 'ETH');
    console.log('');
    
    const balanceFloat = parseFloat(balanceEth);
    if (balanceFloat < 0.1) {
      console.log('⚠️  WARNING: Low balance! Please refill.');
    } else if (balanceFloat < 0.5) {
      console.log('⚡ Balance is getting low. Consider refilling soon.');
    } else {
      console.log('✅ Balance is sufficient.');
    }
  } catch (error) {
    console.error('❌ Error checking balance:', error.message);
    process.exit(1);
  }
}

checkBalance();
"

