import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')

  try {
    const whereClause: any = {}
    if (clinicId) whereClause.clinicId = clinicId

    const statuses = ['COMPLETED', 'PENDING', 'CONFIRMED', 'IN_TREATMENT', 'CANCELLED', 'NO_SHOW'] as const

    const counts = await Promise.all(
      statuses.map((status) =>
        db.appointment.count({
          where: { ...whereClause, status },
        })
      )
    )

    const data = statuses.map((status, index) => ({
      status,
      count: counts[index],
    }))

    return NextResponse.json(data)
  } catch (error) {
    console.error('Appointment status distribution error:', error)
    return NextResponse.json([], { status: 500 })
  }
}
