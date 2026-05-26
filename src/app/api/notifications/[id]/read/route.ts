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
    const notification = await db.notification.update({
      where: { id },
      data: { isRead: true },
    })
    return NextResponse.json(notification)
  } catch (error) {
    console.error('Mark read error:', error)
    return NextResponse.json({ error: 'فشل تحديث الإشعار' }, { status: 500 })
  }
}
