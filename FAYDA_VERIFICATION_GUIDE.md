# Fayda (Ethiopian National ID) Verification Implementation Guide

## Overview

The QalNet platform now includes proper Ethiopian National ID (Fayda) verification during user registration. This guide explains the implementation, testing, and production setup.

## Architecture

### Components

1. **FaydaService** (`src/modules/fayda/fayda.service.ts`)
   - Core service for Fayda ID verification
   - Handles format validation (16 digits)
   - Implements mock data for development
   - Placeholder for real Fayda API integration

2. **FaydaModule** (`src/modules/fayda/fayda.module.ts`)
   - NestJS module that exports FaydaService
   - Imported by AuthModule

3. **AuthService Integration**
   - Updated `verifyFayda()` method in `auth.service.ts`
   - Now calls FaydaService for actual verification
   - Still checks for duplicate registrations using fayda_id_hash

### Flow

```
User Registration
    ↓
[Frontend] verifyFayda(fayda_id) 
    ↓
[Backend] POST /api/v1/auth/verify-fayda
    ↓
[AuthService] verifyFayda(faydaId)
    ├─ Check if already registered (duplicate check)
    ├─ Call FaydaService.verifyFaydaId()
    │  ├─ Validate format (16 digits)
    │  ├─ Check mock database (dev/test)
    │  └─ Call real Fayda API (production)
    ↓
Return { verified: boolean, name?: string }
    ↓
[Frontend] Display result to user
```

## Development / Testing

### Mock Fayda IDs

The following Fayda IDs are available in development (mock data):

| Fayda ID       | Name           | DOB        |
|----------------|----------------|------------|
| 2343234345656789 | John Doe       | 1990-01-15 |
| 1234567890123456 | Jane Smith     | 1985-05-20 |
| 9876543210987654 | Ahmed Hassan   | 1992-08-10 |
| 5555666677778888 | Fatima Mohamed | 1995-03-25 |

### Environment Variables

**Development (.env)**
```
FAYDA_VERIFICATION_ENABLED=true
FAYDA_USE_MOCK=true
NODE_ENV=development
```

**Testing**
```
FAYDA_VERIFICATION_ENABLED=true
FAYDA_USE_MOCK=true
NODE_ENV=test
```

### How to Test

1. **Start the backend:**
   ```bash
   cd QalNet-
   npm run dev
   ```

2. **Test Fayda verification endpoint:**
   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/verify-fayda \
     -H "Content-Type: application/json" \
     -d '{"fayda_id": "2343234345656789"}'
   ```
   
   **Expected response:**
   ```json
   {
     "verified": true,
     "name": "John Doe"
   }
   ```

3. **Test with invalid Fayda ID:**
   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/verify-fayda \
     -H "Content-Type: application/json" \
     -d '{"fayda_id": "1111111111111111"}'
   ```
   
   **Expected response:**
   ```json
   {
     "verified": false,
     "error": "Fayda ID not found or invalid"
   }
   ```

4. **Test format validation:**
   ```bash
   curl -X POST http://localhost:4000/api/v1/auth/verify-fayda \
     -H "Content-Type: application/json" \
     -d '{"fayda_id": "123"}'
   ```
   
   **Expected response (400 Bad Request):**
   ```json
   {
     "statusCode": 400,
     "message": "Fayda ID must be exactly 16 digits (e.g., 2343234345656789)",
     "error": "Bad Request"
   }
   ```

## Production Setup

### Step 1: Obtain Fayda Credentials

Contact the Ethiopian Fayda system administrators to:
- Get API access keys
- Obtain OIDC provider URLs
- Request IP whitelisting if required

### Step 2: Implement Real API Integration

Edit `src/modules/fayda/fayda.service.ts` and implement the `verifyWithFaydaAPI()` method:

```typescript
private async verifyWithFaydaAPI(faydaId: string): Promise<FaydaVerificationResult> {
    try {
        const response = await fetch('https://api.fayda.gov.et/verify', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${process.env.FAYDA_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ fayda_id: faydaId }),
        });

        if (!response.ok) {
            return { verified: false, error: 'Fayda verification failed' };
        }

        const data = await response.json();
        return {
            verified: data.verified,
            name: data.full_name,
        };
    } catch (err) {
        // Handle error
        throw new BadRequestException('Fayda verification service temporarily unavailable');
    }
}
```

### Step 3: Set Environment Variables

**Production (.env.production)**
```
FAYDA_VERIFICATION_ENABLED=true
FAYDA_USE_MOCK=false
FAYDA_OIDC_URL=https://oidc.fayda.gov.et
FAYDA_API_KEY=your-production-api-key
NODE_ENV=production
```

### Step 4: Alternative: OIDC Integration

For OIDC-based verification (recommended):

1. Install dependencies:
   ```bash
   npm install passport-oauth2 openid-client
   ```

2. Create OIDC strategy in `src/modules/fayda/fayda-oidc.strategy.ts`

3. Update AuthModule to use OIDC

### Step 5: Duplicate Registration Prevention

The system prevents duplicate Fayda IDs through:

1. **Hash-based detection** - fayda_id_hash column stores SHA-256 hash
2. **Database constraint** - Unique index on fayda_id_hash
3. **Early verification** - verify-fayda endpoint checks before registration

### Step 6: Testing in Production

1. **Use staging environment first:**
   - Deploy to staging
   - Test with staging Fayda credentials
   - Verify end-to-end flow

2. **Load testing:**
   ```bash
   artillery quick --count 100 --num 10 \
     POST http://your-domain/api/v1/auth/verify-fayda
   ```

3. **Error scenarios:**
   - Network timeout
   - Invalid API key
   - Fayda service down
   - Rate limiting

## Error Handling

### Frontend Error Messages

The frontend displays user-friendly error messages:

| Scenario | Message | Code |
|----------|---------|------|
| Not 16 digits | "Fayda number must be 6-12 digits" | - |
| Empty field | "Fayda number is required" | - |
| Not found in system | "Invalid Fayda ID" | 400 |
| Already registered | "Fayda ID already registered" | 400 |
| Service error | "Unable to verify Fayda ID, try again" | 500 |

### Backend Error Codes

- **400 Bad Request** - Invalid format, duplicate registration, not found
- **401 Unauthorized** - Missing/invalid auth (if required by Fayda)
- **429 Too Many Requests** - Rate limit exceeded
- **500 Server Error** - Fayda service unavailable or API error
- **503 Service Unavailable** - Temporary Fayda outage

## Logging & Monitoring

### Logs

All verification attempts are logged with severity levels:

```typescript
// Successful verification
logger.log(`Mock Fayda verification successful for ${faydaId}`);

// Not found
logger.debug(`Fayda ID not found in mock data: ${faydaId}`);

// Service errors
logger.error(`Fayda API verification error: ${message}`);

// Warnings
logger.warn('Fayda verification disabled - accepting all IDs');
logger.warn('Fayda verification degraded: migration not applied');
```

### Metrics to Monitor (Production)

1. **Verification success rate:** `verified_true_count / total_verifications`
2. **Response time:** Average time for Fayda API call (< 2s target)
3. **Error rate:** Failed verifications
4. **Duplicate detection rate:** IDs already registered

## Security Considerations

1. **Fayda ID Encryption** - Stored encrypted using pgcrypto
2. **Hash for lookups** - SHA-256 hash prevents data exposure
3. **Rate limiting** - Implement rate limiting on verify-fayda endpoint
4. **API key rotation** - Rotate Fayda API keys regularly
5. **Audit logging** - All verification attempts logged with user context
6. **HTTPS only** - Always use HTTPS for Fayda API calls

## Troubleshooting

### Verification always returns `verified: false`

**Check:**
1. Is FaydaService injected in AuthService?
   ```typescript
   constructor(..., private readonly faydaService?: FaydaService)
   ```
2. Is FaydaModule imported in AuthModule?
   ```typescript
   imports: [SmsModule, FaydaModule, ...]
   ```
3. Is FAYDA_VERIFICATION_ENABLED set to true in .env?

### Mock data not working in development

**Fix:**
1. Verify FAYDA_USE_MOCK=true in .env
2. Check NODE_ENV is NOT 'production'
3. Restart backend: `npm run dev`

### Fayda ID format rejection

**Issue:** "Fayda ID must be exactly 16 digits"

**Fix:**
1. Ensure ID has exactly 16 digits
2. No spaces or special characters
3. All numeric (0-9)

### "Fayda ID already registered"

**This is expected** - the system prevents duplicate registrations. Test with a different Fayda ID from the mock database.

## Future Enhancements

1. **Real Fayda API integration** - Implement when credentials available
2. **Biometric verification** - If supported by Fayda
3. **Caching** - Cache verification results for 24h
4. **Analytics** - Track verification patterns
5. **Migration tool** - For existing users without Fayda IDs
6. **Mobile SDK** - If Fayda provides native verification

## Files Modified

- `src/modules/auth/auth.service.ts` - Updated verifyFayda() to use FaydaService
- `src/modules/auth/auth.module.ts` - Added FaydaModule import
- `src/modules/fayda/fayda.service.ts` - NEW - Core verification service
- `src/modules/fayda/fayda.module.ts` - NEW - NestJS module
- `apps/backend/.env` - Added Fayda configuration

## References

- Fayda Documentation: https://fayda.gov.et/developer
- NestJS Dependency Injection: https://docs.nestjs.com/providers
- Ethiopian ID Format: https://fayda.gov.et/id-format
