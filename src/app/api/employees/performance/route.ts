import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/employees/performance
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
    // Get all employees for the clinic
    const employees = await db.employee.findMany({
      where: { clinicId },
      include: {
        user: { select: { name: true, email: true, role: true } },
      },
    })

    const performanceData = await Promise.all(
      employees.map(async (emp) => {
        // Count completed appointments
        const completedAppointments = await db.appointment.count({
          where: {
            employeeId: emp.id,
            clinicId,
            status: 'COMPLETED',
          },
        })

        // Count total appointments assigned
        const totalAppointments = await db.appointment.count({
          where: {
            employeeId: emp.id,
            clinicId,
          },
        })

        // Calculate revenue from completed appointments with paid payments
        const completedApts = await db.appointment.findMany({
          where: {
            employeeId: emp.id,
            clinicId,
            status: 'COMPLETED',
          },
          include: {
            payment: { select: { paid: true } },
          },
        })

        const totalRevenue = completedApts.reduce((sum, apt) => {
          return sum + (apt.payment?.paid || 0)
        }, 0)

        // Completion rate
        const completionRate = totalAppointments > 0
          ? Math.round((completedAppointments / totalAppointments) * 100)
          : 0

        // Rating from completion rate (1-5 scale)
        const rating = completionRate >= 90 ? 5
          : completionRate >= 75 ? 4
          : completionRate >= 50 ? 3
          : completionRate >= 25 ? 2
          : 1

        return {
          employeeId: emp.id,
          completedAppointments,
          totalAppointments,
          totalRevenue,
          completionRate,
          rating,
        }
      })
    )

    return NextResponse.json(performanceData)
  } catch (error) {
    console.error('Employee performance error:', error)
    return NextResponse.json({ error: 'فشل تحميل بيانات الأداء' }, { status: 500 })
  }
}
