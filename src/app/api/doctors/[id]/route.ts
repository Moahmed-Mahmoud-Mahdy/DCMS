import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, hashPassword } from '@/lib/auth'

// PUT /api/doctors/[id] - Update doctor details (SUPER_ADMIN only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authUser = await getAuthUser(request)
  if (!authUser || authUser.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'غير مصرح - مدير النظام فقط' }, { status: 403 })
  }

  try {
    const { id } = await params
    const body = await request.json()
    const { name, email, password, phone, specialty, licenseNo, isActive } = body

    // Check doctor exists
    const doctor = await db.doctor.findUnique({
      where: { id },
      include: { user: true },
    })

    if (!doctor) {
      return NextResponse.json({ error: 'الطبيب غير موجود' }, { status: 404 })
    }

    // Update user data
    const updateData: any = {}
    if (name?.trim()) updateData.name = name.trim()
    if (email?.trim()) updateData.email = email.toLowerCase().trim()
    if (phone !== undefined) updateData.phone = phone?.trim() || null
    if (typeof isActive === 'boolean') updateData.isActive = isActive

    // Update password if provided
    if (password) {
      updateData.passwordHash = await hashPassword(password)
    }

    await db.user.update({
      where: { id: doctor.userId },
      data: updateData,
    })

    // Update doctor data
    const doctorUpdateData: any = {}
    if (specialty !== undefined) doctorUpdateData.specialty = specialty?.trim() || null
    if (licenseNo !== undefined) doctorUpdateData.licenseNo = licenseNo?.trim() || null

    if (Object.keys(doctorUpdateData).length > 0) {
      await db.doctor.update({
        where: { id },
        data: doctorUpdateData,
      })
    }

    // Fetch updated doctor
    const updatedDoctor = await db.doctor.findUnique({
      where: { id },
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
        action: 'UPDATE',
        module: 'doctors',
        entityId: id,
        details: JSON.stringify({ name: updateData.name || doctor.user.name }),
      },
    })

    return NextResponse.json({ ...updatedDoctor, clinicCount: updatedDoctor?.clinics?.length || 0 })
  } catch (error) {
    console.error('Doctor update error:', error)
    return NextResponse.json({ error: 'فشل تحديث بيانات الطبيب' }, { status: 500 })
  }
}
