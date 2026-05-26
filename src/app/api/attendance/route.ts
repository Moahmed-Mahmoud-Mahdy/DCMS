import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/attendance
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const attendance = await db.attendance.findMany({
      where: { clinicId, date: { gte: today } },
      include: {
        employee: {
          include: { user: { select: { name: true } } },
        },
      },
      orderBy: { date: 'desc' },
    })
    return NextResponse.json(attendance)
  } catch (error) {
    console.error('Attendance list error:', error)
    return NextResponse.json({ error: 'فشل تحميل سجلات الحضور' }, { status: 500 })
  }
}

// POST /api/attendance (check-in / check-out)
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, action } = body

    if (!clinicId || !action) {
      return NextResponse.json({ error: 'الحقول المطلوبة ناقصة' }, { status: 400 })
    }

    // Get employee record
    const employee = await db.employee.findFirst({
      where: { userId: authUser.userId, clinicId },
    })

    if (!employee) {
      return NextResponse.json({ error: 'موظف غير موجود في هذه العيادة' }, { status: 404 })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const existingRecord = await db.attendance.findUnique({
      where: {
        employeeId_date: { employeeId: employee.id, date: today },
      },
    })

    if (action === 'checkIn') {
      if (existingRecord?.checkIn) {
        return NextResponse.json({ error: 'تم تسجيل الحضور مسبقاً' }, { status: 400 })
      }

      const now = new Date()
      const isLate = now.getHours() >= 9 && now.getMinutes() > 15

      if (existingRecord) {
        const record = await db.attendance.update({
          where: { id: existingRecord.id },
          data: { checkIn: now, status: isLate ? 'LATE' : 'PRESENT' },
        })
        return NextResponse.json(record)
      }

      const record = await db.attendance.create({
        data: {
          employeeId: employee.id,
          clinicId,
          date: today,
          checkIn: now,
          status: isLate ? 'LATE' : 'PRESENT',
        },
      })
      return NextResponse.json(record, { status: 201 })
    }

    if (action === 'checkOut') {
      if (!existingRecord) {
        return NextResponse.json({ error: 'لم يتم تسجيل الحضور بعد' }, { status: 400 })
      }

      const record = await db.attendance.update({
        where: { id: existingRecord.id },
        data: { checkOut: new Date() },
      })
      return NextResponse.json(record)
    }

    return NextResponse.json({ error: 'إجراء غير صالح' }, { status: 400 })
  } catch (error) {
    console.error('Attendance error:', error)
    return NextResponse.json({ error: 'فشل تسجيل الحضور' }, { status: 500 })
  }
}
