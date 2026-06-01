import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, hashPassword } from '@/lib/auth'

// GET /api/doctors - List all doctors (SUPER_ADMIN only)
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser || authUser.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'غير مصرح - مدير النظام فقط' }, { status: 403 })
  }

  try {
    const doctors = await db.doctor.findMany({
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
        clinics: {
          select: {
            id: true,
            name: true,
            nameEn: true,
            isActive: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Add clinic count to each doctor
    const result = doctors.map((doc) => ({
      ...doc,
      clinicCount: doc.clinics.length,
    }))

    return NextResponse.json(result)
  } catch (error) {
    console.error('Doctors list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الأطباء' }, { status: 500 })
  }
}

// POST /api/doctors - Create a new doctor (SUPER_ADMIN only)
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser || authUser.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'غير مصرح - مدير النظام فقط' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, email, password, phone, specialty, licenseNo } = body

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json({ error: 'الاسم والبريد وكلمة المرور مطلوبون' }, { status: 400 })
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Check email uniqueness
    const existingUser = await db.user.findUnique({ where: { email: normalizedEmail } })
    if (existingUser) {
      return NextResponse.json({ error: 'البريد الإلكتروني مسجل مسبقاً' }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    const user = await db.user.create({
      data: {
        email: normalizedEmail,
        name: name.trim(),
        passwordHash,
        phone: phone?.trim() || null,
        role: 'DOCTOR',
      },
    })

    const doctor = await db.doctor.create({
      data: {
        userId: user.id,
        specialty: specialty?.trim() || null,
        licenseNo: licenseNo?.trim() || null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            isActive: true,
          },
        },
        clinics: {
          select: {
            id: true,
            name: true,
            nameEn: true,
            isActive: true,
          },
        },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'doctors',
        entityId: doctor.id,
        details: JSON.stringify({ name: user.name, email: user.email }),
      },
    })

    return NextResponse.json({ ...doctor, clinicCount: 0 }, { status: 201 })
  } catch (error) {
    console.error('Doctor create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء حساب الطبيب' }, { status: 500 })
  }
}
