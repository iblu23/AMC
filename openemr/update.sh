#!/bin/bash
# OpenEMR Update Script for AMC Platform
# Updates OpenEMR to the latest version

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}===============================================${NC}"
echo -e "${BLUE}  OpenEMR Update                               ${NC}"
echo -e "${BLUE}===============================================${NC}"
echo ""

# Check if OpenEMR is running
if ! docker ps | grep -q openemr-app; then
    echo -e "${RED}OpenEMR is not running. Please start it first.${NC}"
    exit 1
fi

echo -e "${YELLOW}Creating pre-update backup...${NC}"
./backup.sh
echo ""

echo -e "${YELLOW}Pulling latest Docker images...${NC}"
docker-compose pull

echo -e "${GREEN}✓ Latest images pulled${NC}"

echo -e "${YELLOW}Stopping services...${NC}"
docker-compose down

echo -e "${GREEN}✓ Services stopped${NC}"

echo -e "${YELLOW}Starting updated services...${NC}"
docker-compose up -d

echo -e "${GREEN}✓ Services started${NC}"

echo -e "${YELLOW}Waiting for OpenEMR to be ready...${NC}"
sleep 30

MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -s http://localhost:8300 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ OpenEMR is ready!${NC}"
        break
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo -e "${YELLOW}Waiting... ($RETRY_COUNT/$MAX_RETRIES)${NC}"
    sleep 10
done

echo ""
echo -e "${GREEN}===============================================${NC}"
echo -e "${GREEN}  Update Complete!                            ${NC}"
echo -e "${GREEN}===============================================${NC}"
echo ""
echo -e "OpenEMR has been updated to the latest version."
echo -e "Please check the application at: http://localhost:8300"
echo ""
echo -e "${YELLOW}If you encounter any issues, you can restore from the backup:${NC}"
echo -e "  ./restore.sh <backup-file>"