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
    const item = await db.inventoryItem.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.category !== undefined && { category: body.category || null }),
        ...(body.quantity !== undefined && { quantity: parseInt(body.quantity) || 0 }),
        ...(body.minQuantity !== undefined && { minQuantity: parseInt(body.minQuantity) || 5 }),
        ...(body.unit !== undefined && { unit: body.unit || null }),
        ...(body.unitPrice !== undefined && { unitPrice: parseFloat(body.unitPrice) || 0 }),
        ...(body.supplier !== undefined && { supplier: body.supplier || null }),
        ...(body.autoDeduct !== undefined && { autoDeduct: body.autoDeduct }),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'inventory',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(item)
  } catch (error) {
    console.error('Inventory update error:', error)
    return NextResponse.json({ error: 'فشل تحديث العنصر' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.inventoryItem.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'inventory',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Inventory delete error:', error)
    return NextResponse.json({ error: 'فشل حذف العنصر' }, { status: 500 })
  }
}
