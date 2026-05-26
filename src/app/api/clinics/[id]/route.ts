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
    const body = await request.json()
    const clinic = await db.clinic.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.nameEn !== undefined && { nameEn: body.nameEn }),
        ...(body.address !== undefined && { address: body.address }),
        ...(body.phone !== undefined && { phone: body.phone }),
        ...(body.email !== undefined && { email: body.email }),
        ...(body.workingHours !== undefined && { workingHours: body.workingHours }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'clinics',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(clinic)
  } catch (error) {
    console.error('Clinic update error:', error)
    return NextResponse.json({ error: 'فشل تحديث العيادة' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser || authUser.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 403 })
  }

  const { id } = await params

  try {
    await db.clinic.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'clinics',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Clinic delete error:', error)
    return NextResponse.json({ error: 'فشل حذف العيادة' }, { status: 500 })
  }
}
