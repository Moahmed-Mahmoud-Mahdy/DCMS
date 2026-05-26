import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, hashPassword } from '@/lib/auth'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const authUser = await getAuthUser(request)
    if (!authUser || authUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح. يجب أن تكون مدير النظام' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { name, phone, role, isActive, password } = body

    // Check user exists
    const existingUser = await db.user.findUnique({
      where: { id },
      include: { employee: true, doctor: true },
    })

    if (!existingUser) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      )
    }

    // Build update data
    const updateData: Record<string, unknown> = {}
    if (name !== undefined) updateData.name = name
    if (phone !== undefined) updateData.phone = phone || null
    if (isActive !== undefined) updateData.isActive = isActive
    if (password) updateData.passwordHash = await hashPassword(password)

    // Handle role change
    if (role && role !== existingUser.role) {
      const validRoles = ['SUPER_ADMIN', 'DOCTOR', 'EMPLOYEE']
      if (!validRoles.includes(role)) {
        return NextResponse.json(
          { error: 'الدور غير صالح' },
          { status: 400 }
        )
      }
      updateData.role = role
    }

    // Update user
    const updatedUser = await db.user.update({
      where: { id },
      data: updateData,
      include: {
        employee: { include: { clinic: { select: { id: true, name: true } } } },
        doctor: { include: { clinics: { select: { id: true, name: true } } } },
      },
    })

    // Create audit log
    try {
      await db.auditLog.create({
        data: {
          userId: authUser.userId,
          action: 'UPDATE',
          module: 'users',
          entityId: id,
          details: JSON.stringify({ name: updatedUser.name, role: updatedUser.role }),
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log failure shouldn't block update
    }

    // Build response
    const userResponse: Record<string, unknown> = {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      role: updatedUser.role,
      phone: updatedUser.phone,
      isActive: updatedUser.isActive,
      createdAt: updatedUser.createdAt,
    }

    if (updatedUser.employee) {
      userResponse.clinicId = updatedUser.employee.clinicId
      userResponse.clinic = updatedUser.employee.clinic
    }
    if (updatedUser.doctor) {
      userResponse.doctorId = updatedUser.doctor.id
      userResponse.specialty = updatedUser.doctor.specialty
      userResponse.clinics = updatedUser.doctor.clinics
    }

    return NextResponse.json({ user: userResponse })
  } catch (error) {
    console.error('Update user error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تحديث المستخدم' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const authUser = await getAuthUser(request)
    if (!authUser || authUser.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'غير مصرح' },
        { status: 403 }
      )
    }

    // Check user exists
    const existingUser = await db.user.findUnique({ where: { id } })
    if (!existingUser) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 })
    }

    // Don't allow deleting self
    if (existingUser.id === authUser.userId) {
      return NextResponse.json(
        { error: 'لا يمكنك حذف حسابك الخاص' },
        { status: 400 }
      )
    }

    await db.user.delete({ where: { id } })

    // Create audit log
    try {
      await db.auditLog.create({
        data: {
          userId: authUser.userId,
          action: 'DELETE',
          module: 'users',
          entityId: id,
          details: JSON.stringify({ name: existingUser.name }),
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log failure shouldn't block delete
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete user error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في حذف المستخدم' },
      { status: 500 }
    )
  }
}
