import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/booking — Returns list of active clinics and their services (public, no auth)
export async function GET() {
  try {
    const clinics = await db.clinic.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        nameEn: true,
        address: true,
        phone: true,
        workingHours: true,
        services: {
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            nameEn: true,
            price: true,
            duration: true,
            description: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({ clinics })
  } catch (error) {
    console.error('Booking GET error:', error)
    return NextResponse.json({ error: 'فشل تحميل بيانات العيادات' }, { status: 500 })
  }
}

// POST /api/booking — Creates a new appointment from public booking (no auth)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { clinicId, serviceId, patientName, patientPhone, patientEmail, date, startTime } = body

    if (!clinicId || !serviceId || !patientName || !patientPhone || !date || !startTime) {
      return NextResponse.json(
        { error: 'جميع الحقول المطلوبة يجب ملؤها' },
        { status: 400 }
      )
    }

    // Verify clinic exists and is active
    const clinic = await db.clinic.findFirst({
      where: { id: clinicId, isActive: true },
    })
    if (!clinic) {
      return NextResponse.json(
        { error: 'العيادة غير موجودة أو غير نشطة' },
        { status: 404 }
      )
    }

    // Verify service exists and belongs to this clinic
    const service = await db.service.findFirst({
      where: { id: serviceId, clinicId, isActive: true },
    })
    if (!service) {
      return NextResponse.json(
        { error: 'الخدمة غير موجودة أو غير متاحة في هذه العيادة' },
        { status: 404 }
      )
    }

    // Calculate end time based on service duration
    const [startHour, startMin] = startTime.split(':').map(Number)
    const endMinutes = startHour * 60 + startMin + service.duration
    const endHour = Math.floor(endMinutes / 60) % 24
    const endMin = endMinutes % 60
    const endTime = `${String(endHour).padStart(2, '0')}:${String(endMin).padStart(2, '0')}`

    // Find or create patient by phone number
    let patient = await db.patient.findFirst({
      where: { clinicId, phone: patientPhone },
    })

    if (!patient) {
      patient = await db.patient.create({
        data: {
          clinicId,
          name: patientName,
          phone: patientPhone,
          email: patientEmail || null,
        },
      })
    } else {
      // Update patient info if provided
      if (patientEmail && !patient.email) {
        await db.patient.update({
          where: { id: patient.id },
          data: { email: patientEmail },
        })
      }
    }

    // Check for conflicting appointments
    const appointmentDate = new Date(date)
    appointmentDate.setHours(0, 0, 0, 0)
    const nextDay = new Date(appointmentDate)
    nextDay.setDate(nextDay.getDate() + 1)

    const conflicts = await db.appointment.findFirst({
      where: {
        clinicId,
        date: { gte: appointmentDate, lt: nextDay },
        startTime,
        status: { notIn: ['CANCELLED', 'NO_SHOW'] },
      },
    })

    if (conflicts) {
      return NextResponse.json(
        { error: 'هذا الموعد محجوز بالفعل، يرجى اختيار وقت آخر' },
        { status: 409 }
      )
    }

    // Create appointment with PENDING status
    const appointment = await db.appointment.create({
      data: {
        clinicId,
        patientId: patient.id,
        serviceId,
        date: appointmentDate,
        startTime,
        endTime,
        status: 'PENDING',
        notes: 'تم الحجز عبر الموقع الإلكتروني',
      },
    })

    // Create notification for the clinic
    await db.notification.create({
      data: {
        clinicId,
        title: 'حجز جديد',
        message: `حجز جديد للمريض ${patientName} - ${service.name} في ${startTime}`,
        type: 'APPOINTMENT',
        isRead: false,
      },
    })

    // Broadcast via WebSocket notification service (fire-and-forget)
    try {
      await fetch('http://localhost:3003/broadcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clinicId,
          title: 'حجز جديد',
          message: `حجز جديد للمريض ${patientName} - ${service.name} في ${startTime}`,
          type: 'APPOINTMENT',
        }),
      })
    } catch {
      // Don't fail the request if socket broadcast fails
    }

    return NextResponse.json({
      success: true,
      appointmentId: appointment.id,
      message: 'تم الحجز بنجاح',
    }, { status: 201 })
  } catch (error) {
    console.error('Booking POST error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الحجز' }, { status: 500 })
  }
}
