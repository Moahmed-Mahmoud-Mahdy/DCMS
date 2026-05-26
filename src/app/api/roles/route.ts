import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/roles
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
    const roles = await db.role.findMany({
      where: { clinicId },
      include: {
        permissions: {
          include: {
            permission: { select: { name: true, module: true } },
          },
        },
        _count: { select: { employees: true } },
      },
      orderBy: { name: 'asc' },
    })
    return NextResponse.json(roles)
  } catch (error) {
    console.error('Roles list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الأدوار' }, { status: 500 })
  }
}

// POST /api/roles
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, name, description, permissions } = body

    if (!name?.trim()) {
      return NextResponse.json({ error: 'اسم الدور مطلوب' }, { status: 400 })
    }

    const role = await db.role.create({
      data: {
        clinicId,
        name: name.trim(),
        description: description?.trim() || null,
      },
    })

    // Add permissions
    if (permissions && Array.isArray(permissions) && permissions.length > 0) {
      const permissionRecords = await db.permission.findMany({
        where: { name: { in: permissions } },
      })

      await db.rolePermission.createMany({
        data: permissionRecords.map((p) => ({
          roleId: role.id,
          permissionId: p.id,
        })),
        skipDuplicates: true,
      })
    }

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'employees',
        entityId: role.id,
        details: JSON.stringify({ name: role.name, permissions }),
      },
    })

    const fullRole = await db.role.findUnique({
      where: { id: role.id },
      include: {
        permissions: {
          include: { permission: { select: { name: true, module: true } } },
        },
      },
    })

    return NextResponse.json(fullRole, { status: 201 })
  } catch (error) {
    console.error('Role create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الدور' }, { status: 500 })
  }
}
