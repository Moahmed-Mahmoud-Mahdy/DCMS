import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')

  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    if (authUser.role === 'SUPER_ADMIN') {
      // For SUPER_ADMIN: if clinicId is selected, filter by that clinic; otherwise aggregate across all
      const whereClause: any = {}
      if (clinicId) whereClause.clinicId = clinicId

      const patientWhere = clinicId ? { clinicId, isArchived: false } : { isArchived: false }
      const employeeWhere = clinicId ? { clinicId, isActive: true } : { isActive: true }

      const [
        totalDoctors,
        totalClinics,
        totalPatients,
        todayAppointments,
        revenueResult,
        expensesResult,
        lowStockAlerts,
        totalEmployees,
        recentAppointments,
      ] = await Promise.all([
        db.doctor.count(),
        db.clinic.count({ where: { isActive: true } }),
        db.patient.count({ where: patientWhere }),
        db.appointment.count({
          where: { ...whereClause, date: { gte: today, lt: tomorrow } },
        }),
        db.payment.aggregate({
          _sum: { paid: true },
          where: { ...whereClause, paidAt: { gte: today, lt: tomorrow } },
        }),
        db.expense.aggregate({
          _sum: { amount: true },
          where: { ...whereClause, date: { gte: today, lt: tomorrow } },
        }),
        db.inventoryItem.count({
          where: { ...whereClause, quantity: { lte: db.inventoryItem.fields.minQuantity } },
        }),
        db.employee.count({ where: employeeWhere }),
        db.appointment.findMany({
          where: { ...whereClause, date: { gte: today, lt: tomorrow } },
          take: 5,
          orderBy: { startTime: 'asc' },
          include: {
            patient: { select: { name: true } },
            service: { select: { name: true } },
          },
        }),
      ])

      return NextResponse.json({
        totalDoctors,
        totalClinics,
        totalPatients,
        todayAppointments,
        revenueToday: revenueResult._sum.paid || 0,
        expensesToday: expensesResult._sum.amount || 0,
        lowStockAlerts,
        totalEmployees,
        recentAppointments: recentAppointments.map((apt) => ({
          id: apt.id,
          patientName: apt.patient.name,
          serviceName: apt.service?.name || '-',
          date: apt.date.toISOString(),
          startTime: apt.startTime,
          status: apt.status,
        })),
      })
    }

    // Doctor / Employee view
    const whereClause: any = {}
    if (clinicId) whereClause.clinicId = clinicId

    const [
      todayAppointments,
      revenueResult,
      expensesResult,
      lowStockAlerts,
      totalPatients,
      totalEmployees,
      totalDoctors,
      recentAppointments,
    ] = await Promise.all([
      db.appointment.count({
        where: { ...whereClause, date: { gte: today, lt: tomorrow } },
      }),
      db.payment.aggregate({
        _sum: { paid: true },
        where: { ...whereClause, paidAt: { gte: today, lt: tomorrow } },
      }),
      db.expense.aggregate({
        _sum: { amount: true },
        where: { ...whereClause, date: { gte: today, lt: tomorrow } },
      }),
      db.inventoryItem.count({
        where: { ...whereClause, quantity: { lte: db.inventoryItem.fields.minQuantity } },
      }),
      db.patient.count({ where: { clinicId: clinicId || undefined, isArchived: false } }),
      db.employee.count({ where: { clinicId: clinicId || undefined, isActive: true } }),
      db.doctor.count({
        where: clinicId
          ? { clinics: { some: { id: clinicId } } }
          : undefined,
      }),
      db.appointment.findMany({
        where: { ...whereClause, date: { gte: today, lt: tomorrow } },
        take: 5,
        orderBy: { startTime: 'asc' },
        include: {
          patient: { select: { name: true } },
          service: { select: { name: true } },
        },
      }),
    ])

    return NextResponse.json({
      totalClinics: authUser.role === 'DOCTOR' ? await db.clinic.count({ where: { doctor: { userId: authUser.userId } } }) : 0,
      todayAppointments,
      revenueToday: revenueResult._sum.paid || 0,
      expensesToday: expensesResult._sum.amount || 0,
      lowStockAlerts,
      totalPatients,
      totalEmployees,
      totalDoctors,
      recentAppointments: recentAppointments.map((apt) => ({
        id: apt.id,
        patientName: apt.patient.name,
        serviceName: apt.service?.name || '-',
        date: apt.date.toISOString(),
        startTime: apt.startTime,
        status: apt.status,
      })),
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإحصائيات' }, { status: 500 })
  }
}
