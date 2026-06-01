import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/cashbox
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
    const cashboxes = await db.cashbox.findMany({
      where: { clinicId },
      orderBy: { date: 'desc' },
    })
    return NextResponse.json(cashboxes)
  } catch (error) {
    console.error('Cashbox list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الخزنة' }, { status: 500 })
  }
}

// POST /api/cashbox
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, openingBalance, notes } = body

    if (!clinicId) {
      return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
    }

    // Check if there's an open cashbox
    const openCashbox = await db.cashbox.findFirst({
      where: { clinicId, isClosed: false },
    })

    if (openCashbox) {
      return NextResponse.json({ error: 'يوجد خزنة مفتوحة بالفعل' }, { status: 400 })
    }

    const cashbox = await db.cashbox.create({
      data: {
        clinicId,
        openingBalance: parseFloat(openingBalance) || 0,
        notes: notes || null,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'finance',
        entityId: cashbox.id,
        details: JSON.stringify({ openingBalance }),
      },
    })

    return NextResponse.json(cashbox, { status: 201 })
  } catch (error) {
    console.error('Cashbox create error:', error)
    return NextResponse.json({ error: 'فشل فتح الخزنة' }, { status: 500 })
  }
}
