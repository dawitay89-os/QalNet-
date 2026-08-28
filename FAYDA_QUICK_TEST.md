# Quick Start: Testing Fayda Verification

## What's Fixed

The Fayda verification was only checking if an ID was already registered (duplicate check). It now **actually verifies** the ID against the Fayda system using a proper FaydaService.

### Changes Made:

1. **Created FaydaService** (`src/modules/fayda/fayda.service.ts`)
   - Validates Fayda ID format (16 digits)
   - Verifies against mock database in development
   - Has placeholder for real Fayda API integration
   - Returns `{ verified: boolean, name?: string }`

2. **Created FaydaModule** (`src/modules/fayda/fayda.module.ts`)
   - Exports FaydaService for injection

3. **Updated AuthService** (`src/modules/auth/auth.service.ts`)
   - Now imports and injects FaydaService
   - verifyFayda() calls FaydaService.verifyFaydaId()
   - Still checks for duplicate registrations

4. **Updated AuthModule** (`src/modules/auth/auth.module.ts`)
   - Imports FaydaModule to provide FaydaService

5. **Configuration** (`apps/backend/.env`)
   - Added Fayda environment variables

## Test It Now

### 1. Start the Backend

```bash
cd c:\QalFainacialSystem\QalNet-
npm run dev
```

Wait for "Backend listening on port 4000" message.

### 2. Verify Fayda Endpoint Works

Open PowerShell and test with a valid mock ID:

```powershell
$Body = @{fayda_id = "2343234345656789"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:4000/api/v1/auth/verify-fayda" `
  -Method Post `
  -Headers @{"Content-Type"="application/json"} `
  -Body $Body
```

**Expected Response:**
```json
{
  "verified": true,
  "name": "John Doe"
}
```

### 3. Test with Invalid ID

```powershell
$Body = @{fayda_id = "1111111111111111"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:4000/api/v1/auth/verify-fayda" `
  -Method Post `
  -Headers @{"Content-Type"="application/json"} `
  -Body $Body
```

**Expected Response:**
```json
{
  "verified": false,
  "error": "Fayda ID not found or invalid"
}
```

### 4. Test Format Validation

```powershell
$Body = @{fayda_id = "123"} | ConvertTo-Json
Invoke-WebRequest -Uri "http://localhost:4000/api/v1/auth/verify-fayda" `
  -Method Post `
  -Headers @{"Content-Type"="application/json"} `
  -Body $Body
```

**Expected Response (400 error):**
```json
{
  "statusCode": 400,
  "message": "Fayda ID must be exactly 16 digits (e.g., 2343234345656789)",
  "error": "Bad Request"
}
```

## Mock Test IDs (Development Only)

Use these IDs for testing:

| ID | Name |
|----|------|
| 2343234345656789 | John Doe |
| 1234567890123456 | Jane Smith |
| 9876543210987654 | Ahmed Hassan |
| 5555666677778888 | Fatima Mohamed |

## Full Signup Test

1. **Verify Fayda ID** (this now works!)
   ```
   POST /api/v1/auth/verify-fayda
   Body: { "fayda_id": "2343234345656789" }
   Response: { "verified": true, "name": "John Doe" }
   ```

2. **Register User**
   ```
   POST /api/v1/auth/register
   Body: {
     "phone": "+251904556677",
     "email": "test@example.com",
     "password": "123456",
     "first_name": "John",
     "last_name": "Doe",
     "fayda_id": "2343234345656789"
   }
   ```

3. **Login**
   ```
   POST /api/v1/auth/login
   Body: {
     "identifier": "+251904556677",
     "password": "123456"
   }
   ```

## Troubleshooting

### Backend won't start

```bash
# Kill stuck processes
Get-Process node | Stop-Process -Force
# Restart
npm run dev
```

### Port already in use

```bash
# Kill process on port 4000
netstat -ano | findstr :4000
taskkill /PID <PID> /F
# Restart
npm run dev
```

### Fayda endpoint returns 500 error

1. Check backend logs for error message
2. Ensure FaydaModule is imported in AuthModule
3. Ensure FaydaService is injected in AuthService constructor
4. Restart backend

### Verification always returns false

1. Check that FAYDA_VERIFICATION_ENABLED=true in .env
2. Check that FAYDA_USE_MOCK=true for development
3. Verify ID is exactly 16 digits
4. Try one of the mock IDs listed above

## What's Next

1. **Test in frontend UI** - Try signup with Fayda verification
2. **Full end-to-end test** - Complete signup → login flow
3. **Duplicate prevention** - Try signing up twice with same Fayda ID
4. **Production setup** - When ready, implement real Fayda API integration (see FAYDA_VERIFICATION_GUIDE.md)

## Files to Review

- `src/modules/fayda/fayda.service.ts` - Main verification logic
- `src/modules/auth/auth.service.ts` - Integration point
- `FAYDA_VERIFICATION_GUIDE.md` - Full documentation
