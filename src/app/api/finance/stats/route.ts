import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/finance/stats
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    // Monthly revenue for the last 6 months
    const monthlyRevenue = []
    for (let i = 5; i >= 0; i--) {
      const date = new Date()
      date.setMonth(date.getMonth() - i)
      const month = date.getMonth()
      const year = date.getFullYear()
      const startDate = new Date(year, month, 1)
      const endDate = new Date(year, month + 1, 1)

      const [revenueResult, expensesResult] = await Promise.all([
        db.payment.aggregate({
          _sum: { paid: true },
          where: { clinicId, paidAt: { gte: startDate, lt: endDate } },
        }),
        db.expense.aggregate({
          _sum: { amount: true },
          where: { clinicId, date: { gte: startDate, lt: endDate } },
        }),
      ])

      const monthNames = [
        'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
        'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
      ]

      monthlyRevenue.push({
        month: monthNames[month],
        revenue: revenueResult._sum.paid || 0,
        expenses: expensesResult._sum.amount || 0,
      })
    }

    // Payment method distribution
    const [cashPayments, cardPayments, transferPayments] = await Promise.all([
      db.payment.aggregate({
        _sum: { paid: true },
        _count: true,
        where: { clinicId, method: 'cash' },
      }),
      db.payment.aggregate({
        _sum: { paid: true },
        _count: true,
        where: { clinicId, method: 'card' },
      }),
      db.payment.aggregate({
        _sum: { paid: true },
        _count: true,
        where: { clinicId, method: 'transfer' },
      }),
    ])

    // Overall summary
    const [totalPaymentsResult, totalPaidResult, totalRemainingResult, totalExpensesResult] = await Promise.all([
      db.payment.aggregate({
        _sum: { amount: true },
        where: { clinicId },
      }),
      db.payment.aggregate({
        _sum: { paid: true },
        where: { clinicId },
      }),
      db.payment.aggregate({
        _sum: { remaining: true },
        where: { clinicId },
      }),
      db.expense.aggregate({
        _sum: { amount: true },
        where: { clinicId },
      }),
    ])

    return NextResponse.json({
      monthlyRevenue,
      methodDistribution: {
        cash: { count: cashPayments._count, total: cashPayments._sum.paid || 0 },
        card: { count: cardPayments._count, total: cardPayments._sum.paid || 0 },
        transfer: { count: transferPayments._count, total: transferPayments._sum.paid || 0 },
      },
      summary: {
        totalPayments: totalPaymentsResult._sum.amount || 0,
        totalPaid: totalPaidResult._sum.paid || 0,
        totalRemaining: totalRemainingResult._sum.remaining || 0,
        totalExpenses: totalExpensesResult._sum.amount || 0,
      },
    })
  } catch (error) {
    console.error('Finance stats error:', error)
    return NextResponse.json({ error: 'فشل تحميل إحصائيات المالية' }, { status: 500 })
  }
}
