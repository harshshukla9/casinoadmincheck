#!/bin/bash

# Verify configuration is valid
# Usage: ./scripts/verify-config.sh

cd "$(dirname "$0")/.."

echo "🔍 Verifying configuration..."
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "❌ ERROR: .env file not found!"
    echo "   Please copy env.example to .env and configure it."
    exit 1
fi

echo "✅ .env file exists"

# Check required variables
required_vars=(
    "GAME_API_URL"
    "ADMIN_API_KEY"
    "RPC_URL"
    "PRIVATE_KEY"
    "CHAIN_ID"
)

missing_vars=()

for var in "${required_vars[@]}"; do
    if ! grep -q "^$var=" .env; then
        missing_vars+=("$var")
    else
        # Check if value is not empty
        value=$(grep "^$var=" .env | cut -d '=' -f2-)
        if [ -z "$value" ] || [ "$value" = "your-game-domain.com" ] || [[ "$value" == *"your-"* ]]; then
            missing_vars+=("$var (not configured)")
        fi
    fi
done

if [ ${#missing_vars[@]} -gt 0 ]; then
    echo ""
    echo "❌ Missing or unconfigured variables:"
    for var in "${missing_vars[@]}"; do
        echo "   - $var"
    done
    echo ""
    echo "Please update your .env file with actual values."
    exit 1
fi

echo "✅ All required variables are set"

# Verify private key format
private_key=$(grep "^PRIVATE_KEY=" .env | cut -d '=' -f2-)
if [[ ! "$private_key" =~ ^0x[0-9a-fA-F]{64}$ ]]; then
    echo "⚠️  WARNING: PRIVATE_KEY format looks incorrect"
    echo "   Should be: 0x + 64 hex characters (66 total)"
fi

echo ""
echo "✅ Configuration looks good!"
echo ""
echo "Next steps:"
echo "1. Run 'npm install' if you haven't already"
echo "2. Run 'npm start' to test the processor"
echo "3. Check logs in logs/ directory"

