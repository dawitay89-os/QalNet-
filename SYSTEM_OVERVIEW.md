# 📋 Complete QalNet System Overview

## What is QalNet?

**QalNet** is a digital platform for managing **Equbs** (also called **Edir**, **Rotating Savings Groups**, or **Tontines**).

### Simple Explanation:
Imagine 10 friends who each want to save ETB 3,000. Instead of saving individually:
- They form an Equb group
- Each person contributes ETB 3,000 to a shared pot monthly
- One person receives the full pot each month
- After 10 months, everyone has saved ETB 30,000
- Plus, members can bid for early access by offering a discount

**QalNet automates this entire process digitally.**

---

## Core Features

### 👥 User Management
- ✅ Registration with Ethiopian Fayda ID verification
- ✅ Login with JWT authentication
- ✅ PIN/Password management
- ✅ Two-factor authentication (TOTP)
- ✅ Profile customization
- ✅ KYC (Know Your Customer) verification

### 💰 Equb (Group) Management
- ✅ Create new Equb groups
- ✅ Join existing Equbs
- ✅ Browse curated Equb formats/templates
- ✅ View group members and their status
- ✅ Track contribution rounds
- ✅ Monitor payment history

### 💳 Payments & Wallet
- ✅ Wallet balance management
- ✅ Deposit money into wallet
- ✅ Withdraw from wallet
- ✅ Pay contributions via wallet or direct payment
- ✅ Integration with Chapa payment gateway
- ✅ Support for Telebirr and other payment methods

### 🎯 Bidding & Auction System
- ✅ Members can bid for early payout
- ✅ Discount bidding mechanism
- ✅ Automatic winner selection
- ✅ Fair round rotation

### 📱 Communications
- ✅ SMS notifications for payments due
- ✅ Welcome messages on joining
- ✅ Payment confirmations
- ✅ In-app notifications
- ✅ Support via Africas Talking SMS

### 🛡️ Admin Dashboard
- ✅ User management
- ✅ Equb group administration
- ✅ Transaction monitoring
- ✅ Financial reporting
- ✅ System analytics
- ✅ KYC/AML compliance

---

## Technology Stack

```
┌─────────────────────────────────────────────────┐
│              QalNet Architecture                 │
├─────────────────────────────────────────────────┤
│                                                  │
│  Frontend Layer (User Interface)                │
│  ├─ Next.js 16 (React framework)               │
│  ├─ TypeScript (type-safe)                     │
│  ├─ Tailwind CSS (styling)                     │
│  └─ Runs on port 3001                          │
│                                                  │
│  Backend Layer (API & Logic)                    │
│  ├─ NestJS (Node.js framework)                 │
│  ├─ TypeScript                                 │
│  ├─ RESTful API endpoints                      │
│  └─ Runs on port 4000                          │
│                                                  │
│  Data Layer (Storage)                           │
│  ├─ PostgreSQL (Primary database)              │
│  ├─ Redis (Caching & sessions)                 │
│  └─ Row-Level Security (RLS) enabled           │
│                                                  │
│  External Integrations                          │
│  ├─ Fayda OIDC (ID verification)               │
│  ├─ Chapa API (payments)                       │
│  ├─ Africas Talking (SMS)                      │
│  └─ Telebirr (mobile payments)                 │
│                                                  │
└─────────────────────────────────────────────────┘
```

### Tech Details

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Frontend** | Next.js 16 | Web UI for users |
| **Backend** | NestJS | API server |
| **Language** | TypeScript | Type-safe code |
| **Database** | PostgreSQL | Persistent storage |
| **Cache** | Redis | Session & performance |
| **Auth** | JWT + TOTP | Security |
| **Payments** | Chapa | Payment processing |
| **SMS** | Africas Talking | Notifications |
| **ID Verification** | Fayda OIDC | User identity |
| **Deployment** | PM2 | Process management |

---

## User Flows

### 1. Registration Flow

```
New User
    ↓
Enter Phone Number
    ↓
Verify with Fayda ID (16 digits)
    ↓
Fayda Verification Status:
├─ ✅ Verified → Proceed
└─ ❌ Not Found → Show Error
    ↓
Receive OTP via SMS
    ↓
Enter OTP Code
    ↓
Create PIN (4-8 digits)
    ↓
Account Created ✅
    ↓
Login & Dashboard
```

### 2. Joining an Equb Flow

```
User Logged In
    ↓
Browse Available Equbs
    ↓
View Equb Details:
├─ Format name (e.g., "Daily 300 ETB")
├─ Contribution amount
├─ Number of rounds
├─ Current members
└─ Join button
    ↓
Click "Join"
    ↓
System creates new Circle
    ↓
User added as member
    ↓
Welcome notification sent
    ↓
Redirected to Equb Dashboard ✅
    ↓
Can now:
├─ Make contributions
├─ View payment schedule
├─ See other members
└─ Place bids
```

### 3. Payment Flow

```
User Needs to Pay
    ↓
View Payment Due
    ↓
Select Payment Method:
├─ Wallet (if has balance)
├─ Chapa (card payment)
└─ Telebirr (mobile money)
    ↓
Enter Amount & Details
    ↓
Confirm Transaction
    ↓
Payment Processing...
    ↓
Success ✅ OR Failure ❌
    ↓
SMS Notification Sent
    ↓
Transaction Recorded
```

---

## Key Concepts Explained

### 🔄 Equb (Rotating Savings Group)

**What:** A group of people saving together, taking turns to receive the full pot.

**Example:** 10 members × ETB 3,000 per month = ETB 30,000 total pot
- Month 1: Member A gets ETB 30,000
- Month 2: Member B gets ETB 30,000
- Month 3: Member C gets ETB 30,000
- ... and so on

### 💰 Format (Equb Template)

Pre-configured Equb specifications that users can join:
- Example: "Daily 300 ETB for 60 rounds"
- Multiple formats available for different budgets
- Admin-managed

### 🎯 Round

One cycle of the Equb process:
- All members contribute in this round
- One member receives the payout
- Tracks who received money and when

### 🏆 Bidding/Auction

Members can bid for early access to the pot:
- Offer a discount (e.g., "I'll take ETB 25,000 instead of 30,000")
- The discount is split among other members
- Fair mechanism to decide who gets paid first

### ✅ Membership Status

- **Pending:** Waiting for admin approval
- **Active:** Full member, can contribute
- **Inactive:** Left the group
- **Completed:** Received payout

---

## User Roles

### 👤 Participant (Regular Member)
- Join Equbs
- Make contributions
- Receive payouts
- View transaction history
- Place bids

### 👨‍💼 Host (Group Admin)
- Create Equbs
- Approve/reject members
- Manage group settings
- View member details
- Trigger payouts

### 🔐 Admin (Platform Admin)
- Manage all users
- Monitor all Equbs
- View financial reports
- System configuration
- Compliance & audit

---

## Security Features

### Authentication
- ✅ JWT tokens (stateless)
- ✅ Secure password hashing (Argon2)
- ✅ Two-factor authentication (TOTP)
- ✅ Session management

### Authorization
- ✅ Role-based access control (RBAC)
- ✅ Row-level security (RLS) in database
- ✅ API endpoint protection
- ✅ Resource ownership validation

### Data Protection
- ✅ HTTPS/SSL encryption
- ✅ Database encryption at rest
- ✅ Secure password storage
- ✅ CSRF protection
- ✅ Rate limiting

### Compliance
- ✅ KYC verification
- ✅ Audit logging
- ✅ Transaction monitoring
- ✅ Data privacy

---

## Deployment Options

### Development (QalNet - Local)
```
Your Computer
├─ Frontend: http://localhost:3001
├─ Backend: http://localhost:4000
├─ Database: Local PostgreSQL
└─ Redis: Local Redis
```

**Perfect for:**
- Learning the system
- Development & testing
- Bug fixes
- New feature development

### Production (MyEkub - Cloud)
```
Cloud Server (AWS/DigitalOcean)
├─ Frontend: https://myekub.com
├─ Backend: https://api.myekub.com
├─ Database: Neon PostgreSQL (cloud)
├─ Redis: Cloud or local
├─ SSL: Let's Encrypt
└─ Manager: PM2
```

**Perfect for:**
- Live users
- Real transactions
- 24/7 availability
- Scalable operations

---

## Data Flow Diagram

```
User Browser
    ↓
[Frontend - Next.js]
├─ User Interface
├─ Form validation
├─ Client-side caching
└─ Sends API requests
    ↓
[Nginx Reverse Proxy]
├─ HTTPS termination
├─ Load balancing
└─ Routing
    ↓
[Backend - NestJS]
├─ Authentication
├─ Business logic
├─ Validation
└─ API endpoints
    ↓
[Database - PostgreSQL]
├─ User data
├─ Equb data
├─ Transactions
├─ Audit logs
└─ Row-level security
    ↓
[Cache - Redis]
├─ Session storage
├─ Frequently accessed data
└─ Rate limiting
    ↓
[External Services]
├─ Fayda (ID verification)
├─ Chapa (payments)
└─ Africas Talking (SMS)
```

---

## API Endpoints Overview

### Authentication
- `POST /auth/register` - New user registration
- `POST /auth/login` - User login
- `POST /auth/verify-fayda` - Verify Fayda ID
- `POST /auth/send-otp` - Send OTP code
- `POST /auth/verify-otp` - Verify OTP

### Equbs
- `GET /equbs` - List all equbs
- `POST /equbs` - Create new equb
- `POST /equbs/:id/join` - Join equb
- `GET /equbs/:id` - Get equb details

### Payments
- `POST /payments/checkout` - Initiate payment
- `GET /wallets/me` - View wallet
- `POST /wallets/deposit` - Add to wallet
- `POST /wallets/withdraw` - Withdraw from wallet

### Admin
- `GET /admin/stats` - Platform statistics
- `GET /admin/users` - Manage users
- `GET /admin/equbs` - Manage equbs
- `GET /admin/transactions` - View transactions

---

## Performance Metrics

### Target Performance
- Page load: < 3 seconds
- API response: < 500ms
- Database query: < 100ms
- Uptime: 99.9%
- Concurrent users: 1000+

### Optimization Strategies
- Redis caching
- Database indexing
- Connection pooling
- Code splitting (frontend)
- CDN (optional)

---

## Development Team Guidelines

### When Working on QalNet (Local):

**Start development:**
```bash
cd c:\QalFainacialSystem\QalNet-
npm run dev
```

**Access:**
- Frontend: http://localhost:3001
- Backend: http://localhost:4000

**Test features:**
- Use mock Fayda data (any 16-digit number)
- OTP shows in green box (no SMS needed)
- Use test payment credentials

### When Deploying to MyEkub (Production):

**Build for production:**
```bash
npm run build
```

**Deploy:**
```bash
pm2 start ecosystem.config.cjs
```

**Access:**
- Frontend: https://myekub.com
- Backend: https://api.myekub.com

**Real integrations:**
- Fayda OIDC (real ID verification)
- Africas Talking (real SMS)
- Chapa (real payments)

---

## Common Tasks

### Add New Feature
1. Develop in QalNet (local)
2. Test thoroughly
3. Commit to Git
4. Deploy to MyEkub (production)

### Fix a Bug
1. Reproduce in QalNet
2. Debug and test
3. Commit fix
4. Deploy update to MyEkub

### Monitor System
```bash
# Check backend status
pm2 status

# View logs
pm2 logs qalnet-backend

# Monitor performance
pm2 monit
```

### Backup Data
```bash
# PostgreSQL backup
pg_dump $DATABASE_URL > backup.sql

# Restore from backup
psql $DATABASE_URL < backup.sql
```

---

## Troubleshooting Quick Reference

| Issue | Location | Solution |
|-------|----------|----------|
| Backend won't start | Terminal | Check `.env` variables |
| Frontend blank page | Browser console | Check API URL |
| SMS not sending | Backend logs | Check Africas Talking key |
| Payment fails | Browser network tab | Check Chapa credentials |
| Database connection | Backend logs | Check connection string |
| SSL error | Nginx logs | Check certificate expiry |

---

## Next Steps

1. **Understand the System** ← You are here
2. **Run Locally** - `npm run dev` and test features
3. **Deploy to Production** - Follow DEPLOYMENT_GUIDE.md
4. **Monitor Live** - Set up monitoring and backups
5. **Scale & Improve** - Gather user feedback and enhance

---

## Resources

- 📄 **DEPLOYMENT_GUIDE.md** - How to deploy to myekub.com
- ✅ **DEPLOYMENT_CHECKLIST.md** - Pre/post deployment tasks
- 🔧 **DEPLOYMENT_TROUBLESHOOTING.md** - Common issues & fixes
- 🔄 **QALNET_VS_MYEKUB_COMPARISON.md** - Development vs Production

---

## Support & Contacts

- **Questions about system?** Check README.md in project root
- **Deployment help?** Follow DEPLOYMENT_GUIDE.md
- **Stuck on an issue?** Check DEPLOYMENT_TROUBLESHOOTING.md
- **Code changes?** Create PR and request review

---

**QalNet: Making Equbs digital, transparent, and scalable!** 🚀
