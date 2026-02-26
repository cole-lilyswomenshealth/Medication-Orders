# Automation Project Notes

## Project Type
Next.js application with Clerk authentication

## ⚠️ CRITICAL - DATABASE SEPARATION ⚠️

### 🔴 PRODUCTION DATABASE (DO NOT TOUCH - LIVE DATA)
**URL**: https://hrcolrcxlonvnnpvlgem.supabase.co
**Dashboard**: https://supabase.com/dashboard/project/hrcolrcxlonvnnpvlgem
**Status**: LIVE - Contains critical production data
**Usage**: Used by live Vercel deployment only

**Production Keys** (DO NOT use locally):
- Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyY29scmN4bG9udm5ucHZsZ2VtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTI4MjQxMDksImV4cCI6MjA2ODQwMDEwOX0.YyQXnuFUcMkdjhh_Y_b3ew_dwF5PdK9yWMmB29zIiQI
- Service Role Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyY29scmN4bG9udm5ucHZsZ2VtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MjgyNDEwOSwiZXhwIjoyMDY4NDAwMTA5fQ.zd-nUwTtd32TpfoQMZmPJL7jQPNEDkuzB7PKW0wImKI

### 🟢 DEVELOPMENT DATABASE (Safe to test with)
**URL**: https://tagyiafmmagmzgeyindt.supabase.co
**Dashboard**: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt
**Status**: DEV - Safe for local testing
**Usage**: Used for local development only (localhost:3000)

**Dev Keys** (Currently in .env.local):
- Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhZ3lpYWZtbWFnbXpnZXlpbmR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyNzIxOTIsImV4cCI6MjA4Njg0ODE5Mn0.OW73wIst6Gnpb89yt_P3lxWOpAhlBdemF6N1oXqE_zo
- Service Role Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhZ3lpYWZtbWFnbXpnZXlpbmR0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTI3MjE5MiwiZXhwIjoyMDg2ODQ4MTkyfQ.EXukXj5bW_Hmoo3I4iQL3_jBNlh3vCs44xMIYdK_uhc

**Setup Instructions for Dev Database**:
1. Go to: https://supabase.com/dashboard/project/tagyiafmmagmzgeyindt/editor
2. Click "SQL Editor" → "New query"
3. Copy contents from `database-schema.sql` file
4. Paste and click "Run"

## Clerk API Keys (Same for both environments)

### Publishable Key (Client-side)
```
pk_test_dG9sZXJhbnQtYWlyZWRhbGUtNTkuY2xlcmsuYWNjb3VudHMuZGV2JA
```

### Secret Key (Server-side)
```
sk_test_h9Lay44ZtTOEB0cQQ5CUjpBTHN6ZGGZo79kc07e6Gp
```

## MX Merchant API (Same for both environments)
- Consumer Key: UMOfudB0K4BUtRXumkUywASa
- Consumer Secret: N97WGrcx2+zJsoBwqj09bIgyC40=
- Environment: production

## Current .env.local Configuration
Currently pointing to: **DEVELOPMENT DATABASE** ✅

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_dG9sZXJhbnQtYWlyZWRhbGUtNTkuY2xlcmsuYWNjb3VudHMuZGV2JA
CLERK_SECRET_KEY=sk_test_h9Lay44ZtTOEB0cQQ5CUjpBTHN6ZGGZo79kc07e6Gp
NEXT_PUBLIC_SUPABASE_URL=https://tagyiafmmagmzgeyindt.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhZ3lpYWZtbWFnbXpnZXlpbmR0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzEyNzIxOTIsImV4cCI6MjA4Njg0ODE5Mn0.OW73wIst6Gnpb89yt_P3lxWOpAhlBdemF6N1oXqE_zo
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRhZ3lpYWZtbWFnbXpnZXlpbmR0Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MTI3MjE5MiwiZXhwIjoyMDg2ODQ4MTkyfQ.EXukXj5bW_Hmoo3I4iQL3_jBNlh3vCs44xMIYdK_uhc
MX_MERCHANT_CONSUMER_KEY=UMOfudB0K4BUtRXumkUywASa
MX_MERCHANT_CONSUMER_SECRET=N97WGrcx2+zJsoBwqj09bIgyC40=
MX_MERCHANT_ENVIRONMENT=production
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Deployment Workflow
- Local development uses DEV database (tagyiafmmagmzgeyindt)
- Deploy to Vercel uses PRODUCTION database (hrcolrcxlonvnnpvlgem)
- Vercel environment variables must be set to PRODUCTION keys
- Never deploy without verifying which database is configured
