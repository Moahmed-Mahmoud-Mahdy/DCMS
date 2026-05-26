# Task 4 - Auth Store Developer

## Task
Create auth store (Zustand) and auth hooks for the frontend.

## Files Created

### 1. `/src/stores/auth-store.ts`
- Zustand store with `persist` middleware
- State: `token`, `user`, `isAuthenticated`, `currentClinicId`
- Actions: `setAuth`, `setUser`, `setCurrentClinic`, `logout`
- Persists to localStorage under key `dcms-auth`
- `setAuth` auto-sets `currentClinicId` from user's `clinicId` (for employees)

### 2. `/src/hooks/use-auth.ts`
- `useLogin()` - mutation calling `/api/auth/login`, sets auth on success
- `useCurrentUser()` - query calling `/api/auth/me`, enabled only when token exists
- `useChangePassword()` - mutation calling `/api/auth/change-password`
- `useLogout()` - mutation calling `/api/auth/logout`, clears store & query cache

### 3. `/src/hooks/use-permissions.ts`
- 34 permissions defined across 9 modules (patients, appointments, finance, inventory, employees, clinics, services, reports, settings)
- SUPER_ADMIN and DOCTOR get all permissions
- EMPLOYEE gets permissions from their role assignment
- Helper functions: `hasPermission`, `hasAnyPermission`, `hasAllPermissions`, `canAccessModule`

## Verification
- `bun run lint` passed with zero errors
