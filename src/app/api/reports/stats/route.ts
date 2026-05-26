import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/reports/stats
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()

    const whereClause: any = { clinicId }

    const [totalRevenue, totalExpenses, totalAppointments, totalPatients, completedAppointments] = await Promise.all([
      db.payment.aggregate({
        _sum: { paid: true },
        where: { ...whereClause, paidAt: { gte: start, lte: end } },
      }),
      db.expense.aggregate({
        _sum: { amount: true },
        where: { ...whereClause, date: { gte: start, lte: end } },
      }),
      db.appointment.count({
        where: { ...whereClause, date: { gte: start, lte: end } },
      }),
      db.patient.count({
        where: { clinicId, isArchived: false },
      }),
      db.appointment.count({
        where: { ...whereClause, date: { gte: start, lte: end }, status: 'COMPLETED' },
      }),
    ])

    const revenue = totalRevenue._sum.paid || 0
    const expenses = totalExpenses._sum.amount || 0

    return NextResponse.json({
      totalRevenue: revenue,
      totalExpenses: expenses,
      netProfit: revenue - expenses,
      totalAppointments,
      totalPatients,
      completedAppointments,
      completionRate: totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0,
    })
  } catch (error) {
    console.error('Reports stats error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإحصائيات' }, { status: 500 })
  }
}
