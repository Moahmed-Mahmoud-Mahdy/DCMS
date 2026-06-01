'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigationStore } from '@/stores/navigation-store'
import { useAuthStore } from '@/stores/auth-store'
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
  CommandEmpty,
  CommandSeparator,
} from '@/components/ui/command'
import {
  User,
  CalendarDays,
  Stethoscope,
  Building2,
  Clock,
} from 'lucide-react'

// ─── Types ───────────────────────────────────────────────────────────────────

interface PatientResult {
  id: string
  name: string
  phone?: string
  gender?: string
}

interface AppointmentResult {
  id: string
  patientName: string
  date: string
  time: string
  status: string
  serviceName?: string
}

interface ServiceResult {
  id: string
  name: string
  price: number
  duration?: number
}

interface ClinicResult {
  id: string
  name: string
  nameEn?: string
  isActive: boolean
}

interface RecentSearch {
  type: 'patient' | 'appointment' | 'service' | 'clinic'
  id: string
  label: string
  timestamp: number
}

// ─── Helper: Arabic time-ago ─────────────────────────────────────────────────

function timeAgo(ts: number): string {
  const diff = Date.now() - ts
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return 'الآن'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `منذ ${minutes} دقيق${minutes === 1 ? 'ة' : minutes === 2 ? 'تين' : 'ة'}`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `منذ ${hours} ساع${hours === 1 ? 'ة' : hours === 2 ? 'تين' : 'ات'}`
  const days = Math.floor(hours / 24)
  return `منذ ${days} يوم${days === 1 ? '' : days === 2 ? 'ين' : ''}`
}

// ─── Local-storage helpers for recent searches ────────────────────────────────

const STORAGE_KEY = 'dcms-recent-searches'
const MAX_RECENT = 8

function loadRecent(): RecentSearch[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function saveRecent(item: RecentSearch): RecentSearch[] {
  const existing = loadRecent().filter(
    (r) => !(r.type === item.type && r.id === item.id)
  )
  const updated = [item, ...existing].slice(0, MAX_RECENT)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  return updated
}

function clearRecentStorage() {
  localStorage.removeItem(STORAGE_KEY)
}

// ─── Status translation ──────────────────────────────────────────────────────

const statusMap: Record<string, string> = {
  PENDING: 'قيد الانتظار',
  CONFIRMED: 'مؤكد',
  IN_PROGRESS: 'تحت العلاج',
  COMPLETED: 'مكتمل',
  CANCELLED: 'ملغي',
  NO_SHOW: 'لم يحضر',
}

// ─── Icon map by type ────────────────────────────────────────────────────────

const typeIcon: Record<string, React.ReactNode> = {
  patient: <User className="size-4 text-emerald-600" />,
  appointment: <CalendarDays className="size-4 text-teal-600" />,
  service: <Stethoscope className="size-4 text-cyan-600" />,
  clinic: <Building2 className="size-4 text-amber-600" />,
}

// ─── Component ───────────────────────────────────────────────────────────────

interface GlobalSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function GlobalSearch({ open, onOpenChange }: GlobalSearchProps) {
  const { navigate } = useNavigationStore()
  const { token, currentClinicId } = useAuthStore()

  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  // Initialize recent searches lazily from localStorage (client-only)
  const [recentSearches, setRecentSearches] = useState<RecentSearch[]>(() => loadRecent())
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Reset query when dialog closes (via callback wrapper)
  const handleOpenChange = useCallback((nextOpen: boolean) => {
    if (!nextOpen) {
      setQuery('')
      setDebouncedQuery('')
    } else {
      // Refresh recent searches when opening
      setRecentSearches(loadRecent())
    }
    onOpenChange(nextOpen)
  }, [onOpenChange])

  // Debounce the search input
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(query)
    }, 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // ─── API Queries ─────────────────────────────────────────────────────────

  const { data: patients = [] } = useQuery<PatientResult[]>({
    queryKey: ['global-search-patients', currentClinicId, debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || !currentClinicId) return []
      const res = await fetch(
        `/api/patients?clinicId=${currentClinicId}&search=${encodeURIComponent(debouncedQuery)}&limit=5`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.patients || [])
    },
    enabled: !!debouncedQuery && !!currentClinicId && !!token,
  })

  const { data: appointments = [] } = useQuery<AppointmentResult[]>({
    queryKey: ['global-search-appointments', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return []
      const res = await fetch(
        `/api/appointments?clinicId=${currentClinicId}&limit=20`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.appointments || [])
    },
    enabled: !!debouncedQuery && !!currentClinicId && !!token,
  })

  const { data: services = [] } = useQuery<ServiceResult[]>({
    queryKey: ['global-search-services', currentClinicId],
    queryFn: async () => {
      if (!currentClinicId) return []
      const res = await fetch(
        `/api/services?clinicId=${currentClinicId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.services || [])
    },
    enabled: !!debouncedQuery && !!currentClinicId && !!token,
  })

  const { data: clinics = [] } = useQuery<ClinicResult[]>({
    queryKey: ['global-search-clinics'],
    queryFn: async () => {
      const res = await fetch('/api/clinics?all=true', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data) ? data : (data.clinics || [])
    },
    enabled: !!debouncedQuery && !!token,
  })

  // ─── Client-side filtering ───────────────────────────────────────────────

  const filteredAppointments = appointments.filter(
    (a) =>
      a.patientName?.includes(debouncedQuery) ||
      a.serviceName?.includes(debouncedQuery) ||
      statusMap[a.status]?.includes(debouncedQuery)
  ).slice(0, 5)

  const filteredServices = services.filter(
    (s) => s.name?.includes(debouncedQuery)
  ).slice(0, 5)

  const filteredClinics = clinics.filter(
    (c) =>
      c.name?.includes(debouncedQuery) ||
      c.nameEn?.toLowerCase().includes(debouncedQuery.toLowerCase())
  ).slice(0, 5)

  // ─── Navigation handler ──────────────────────────────────────────────────

  const handleSelect = useCallback(
    (type: string, id: string, label: string) => {
      // Save to recent and update state
      const updated = saveRecent({ type: type as RecentSearch['type'], id, label, timestamp: Date.now() })
      setRecentSearches(updated)

      // Navigate
      switch (type) {
        case 'patient':
          navigate('patient-detail', { id })
          break
        case 'appointment':
          navigate('appointments')
          break
        case 'service':
          navigate('services')
          break
        case 'clinic':
          navigate('clinic-detail', { id })
          break
      }

      onOpenChange(false)
    },
    [navigate, onOpenChange]
  )

  const handleClearRecent = useCallback(() => {
    clearRecentStorage()
    setRecentSearches([])
  }, [])

  // ─── Has any results ─────────────────────────────────────────────────────

  const hasResults =
    patients.length > 0 ||
    filteredAppointments.length > 0 ||
    filteredServices.length > 0 ||
    filteredClinics.length > 0

  const showRecent = !debouncedQuery && recentSearches.length > 0

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="البحث الشامل"
      description="بحث في المرضى، المواعيد، الخدمات..."
      className="sm:max-w-lg"
    >
      <CommandInput
        placeholder="بحث في المرضى، المواعيد، الخدمات..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList className="max-h-[400px]">
        {/* ── Recent Searches ─────────────────────────────────────────── */}
        {showRecent && (
          <CommandGroup heading="عمليات البحث الأخيرة">
            {recentSearches.map((r) => (
              <CommandItem
                key={`${r.type}-${r.id}`}
                value={`${r.type}-${r.label}`}
                onSelect={() => handleSelect(r.type, r.id, r.label)}
                className="flex items-center gap-3 cursor-pointer"
              >
                {typeIcon[r.type]}
                <span className="flex-1 truncate">{r.label}</span>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="size-3" />
                  {timeAgo(r.timestamp)}
                </span>
              </CommandItem>
            ))}
            <CommandItem
              onSelect={handleClearRecent}
              className="flex items-center justify-center text-xs text-muted-foreground cursor-pointer"
            >
              مسح عمليات البحث الأخيرة
            </CommandItem>
          </CommandGroup>
        )}

        {/* ── No query hint ──────────────────────────────────────────── */}
        {!debouncedQuery && !showRecent && (
          <CommandEmpty>ابدأ بالكتابة للبحث...</CommandEmpty>
        )}

        {/* ── Search Results ─────────────────────────────────────────── */}
        {debouncedQuery && (
          <>
            {/* Patients */}
            {patients.length > 0 && (
              <CommandGroup heading="المرضى">
                {patients.map((p) => (
                  <CommandItem
                    key={p.id}
                    value={`patient-${p.name}`}
                    onSelect={() => handleSelect('patient', p.id, p.name)}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <div className="flex items-center justify-center size-8 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-sm font-bold shrink-0">
                      {p.name?.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{p.name}</p>
                      {p.phone && (
                        <p className="text-xs text-muted-foreground truncate">{p.phone}</p>
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {p.gender === 'MALE' ? '♂' : p.gender === 'FEMALE' ? '♀' : ''}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Appointments */}
            {filteredAppointments.length > 0 && (
              <>
                {patients.length > 0 && <CommandSeparator />}
                <CommandGroup heading="المواعيد">
                  {filteredAppointments.map((a) => (
                    <CommandItem
                      key={a.id}
                      value={`appointment-${a.patientName}-${a.date}`}
                      onSelect={() => handleSelect('appointment', a.id, `${a.patientName} - ${a.date}`)}
                      className="flex items-center gap-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-center size-8 rounded-full bg-teal-100 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 shrink-0">
                        <CalendarDays className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{a.patientName}</p>
                        <p className="text-xs text-muted-foreground">
                          {a.date} • {a.time}
                          {a.serviceName && ` • ${a.serviceName}`}
                        </p>
                      </div>
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted">
                        {statusMap[a.status] || a.status}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Services */}
            {filteredServices.length > 0 && (
              <>
                {(patients.length > 0 || filteredAppointments.length > 0) && <CommandSeparator />}
                <CommandGroup heading="الخدمات">
                  {filteredServices.map((s) => (
                    <CommandItem
                      key={s.id}
                      value={`service-${s.name}`}
                      onSelect={() => handleSelect('service', s.id, s.name)}
                      className="flex items-center gap-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-center size-8 rounded-full bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 shrink-0">
                        <Stethoscope className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{s.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.price} ج.م
                          {s.duration ? ` • ${s.duration} دقيقة` : ''}
                        </p>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* Clinics */}
            {filteredClinics.length > 0 && (
              <>
                {(patients.length > 0 || filteredAppointments.length > 0 || filteredServices.length > 0) && <CommandSeparator />}
                <CommandGroup heading="العيادات">
                  {filteredClinics.map((c) => (
                    <CommandItem
                      key={c.id}
                      value={`clinic-${c.name}`}
                      onSelect={() => handleSelect('clinic', c.id, c.name)}
                      className="flex items-center gap-3 cursor-pointer"
                    >
                      <div className="flex items-center justify-center size-8 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 shrink-0">
                        <Building2 className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{c.name}</p>
                        {c.nameEn && (
                          <p className="text-xs text-muted-foreground truncate">{c.nameEn}</p>
                        )}
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${c.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'}`}>
                        {c.isActive ? 'نشطة' : 'غير نشطة'}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}

            {/* No results */}
            {debouncedQuery && !hasResults && (
              <CommandEmpty>لا توجد نتائج لـ &quot;{debouncedQuery}&quot;</CommandEmpty>
            )}
          </>
        )}
      </CommandList>

      {/* Footer hint */}
      {debouncedQuery && (
        <div className="flex items-center justify-between border-t px-3 py-2 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px]">↑↓</kbd>
              تنقل
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px]">Enter</kbd>
              اختيار
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px]">Esc</kbd>
              إغلاق
            </span>
          </div>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded border bg-muted text-[10px]">Ctrl+K</kbd>
            فتح البحث
          </span>
        </div>
      )}
    </CommandDialog>
  )
}

// ─── Hook: Ctrl+K / Cmd+K keyboard shortcut ─────────────────────────────────

export function useGlobalSearchShortcut() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  return { open, setOpen }
}
