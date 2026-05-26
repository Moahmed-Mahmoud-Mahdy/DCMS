import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/notifications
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
    const notifications = await db.notification.findMany({
      where: {
        clinicId,
        OR: [
          { userId: null }, // broadcast
          { userId: authUser.userId },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    })
    return NextResponse.json(notifications)
  } catch (error) {
    console.error('Notifications list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإشعارات' }, { status: 500 })
  }
}
