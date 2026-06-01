import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    const payroll = await db.payroll.update({
      where: { id },
      data: {
        status: 'PAID',
        paidAt: new Date(),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'finance',
        entityId: id,
        details: JSON.stringify({ action: 'paid' }),
      },
    })

    return NextResponse.json(payroll)
  } catch (error) {
    console.error('Payroll pay error:', error)
    return NextResponse.json({ error: 'فشل تسجيل الدفع' }, { status: 500 })
  }
}
