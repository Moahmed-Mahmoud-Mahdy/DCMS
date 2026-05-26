import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/dashboard/monthly-summary
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')

  try {
    // Calculate start and end of current month
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)

    const whereClause: any = {}
    if (clinicId) whereClause.clinicId = clinicId

    // For SUPER_ADMIN without a clinic, aggregate across all clinics
    if (authUser.role === 'SUPER_ADMIN' && !clinicId) {
      // No clinic filter - aggregate everything
    }

    const [revenueResult, expensesResult] = await Promise.all([
      db.payment.aggregate({
        _sum: { paid: true },
        where: {
          ...whereClause,
          paidAt: { gte: startOfMonth, lt: startOfNextMonth },
        },
      }),
      db.expense.aggregate({
        _sum: { amount: true },
        where: {
          ...whereClause,
          date: { gte: startOfMonth, lt: startOfNextMonth },
        },
      }),
    ])

    const revenue = revenueResult._sum.paid || 0
    const expenses = expensesResult._sum.amount || 0
    const netProfit = revenue - expenses

    // Month name in Arabic
    const monthName = now.toLocaleDateString('ar', { month: 'long', year: 'numeric' })

    return NextResponse.json({
      revenue,
      expenses,
      netProfit,
      monthName,
    })
  } catch (error) {
    console.error('Monthly summary error:', error)
    return NextResponse.json({ error: 'فشل تحميل الملخص الشهري' }, { status: 500 })
  }
}
