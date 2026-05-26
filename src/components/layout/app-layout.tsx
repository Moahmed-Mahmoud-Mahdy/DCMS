'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigationStore } from '@/stores/navigation-store'
import { Sidebar } from './sidebar'
import { Header } from './header'
import { DashboardPage } from '@/components/dashboard/dashboard-page'
import { ClinicsPage } from '@/components/clinics/clinics-page'
import { PatientsPage } from '@/components/patients/patients-page'
import { PatientDetailPage } from '@/components/patients/patient-detail-page'
import { AppointmentsPage } from '@/components/appointments/appointments-page'
import { EmployeesPage } from '@/components/employees/employees-page'
import { RolesPage } from '@/components/roles/roles-page'
import { ServicesPage } from '@/components/services/services-page'
import { FinancePage } from '@/components/finance/finance-page'
import { InventoryPage } from '@/components/inventory/inventory-page'
import { ReportsPage } from '@/components/reports/reports-page'
import { NotificationsPage } from '@/components/notifications/notifications-page'
import { SettingsPage } from '@/components/settings/settings-page'
import { AuditLogsPage } from '@/components/audit-logs/audit-logs-page'
import { AttendancePage } from '@/components/attendance/attendance-page'
import { PayrollPage } from '@/components/payroll/payroll-page'
import { ChangePasswordForm } from '@/components/auth/change-password-form'
import { DoctorsPage } from '@/components/admin/doctors-page'

export function AppLayout() {
  const currentPage = useNavigationStore((s) => s.currentPage)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />
      case 'clinics':
      case 'clinic-detail':
        return <ClinicsPage />
      case 'patients':
        return <PatientsPage />
      case 'patient-detail':
        return <PatientDetailPage />
      case 'appointments':
        return <AppointmentsPage />
      case 'employees':
        return <EmployeesPage />
      case 'roles':
        return <RolesPage />
      case 'services':
        return <ServicesPage />
      case 'finance':
      case 'payments':
      case 'expenses':
      case 'cashbox':
        return <FinancePage />
      case 'inventory':
        return <InventoryPage />
      case 'attendance':
        return <AttendancePage />
      case 'payroll':
        return <PayrollPage />
      case 'reports':
        return <ReportsPage />
      case 'notifications':
        return <NotificationsPage />
      case 'audit-logs':
        return <AuditLogsPage />
      case 'settings':
        return <SettingsPage />
      case 'change-password':
        return <ChangePasswordForm />
      case 'doctors':
        return <DoctorsPage />
      default:
        return <DashboardPage />
    }
  }

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950" dir="rtl">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="border-t bg-white dark:bg-gray-900 px-4 py-3 text-center text-xs text-muted-foreground">
          <p>© 2025 DCMS - نظام إدارة عيادات الأسنان &nbsp;|&nbsp; الإصدار 1.0.0</p>
        </footer>
      </div>
    </div>
  )
}
