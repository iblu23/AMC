# OpenEMR Integration for AMC Platform

This directory contains a production-ready Docker-based OpenEMR installation for the AMC Medical Platform.

## Overview

OpenEMR is the most popular open-source Electronic Health Record (EHR) and medical practice management application. This setup provides:

- **Containerized Deployment**: Using Docker Compose for easy management
- **High Availability**: MariaDB with health checks, Redis for caching
- **Security Hardening**: Read-only containers, capability dropping, no-new-privileges
- **Automated Backups**: Daily encrypted backups with retention
- **SSL Support**: Let's Encrypt or self-signed certificates
- **Easy Updates**: One-command update process

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    AMC Platform Stack                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Next.js    │  │   OpenEMR    │  │  phpMyAdmin  │      │
│  │   (Port)     │  │  (Port 8300) │  │  (Port 8080) │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                 │               │
│         └─────────────────┼─────────────────┘               │
│                           │                                 │
│              ┌────────────┴────────────┐                   │
│              │   Docker Network         │                   │
│              │   (172.20.0.0/16)       │                   │
│              └────────────┬────────────┘                   │
│                           │                                 │
│         ┌─────────────────┼─────────────────┐               │
│         │                 │                 │               │
│  ┌──────▼───────┐  ┌──────▼───────┐  ┌──────▼───────┐      │
│  │   MariaDB    │  │    Redis     │  │   Volumes    │      │
│  │  (Database)  │  │   (Cache)    │  │  (Persistent)│      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Linux server (Ubuntu 20.04+ recommended)
- Root or sudo access
- Domain name pointing to your server (for production)

### Installation

1. **Navigate to the OpenEMR directory:**

    ```bash
    cd openemr
    ```

2. **Run the installation script:**

    ```bash
    sudo ./install.sh
    ```

    This will:
    - Install Docker and Docker Compose if not present
    - Generate secure passwords
    - Create necessary directories
    - Pull Docker images
    - Start all services
    - Display access credentials

3. **Access OpenEMR:**
    - URL: http://localhost:8300 (or your domain)
    - Default admin credentials will be displayed after installation

### Manual Installation (without sudo)

If you prefer manual installation:

1. **Copy environment template:**

    ```bash
    cp .env.example .env
    ```

2. **Edit .env file with your settings:**

    ```bash
    nano .env
    ```

3. **Start services:**
    ```bash
    docker-compose up -d
    ```

## Configuration

### Environment Variables

| Variable                 | Description               | Default        |
| ------------------------ | ------------------------- | -------------- |
| `MYSQL_ROOT_PASSWORD`    | MariaDB root password     | Auto-generated |
| `MYSQL_PASSWORD`         | OpenEMR database password | Auto-generated |
| `REDIS_PASSWORD`         | Redis cache password      | Auto-generated |
| `OPENEMR_ADMIN_USER`     | OpenEMR admin username    | admin          |
| `OPENEMR_ADMIN_PASSWORD` | OpenEMR admin password    | Auto-generated |
| `OPENEMR_DOMAIN`         | Your domain name          | emr.amc.pl     |
| `OPENEMR_EMAIL`          | Admin email for SSL       | admin@amc.pl   |
| `TZ`                     | Timezone                  | Europe/Warsaw  |

### SSL Certificates

**Option 1: Let's Encrypt (Production)**

```bash
sudo ./ssl-setup.sh
# Select option 1
```

**Option 2: Self-Signed (Testing)**

```bash
sudo ./ssl-setup.sh
# Select option 2
```

**Option 3: Existing Certificates**

```bash
sudo ./ssl-setup.sh
# Select option 3
```

## Management Commands

### Start/Stop Services

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart services
docker-compose restart

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f openemr
```

### Backups

```bash
# Create backup
./backup.sh

# Restore from backup
./restore.sh backups/openemr-backup-YYYYMMDD_HHMMSS.tar.gz
```

Backups include:

- Database dump (SQL)
- OpenEMR files and documents
- Configuration files

### Updates

```bash
# Update to latest version
./update.sh
```

This will:

1. Create a pre-update backup
2. Pull latest Docker images
3. Restart services
4. Verify the update

## Security Considerations

### Production Checklist

- [ ] Change all default passwords in `.env`
- [ ] Set up SSL certificates (Let's Encrypt)
- [ ] Configure firewall (allow only ports 80, 443, 22)
- [ ] Enable automatic security updates
- [ ] Set up log monitoring
- [ ] Configure off-site backups
- [ ] Enable two-factor authentication in OpenEMR
- [ ] Review OpenEMR security settings

### Security Features

1. **Container Hardening**:
    - Read-only root filesystem
    - No new privileges
    - Dropped capabilities
    - User namespace isolation

2. **Network Security**:
    - Internal Docker network
    - No exposed database ports
    - Redis password protected

3. **Data Protection**:
    - Encrypted backups
    - Secure password generation
    - Automatic security updates

## Integration with AMC Platform

### API Integration

OpenEMR provides a REST API that can be integrated with the AMC Next.js platform:

```typescript
// Example: Fetch patient data from OpenEMR
const response = await fetch('http://localhost:8300/apis/default/api/patient', {
    headers: {
        Authorization: 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
    },
});
```

### Single Sign-On (SSO)

To enable SSO between AMC and OpenEMR:

1. Configure OpenEMR as OAuth2 provider
2. Implement token exchange in AMC platform
3. Use shared session storage (Redis)

### Database Access

For custom integrations, connect to the MariaDB database:

```yaml
Host: localhost:3306 (or mysql container internally)
Database: openemr
Username: openemr
Password: (from .env file)
```

## Troubleshooting

### Common Issues

**1. Port already in use**

```bash
# Check what's using port 8300
sudo lsof -i :8300

# Change port in .env
OPENEMR_HTTP_PORT=8400
```

**2. Permission denied errors**

```bash
# Fix permissions
sudo chown -R $USER:$USER .
chmod +x *.sh
```

**3. Database connection errors**

```bash
# Check database logs
docker-compose logs mysql

# Restart database
docker-compose restart mysql
```

**4. Slow performance**

```bash
# Check resource usage
docker stats

# Increase PHP memory limit in docker-compose.yml
# Add to openemr environment:
# PHP_MEMORY_LIMIT=512M
```

### Getting Help

- OpenEMR Documentation: https://www.open-emr.org/wiki/index.php/OpenEMR_Documentation
- OpenEMR Forums: https://community.open-emr.org/
- Docker Hub: https://hub.docker.com/r/openemr/openemr

## Maintenance

### Daily

- Check service status: `docker-compose ps`
- Review error logs: `docker-compose logs --tail=100`

### Weekly

- Run backup: `./backup.sh`
- Check disk space: `df -h`
- Review security updates

### Monthly

- Update OpenEMR: `./update.sh`
- Test restore process
- Review access logs
- Rotate old backups

## License

OpenEMR is licensed under GPL v3. See https://github.com/openemr/openemr for details.

## Support

For AMC Platform specific issues, contact the development team.
For OpenEMR specific issues, use the OpenEMR community resources.
