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
    const body = await request.json()

    // Update role basic info
    if (body.name || body.description) {
      await db.role.update({
        where: { id },
        data: {
          ...(body.name && { name: body.name.trim() }),
          ...(body.description !== undefined && { description: body.description?.trim() || null }),
        },
      })
    }

    // Update permissions
    if (body.permissions && Array.isArray(body.permissions)) {
      // Remove existing permissions
      await db.rolePermission.deleteMany({ where: { roleId: id } })

      // Add new permissions
      if (body.permissions.length > 0) {
        const permissionRecords = await db.permission.findMany({
          where: { name: { in: body.permissions } },
        })

        await db.rolePermission.createMany({
          data: permissionRecords.map((p) => ({
            roleId: id,
            permissionId: p.id,
          })),
          skipDuplicates: true,
        })
      }
    }

    const fullRole = await db.role.findUnique({
      where: { id },
      include: {
        permissions: {
          include: { permission: { select: { name: true, module: true } } },
        },
        _count: { select: { employees: true } },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'employees',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(fullRole)
  } catch (error) {
    console.error('Role update error:', error)
    return NextResponse.json({ error: 'فشل تحديث الدور' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.role.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'employees',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Role delete error:', error)
    return NextResponse.json({ error: 'فشل حذف الدور' }, { status: 500 })
  }
}
