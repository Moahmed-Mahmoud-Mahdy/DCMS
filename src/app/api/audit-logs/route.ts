import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/audit-logs
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser || authUser.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const action = searchParams.get('action')
  const moduleFilter = searchParams.get('module')

  try {
    const where: any = {}
    if (action && action !== 'all') where.action = action
    if (moduleFilter && moduleFilter !== 'all') where.module = moduleFilter

    const logs = await db.auditLog.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    return NextResponse.json(logs)
  } catch (error) {
    console.error('Audit logs error:', error)
    return NextResponse.json({ error: 'فشل تحميل السجلات' }, { status: 500 })
  }
}
