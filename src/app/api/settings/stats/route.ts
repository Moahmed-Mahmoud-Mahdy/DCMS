import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/settings/stats - Lightweight stats for settings page
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const [
      users,
      clinics,
      patients,
      appointments,
      services,
      employees,
      roles,
      permissions,
      payments,
      expenses,
      inventoryItems,
      notifications,
      auditLogs,
      attendance,
      payrolls,
      treatments,
      doctors,
    ] = await Promise.all([
      db.user.count(),
      db.clinic.count(),
      db.patient.count(),
      db.appointment.count(),
      db.service.count(),
      db.employee.count(),
      db.role.count(),
      db.permission.count(),
      db.payment.count(),
      db.expense.count(),
      db.inventoryItem.count(),
      db.notification.count(),
      db.auditLog.count(),
      db.attendance.count(),
      db.payroll.count(),
      db.treatment.count(),
      db.doctor.count(),
    ])

    return NextResponse.json({
      users,
      clinics,
      patients,
      appointments,
      services,
      employees,
      roles,
      permissions,
      payments,
      expenses,
      inventoryItems,
      notifications,
      auditLogs,
      attendance,
      payrolls,
      treatments,
      doctors,
    })
  } catch (error) {
    console.error('Settings stats error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإحصائيات' }, { status: 500 })
  }
}
