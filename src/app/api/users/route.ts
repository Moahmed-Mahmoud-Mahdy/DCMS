import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, hashPassword } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser || authUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح. يجب أن تكون مدير النظام' },
        { status: 403 }
      )
    }

    const users = await db.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        employee: {
          select: {
            clinicId: true,
            clinic: { select: { id: true, name: true } },
          },
        },
        doctor: {
          select: {
            id: true,
            specialty: true,
            clinics: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تحميل المستخدمين' },
      { status: 500 }
    )
  }
}

// POST /api/users - Create a new user (SUPER_ADMIN only)
export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser || authUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح. يجب أن تكون مدير النظام' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, email, password, phone, role, clinicId, specialty, licenseNo } = body

    // Validate required fields
    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json(
        { error: 'الاسم والبريد الإلكتروني وكلمة المرور مطلوبون' },
        { status: 400 }
      )
    }

    // Validate role
    const validRoles = ['SUPER_ADMIN', 'DOCTOR', 'EMPLOYEE']
    const userRole = role || 'EMPLOYEE'
    if (!validRoles.includes(userRole)) {
      return NextResponse.json(
        { error: 'الدور غير صالح' },
        { status: 400 }
      )
    }

    // EMPLOYEE requires a clinicId
    if (userRole === 'EMPLOYEE' && !clinicId) {
      return NextResponse.json(
        { error: 'يجب تحديد العيادة للموظف' },
        { status: 400 }
      )
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email: normalizedEmail },
    })
    if (existingUser) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني مستخدم بالفعل' },
        { status: 409 }
      )
    }

    // Verify clinic exists if provided
    if (clinicId) {
      const clinic = await db.clinic.findUnique({ where: { id: clinicId } })
      if (!clinic) {
        return NextResponse.json(
          { error: 'العيادة غير موجودة' },
          { status: 404 }
        )
      }
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user and associated record in a transaction
    const result = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          name: name.trim(),
          phone: phone?.trim() || null,
          role: userRole,
        },
      })

      if (userRole === 'DOCTOR') {
        const doctor = await tx.doctor.create({
          data: {
            userId: user.id,
            specialty: specialty?.trim() || null,
            licenseNo: licenseNo?.trim() || null,
          },
        })
        return { user, doctor }
      } else if (userRole === 'EMPLOYEE') {
        const employee = await tx.employee.create({
          data: {
            userId: user.id,
            clinicId: clinicId,
          },
        })
        return { user, employee }
      }

      // SUPER_ADMIN - no associated record needed
      return { user }
    })

    // Create audit log
    try {
      await db.auditLog.create({
        data: {
          userId: authUser.userId,
          action: 'CREATE',
          module: 'users',
          entityId: result.user.id,
          details: JSON.stringify({ name: result.user.name, email: result.user.email, role: userRole }),
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log failure shouldn't block user creation
    }

    // Build response
    const userResponse: Record<string, unknown> = {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      phone: result.user.phone,
      isActive: result.user.isActive,
      createdAt: result.user.createdAt,
    }

    if (userRole === 'DOCTOR' && result.doctor) {
      userResponse.doctorId = result.doctor.id
      userResponse.specialty = result.doctor.specialty
      userResponse.licenseNo = result.doctor.licenseNo
      userResponse.clinics = []
    } else if (userRole === 'EMPLOYEE' && result.employee) {
      userResponse.clinicId = result.employee.clinicId
      userResponse.permissions = []
    }

    return NextResponse.json({ user: userResponse }, { status: 201 })
  } catch (error) {
    console.error('Create user error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في إنشاء المستخدم' },
      { status: 500 }
    )
  }
}
