import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/appointments
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const status = searchParams.get('status')
  const date = searchParams.get('date')
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')
  const patientId = searchParams.get('patientId')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const where: any = { clinicId }
    if (status && status !== 'all') where.status = status
    if (patientId) where.patientId = patientId
    if (date) {
      const start = new Date(date)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      where.date = { gte: start, lt: end }
    } else if (startDate && endDate) {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      where.date = { gte: start, lte: end }
    }

    const appointments = await db.appointment.findMany({
      where,
      include: {
        patient: { select: { name: true, phone: true } },
        service: { select: { name: true, price: true } },
        employee: { select: { id: true, user: { select: { name: true } } } },
      },
      orderBy: [{ date: 'desc' }, { startTime: 'asc' }],
    })

    return NextResponse.json(appointments)
  } catch (error) {
    console.error('Appointments list error:', error)
    return NextResponse.json({ error: 'فشل تحميل المواعيد' }, { status: 500 })
  }
}

// POST /api/appointments
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, patientId, serviceId, employeeId, date, startTime, endTime, notes, status } = body

    if (!clinicId || !patientId || !date || !startTime) {
      return NextResponse.json({ error: 'الحقول المطلوبة ناقصة' }, { status: 400 })
    }

    const appointment = await db.appointment.create({
      data: {
        clinicId,
        patientId,
        serviceId: serviceId || null,
        employeeId: employeeId || null,
        date: new Date(date),
        startTime,
        endTime: endTime || startTime,
        notes: notes || null,
        status: status || 'PENDING',
      },
      include: {
        patient: { select: { name: true } },
        service: { select: { name: true } },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'appointments',
        entityId: appointment.id,
        details: JSON.stringify({ patientId, date, startTime }),
      },
    })

    return NextResponse.json(appointment, { status: 201 })
  } catch (error) {
    console.error('Appointment create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الموعد' }, { status: 500 })
  }
}
