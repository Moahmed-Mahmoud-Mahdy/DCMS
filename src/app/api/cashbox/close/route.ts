import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// POST /api/cashbox/close - Close today's cashbox
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, notes } = body

    if (!clinicId) {
      return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
    }

    // Find today's open cashbox
    const today = new Date()
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

    const openCashbox = await db.cashbox.findFirst({
      where: {
        clinicId,
        isClosed: false,
        date: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
    })

    if (!openCashbox) {
      return NextResponse.json({ error: 'لا توجد خزنة مفتوحة اليوم' }, { status: 404 })
    }

    // Calculate today's income from payments
    const todayPayments = await db.payment.aggregate({
      where: {
        clinicId,
        createdAt: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      _sum: { paid: true },
    })

    // Calculate today's expenses
    const todayExpenses = await db.expense.aggregate({
      where: {
        clinicId,
        date: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      _sum: { amount: true },
    })

    const totalIncome = todayPayments._sum.paid || 0
    const totalExpense = todayExpenses._sum.amount || 0
    const closingBalance = openCashbox.openingBalance + totalIncome - totalExpense

    // Update cashbox
    const closedCashbox = await db.cashbox.update({
      where: { id: openCashbox.id },
      data: {
        totalIncome,
        totalExpense,
        closingBalance,
        isClosed: true,
        notes: notes || openCashbox.notes,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'finance',
        entityId: closedCashbox.id,
        details: JSON.stringify({
          action: 'daily_close',
          openingBalance: openCashbox.openingBalance,
          totalIncome,
          totalExpense,
          closingBalance,
        }),
      },
    })

    return NextResponse.json({
      ...closedCashbox,
      openingBalance: openCashbox.openingBalance,
      totalIncome,
      totalExpense,
      closingBalance,
    })
  } catch (error) {
    console.error('Cashbox close error:', error)
    return NextResponse.json({ error: 'فشل إغلاق اليومية' }, { status: 500 })
  }
}
