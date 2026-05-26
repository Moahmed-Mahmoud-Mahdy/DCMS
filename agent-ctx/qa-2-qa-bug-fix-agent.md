# Task qa-2: Fix CRITICAL bug - DOCTOR login currentClinicId remains null

## Status: COMPLETED

## Summary
Fixed the critical bug where DOCTOR users logging in had `currentClinicId` set to `null`, causing all clinic-specific API calls to fail.

## Files Modified
1. `/src/app/api/auth/login/route.ts` - Added clinicId for DOCTOR role at login
2. `/src/stores/auth-store.ts` - Added _hydrateClinicId() safety mechanism for post-hydration fix
3. `/src/types/index.ts` - Extended AuthUser type with clinics, doctorId, specialty, licenseNo, clinic fields
4. `/src/components/patients/patients-page.tsx` - Added null currentClinicId fallback UI
5. `/src/components/appointments/appointments-page.tsx` - Added null currentClinicId fallback UI
6. `/src/components/services/services-page.tsx` - Added null currentClinicId fallback UI
7. `/src/components/employees/employees-page.tsx` - Added null currentClinicId fallback UI
8. `/src/components/inventory/inventory-page.tsx` - Added null currentClinicId fallback UI
9. `/src/components/finance/finance-page.tsx` - Added null currentClinicId fallback UI
10. `/src/components/layout/header.tsx` - Fixed clinic selector for DOCTOR users

## Key Changes
- Login API now sets `clinicId` for DOCTOR role (first active clinic)
- Auth store has hydration safety mechanism for persisted state
- All 6 clinic-specific pages show Arabic fallback message when no clinic selected
- Header clinic selector uses auth store clinics (immediate) with API fallback
- Selector shows for any number of clinics (not just >1), and on mobile

## Verification
- `bun run lint` passes with zero errors
- Dev server compiles and serves successfully
