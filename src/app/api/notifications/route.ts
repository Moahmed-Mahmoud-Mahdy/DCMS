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
  const unreadOnly = searchParams.get('unreadOnly') === 'true'
  const limit = parseInt(searchParams.get('limit') || '50')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const notifications = await db.notification.findMany({
      where: {
        clinicId,
        ...(unreadOnly ? { isRead: false } : {}),
        OR: [
          { userId: null }, // broadcast
          { userId: authUser.userId },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    })
    return NextResponse.json(notifications)
  } catch (error) {
    console.error('Notifications list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الإشعارات' }, { status: 500 })
  }
}

// POST /api/notifications — Create a new notification
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { title, message, type, userId, clinicId } = body

    if (!title || !message || !type || !clinicId) {
      return NextResponse.json(
        { error: 'العنوان والرسالة والنوع ومعرف العيادة مطلوبة' },
        { status: 400 }
      )
    }

    const validTypes = ['APPOINTMENT', 'INVENTORY', 'PAYMENT', 'SYSTEM']
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'نوع الإشعار غير صالح' },
        { status: 400 }
      )
    }

    const notification = await db.notification.create({
      data: {
        clinicId,
        title,
        message,
        type,
        userId: userId || null,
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
          title,
          message,
          type,
          userId: userId || null,
        }),
      })
    } catch (e) {
      // Don't fail the request if socket broadcast fails
      console.error('Socket broadcast failed:', e)
    }

    return NextResponse.json(notification, { status: 201 })
  } catch (error) {
    console.error('Create notification error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الإشعار' }, { status: 500 })
  }
}

// DELETE /api/notifications — Bulk delete notifications
export async function DELETE(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { ids, clinicId } = body

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'قائمة المعرفات مطلوبة' },
        { status: 400 }
      )
    }

    if (!clinicId) {
      return NextResponse.json(
        { error: 'معرف العيادة مطلوب' },
        { status: 400 }
      )
    }

    const result = await db.notification.deleteMany({
      where: {
        id: { in: ids },
        clinicId,
      },
    })

    return NextResponse.json({ deleted: result.count })
  } catch (error) {
    console.error('Bulk delete notifications error:', error)
    return NextResponse.json({ error: 'فشل حذف الإشعارات' }, { status: 500 })
  }
}
