import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    const body = await request.json()
    const appointment = await db.appointment.update({
      where: { id },
      data: {
        ...(body.patientId !== undefined && { patientId: body.patientId }),
        ...(body.serviceId !== undefined && { serviceId: body.serviceId || null }),
        ...(body.employeeId !== undefined && { employeeId: body.employeeId || null }),
        ...(body.date !== undefined && { date: new Date(body.date) }),
        ...(body.startTime !== undefined && { startTime: body.startTime }),
        ...(body.endTime !== undefined && { endTime: body.endTime }),
        ...(body.notes !== undefined && { notes: body.notes || null }),
        ...(body.status !== undefined && { status: body.status }),
      },
      include: {
        patient: { select: { name: true } },
        service: { select: { name: true } },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'appointments',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(appointment)
  } catch (error) {
    console.error('Appointment update error:', error)
    return NextResponse.json({ error: 'فشل تحديث الموعد' }, { status: 500 })
  }
}
