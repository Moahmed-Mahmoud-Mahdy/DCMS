import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { hashPassword } from '@/lib/auth'

// GET /api/services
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
    const services = await db.service.findMany({
      where: { clinicId },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(services)
  } catch (error) {
    console.error('Services list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الخدمات' }, { status: 500 })
  }
}

// POST /api/services
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, name, nameEn, price, duration, description } = body

    if (!name?.trim() || price === undefined) {
      return NextResponse.json({ error: 'الاسم والسعر مطلوبان' }, { status: 400 })
    }

    const service = await db.service.create({
      data: {
        clinicId,
        name: name.trim(),
        nameEn: nameEn?.trim() || null,
        price: parseFloat(price) || 0,
        duration: parseInt(duration) || 30,
        description: description?.trim() || null,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'services',
        entityId: service.id,
        details: JSON.stringify({ name: service.name }),
      },
    })

    return NextResponse.json(service, { status: 201 })
  } catch (error) {
    console.error('Service create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الخدمة' }, { status: 500 })
  }
}
