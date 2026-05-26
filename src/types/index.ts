export type UserRole = 'SUPER_ADMIN' | 'DOCTOR' | 'EMPLOYEE'
export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'ARRIVED' | 'IN_TREATMENT' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'
export type PaymentStatus = 'PENDING' | 'PARTIAL' | 'PAID' | 'REFUNDED'
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY'

export interface AuthUserClinic {
  id: string
  name: string
  nameEn?: string
  isActive: boolean
}

export interface AuthUser {
  id: string
  email: string
  name: string
  role: UserRole
  phone?: string
  profileImage?: string
  clinicId?: string | null
  permissions?: string[]
  clinics?: AuthUserClinic[]
  doctorId?: string
  specialty?: string
  licenseNo?: string
  clinic?: {
    id: string
    name: string
    nameEn?: string
  }
}

export interface LoginResponse {
  token: string
  user: AuthUser
}

export interface Clinic {
  id: string
  name: string
  nameEn?: string
  address?: string
  phone?: string
  email?: string
  logo?: string
  isActive: boolean
}

export interface Patient {
  id: string
  clinicId: string
  name: string
  phone: string
  phone2?: string
  email?: string
  dateOfBirth?: string
  gender?: string
  address?: string
  medicalNotes?: string
  allergies?: string
  isArchived: boolean
}

export interface Appointment {
  id: string
  clinicId: string
  patientId: string
  serviceId?: string
  employeeId?: string
  date: string
  startTime: string
  endTime: string
  status: AppointmentStatus
  notes?: string
  patient?: Patient
  service?: Service
}

export interface Service {
  id: string
  clinicId: string
  name: string
  nameEn?: string
  price: number
  duration: number
  description?: string
  isActive: boolean
}

export interface DashboardStats {
  totalClinics: number
  todayAppointments: number
  revenueToday: number
  expensesToday: number
  lowStockAlerts: number
  totalPatients: number
  totalEmployees: number
}
