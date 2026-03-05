#!/bin/bash
# OpenEMR Installation Script for AMC Platform
# This script sets up OpenEMR with Docker Compose

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo -e "${BLUE}===============================================${NC}"
echo -e "${BLUE}  OpenEMR Installation for AMC Platform       ${NC}"
echo -e "${BLUE}===============================================${NC}"
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Docker is not installed. Installing Docker...${NC}"
    
    # Detect OS
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
    else
        echo -e "${RED}Cannot detect OS. Please install Docker manually.${NC}"
        exit 1
    fi
    
    # Install Docker based on OS
    case $OS in
        ubuntu|debian)
            echo -e "${YELLOW}Installing Docker for Debian/Ubuntu...${NC}"
            apt-get update
            apt-get install -y apt-transport-https ca-certificates curl gnupg lsb-release
            curl -fsSL https://download.docker.com/linux/$OS/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
            echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/$OS $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
            apt-get update
            apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
            ;;
        centos|rhel|fedora)
            echo -e "${YELLOW}Installing Docker for RHEL/CentOS/Fedora...${NC}"
            yum install -y yum-utils
            yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
            yum install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
            systemctl start docker
            systemctl enable docker
            ;;
        *)
            echo -e "${RED}Unsupported OS: $OS. Please install Docker manually.${NC}"
            exit 1
            ;;
    esac
    
    echo -e "${GREEN}Docker installed successfully!${NC}"
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}Docker Compose is not installed. Installing...${NC}"
    
    # Install Docker Compose
    if command -v apt-get &> /dev/null; then
        apt-get update
        apt-get install -y docker-compose-plugin
    elif command -v yum &> /dev/null; then
        yum install -y docker-compose-plugin
    else
        # Manual installation
        COMPOSE_VERSION=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep 'tag_name' | cut -d\" -f4)
        curl -L "https://github.com/docker/compose/releases/download/${COMPOSE_VERSION}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        chmod +x /usr/local/bin/docker-compose
    fi
    
    echo -e "${GREEN}Docker Compose installed successfully!${NC}"
fi

# Check Docker is running
if ! docker info &> /dev/null; then
    echo -e "${RED}Docker is not running. Starting Docker...${NC}"
    systemctl start docker || service docker start || {
        echo -e "${RED}Failed to start Docker. Please start it manually.${NC}"
        exit 1
    }
fi

echo -e "${GREEN}✓ Docker is installed and running${NC}"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo -e "${YELLOW}Creating .env file from template...${NC}"
    
    # Generate secure passwords
    ROOT_PASS=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9!@#$%^&*' | head -c 24)
    DB_PASS=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9!@#$%^&*' | head -c 24)
    REDIS_PASS=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9!@#$%^&*' | head -c 24)
    ADMIN_PASS=$(openssl rand -base64 32 | tr -dc 'a-zA-Z0-9!@#$%^&*' | head -c 24)
    
    cat > .env << EOF
# OpenEMR Environment Configuration - Generated on $(date)

# Database Configuration
MYSQL_ROOT_PASSWORD=$ROOT_PASS
MYSQL_PASSWORD=$DB_PASS

# Redis Configuration
REDIS_PASSWORD=$REDIS_PASS

# OpenEMR Admin Credentials
OPENEMR_ADMIN_USER=admin
OPENEMR_ADMIN_PASSWORD=$ADMIN_PASS

# Domain Configuration
OPENEMR_DOMAIN=emr.amc.pl
OPENEMR_EMAIL=admin@amc.pl
PMA_ABSOLUTE_URI=http://localhost:8080/

# Timezone
TZ=Europe/Warsaw

# Ports
OPENEMR_HTTP_PORT=8300
OPENEMR_HTTPS_PORT=9300
PHPMYADMIN_PORT=8080
EOF
    
    echo -e "${GREEN}✓ .env file created with secure passwords${NC}"
    echo -e "${YELLOW}⚠ Please review and update .env file with your domain settings${NC}"
else
    echo -e "${GREEN}✓ .env file already exists${NC}"
fi

# Create SSL directory
mkdir -p ssl
echo -e "${GREEN}✓ SSL directory created${NC}"

# Create necessary directories
mkdir -p backups logs
echo -e "${GREEN}✓ Backup and log directories created${NC}"

# Pull latest images
echo -e "${YELLOW}Pulling Docker images...${NC}"
docker-compose pull

echo -e "${GREEN}✓ Docker images pulled${NC}"

# Start services
echo -e "${YELLOW}Starting OpenEMR services...${NC}"
docker-compose up -d

echo -e "${GREEN}✓ Services started${NC}"

# Wait for services to be ready
echo -e "${YELLOW}Waiting for services to initialize (this may take 2-3 minutes)...${NC}"
sleep 30

# Check if OpenEMR is ready
echo -e "${YELLOW}Checking OpenEMR status...${NC}"
MAX_RETRIES=30
RETRY_COUNT=0

while [ $RETRY_COUNT -lt $MAX_RETRIES ]; do
    if curl -s http://localhost:8300 > /dev/null 2>&1; then
        echo -e "${GREEN}✓ OpenEMR is ready!${NC}"
        break
    fi
    
    RETRY_COUNT=$((RETRY_COUNT + 1))
    echo -e "${YELLOW}Waiting for OpenEMR to be ready... ($RETRY_COUNT/$MAX_RETRIES)${NC}"
    sleep 10
done

if [ $RETRY_COUNT -eq $MAX_RETRIES ]; then
    echo -e "${RED}⚠ OpenEMR may not be fully ready yet. Check logs with: docker-compose logs -f openemr${NC}"
fi

# Display credentials
echo ""
echo -e "${GREEN}===============================================${NC}"
echo -e "${GREEN}  OpenEMR Installation Complete!               ${NC}"
echo -e "${GREEN}===============================================${NC}"
echo ""
echo -e "${BLUE}Access URLs:${NC}"
echo -e "  • OpenEMR:        http://localhost:8300"
echo -e "  • OpenEMR (HTTPS): https://localhost:9300"
echo -e "  • phpMyAdmin:     http://localhost:8080 (if enabled)"
echo ""
echo -e "${BLUE}Credentials:${NC}"
echo -e "  • OpenEMR Admin User:     $(grep OPENEMR_ADMIN_USER .env | cut -d= -f2)"
echo -e "  • OpenEMR Admin Password: $(grep OPENEMR_ADMIN_PASSWORD .env | cut -d= -f2)"
echo ""
echo -e "${YELLOW}IMPORTANT: Save these credentials securely!${NC}"
echo ""
echo -e "${BLUE}Useful Commands:${NC}"
echo -e "  • View logs:        docker-compose logs -f"
echo -e "  • Stop services:    docker-compose down"
echo -e "  • Restart:          docker-compose restart"
echo -e "  • Backup:           ./backup.sh"
echo -e "  • Update:           ./update.sh"
echo ""
echo -e "${GREEN}===============================================${NC}"

# Save credentials to file
cat > "credentials-$(date +%Y%m%d).txt" << EOF
OpenEMR Installation Credentials - $(date)
================================

Access URLs:
- OpenEMR:        http://localhost:8300
- OpenEMR (HTTPS): https://localhost:9300
- phpMyAdmin:     http://localhost:8080

Admin Credentials:
- Username: $(grep OPENEMR_ADMIN_USER .env | cut -d= -f2)
- Password: $(grep OPENEMR_ADMIN_PASSWORD .env | cut -d= -f2)

Database:
- Host: mysql
- Database: openemr
- User: openemr
- Password: $(grep MYSQL_PASSWORD .env | cut -d= -f2)

IMPORTANT: Delete this file after saving credentials securely!
EOF

echo -e "${YELLOW}Credentials saved to: credentials-$(date +%Y%m%d).txt${NC}"
echo -e "${RED}Please delete this file after saving credentials securely!${NC}"