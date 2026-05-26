'use client'

import { useAuthStore } from '@/stores/auth-store'
import { useNavigationStore } from '@/stores/navigation-store'
import { LoginForm } from '@/components/auth/login-form'
import { AppLayout } from '@/components/layout/app-layout'
import { BookingPage } from '@/components/booking/booking-page'

export default function Home() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const currentPage = useNavigationStore((s) => s.currentPage)

  // Booking page is accessible without authentication
  if (currentPage === 'booking') {
    return <BookingPage />
  }

  if (!isAuthenticated) {
    return <LoginForm />
  }

  return <AppLayout />
}
