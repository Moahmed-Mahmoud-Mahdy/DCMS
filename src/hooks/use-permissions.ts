'use client'

import { useAuthStore } from '@/stores/auth-store'

const SUPER_ADMIN_PERMISSIONS = [
  'patients.create',
  'patients.read',
  'patients.update',
  'patients.delete',
  'patients.archive',
  'appointments.create',
  'appointments.read',
  'appointments.update',
  'appointments.delete',
  'appointments.cancel',
  'finance.create',
  'finance.read',
  'finance.update',
  'finance.delete',
  'inventory.create',
  'inventory.read',
  'inventory.update',
  'inventory.delete',
  'employees.create',
  'employees.read',
  'employees.update',
  'employees.delete',
  'clinics.create',
  'clinics.read',
  'clinics.update',
  'clinics.delete',
  'services.create',
  'services.read',
  'services.update',
  'services.delete',
  'reports.read',
  'reports.export',
  'settings.read',
  'settings.update',
]

export function usePermissions() {
  const user = useAuthStore((s) => s.user)

  const permissions =
    user?.role === 'SUPER_ADMIN'
      ? SUPER_ADMIN_PERMISSIONS
      : user?.role === 'DOCTOR'
        ? SUPER_ADMIN_PERMISSIONS // Doctors have all permissions for their clinics
        : (user?.permissions || [])

  const hasPermission = (permission: string): boolean => {
    return permissions.includes(permission)
  }

  const hasAnyPermission = (perms: string[]): boolean => {
    return perms.some((p) => permissions.includes(p))
  }

  const hasAllPermissions = (perms: string[]): boolean => {
    return perms.every((p) => permissions.includes(p))
  }

  const canAccessModule = (module: string): boolean => {
    return permissions.some((p) => p.startsWith(`${module}.`))
  }

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    canAccessModule,
  }
}
