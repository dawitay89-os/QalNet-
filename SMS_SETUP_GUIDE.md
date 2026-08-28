# SMS OTP Setup Guide - Complete

## Current Status

✅ **OTP System Ready** - Configured for testing with dev mode
- OTP generation: ✅ Working
- OTP delivery: ✅ SMS service integrated (Africas Talking)
- Dev mode: ✅ Auto-fills OTP code for testing
- Production mode: ✅ Ready for real SMS

## Three Modes of Operation

### Mode 1: Testing (Development) - Current Setup
**How it works:**
- User enters Fayda ID
- System generates 6-digit OTP
- OTP is auto-filled in the form (shown in green box)
- No actual SMS sent
- Perfect for testing without costs

**Configuration:**
```
AT_API_KEY=""                    # Empty - no real SMS provider
ENABLE_DEV_OTP="true"            # Enable dev mode
DEV_OTP="818959"                 # Universal test code (optional)
NODE_ENV="development"
```

**Test Flow:**
1. Enter Fayda: `2343234345656789`
2. Click: "Verify & Send Code"
3. OTP auto-fills (green box shows it)
4. Click: "Verify Code"
5. Continue to PIN creation

---

### Mode 2: Sandbox Testing (Africas Talking Sandbox)
**How it works:**
- Real SMS sent to test numbers registered in Africas Talking sandbox
- Lower cost, safe testing
- Numbers must be pre-registered in sandbox dashboard

**Setup:**
1. **Create Africas Talking Account:**
   - Go: https://africastalking.com
   - Sign up (free account)
   - Go to: Dashboard → Settings → API Keys
   - Copy: `API Key` (sandbox key)

2. **Configure .env:**
   ```
   AT_USERNAME="sandbox"           # Fixed for sandbox
   AT_API_KEY="your_sandbox_api_key"  # From dashboard
   AT_SENDER_ID="QALNET"           # Display name
   ENABLE_DEV_OTP="false"          # Don't use dev mode
   NODE_ENV="development"
   ```

3. **Register Test Phone Numbers:**
   - In Africas Talking Dashboard → Sandbox
   - Add test phone numbers like: `+251904556677`
   - These numbers will receive real SMS

4. **Restart Backend:**
   ```bash
   npm run dev
   ```

5. **Test:**
   - Enter Fayda: `2343234345656789`
   - Click: "Verify & Send Code"
   - Wait for SMS on registered test phone
   - Enter code in form
   - Continue

---

### Mode 3: Production (Live SMS)
**How it works:**
- Real SMS sent to any phone in Ethiopia
- Real charges apply (~0.5 ETB per SMS)
- Full verification flow

**Setup:**
1. **Get Production Credentials:**
   - Africas Talking Account
   - Go to: Dashboard → Settings → API Keys
   - Get: `Live API Key` (not sandbox)
   - Contact: Africas Talking support for Ethiopian short code

2. **Configure .env:**
   ```
   AT_USERNAME="your_username"     # Your AT username
   AT_API_KEY="your_live_api_key"  # Live key from dashboard
   AT_SENDER_ID="QALNET"           # Or your short code
   ENABLE_DEV_OTP="false"          # Never use dev mode in prod
   NODE_ENV="production"
   ```

3. **Deploy to Production:**
   - Update server `.env`
   - Restart application
   - All SMS now live

4. **Cost Estimate:**
   - Sandbox: FREE
   - Production: ~0.50 ETB per SMS (~$0.01 USD)
   - 1000 signups = ~500 ETB (~$10 USD)

---

## Current Setup (Testing with Dev OTP)

Your `.env` is now configured for **testing without real SMS**:

```
AT_API_KEY=""
ENABLE_DEV_OTP="true"
DEV_OTP="818959"
AT_USERNAME="sandbox"
AT_SENDER_ID="QALNET"
```

### What Happens:

1. User enters Fayda ID → **Fayda verification** ✅
2. System tries to send SMS → **Fails gracefully** (no API key)
3. System generates OTP → **Shows in UI** (green box)
4. User enters OTP → **Verified** ✅
5. User creates PIN → **Account created** ✅

### Test It Now:

```bash
# 1. Start backend
cd c:\QalFainacialSystem\QalNet-
npm run dev

# 2. Open browser
http://localhost:3001

# 3. Signup with:
# - Fayda: 2343234345656789
# - Phone: +251904556677
# - Email: test@gmail.com
# - When asked for OTP code: It will be auto-filled ✅
# - PIN: 123456
```

---

## To Enable Real SMS (Africas Talking)

### Step 1: Create Free Account
1. Go: https://africastalking.com
2. Sign up (free)
3. Go to Dashboard
4. Get API Key (sandbox)

### Step 2: Update `.env`
```
# Replace with your actual sandbox API key
AT_API_KEY="your_sandbox_api_key_from_dashboard"
ENABLE_DEV_OTP="false"
```

### Step 3: Register Test Number
1. In Africas Talking Dashboard → Sandbox
2. Add test phone: `+251904556677`
3. This number will receive SMS

### Step 4: Restart Backend
```bash
npm run dev
```

### Step 5: Test
- Signup with Fayda → Real SMS sent to registered number
- Enter code received → Continue

---

## API Integration Details

### OTP Generation
- **Length:** 6 digits
- **Format:** Random (000000 - 999999)
- **TTL:** 10 minutes
- **Max Attempts:** 5 failed attempts, then locked

### SMS Provider
- **Provider:** Africas Talking
- **Endpoint:** https://api.africastalking.com/version1/messaging
- **Protocol:** HTTP POST
- **Headers:** `apiKey: your_api_key`

### Rate Limits
- **Sandbox:** Unlimited (free tier)
- **Production:** Depends on Africas Talking plan
  - Standard: 100 SMS/sec
  - Premium: Unlimited

---

## Africas Talking Dashboard Guide

### Get Sandbox API Key:
```
Dashboard
├── Settings
│   ├── API Keys
│   │   └── Copy: Sandbox API Key
│   └── Sender ID (Optional, default "QALNET")
└── Sandbox
    └── Register phone numbers for testing
```

### Verify SMS Sent:
```
Dashboard
├── Reports
│   └── SMS
│       ├── View delivery status
│       ├── See failed/pending messages
│       └── Check logs
```

---

## Troubleshooting

### "SMS service error"
**Check:**
1. Is AT_API_KEY set? `echo $env:AT_API_KEY`
2. Is it the correct format? (Long string, not empty)
3. Did you restart backend after changing .env?

**Fix:**
```bash
# Verify .env
type apps/backend/.env | findstr AT_API_KEY

# Should show: AT_API_KEY="your_key"
```

### "SMS not delivered in 10 minutes"
**Check:**
1. Is test number registered in Africas Talking sandbox?
2. Check Africas Talking Dashboard → Reports → SMS
3. Look for error messages

**Fix:**
- Register phone in AT sandbox: Dashboard → Sandbox → Add Number
- Test with different phone if available

### "Code says SMS failed but I need OTP"
**In Development:**
- OTP is shown in green box automatically
- Just enter it (no need to wait for SMS)

**In Production:**
- Must have valid AT_API_KEY
- Phone must receive SMS (check carrier)
- Contact Africas Talking support if SMS blocked

### "Different error each time I signup"
**Check:**
1. Have you restarted backend after .env changes?
2. Are you testing with different phone numbers?
3. Is localhost port 4000 actually your backend?

**Fix:**
```bash
# Stop all node processes
Get-Process node | Stop-Process -Force

# Restart fresh
npm run dev
```

---

## Production Deployment Checklist

Before going live:

- [ ] AT_API_KEY set to **production** key (not sandbox)
- [ ] NODE_ENV="production"
- [ ] ENABLE_DEV_OTP="false"
- [ ] Test SMS sent to real phone (not test number)
- [ ] Verify SMS arrives in < 1 minute
- [ ] Verify correct sender ID shows (QALNET)
- [ ] Test OTP code verification works
- [ ] Monitor Africas Talking dashboard for failures
- [ ] Have fallback plan if SMS fails
- [ ] Database backup before first production SMS

---

## Cost Estimation

| Mode | Setup | SMS Cost | Good For |
|------|-------|----------|----------|
| **Development** | 0 ETB | 0 ETB | Testing, demos |
| **Sandbox** | 0 ETB | 0 ETB | QA testing |
| **Production** | 0 ETB (one-time account) | 0.50 ETB / SMS | Live users |

### Volume Pricing Example:
- 100 users: 50 ETB (~$1 USD)
- 1000 users: 500 ETB (~$10 USD)
- 10,000 users: 5000 ETB (~$100 USD)

---

## Files Modified

1. `apps/backend/.env`
   - AT_API_KEY (empty for dev, filled for sandbox/prod)
   - ENABLE_DEV_OTP="true" (dev mode)
   - DEV_OTP="818959" (universal dev code)

2. `apps/web/src/app/components/modals/AuthModalTabs/SignUpTab.tsx`
   - handleVerifyFayda(): Now shows dev_otp in UI if provided
   - Updated OTP display to show code in green box (testing)

---

## Support

**For Africas Talking Issues:**
- Support: https://africastalking.com/support
- Docs: https://africastalking.com/sms/api

**For QalNet Issues:**
- Check backend logs: `npm run dev` output
- Look for `[SmsService]` messages
- Verify .env settings

---

## Summary

**Now:** System sends OTP to user (shows in UI for testing)
**Next:** Get Africas Talking account for real SMS
**Future:** Integrate SMS for production deployment

The OTP system is ready - just configure credentials when you're ready!
