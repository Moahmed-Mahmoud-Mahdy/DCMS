import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/patients
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const search = searchParams.get('search') || ''
  const archived = searchParams.get('archived') === 'true'
  const page = parseInt(searchParams.get('page') || '1')
  const limit = parseInt(searchParams.get('limit') || '20')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const where: any = { clinicId }
    if (!archived) where.isArchived = false
    if (archived) where.isArchived = true
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
      ]
    }

    const [patients, total] = await Promise.all([
      db.patient.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      db.patient.count({ where }),
    ])

    return NextResponse.json({ patients, total })
  } catch (error) {
    console.error('Patients list error:', error)
    return NextResponse.json({ error: 'فشل تحميل المرضى' }, { status: 500 })
  }
}

// POST /api/patients
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, name, phone, phone2, email, dateOfBirth, gender, address, medicalNotes, allergies } = body

    if (!name?.trim() || !phone?.trim()) {
      return NextResponse.json({ error: 'الاسم ورقم الهاتف مطلوبان' }, { status: 400 })
    }

    // Check unique phone per clinic
    const existing = await db.patient.findUnique({
      where: { clinicId_phone: { clinicId, phone } },
    })
    if (existing) {
      return NextResponse.json({ error: 'رقم الهاتف مسجل مسبقاً في هذه العيادة' }, { status: 400 })
    }

    const patient = await db.patient.create({
      data: {
        clinicId,
        name: name.trim(),
        phone: phone.trim(),
        phone2: phone2?.trim() || null,
        email: email?.trim() || null,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender: gender || null,
        address: address?.trim() || null,
        medicalNotes: medicalNotes?.trim() || null,
        allergies: allergies?.trim() || null,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'patients',
        entityId: patient.id,
        details: JSON.stringify({ name: patient.name }),
      },
    })

    return NextResponse.json(patient, { status: 201 })
  } catch (error) {
    console.error('Patient create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء المريض' }, { status: 500 })
  }
}
