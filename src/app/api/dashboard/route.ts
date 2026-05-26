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
    if (authUser.role === 'SUPER_ADMIN') {
      const [totalDoctors, totalClinics, totalPatients] = await Promise.all([
        db.doctor.count(),
        db.clinic.count({ where: { isActive: true } }),
        db.patient.count({ where: { isArchived: false } }),
      ])

      return NextResponse.json({
        totalDoctors,
        totalClinics,
        totalPatients,
        todayAppointments: 0,
        revenueToday: 0,
        expensesToday: 0,
        lowStockAlerts: 0,
        totalEmployees: 0,
        recentAppointments: [],
      })
    }

    const whereClause: any = {}
    if (clinicId) whereClause.clinicId = clinicId

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    const [todayAppointments, revenueResult, expensesResult, lowStockAlerts, totalPatients, totalEmployees, recentAppointments] = await Promise.all([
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
