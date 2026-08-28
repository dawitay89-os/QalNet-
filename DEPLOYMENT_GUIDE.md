# 🚀 QalNet Deployment Guide - myekub.com

## Prerequisites

- **Node.js 22+** installed
- **PostgreSQL** database (Neon recommended)
- **PM2** installed globally: `npm install -g pm2`
- **Domain**: myekub.com with DNS pointing to your server
- **SSL Certificate**: Required (Let's Encrypt recommended)

---

## Step 1: Prepare Your Server

### Install Node.js & PM2
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
pm2 startup
pm2 save
```

### Clone Repository
```bash
git clone <your-repo-url> /home/app/qalnet
cd /home/app/qalnet
npm install
```

---

## Step 2: Configure Environment Variables

### Create `.env` file in `apps/backend/.env`

```bash
# ===== PRODUCTION SETTINGS =====
NODE_ENV="production"
PORT=4000

# ===== DATABASE =====
# Get connection string from https://console.neon.tech
DATABASE_URL="postgresql://user:password@host:5432/qalnet?sslmode=require"

# ===== AUTHENTICATION =====
JWT_PRIVATE_KEY="<your-private-key>"
JWT_PUBLIC_KEY="<your-public-key>"
ARGON2_PEPPER="<strong-random-string>"
PGCRYPTO_SYMMETRIC_KEY="<strong-random-string>"
ADMIN_BOOTSTRAP_TOKEN="<strong-random-token>"

# ===== REDIS =====
REDIS_URL="redis://localhost:6379"

# ===== CORS & ORIGINS =====
ALLOWED_ORIGINS="https://myekub.com,https://www.myekub.com"

# ===== FAYDA VERIFICATION =====
FAYDA_VERIFICATION_ENABLED="true"
FAYDA_USE_MOCK="false"  # Set to false for production
FAYDA_OIDC_URL="https://oidc.fayda.gov.et"
FAYDA_API_KEY="<your-fayda-api-key>"

# ===== PAYMENT GATEWAYS =====
CHAPA_SECRET_KEY="<your-chapa-secret>"

# ===== SMS GATEWAY =====
AT_USERNAME="<africas-talking-username>"
AT_API_KEY="<your-real-api-key>"
AT_SENDER_ID="QALNET"
ENABLE_DEV_OTP="false"

# ===== ADMIN ACCOUNT =====
PLATFORM_ADMIN_PHONE="+251911000000"
PLATFORM_ADMIN_EMAIL="admin@myekub.com"

# ===== VAULT / SECRETS =====
VAULT_SOURCE="aws"  # Switch from "env" to "aws" once AWS Secrets Manager is set up
```

### Create `.env.local` in `apps/web/.env.local`

```bash
NEXT_PUBLIC_API_URL="https://api.myekub.com"
NEXT_PUBLIC_APP_URL="https://myekub.com"
```

---

## Step 3: Build for Production

```bash
# From repo root
npm run build

# Verify builds completed
ls -la apps/backend/dist
ls -la apps/web/.next
```

---

## Step 4: Set Up Database

```bash
# Run migrations (if using Neon CLI)
npx neon --version

# Or connect directly and run SQL migrations
psql postgresql://user:password@host:5432/qalnet < migrations/001-init.sql
```

---

## Step 5: Configure Nginx Reverse Proxy

### Create `/etc/nginx/sites-available/myekub.com`

```nginx
# HTTP → HTTPS redirect
server {
    listen 80;
    server_name myekub.com www.myekub.com;
    return 301 https://$server_name$request_uri;
}

# HTTPS - Frontend (Next.js on 3001)
server {
    listen 443 ssl http2;
    server_name myekub.com www.myekub.com;

    ssl_certificate /etc/letsencrypt/live/myekub.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/myekub.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Frontend
    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# HTTPS - Backend API (NestJS on 4000)
server {
    listen 443 ssl http2;
    server_name api.myekub.com;

    ssl_certificate /etc/letsencrypt/live/api.myekub.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.myekub.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # API proxy
    location / {
        proxy_pass http://localhost:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 60s;
        proxy_connect_timeout 60s;
    }
}
```

### Enable Site & Get SSL Certificates

```bash
# Enable nginx config
sudo ln -s /etc/nginx/sites-available/myekub.com /etc/nginx/sites-enabled/myekub.com
sudo nginx -t
sudo systemctl reload nginx

# Get SSL certificate from Let's Encrypt
sudo apt install certbot python3-certbot-nginx
sudo certbot certonly --nginx -d myekub.com -d www.myekub.com -d api.myekub.com
```

---

## Step 6: Start Services with PM2

### Build Production Bundles
```bash
npm run build
```

### Start with PM2
```bash
# From repo root
pm2 start ecosystem.config.cjs
pm2 save

# View status
pm2 status

# View logs
pm2 logs

# Auto-restart on reboot
pm2 startup
pm2 save
```

### Verify Services Running
```bash
# Frontend
curl https://myekub.com

# Backend
curl https://api.myekub.com/health

# Check ports
lsof -i :3001
lsof -i :4000
```

---

## Step 7: Production Checklist

✅ **Security**
- [ ] HTTPS/SSL enabled
- [ ] Environment variables secured (no .env in git)
- [ ] Database backups configured
- [ ] Rate limiting enabled
- [ ] CORS properly configured

✅ **Performance**
- [ ] Redis cache running
- [ ] Database connection pooling
- [ ] CDN configured (optional)
- [ ] Monitoring/uptime alerts set up

✅ **Data**
- [ ] Database migrations applied
- [ ] Backups scheduled
- [ ] Admin account created

✅ **Monitoring**
- [ ] PM2 logs monitored
- [ ] Error tracking (Sentry recommended)
- [ ] Uptime monitoring (UptimeRobot)

---

## Step 8: Ongoing Maintenance

### View Logs
```bash
pm2 logs                    # All logs
pm2 logs qalnet-backend     # Backend only
pm2 logs qalnet-web         # Frontend only
```

### Update & Restart
```bash
cd /home/app/qalnet
git pull origin main
npm install
npm run build
pm2 restart all
pm2 save
```

### Monitor Status
```bash
pm2 monit              # Real-time monitoring
pm2 web                # Web dashboard on http://localhost:9615
```

### Stop/Restart
```bash
pm2 stop all           # Stop all apps
pm2 restart all        # Restart all apps
pm2 delete all         # Remove from PM2
```

---

## Troubleshooting

### Backend won't start
```bash
pm2 logs qalnet-backend
# Check .env variables
# Check database connection
# Check Redis running
```

### Frontend shows blank page
```bash
pm2 logs qalnet-web
# Check NEXT_PUBLIC_API_URL points to api.myekub.com
# Check CORS configuration
```

### Database connection fails
```bash
# Test connection
psql $DATABASE_URL
# Check firewall rules
# Check Neon console for IP whitelist
```

### SSL certificate expires
```bash
# Renew automatically (runs daily via systemd)
sudo systemctl start certbot.timer

# Or manually
sudo certbot renew
sudo systemctl reload nginx
```

---

## Support

For issues:
1. Check PM2 logs: `pm2 logs`
2. Check Nginx logs: `sudo tail -f /var/log/nginx/error.log`
3. Check database connectivity
4. Verify environment variables in `.env`

---

**Production URL:** https://myekub.com ✅
**API Endpoint:** https://api.myekub.com ✅
