import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/payments
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const patientId = searchParams.get('patientId')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const where: any = { clinicId }
    if (patientId) where.patientId = patientId
    const payments = await db.payment.findMany({
      where,
      include: {
        patient: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(payments)
  } catch (error) {
    console.error('Payments list error:', error)
    return NextResponse.json({ error: 'فشل تحميل المدفوعات' }, { status: 500 })
  }
}

// POST /api/payments
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, patientId, amount, paid, remaining, method, notes } = body

    if (!clinicId || !patientId || amount === undefined) {
      return NextResponse.json({ error: 'الحقول المطلوبة ناقصة' }, { status: 400 })
    }

    const status = paid >= amount ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING'

    const payment = await db.payment.create({
      data: {
        clinicId,
        patientId,
        amount: parseFloat(amount),
        paid: parseFloat(paid) || 0,
        remaining: parseFloat(remaining?.toString() || (amount - paid).toString()) || 0,
        method: method || null,
        status,
        notes: notes || null,
        paidAt: status === 'PAID' ? new Date() : (paid > 0 ? new Date() : null),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'finance',
        entityId: payment.id,
        details: JSON.stringify({ patientId, amount, paid }),
      },
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error('Payment create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الدفعة' }, { status: 500 })
  }
}
