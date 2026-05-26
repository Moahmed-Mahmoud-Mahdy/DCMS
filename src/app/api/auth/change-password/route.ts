import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser, verifyPassword, hashPassword } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const authUser = await getAuthUser(request)
    if (!authUser) {
      return NextResponse.json(
        { error: 'غير مصرح بالوصول' },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'كلمة المرور الحالية والجديدة مطلوبتان' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل' },
        { status: 400 }
      )
    }

    // Get current user with password hash
    const user = await db.user.findUnique({
      where: { id: authUser.userId },
      select: { id: true, passwordHash: true },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      )
    }

    // Verify current password
    const isValid = await verifyPassword(currentPassword, user.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        { error: 'كلمة المرور الحالية غير صحيحة' },
        { status: 401 }
      )
    }

    // Hash and update new password
    const newHash = await hashPassword(newPassword)
    await db.user.update({
      where: { id: authUser.userId },
      data: { passwordHash: newHash },
    })

    // Create audit log
    try {
      await db.auditLog.create({
        data: {
          userId: authUser.userId,
          action: 'UPDATE',
          module: 'auth',
          details: JSON.stringify({ action: 'change_password' }),
          ipAddress: request.headers.get('x-forwarded-for') || null,
        },
      })
    } catch {
      // Audit log failure shouldn't block the operation
    }

    return NextResponse.json({ message: 'تم تغيير كلمة المرور بنجاح' })
  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json(
      { error: 'حدث خطأ في تغيير كلمة المرور' },
      { status: 500 }
    )
  }
}
