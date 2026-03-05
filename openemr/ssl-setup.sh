#!/bin/bash
# SSL Certificate Setup Script for OpenEMR
# Supports Let's Encrypt and self-signed certificates

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}===============================================${NC}"
echo -e "${BLUE}  OpenEMR SSL Certificate Setup                ${NC}"
echo -e "${BLUE}===============================================${NC}"
echo ""

# Get domain from .env
DOMAIN=$(grep OPENEMR_DOMAIN .env | cut -d= -f2)
EMAIL=$(grep OPENEMR_EMAIL .env | cut -d= -f2)

echo -e "${YELLOW}Domain: $DOMAIN${NC}"
echo -e "${YELLOW}Email: $EMAIL${NC}"
echo ""

echo "Select SSL option:"
echo "1) Let's Encrypt (requires domain pointing to this server)"
echo "2) Self-signed certificate (for local/testing)"
echo "3) Use existing certificates"
read -p "Enter choice (1-3): " ssl_choice

case $ssl_choice in
    1)
        echo -e "${YELLOW}Setting up Let's Encrypt certificate...${NC}"
        
        # Check if certbot is installed
        if ! command -v certbot &> /dev/null; then
            echo -e "${YELLOW}Installing Certbot...${NC}"
            if command -v apt-get &> /dev/null; then
                apt-get update
                apt-get install -y certbot
            elif command -v yum &> /dev/null; then
                yum install -y certbot
            else
                echo -e "${RED}Could not install Certbot. Please install it manually.${NC}"
                exit 1
            fi
        fi
        
        # Obtain certificate
        certbot certonly --standalone -d "$DOMAIN" --email "$EMAIL" --agree-tos --non-interactive
        
        # Copy certificates to ssl directory
        mkdir -p ssl
        cp "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ssl/
        cp "/etc/letsencrypt/live/$DOMAIN/privkey.pem" ssl/
        
        echo -e "${GREEN}✓ Let's Encrypt certificate installed${NC}"
        
        # Setup auto-renewal
        echo -e "${YELLOW}Setting up auto-renewal...${NC}"
        (crontab -l 2>/dev/null; echo "0 12 * * * certbot renew --quiet --deploy-hook 'docker-compose -f $(pwd)/docker-compose.yml restart openemr'") | crontab -
        
        echo -e "${GREEN}✓ Auto-renewal configured${NC}"
        ;;
        
    2)
        echo -e "${YELLOW}Generating self-signed certificate...${NC}"
        
        mkdir -p ssl
        
        openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
            -keyout ssl/privkey.pem \
            -out ssl/fullchain.pem \
            -subj "/C=PL/ST=Mazovia/L=Warsaw/O=AMC Medical/OU=IT/CN=$DOMAIN/emailAddress=$EMAIL"
        
        echo -e "${GREEN}✓ Self-signed certificate generated${NC}"
        echo -e "${YELLOW}Note: Browsers will show a security warning for self-signed certificates${NC}"
        ;;
        
    3)
        echo -e "${YELLOW}Using existing certificates...${NC}"
        
        read -p "Enter path to fullchain.pem: " fullchain_path
        read -p "Enter path to privkey.pem: " privkey_path
        
        if [ ! -f "$fullchain_path" ] || [ ! -f "$privkey_path" ]; then
            echo -e "${RED}Certificate files not found!${NC}"
            exit 1
        fi
        
        mkdir -p ssl
        cp "$fullchain_path" ssl/
        cp "$privkey_path" ssl/
        
        echo -e "${GREEN}✓ Existing certificates copied${NC}"
        ;;
        
    *)
        echo -e "${RED}Invalid choice${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}===============================================${NC}"
echo -e "${GREEN}  SSL Setup Complete!                         ${NC}"
echo -e "${GREEN}===============================================${NC}"
echo ""
echo -e "${YELLOW}Restart OpenEMR to apply the certificates:${NC}"
echo -e "  docker-compose restart openemr"