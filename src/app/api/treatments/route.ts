import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/treatments?patientId=xxx
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const patientId = searchParams.get('patientId')

  if (!patientId) {
    return NextResponse.json({ error: 'معرف المريض مطلوب' }, { status: 400 })
  }

  try {
    const treatments = await db.treatment.findMany({
      where: { patientId },
      include: {
        service: {
          select: { id: true, name: true, price: true },
        },
        employee: {
          select: { id: true, user: { select: { name: true } } },
        },
      },
      orderBy: { date: 'desc' },
    })
    return NextResponse.json(treatments)
  } catch (error) {
    console.error('Treatments list error:', error)
    return NextResponse.json({ error: 'فشل تحميل العلاجات' }, { status: 500 })
  }
}

// POST /api/treatments
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { patientId, serviceId, clinicId, toothNo, notes, status, employeeId } = body

    if (!patientId || !serviceId || !clinicId) {
      return NextResponse.json({ error: 'معرف المريض والخدمة والعيادة مطلوبون' }, { status: 400 })
    }

    const treatment = await db.treatment.create({
      data: {
        patientId,
        serviceId,
        clinicId,
        toothNo: toothNo || null,
        notes: notes || null,
        status: status || 'treated',
        employeeId: employeeId || null,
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
        action: 'CREATE',
        module: 'treatments',
        entityId: treatment.id,
        details: JSON.stringify({ toothNo, serviceId, status }),
      },
    })

    return NextResponse.json(treatment, { status: 201 })
  } catch (error) {
    console.error('Treatment create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء العلاج' }, { status: 500 })
  }
}
