import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword, generateToken, getAuthUser } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json(
        { error: 'البريد الإلكتروني وكلمة المرور مطلوبان' },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        doctor: {
          include: {
            clinics: true,
          },
        },
        employee: {
          include: {
            clinic: true,
            role: {
              include: {
                permissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'بيانات الدخول غير صحيحة' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'هذا الحساب معطل. يرجى التواصل مع الإدارة' },
        { status: 403 }
      )
    }

    // Verify password
    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        { error: 'بيانات الدخول غير صحيحة' },
        { status: 401 }
      )
    }

    // Generate JWT token
    const token = generateToken({ userId: user.id, role: user.role })

    // Build user response
    const userResponse: Record<string, unknown> = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      profileImage: user.profileImage,
    }

    // Add role-specific data
    if (user.role === 'EMPLOYEE' && user.employee) {
      userResponse.clinicId = user.employee.clinicId
      userResponse.permissions =
        user.employee.role?.permissions.map((p) => p.permission.name) ?? []
      userResponse.clinic = {
        id: user.employee.clinic.id,
        name: user.employee.clinic.name,
        nameEn: user.employee.clinic.nameEn,
      }
    } else if (user.role === 'DOCTOR' && user.doctor) {
      userResponse.clinics = user.doctor.clinics.map((c) => ({
        id: c.id,
        name: c.name,
        nameEn: c.nameEn,
        isActive: c.isActive,
      }))
      userResponse.doctorId = user.doctor.id
      userResponse.specialty = user.doctor.specialty
      userResponse.licenseNo = user.doctor.licenseNo
      // Set clinicId to the first active clinic for DOCTOR role
      userResponse.clinicId = user.doctor.clinics.find((c: { isActive: boolean }) => c.isActive)?.id || user.doctor.clinics[0]?.id || null
    }

    // Create audit log for login
    try {
      const authUser = await getAuthUser(request)
      await db.auditLog.create({
        data: {
          userId: user.id,
          action: 'LOGIN',
          module: 'auth',
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log creation failure shouldn't block login
    }

    return NextResponse.json({
      token,
      user: userResponse,
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تسجيل الدخول' },
      { status: 500 }
    )
  }
}
