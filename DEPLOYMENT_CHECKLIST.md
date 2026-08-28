# ✅ QalNet Deployment Checklist - myekub.com

## Pre-Deployment (Before Going Live)

### 1. Infrastructure Setup
- [ ] Server provisioned (AWS EC2, DigitalOcean, Linode, etc.)
- [ ] SSH access configured
- [ ] Firewall rules set (80, 443, 4000 open)
- [ ] Domain myekub.com DNS pointing to server IP

### 2. Database
- [ ] PostgreSQL database created (Neon recommended)
- [ ] Test connection from server works
- [ ] Backups configured
- [ ] Connection string saved securely

### 3. SSL Certificates
- [ ] Let's Encrypt certificates obtained for:
  - [ ] myekub.com
  - [ ] www.myekub.com
  - [ ] api.myekub.com
- [ ] Auto-renewal configured (certbot timer)

### 4. Environment Variables
- [ ] `.env` file created in `apps/backend/`
- [ ] `.env.local` file created in `apps/web/`
- [ ] All secrets filled in (database URL, JWT keys, Fayda key, Chapa key, SMS key)
- [ ] CORS origins updated to https://myekub.com
- [ ] NODE_ENV set to "production"

### 5. External Services
- [ ] Fayda API key obtained from https://fayda.gov.et
- [ ] Chapa payment gateway API key configured
- [ ] Africas Talking SMS account active with API key
- [ ] Redis server running (local or cloud)

### 6. Code & Build
- [ ] Latest code pulled: `git pull origin main`
- [ ] Dependencies installed: `npm install`
- [ ] Build completed: `npm run build`
- [ ] No build errors or warnings

### 7. Admin Account
- [ ] PLATFORM_ADMIN_PHONE set in .env
- [ ] PLATFORM_ADMIN_EMAIL set in .env
- [ ] Admin credentials noted for login

---

## Deployment Day

### 1. Start Services
```bash
# Build production bundles
npm run build

# Start with PM2
pm2 start ecosystem.config.cjs
pm2 save
```
- [ ] Backend running on port 4000
- [ ] Frontend running on port 3001
- [ ] No PM2 errors

### 2. Configure Nginx
```bash
# Copy nginx config
sudo vim /etc/nginx/sites-available/myekub.com

# Enable site
sudo ln -s /etc/nginx/sites-available/myekub.com /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```
- [ ] Nginx config valid
- [ ] Site enabled
- [ ] HTTPS redirect working

### 3. Verify URLs
- [ ] https://myekub.com loads (frontend)
- [ ] https://api.myekub.com loads (API)
- [ ] https://myekub.com/api/v1/public/equb-formats returns JSON
- [ ] SSL certificate valid (green lock icon)

### 4. Test Core Features
- [ ] User registration works
- [ ] Login works
- [ ] Fayda verification accepts 16-digit ID
- [ ] OTP SMS works (or dev mode shows code)
- [ ] Can view equb formats
- [ ] Can join an equb format
- [ ] Can navigate to equb dashboard

### 5. Database & Security
- [ ] Database backups scheduled
- [ ] Admin login successful
- [ ] No sensitive data in logs
- [ ] Firewall rules blocking unnecessary ports

---

## Post-Deployment (First Week)

### Daily Checks
- [ ] Site is accessible
- [ ] PM2 processes alive
- [ ] No error logs
- [ ] Database responding
- [ ] SSL certificate valid

### Monitoring Setup
- [ ] PM2 web dashboard running: `pm2 web`
- [ ] Uptime monitoring configured (UptimeRobot)
- [ ] Error tracking enabled (Sentry optional)
- [ ] Log aggregation set up (optional)

### Performance Check
- [ ] Frontend loads under 3 seconds
- [ ] API responses under 500ms
- [ ] No 404 or 500 errors in logs
- [ ] Database queries performing well

### Security Check
- [ ] HTTPS enforced (no HTTP)
- [ ] CORS headers correct
- [ ] Rate limiting working
- [ ] No exposed secrets in logs

---

## Production Commands Reference

```bash
# Status & Logs
pm2 status                # Check if running
pm2 logs                  # View all logs
pm2 logs qalnet-backend   # Backend logs only

# Restart & Manage
pm2 restart all           # Restart both apps
pm2 stop all              # Stop all apps
pm2 restart qalnet-web    # Restart frontend only

# Updates & Maintenance
git pull origin main
npm install
npm run build
pm2 restart all

# View Database
psql $DATABASE_URL        # Connect to PostgreSQL

# Monitor
pm2 monit                 # Real-time monitoring
pm2 web                   # Dashboard on http://localhost:9615
```

---

## Troubleshooting Commands

```bash
# Check if ports are listening
netstat -tulpn | grep -E ':(80|443|3001|4000)'

# Check Nginx errors
sudo tail -f /var/log/nginx/error.log

# Test API endpoint
curl -i https://api.myekub.com/api/v1/public/equb-formats

# Check SSL certificate
curl -I https://myekub.com

# SSH into production
ssh user@myekub.com

# View PM2 logs in real-time
pm2 logs --raw

# Restart specific service
pm2 restart qalnet-backend
```

---

## Rollback Plan (If Something Goes Wrong)

```bash
# Stop everything
pm2 stop all

# Revert to previous code
git checkout HEAD~1

# Rebuild
npm run build

# Restart
pm2 restart all

# Or restore from backup database if data corruption
psql -d qalnet < backup.sql
```

---

## Go-Live Announcement

Once everything is verified:

```
✅ Domain: https://myekub.com
✅ API: https://api.myekub.com
✅ Status: LIVE
✅ Uptime: Monitoring active
✅ Support: [Your contact info]
```

---

**Date Deployed:** _______________
**Deployed By:** _______________
**Notes:** _______________
