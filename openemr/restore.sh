#!/bin/bash
# OpenEMR Restore Script for AMC Platform
# Restores from encrypted backups

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Check if backup file is provided
if [ -z "$1" ]; then
    echo -e "${RED}Usage: $0 <backup-file.tar.gz>${NC}"
    echo -e "Example: $0 backups/openemr-backup-20240305_120000.tar.gz"
    exit 1
fi

BACKUP_FILE="$1"

if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}Backup file not found: $BACKUP_FILE${NC}"
    exit 1
fi

echo -e "${BLUE}===============================================${NC}"
echo -e "${BLUE}  OpenEMR Restore                              ${NC}"
echo -e "${BLUE}===============================================${NC}"
echo ""

echo -e "${YELLOW}⚠ WARNING: This will overwrite existing OpenEMR data!${NC}"
echo -e "${YELLOW}Make sure you have a current backup before proceeding.${NC}"
echo ""
read -p "Are you sure you want to continue? (yes/no): " confirm

if [ "$confirm" != "yes" ]; then
    echo -e "${YELLOW}Restore cancelled.${NC}"
    exit 0
fi

# Extract backup
RESTORE_DIR="./restore-temp-$(date +%s)"
mkdir -p "$RESTORE_DIR"

echo -e "${YELLOW}Extracting backup...${NC}"
tar xzf "$BACKUP_FILE" -C "$RESTORE_DIR"

BACKUP_FOLDER=$(ls "$RESTORE_DIR" | head -1)
BACKUP_PATH="$RESTORE_DIR/$BACKUP_FOLDER"

echo -e "${GREEN}✓ Backup extracted${NC}"

# Check if OpenEMR is running
if docker ps | grep -q openemr-app; then
    echo -e "${YELLOW}Stopping OpenEMR services...${NC}"
    docker-compose down
    echo -e "${GREEN}✓ Services stopped${NC}"
fi

# Restore database
echo -e "${YELLOW}Restoring database...${NC}"
docker-compose up -d mysql
sleep 10

docker exec -i openemr-mysql mysql -u root -p"$(grep MYSQL_ROOT_PASSWORD .env | cut -d= -f2)" < "$BACKUP_PATH/database.sql"

echo -e "${GREEN}✓ Database restored${NC}"

# Restore files
echo -e "${YELLOW}Restoring files...${NC}"
docker run --rm -v openemr-data:/data -v "$(pwd)/$BACKUP_PATH:/backup" alpine sh -c "rm -rf /data/* && tar xzf /backup/files.tar.gz -C /data"

echo -e "${GREEN}✓ Files restored${NC}"

# Restore configuration if requested
if [ -f "$BACKUP_PATH/config.env" ]; then
    echo -e "${YELLOW}Configuration file found in backup.${NC}"
    read -p "Do you want to restore the configuration file (.env)? (yes/no): " restore_config
    
    if [ "$restore_config" == "yes" ]; then
        cp "$BACKUP_PATH/config.env" .env
        echo -e "${GREEN}✓ Configuration restored${NC}"
    fi
fi

# Cleanup
rm -rf "$RESTORE_DIR"
echo -e "${GREEN}✓ Temporary files cleaned up${NC}"

# Start services
echo -e "${YELLOW}Starting OpenEMR services...${NC}"
docker-compose up -d

echo -e "${GREEN}✓ Services started${NC}"

echo ""
echo -e "${GREEN}===============================================${NC}"
echo -e "${GREEN}  Restore Complete!                           ${NC}"
echo -e "${GREEN}===============================================${NC}"
echo ""
echo -e "OpenEMR should be accessible at:"
echo -e "  • http://localhost:8300"
echo -e "  • https://localhost:9300"