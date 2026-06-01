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
    const days = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      date.setHours(0, 0, 0, 0)
      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)

      const whereClause: any = {}
      if (clinicId) whereClause.clinicId = clinicId

      const count = await db.patient.count({
        where: {
          ...whereClause,
          createdAt: { gte: date, lt: nextDate },
        },
      })

      days.push({
        day: date.toLocaleDateString('ar', { weekday: 'short' }),
        patients: count,
      })
    }

    return NextResponse.json(days)
  } catch (error) {
    console.error('Patient growth data error:', error)
    return NextResponse.json([])
  }
}
