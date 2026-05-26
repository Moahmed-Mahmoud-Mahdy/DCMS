import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/clinics
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    let clinics
    if (authUser.role === 'SUPER_ADMIN') {
      clinics = await db.clinic.findMany({
        include: {
          _count: { select: { patients: true, employees: true, services: true, appointments: true } },
          doctor: { include: { user: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      })
    } else if (authUser.role === 'DOCTOR') {
      clinics = await db.clinic.findMany({
        where: { doctor: { userId: authUser.userId } },
        include: {
          _count: { select: { patients: true, employees: true, services: true, appointments: true } },
        },
        orderBy: { createdAt: 'desc' },
      })
    } else {
      // Employee can only see their clinic
      clinics = await db.clinic.findMany({
        where: { id: authUser.clinicId },
        include: {
          _count: { select: { patients: true, employees: true, services: true, appointments: true } },
        },
      })
    }

    return NextResponse.json(clinics)
  } catch (error) {
    console.error('Clinics list error:', error)
    return NextResponse.json({ error: 'فشل تحميل العيادات' }, { status: 500 })
  }
}

// POST /api/clinics
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser || (authUser.role !== 'SUPER_ADMIN' && authUser.role !== 'DOCTOR')) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, nameEn, address, phone, email, workingHours } = body

    if (!name?.trim()) {
      return NextResponse.json({ error: 'اسم العيادة مطلوب' }, { status: 400 })
    }

    // Get doctor ID
    let doctorId: string | undefined
    if (authUser.role === 'DOCTOR') {
      const doctor = await db.doctor.findUnique({ where: { userId: authUser.userId } })
      doctorId = doctor?.id
    } else {
      // Super admin needs to specify doctor or create under first doctor
      const firstDoctor = await db.doctor.findFirst()
      doctorId = firstDoctor?.id
    }

    if (!doctorId) {
      return NextResponse.json({ error: 'لا يوجد طبيب مسجل' }, { status: 400 })
    }

    const clinic = await db.clinic.create({
      data: {
        doctorId,
        name: name.trim(),
        nameEn: nameEn?.trim() || null,
        address: address?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        workingHours: workingHours?.trim() || null,
      },
    })

    // Audit log
    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'clinics',
        entityId: clinic.id,
        details: JSON.stringify({ name: clinic.name }),
      },
    })

    return NextResponse.json(clinic, { status: 201 })
  } catch (error) {
    console.error('Clinic create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء العيادة' }, { status: 500 })
  }
}
