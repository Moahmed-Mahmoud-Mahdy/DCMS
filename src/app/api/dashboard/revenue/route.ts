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
    const days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      date.setHours(0, 0, 0, 0)
      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)

      const whereClause: any = {}
      if (clinicId) whereClause.clinicId = clinicId

      const [revenue, expenses] = await Promise.all([
        db.payment.aggregate({
          _sum: { paid: true },
          where: { ...whereClause, paidAt: { gte: date, lt: nextDate } },
        }),
        db.expense.aggregate({
          _sum: { amount: true },
          where: { ...whereClause, date: { gte: date, lt: nextDate } },
        }),
      ])

      days.push({
        day: date.toLocaleDateString('ar', { weekday: 'short' }),
        revenue: revenue._sum.paid || 0,
        expenses: expenses._sum.amount || 0,
      })
    }

    return NextResponse.json(days)
  } catch (error) {
    console.error('Revenue data error:', error)
    return NextResponse.json([])
  }
}
