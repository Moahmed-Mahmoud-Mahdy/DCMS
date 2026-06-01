import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/expenses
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
    const expenses = await db.expense.findMany({
      where: { clinicId },
      orderBy: { date: 'desc' },
    })
    return NextResponse.json(expenses)
  } catch (error) {
    console.error('Expenses list error:', error)
    return NextResponse.json({ error: 'فشل تحميل المصروفات' }, { status: 500 })
  }
}

// POST /api/expenses
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, amount, category, description, date } = body

    if (!clinicId || !amount || !category) {
      return NextResponse.json({ error: 'الحقول المطلوبة ناقصة' }, { status: 400 })
    }

    const expense = await db.expense.create({
      data: {
        clinicId,
        amount: parseFloat(amount),
        category,
        description: description || null,
        date: date ? new Date(date) : new Date(),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'finance',
        entityId: expense.id,
        details: JSON.stringify({ amount, category }),
      },
    })

    return NextResponse.json(expense, { status: 201 })
  } catch (error) {
    console.error('Expense create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء المصروف' }, { status: 500 })
  }
}
