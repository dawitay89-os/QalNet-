# 🔧 Deployment Troubleshooting Guide

## Common Issues & Solutions

---

## 1. Backend Won't Start

### Error: `Error: PLATFORM_ADMIN_PHONE and PLATFORM_ADMIN_EMAIL are required`

**Cause:** Missing environment variables in `.env`

**Solution:**
```bash
# Edit apps/backend/.env
PLATFORM_ADMIN_PHONE="+251911000000"
PLATFORM_ADMIN_EMAIL="admin@myekub.com"

# Restart
pm2 restart qalnet-backend
```

---

### Error: `Error: DATABASE_URL is not set`

**Cause:** Missing database connection string

**Solution:**
```bash
# Get connection string from Neon console
# https://console.neon.tech → Connection string

# Add to apps/backend/.env
DATABASE_URL="postgresql://user:password@host/qalnet?sslmode=require"

# Verify connection
psql $DATABASE_URL -c "SELECT version();"

# Restart
pm2 restart qalnet-backend
```

---

### Error: `PM2 keeps restarting backend (autorestart enabled)`

**Cause:** Application crashes immediately on start

**Solution:**
```bash
# Check logs for actual error
pm2 logs qalnet-backend --err --lines 50

# Common issues:
# 1. Database not accessible
# 2. Redis not running
# 3. Missing required env vars
# 4. Port 4000 already in use

# Kill any process on 4000
lsof -ti:4000 | xargs kill -9

# Restart PM2
pm2 delete qalnet-backend
pm2 start ecosystem.config.cjs
```

---

## 2. Frontend Not Loading

### Error: `Blank page / 500 error`

**Cause:** API URL not configured correctly

**Solution:**
```bash
# Check apps/web/.env.local
NEXT_PUBLIC_API_URL="https://api.myekub.com"
NEXT_PUBLIC_APP_URL="https://myekub.com"

# Rebuild
npm run build

# Restart
pm2 restart qalnet-web
```

---

### Error: `CORS error in browser console`

**Cause:** ALLOWED_ORIGINS not configured for production domain

**Solution:**
```bash
# In apps/backend/.env
ALLOWED_ORIGINS="https://myekub.com,https://www.myekub.com"

# Restart backend
pm2 restart qalnet-backend

# Clear browser cache and reload
```

---

### Error: `Mixed content error (HTTP/HTTPS mismatch)`

**Cause:** Frontend trying to load resources over HTTP instead of HTTPS

**Solution:**
```bash
# Verify NEXT_PUBLIC_API_URL uses https://
NEXT_PUBLIC_API_URL="https://api.myekub.com"

# Check nginx config redirects HTTP to HTTPS
sudo grep "return 301" /etc/nginx/sites-available/myekub.com

# Rebuild and restart
npm run build
pm2 restart qalnet-web
```

---

## 3. Database Issues

### Error: `Error: connect ECONNREFUSED`

**Cause:** Backend can't connect to database

**Solution:**
```bash
# Test database connection
psql $DATABASE_URL -c "SELECT 1"

# If Neon:
# 1. Check IP whitelist in Neon console
# 2. Add your server IP to whitelist
# 3. Try connecting again

# If local PostgreSQL:
# 1. Check if service is running
sudo systemctl status postgresql

# 2. Check PostgreSQL is listening
netstat -tulpn | grep 5432

# 3. Restart if needed
sudo systemctl restart postgresql
```

---

### Error: `Error: prepared statement ... does not exist`

**Cause:** Database migrations not applied

**Solution:**
```bash
# Connect to database
psql $DATABASE_URL

# Check if tables exist
\dt

# If empty, run migrations
# (Location: apps/backend/migrations/ or scripts/)

# Example if using SQL files
psql $DATABASE_URL < apps/backend/migrations/001-init.sql
```

---

## 4. Nginx / Reverse Proxy Issues

### Error: `502 Bad Gateway`

**Cause:** Nginx can't connect to backend/frontend

**Solution:**
```bash
# Check if backend is running
pm2 status

# Check if listening on ports
netstat -tulpn | grep -E ':(3001|4000)'

# If not running:
pm2 start ecosystem.config.cjs

# Check nginx error log
sudo tail -f /var/log/nginx/error.log

# Test nginx config
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx
```

---

### Error: `Connection timeout to myekub.com`

**Cause:** Firewall blocking or nginx not running

**Solution:**
```bash
# Check if nginx is running
sudo systemctl status nginx

# Check firewall rules
sudo ufw status
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Test localhost
curl http://localhost:3001

# Check DNS
nslookup myekub.com
```

---

### Error: `SSL_ERROR_RX_RECORD_TOO_LONG` or SSL handshake failed

**Cause:** Non-HTTPS traffic on HTTPS port, or invalid certificate

**Solution:**
```bash
# Verify certificate
sudo openssl x509 -in /etc/letsencrypt/live/myekub.com/fullchain.pem -text -noout

# Test HTTPS connection
curl -v https://myekub.com

# Renew certificate if expired
sudo certbot renew --force-renewal

# Restart nginx
sudo systemctl restart nginx
```

---

## 5. Performance Issues

### Issue: `Slow API responses (>2 seconds)`

**Cause:** Database query performance or missing indexes

**Solution:**
```bash
# Check database query logs
# In apps/backend/.env, set
DEBUG="*"

# Restart backend
pm2 restart qalnet-backend
pm2 logs qalnet-backend

# Look for slow queries (>1000ms)
# Create indexes if needed
psql $DATABASE_URL -c "
  CREATE INDEX idx_users_fayda ON users(fayda_id_hash);
  CREATE INDEX idx_memberships_user_equb ON memberships(user_id, equb_id);
  CREATE INDEX idx_payments_equb_round ON payments(equb_id, round_number);
"
```

---

### Issue: `High memory usage`

**Cause:** Memory leak or cache not cleared

**Solution:**
```bash
# Check PM2 memory usage
pm2 monit

# Restart apps daily (PM2 will auto-restart)
pm2 restart all

# Or add cron job
# 0 3 * * * pm2 restart all  # Restart at 3 AM daily

# Clear Redis cache
redis-cli FLUSHALL
```

---

### Issue: `High CPU usage`

**Cause:** Infinite loops, database queries, or too many connections

**Solution:**
```bash
# Check which process is high CPU
pm2 monit

# Check backend logs
pm2 logs qalnet-backend --err

# Check database connections
psql $DATABASE_URL -c "
  SELECT datname, count(*) FROM pg_stat_activity 
  GROUP BY datname;
"

# Limit connections in connection pool
# In apps/backend/.env
DATABASE_POOL_MIN="2"
DATABASE_POOL_MAX="10"
```

---

## 6. Fayda & SMS Issues

### Error: `Fayda verification fails`

**Cause:** FAYDA_API_KEY not configured or invalid

**Solution:**
```bash
# For development/testing
FAYDA_USE_MOCK="true"
FAYDA_VERIFICATION_ENABLED="true"

# For production
FAYDA_USE_MOCK="false"
FAYDA_API_KEY="<actual-key-from-fayda.gov.et>"
FAYDA_OIDC_URL="https://oidc.fayda.gov.et"

# Restart
pm2 restart qalnet-backend
```

---

### Error: `SMS not sending`

**Cause:** Africas Talking API key invalid or SMS not configured

**Solution:**
```bash
# Check configuration
cat apps/backend/.env | grep AT_

# For development
ENABLE_DEV_OTP="true"     # Shows OTP in response instead of sending
AT_API_KEY=""             # Leave empty in dev

# For production
AT_API_KEY="<real-key>"
AT_USERNAME="<username>"
AT_SENDER_ID="QALNET"
ENABLE_DEV_OTP="false"

# Restart
pm2 restart qalnet-backend

# Test SMS endpoint
curl -X POST https://api.myekub.com/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+251911000000"}'
```

---

## 7. SSL Certificate Issues

### Error: `SSL_ERROR_CERT_AUTHORITY_INVALID`

**Cause:** Certificate expired or self-signed

**Solution:**
```bash
# Check expiration
curl -vI https://myekub.com 2>&1 | grep "expire"

# Renew certificate
sudo certbot renew

# Force renewal if needed
sudo certbot renew --force-renewal

# Restart nginx
sudo systemctl restart nginx

# Verify new certificate
curl -vI https://myekub.com
```

---

## 8. Disk Space Issues

### Error: `Error: ENOSPC: no space left on device`

**Cause:** Server disk full

**Solution:**
```bash
# Check disk usage
df -h

# Find large files/folders
du -sh /home/app/qalnet/*
du -sh ~/.pm2/logs/*

# Clean PM2 logs older than 30 days
pm2 flush

# Clean npm cache
npm cache clean --force

# Clean old builds
rm -rf apps/backend/dist/*
rm -rf apps/web/.next/*
```

---

## 9. Security Issues

### Warning: `Node modules have vulnerabilities`

**Solution:**
```bash
# Audit dependencies
npm audit

# Fix automatically
npm audit fix

# Or manually update packages
npm update --save
```

---

### Issue: `Rate limiting not working`

**Solution:**
```bash
# Enable rate limiting in apps/backend/.env
RATE_LIMIT_WINDOW="15"      # 15 minutes
RATE_LIMIT_MAX_REQUESTS="100" # 100 requests per window

# For Redis-based rate limiting
REDIS_URL="redis://localhost:6379"

# Restart backend
pm2 restart qalnet-backend
```

---

## 10. Emergency Response

### Everything Down - Quick Recovery

```bash
# 1. Check what's wrong
pm2 status
pm2 logs

# 2. Restart everything
pm2 restart all
pm2 save

# 3. Check if back up
curl https://myekub.com

# 4. If still down, check logs in detail
pm2 logs qalnet-backend --err --lines 100
pm2 logs qalnet-web --err --lines 100

# 5. Nuclear option - full restart
pm2 delete all
pm2 start ecosystem.config.cjs
pm2 save
```

### If Database is Down

```bash
# 1. Restore from backup
psql -d qalnet < /path/to/backup.sql

# 2. Or migrate to new database
# Update DATABASE_URL in .env
# Restart backend
pm2 restart qalnet-backend
```

---

## Support Commands

```bash
# Gather diagnostics
echo "=== PM2 Status ===" && pm2 status
echo "=== Network ===" && netstat -tulpn | grep -E ':(80|443|3001|4000)'
echo "=== Disk ===" && df -h
echo "=== Memory ===" && free -h
echo "=== Logs ===" && pm2 logs --lines 20
```

---

**Need Help?** Check:
1. PM2 logs: `pm2 logs`
2. Nginx error log: `sudo tail -f /var/log/nginx/error.log`
3. Database connectivity
4. Environment variables
5. Firewall rules
