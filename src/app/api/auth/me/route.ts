import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: Request) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json(
        { error: 'غير مصرح بالوصول' },
        { status: 401 }
      )
    }

    // Get full user details
    const user = await db.user.findUnique({
      where: { id: authUser.userId },
      include: {
        doctor: {
          include: {
            clinics: {
              select: {
                id: true,
                name: true,
                nameEn: true,
                address: true,
                phone: true,
                email: true,
                logo: true,
                isActive: true,
              },
            },
          },
        },
        employee: {
          include: {
            clinic: {
              select: {
                id: true,
                name: true,
                nameEn: true,
                address: true,
                phone: true,
                email: true,
                logo: true,
                isActive: true,
              },
            },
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
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      )
    }

    // Build response based on role
    const userResponse: Record<string, unknown> = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      phone: user.phone,
      profileImage: user.profileImage,
      isActive: user.isActive,
      createdAt: user.createdAt,
    }

    if (user.role === 'SUPER_ADMIN') {
      // Basic info only for SUPER_ADMIN
    } else if (user.role === 'DOCTOR' && user.doctor) {
      userResponse.doctorId = user.doctor.id
      userResponse.specialty = user.doctor.specialty
      userResponse.licenseNo = user.doctor.licenseNo
      userResponse.clinics = user.doctor.clinics
    } else if (user.role === 'EMPLOYEE' && user.employee) {
      userResponse.employeeId = user.employee.id
      userResponse.clinicId = user.employee.clinicId
      userResponse.clinic = user.employee.clinic
      userResponse.salary = user.employee.salary
      userResponse.commission = user.employee.commission
      userResponse.permissions =
        user.employee.role?.permissions.map((p) => p.permission.name) ?? []
      userResponse.roleName = user.employee.role?.name
    }

    return NextResponse.json({ user: userResponse })
  } catch (error) {
    console.error('Get current user error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في جلب بيانات المستخدم' },
      { status: 500 }
    )
  }
}

// PUT /api/auth/me - Update current user profile
export async function PUT(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json(
        { error: 'غير مصرح بالوصول' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { name, phone } = body

    // Build update data - only allow updating name and phone
    const updateData: { name?: string; phone?: string } = {}
    if (name !== undefined && name.trim()) {
      updateData.name = name.trim()
    }
    if (phone !== undefined) {
      updateData.phone = phone.trim() || null
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'لم يتم توفير بيانات للتحديث' },
        { status: 400 }
      )
    }

    const updatedUser = await db.user.update({
      where: { id: authUser.userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        phone: true,
        profileImage: true,
        isActive: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ user: updatedUser })
  } catch (error) {
    console.error('Update profile error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تحديث البيانات' },
      { status: 500 }
    )
  }
}
