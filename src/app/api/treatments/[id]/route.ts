import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// PUT /api/treatments/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    const body = await request.json()

    const treatment = await db.treatment.update({
      where: { id },
      data: {
        ...(body.serviceId !== undefined && { serviceId: body.serviceId }),
        ...(body.notes !== undefined && { notes: body.notes || null }),
        ...(body.status !== undefined && { status: body.status }),
        ...(body.toothNo !== undefined && { toothNo: body.toothNo || null }),
        ...(body.employeeId !== undefined && { employeeId: body.employeeId || null }),
      },
      include: {
        service: {
          select: { id: true, name: true, price: true },
        },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'treatments',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(treatment)
  } catch (error) {
    console.error('Treatment update error:', error)
    return NextResponse.json({ error: 'فشل تحديث العلاج' }, { status: 500 })
  }
}

// DELETE /api/treatments/[id]
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.treatment.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'treatments',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Treatment delete error:', error)
    return NextResponse.json({ error: 'فشل حذف العلاج' }, { status: 500 })
  }
}
