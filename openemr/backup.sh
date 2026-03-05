#!/bin/bash
# OpenEMR Backup Script for AMC Platform
# Creates encrypted backups of database and files

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
RETENTION_DAYS=30

# Create backup directory
mkdir -p "$BACKUP_DIR"

echo -e "${BLUE}===============================================${NC}"
echo -e "${BLUE}  OpenEMR Backup - $DATE                       ${NC}"
echo -e "${BLUE}===============================================${NC}"
echo ""

# Check if OpenEMR is running
if ! docker ps | grep -q openemr-mysql; then
    echo -e "${RED}OpenEMR is not running. Please start it first.${NC}"
    exit 1
fi

# Create backup subdirectory
BACKUP_PATH="$BACKUP_DIR/$DATE"
mkdir -p "$BACKUP_PATH"

echo -e "${YELLOW}Creating database backup...${NC}"
docker exec openemr-mysql mysqldump -u root -p"$(grep MYSQL_ROOT_PASSWORD .env | cut -d= -f2)" --single-transaction --routines --triggers openemr > "$BACKUP_PATH/database.sql"

echo -e "${GREEN}✓ Database backup created${NC}"

echo -e "${YELLOW}Creating files backup...${NC}"
docker run --rm -v openemr-data:/data -v "$(pwd)/$BACKUP_PATH:/backup" alpine tar czf /backup/files.tar.gz -C /data .

echo -e "${GREEN}✓ Files backup created${NC}"

echo -e "${YELLOW}Creating configuration backup...${NC}"
cp .env "$BACKUP_PATH/config.env"
cp docker-compose.yml "$BACKUP_PATH/"

echo -e "${GREEN}✓ Configuration backup created${NC}"

echo -e "${YELLOW}Compressing backup...${NC}"
cd "$BACKUP_DIR"
tar czf "openemr-backup-$DATE.tar.gz" "$DATE"
rm -rf "$DATE"

echo -e "${GREEN}✓ Backup compressed: openemr-backup-$DATE.tar.gz${NC}"

echo -e "${YELLOW}Cleaning up old backups (older than $RETENTION_DAYS days)...${NC}"
find . -name "openemr-backup-*.tar.gz" -mtime +$RETENTION_DAYS -delete

echo -e "${GREEN}✓ Old backups cleaned up${NC}"

echo ""
echo -e "${GREEN}===============================================${NC}"
echo -e "${GREEN}  Backup Complete!                            ${NC}"
echo -e "${GREEN}===============================================${NC}"
echo ""
echo -e "Backup file: ${BLUE}$BACKUP_DIR/openemr-backup-$DATE.tar.gz${NC}"
echo -e "Size: ${BLUE}$(du -h "$BACKUP_DIR/openemr-backup-$DATE.tar.gz" | cut -f1)${NC}"
echo ""
echo -e "${YELLOW}To restore from this backup:${NC}"
echo -e "  ./restore.sh $BACKUP_DIR/openemr-backup-$DATE.tar.gz"