#!/bin/bash

# Test connections to API and blockchain
# Usage: ./scripts/test-connection.sh

cd "$(dirname "$0")/.."

echo "🔍 Testing connections..."
echo ""

# Load environment variables
if [ ! -f .env ]; then
    echo "❌ .env file not found!"
    exit 1
fi

source .env

# Test blockchain connection
echo "1️⃣  Testing blockchain connection..."
echo "   RPC: $RPC_URL"

node -e "
const { ethers } = require('ethers');
async function testRPC() {
  try {
    const provider = new ethers.JsonRpcProvider('$RPC_URL');
    const blockNumber = await provider.getBlockNumber();
    const network = await provider.getNetwork();
    console.log('   ✅ Connected!');
    console.log('   Chain ID:', network.chainId.toString());
    console.log('   Block:', blockNumber);
    return true;
  } catch (error) {
    console.log('   ❌ Failed:', error.message);
    return false;
  }
}
testRPC();
" || exit 1

echo ""

# Test API connection
echo "2️⃣  Testing API connection..."
echo "   URL: $GAME_API_URL"

http_code=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $ADMIN_API_KEY" \
    -H "Content-Type: application/json" \
    "$GAME_API_URL/api/health" \
    --connect-timeout 10 \
    --max-time 30)

if [ "$http_code" = "200" ]; then
    echo "   ✅ API is reachable!"
elif [ "$http_code" = "000" ]; then
    echo "   ❌ Failed: Cannot reach API (check URL)"
else
    echo "   ⚠️  API returned status: $http_code"
fi

echo ""

# Test wallet
echo "3️⃣  Testing wallet..."

node -e "
const { ethers } = require('ethers');
async function testWallet() {
  try {
    const provider = new ethers.JsonRpcProvider('$RPC_URL');
    const wallet = new ethers.Wallet('$PRIVATE_KEY', provider);
    const balance = await provider.getBalance(wallet.address);
    console.log('   ✅ Wallet valid!');
    console.log('   Address:', wallet.address);
    console.log('   Balance:', ethers.formatEther(balance), 'ETH');
  } catch (error) {
    console.log('   ❌ Failed:', error.message);
  }
}
testWallet();
"

echo ""
echo "✅ Connection tests complete!"

