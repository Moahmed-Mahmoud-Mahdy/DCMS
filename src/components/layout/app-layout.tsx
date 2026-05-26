'use client'

import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigationStore } from '@/stores/navigation-store'
import { Sidebar } from './sidebar'
import { Header } from './header'
import { MobileNav } from './mobile-nav'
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
import { UsersPage } from '@/components/admin/users-page'
import { BookingPage } from '@/components/booking/booking-page'

// Page transition variants - smooth fade-in + slight slide-up
const pageVariants = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
}

const pageTransition = {
  duration: 0.2,
  ease: [0.25, 0.46, 0.45, 0.94],
}

const exitTransition = {
  duration: 0.15,
  ease: [0.25, 0.46, 0.45, 0.94],
}

// Staggered animation variants for stat cards
export const cardContainerVariants = {
  animate: {
    transition: {
      staggerChildren: 0.05,
    },
  },
}

export const cardItemVariants = {
  initial: { opacity: 0, y: 15 },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
}

export function AppLayout() {
  const currentPage = useNavigationStore((s) => s.currentPage)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebar-collapsed') === 'true'
    }
    return false
  })

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed(prev => {
      const next = !prev
      localStorage.setItem('sidebar-collapsed', String(next))
      return next
    })
  }, [])

  // Keyboard shortcut: Ctrl+B to toggle sidebar collapse
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault()
        toggleSidebarCollapse()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleSidebarCollapse])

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
      case 'users':
        return <UsersPage />
      case 'booking':
        return <BookingPage />
      default:
        return <DashboardPage />
    }
  }

  // Booking page renders full-screen without sidebar/header/footer
  if (currentPage === 'booking') {
    return <BookingPage />
  }

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950 transition-colors duration-300" dir="rtl">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} isCollapsed={sidebarCollapsed} onToggleCollapse={toggleSidebarCollapse} />
      <div className="flex-1 flex flex-col min-w-0">
        <Header onMenuToggle={() => setSidebarOpen(!sidebarOpen)} isSidebarCollapsed={sidebarCollapsed} onToggleSidebarCollapse={toggleSidebarCollapse} />
        <main className="flex-1 p-4 lg:p-6 overflow-auto pb-20 lg:pb-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentPage}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={{ ...pageTransition, exit: exitTransition }}
            >
              {renderPage()}
            </motion.div>
          </AnimatePresence>
        </main>
        <footer className="border-t bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm px-6 py-3 text-xs text-muted-foreground no-print hidden lg:block">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded bg-emerald-500 flex items-center justify-center">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="white" className="text-white">
                  <path d="M12 2C9.24 2 7 4.24 7 7c0 1.63.78 3.09 2 4.01V22l3-3 3 3V11.01c1.22-.92 2-2.38 2-4.01 0-2.76-2.24-5-5-5z" />
                </svg>
              </div>
              <span className="font-medium text-foreground/70">DCMS</span>
              <span className="text-muted-foreground/50">|</span>
              <span>نظام إدارة عيادات الأسنان</span>
            </div>
            <div className="flex items-center gap-3">
              <span>الإصدار 1.0.0</span>
              <span className="text-muted-foreground/50">|</span>
              <span>© 2026 جميع الحقوق محفوظة</span>
            </div>
          </div>
        </footer>
      </div>
      {/* Mobile Bottom Navigation - hidden on lg+ screens */}
      <MobileNav />
    </div>
  )
}
