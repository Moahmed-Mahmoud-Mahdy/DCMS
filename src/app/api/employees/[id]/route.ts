import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { hashPassword } from '@/lib/auth'

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    const body = await request.json()

    // Get current employee
    const employee = await db.employee.findUnique({
      where: { id },
      include: { user: true },
    })

    if (!employee) {
      return NextResponse.json({ error: 'الموظف غير موجود' }, { status: 404 })
    }

    // Update user info
    if (body.name || body.email || body.phone || body.password) {
      const userData: any = {}
      if (body.name) userData.name = body.name.trim()
      if (body.email) userData.email = body.email.toLowerCase().trim()
      if (body.phone !== undefined) userData.phone = body.phone?.trim() || null
      if (body.password) userData.passwordHash = await hashPassword(body.password)

      await db.user.update({
        where: { id: employee.userId },
        data: userData,
      })
    }

    // Update employee info
    const employeeData: any = {}
    if (body.roleId !== undefined) employeeData.roleId = body.roleId || null
    if (body.salary !== undefined) employeeData.salary = parseFloat(body.salary) || 0
    if (body.commission !== undefined) employeeData.commission = parseFloat(body.commission) || 0
    if (body.hireDate !== undefined) employeeData.hireDate = body.hireDate ? new Date(body.hireDate) : null
    if (body.isActive !== undefined) employeeData.isActive = body.isActive

    const updatedEmployee = await db.employee.update({
      where: { id },
      data: employeeData,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        role: { select: { name: true } },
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

    return NextResponse.json(updatedEmployee)
  } catch (error) {
    console.error('Employee update error:', error)
    return NextResponse.json({ error: 'فشل تحديث الموظف' }, { status: 500 })
  }
}
