#!/bin/bash

# Setup PM2 for automated withdrawal processing
# Usage: sudo ./scripts/setup-pm2.sh

cd "$(dirname "$0")/.."

echo "🚀 Setting up PM2 for withdrawal processor..."
echo ""

# Check if PM2 is installed
if ! command -v pm2 &> /dev/null; then
    echo "📦 PM2 not found. Installing..."
    npm install -g pm2
fi

echo "✅ PM2 is installed"

# Check if processor is already running
if pm2 list | grep -q "withdrawal-processor"; then
    echo "⚠️  Processor is already running. Stopping..."
    pm2 stop withdrawal-processor
    pm2 delete withdrawal-processor
fi

# Start the processor
echo "🔄 Starting withdrawal processor..."
pm2 start src/index.ts \
    --name withdrawal-processor \
    --interpreter ts-node \
    --cron "*/5 * * * *" \
    --no-autorestart \
    --time

echo ""
echo "✅ Processor started successfully!"
echo ""
echo "Useful PM2 commands:"
echo "  pm2 logs withdrawal-processor   # View logs"
echo "  pm2 list                         # List processes"
echo "  pm2 stop withdrawal-processor    # Stop processor"
echo "  pm2 restart withdrawal-processor # Restart processor"
echo "  pm2 delete withdrawal-processor  # Remove processor"
echo ""

# Setup startup script
read -p "Do you want to enable auto-start on system reboot? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    pm2 startup
    pm2 save
    echo "✅ Auto-start configured!"
fi

echo ""
echo "🎉 Setup complete!"

