import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, generateToken, getAuthUser } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password, name, phone, role, clinicId, specialty, licenseNo } = body

    // Validate required fields
    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني وكلمة المرور والاسم مطلوبان' },
        { status: 400 }
      )
    }

    // Validate role
    const validRoles = ['DOCTOR', 'EMPLOYEE']
    const userRole = role || 'EMPLOYEE'
    if (!validRoles.includes(userRole)) {
      return NextResponse.json(
        { error: 'الدور غير صالح. يجب أن يكون DOCTOR أو EMPLOYEE' },
        { status: 400 }
      )
    }

    // Check if creating a DOCTOR account requires SUPER_ADMIN
    if (userRole === 'DOCTOR') {
      const authUser = await getAuthUser(request)
      if (!authUser || authUser.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'فقط مدير النظام يمكنه إنشاء حسابات الأطباء' },
          { status: 403 }
        )
      }
    }

    // EMPLOYEE requires a clinicId
    if (userRole === 'EMPLOYEE' && !clinicId) {
      return NextResponse.json(
        { error: 'يجب تحديد العيادة للموظف' },
        { status: 400 }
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

    // Check if email already exists
    const existingUser = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    })
    if (existingUser) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني مستخدم بالفعل' },
        { status: 409 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user and associated record in a transaction
    const result = await db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: email.toLowerCase().trim(),
          passwordHash,
          name,
          phone: phone || null,
          role: userRole,
        },
      })

      if (userRole === 'DOCTOR') {
        // Create Doctor record
        const doctor = await tx.doctor.create({
          data: {
            userId: user.id,
            specialty: specialty || null,
            licenseNo: licenseNo || null,
          },
        })

        return { user, doctor }
      } else {
        // Create Employee record
        const employee = await tx.employee.create({
          data: {
            userId: user.id,
            clinicId: clinicId,
          },
        })

        return { user, employee }
      }
    })

    // Generate JWT token
    const token = generateToken({ userId: result.user.id, role: result.user.role })

    // Build response
    const userResponse: Record<string, unknown> = {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
      phone: result.user.phone,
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

    // Create audit log
    try {
      await db.auditLog.create({
        data: {
          userId: result.user.id,
          action: 'CREATE',
          module: 'auth',
          details: JSON.stringify({ action: 'register', role: userRole }),
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log failure shouldn't block registration
    }

    return NextResponse.json({
      token,
      user: userResponse,
    })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في إنشاء الحساب' },
      { status: 500 }
    )
  }
}
