import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/inventory
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const category = searchParams.get('category')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const where: any = { clinicId }
    if (category && category !== 'all') where.category = category

    const items = await db.inventoryItem.findMany({
      where,
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(items)
  } catch (error) {
    console.error('Inventory list error:', error)
    return NextResponse.json({ error: 'فشل تحميل المخزون' }, { status: 500 })
  }
}

// POST /api/inventory
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, name, category, quantity, minQuantity, unit, unitPrice, supplier, autoDeduct } = body

    if (!name?.trim()) {
      return NextResponse.json({ error: 'اسم العنصر مطلوب' }, { status: 400 })
    }

    const item = await db.inventoryItem.create({
      data: {
        clinicId,
        name: name.trim(),
        category: category || null,
        quantity: parseInt(quantity) || 0,
        minQuantity: parseInt(minQuantity) || 5,
        unit: unit?.trim() || null,
        unitPrice: parseFloat(unitPrice) || 0,
        supplier: supplier?.trim() || null,
        autoDeduct: autoDeduct || false,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'inventory',
        entityId: item.id,
        details: JSON.stringify({ name: item.name }),
      },
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    console.error('Inventory create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء العنصر' }, { status: 500 })
  }
}
