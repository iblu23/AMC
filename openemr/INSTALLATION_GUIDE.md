# OpenEMR Installation Guide for AMC Platform

## Overview

This guide will walk you through installing OpenEMR on the AMC platform. Since Docker requires administrative privileges, you'll need to run the installation commands with `sudo`.

## Prerequisites

- Ubuntu 20.04+ or Debian 11+
- Root or sudo access
- At least 4GB RAM
- At least 20GB free disk space
- Internet connection

## Installation Steps

### Step 1: Navigate to OpenEMR Directory

```bash
cd /home/iblu/AMC/openemr
```

### Step 2: Install Docker (One-time setup)

**Option A: Using the install script (Recommended)**

```bash
sudo ./install.sh
```

This script will:

1. Install Docker and Docker Compose
2. Generate secure passwords
3. Create necessary directories
4. Pull Docker images
5. Start all services
6. Display your credentials

**Option B: Manual Docker Installation**

If you prefer to install Docker manually:

```bash
# Update package list
sudo apt-get update

# Install required packages
sudo apt-get install -y apt-transport-https ca-certificates curl gnupg lsb-release

# Add Docker GPG key
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# Add Docker repository
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# Install Docker
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

# Start Docker
sudo systemctl start docker
sudo systemctl enable docker

# Add your user to docker group (optional - allows running docker without sudo)
sudo usermod -aG docker $USER
```

### Step 3: Start OpenEMR

If you used the install script, OpenEMR should already be running. If not:

```bash
# Start services
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f
```

### Step 4: Access OpenEMR

Once the installation is complete (takes 2-3 minutes):

- **OpenEMR URL**: http://localhost:8300
- **Admin Username**: admin
- **Admin Password**: AmcAdmin2026!SecureEMR

**Important**: Change the default password immediately after first login!

## Post-Installation Setup

### 1. Configure SSL (Production)

For production use, set up SSL certificates:

```bash
sudo ./ssl-setup.sh
```

Select option 1 for Let's Encrypt (requires domain pointing to this server).

### 2. Initial OpenEMR Configuration

1. Access http://localhost:8300
2. Login with admin credentials
3. Go to Administration → Globals
4. Configure:
    - Practice settings
    - Email settings
    - SMS settings
    - Security settings
    - Locale settings (Polish)

### 3. Set Up Backups

Create your first backup:

```bash
./backup.sh
```

Set up automatic daily backups via cron:

```bash
# Edit crontab
sudo crontab -e

# Add this line for daily backups at 2 AM
0 2 * * * cd /home/iblu/AMC/openemr && ./backup.sh >> /var/log/openemr-backup.log 2>&1
```

### 4. Configure Firewall

```bash
# Allow OpenEMR ports
sudo ufw allow 8300/tcp
sudo ufw allow 9300/tcp

# If using phpMyAdmin (debug only)
sudo ufw allow 8080/tcp

# Enable firewall
sudo ufw enable
```

## Credentials Summary

**Save these credentials securely:**

| Service      | URL                       | Username | Password                 |
| ------------ | ------------------------- | -------- | ------------------------ |
| OpenEMR      | http://localhost:8300     | admin    | AmcAdmin2026!SecureEMR   |
| Database     | localhost:3306 (internal) | openemr  | AmcOpenEMR2026!DBPass    |
| MariaDB Root | -                         | root     | AmcRoot2026!SecureDB     |
| Redis        | localhost:6379 (internal) | -        | AmcRedis2026!CacheSecure |

**⚠️ Security Warning**: These are default credentials. Change them immediately after installation!

## Integration with AMC Platform

### API Endpoints

OpenEMR provides REST API endpoints:

```
Base URL: http://localhost:8300/apis/default/
Authentication: OAuth2 / Bearer Token
```

### Database Connection

For custom integrations from the AMC Next.js app:

```typescript
// Example connection (use environment variables in production)
const dbConfig = {
    host: 'localhost',
    port: 3306,
    database: 'openemr',
    user: 'openemr',
    password: 'AmcOpenEMR2026!DBPass',
};
```

### SSO Integration

To enable Single Sign-On between AMC and OpenEMR:

1. Configure OpenEMR as OAuth2 provider in Administration → API
2. Implement OAuth2 client in AMC platform
3. Use shared session storage

## Troubleshooting

### Docker not starting

```bash
# Check Docker status
sudo systemctl status docker

# Restart Docker
sudo systemctl restart docker

# Check for errors
sudo journalctl -u docker -f
```

### OpenEMR not accessible

```bash
# Check if containers are running
docker-compose ps

# Check logs
docker-compose logs openemr

# Restart services
docker-compose restart
```

### Port conflicts

If ports 8300, 9300, or 8080 are already in use:

```bash
# Edit .env file
nano .env

# Change ports
OPENEMR_HTTP_PORT=8400
OPENEMR_HTTPS_PORT=9400
PHPMYADMIN_PORT=8090

# Restart
docker-compose down
docker-compose up -d
```

### Database connection issues

```bash
# Check MySQL container
docker-compose logs mysql

# Reset database (WARNING: deletes all data)
docker-compose down -v
docker-compose up -d
```

## Security Checklist

Before going live:

- [ ] Change all default passwords in `.env` file
- [ ] Set up SSL certificates (Let's Encrypt)
- [ ] Disable phpMyAdmin in production (remove from docker-compose.yml)
- [ ] Configure firewall rules
- [ ] Enable automatic security updates
- [ ] Set up log monitoring
- [ ] Configure off-site backups
- [ ] Enable two-factor authentication in OpenEMR
- [ ] Review and harden OpenEMR security settings
- [ ] Set up regular security audits

## Support

- **OpenEMR Documentation**: https://www.open-emr.org/wiki/
- **OpenEMR Forums**: https://community.open-emr.org/
- **AMC Development Team**: Contact for platform-specific integration questions

## Next Steps

1. Run the installation: `sudo ./install.sh`
2. Access OpenEMR at http://localhost:8300
3. Complete initial configuration
4. Set up SSL certificates
5. Configure backups
6. Integrate with AMC platform

## File Locations

- **Configuration**: `/home/iblu/AMC/openemr/.env`
- **Docker Compose**: `/home/iblu/AMC/openemr/docker-compose.yml`
- **Backups**: `/home/iblu/AMC/openemr/backups/`
- **Logs**: `/home/iblu/AMC/openemr/logs/`
- **SSL Certificates**: `/home/iblu/AMC/openemr/ssl/`

---

**Installation completed at**: 2026-03-05
**OpenEMR Version**: 7.0.2
**AMC Platform Integration**: Ready
