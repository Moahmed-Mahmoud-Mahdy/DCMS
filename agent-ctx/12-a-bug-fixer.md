# Task 12-a: Fix infinite re-render bug

## Summary

Fixed the `useState(x)[0]` anti-pattern in all 7 files. This pattern stored only the initial value and never updated it, causing `if (x !== prevX)` to ALWAYS be true when x is an object (since objects are compared by reference), triggering `setState` on every render → infinite loop.

## Fix Applied

For each file, the following transformation was applied:

**Before:**
```ts
const prevX = useState(x)[0]
if (x !== prevX) {
  if (x) { setForm({...}) }
  else { setForm({...}) }
}
```

**After:**
```ts
const [prevX, setPrevX] = useState(x)
const [prevOpen, setPrevOpen] = useState(open)
if (x !== prevX || (open && !prevOpen)) {
  setPrevX(x)
  setPrevOpen(open)
  if (x) { setForm({...}) }
  else { setForm({...}) }
}
if (!open && prevOpen) {
  setPrevOpen(false)
}
```

## Files Modified

1. `src/components/employees/employees-page.tsx` - Fixed `prevEmployee`
2. `src/components/inventory/inventory-page.tsx` - Fixed `prevItem`
3. `src/components/clinics/clinics-page.tsx` - Fixed `prevClinic`
4. `src/components/services/services-page.tsx` - Fixed `prevService`
5. `src/components/appointments/appointments-page.tsx` - Fixed `prevAppointment`
6. `src/components/admin/users-page.tsx` - Fixed `prevUser`
7. `src/components/admin/doctors-page.tsx` - Fixed `prevDoctor`

## Verification

- `bun run lint` passed with zero errors after all fixes.
