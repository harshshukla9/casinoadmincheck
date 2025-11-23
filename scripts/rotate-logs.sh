#!/bin/bash

# Rotate and compress old logs
# Usage: ./scripts/rotate-logs.sh

cd "$(dirname "$0")/.."

LOGS_DIR="logs"
ARCHIVE_DIR="logs/archive"
DAYS_TO_KEEP=30

echo "🔄 Rotating logs..."
echo ""

# Create archive directory if it doesn't exist
mkdir -p "$ARCHIVE_DIR"

# Find and compress old logs
find "$LOGS_DIR" -maxdepth 1 -name "*.log" -type f -mtime +7 | while read logfile; do
    filename=$(basename "$logfile")
    timestamp=$(date -r "$logfile" +%Y%m%d)
    archive_name="${ARCHIVE_DIR}/${filename%.log}-${timestamp}.log.gz"
    
    echo "📦 Archiving: $filename → $archive_name"
    gzip -c "$logfile" > "$archive_name"
    > "$logfile"  # Clear the original log file
done

# Delete archives older than retention period
find "$ARCHIVE_DIR" -name "*.log.gz" -type f -mtime +$DAYS_TO_KEEP -delete

echo ""
echo "✅ Log rotation complete!"
echo ""
echo "Current logs:"
ls -lh "$LOGS_DIR"/*.log 2>/dev/null || echo "No current logs"
echo ""
echo "Archived logs:"
ls -lh "$ARCHIVE_DIR" 2>/dev/null || echo "No archived logs"

