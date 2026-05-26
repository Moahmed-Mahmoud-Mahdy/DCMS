import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/patients/stats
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
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const [total, newThisMonth, active, archived] = await Promise.all([
      db.patient.count({ where: { clinicId } }),
      db.patient.count({
        where: {
          clinicId,
          createdAt: { gte: startOfMonth },
        },
      }),
      db.patient.count({
        where: { clinicId, isArchived: false },
      }),
      db.patient.count({
        where: { clinicId, isArchived: true },
      }),
    ])

    return NextResponse.json({ total, newThisMonth, active, archived })
  } catch (error) {
    console.error('Patient stats error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإحصائيات' }, { status: 500 })
  }
}
