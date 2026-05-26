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
    const service = await db.service.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.nameEn !== undefined && { nameEn: body.nameEn || null }),
        ...(body.price !== undefined && { price: parseFloat(body.price) || 0 }),
        ...(body.duration !== undefined && { duration: parseInt(body.duration) || 30 }),
        ...(body.description !== undefined && { description: body.description || null }),
        ...(body.isActive !== undefined && { isActive: body.isActive }),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'services',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(service)
  } catch (error) {
    console.error('Service update error:', error)
    return NextResponse.json({ error: 'فشل تحديث الخدمة' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.service.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'services',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Service delete error:', error)
    return NextResponse.json({ error: 'فشل حذف الخدمة' }, { status: 500 })
  }
}
