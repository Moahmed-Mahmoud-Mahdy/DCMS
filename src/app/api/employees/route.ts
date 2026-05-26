import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'
import { hashPassword } from '@/lib/auth'

// GET /api/employees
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
    const employees = await db.employee.findMany({
      where: { clinicId },
      include: {
        user: { select: { name: true, email: true, phone: true, role: true } },
        role: { select: { name: true } },
      },
      orderBy: { createdAt: 'desc' },
    })
    return NextResponse.json(employees)
  } catch (error) {
    console.error('Employees list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الموظفين' }, { status: 500 })
  }
}

// POST /api/employees
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser || (authUser.role !== 'SUPER_ADMIN' && authUser.role !== 'DOCTOR')) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { clinicId, name, email, phone, password, roleId, salary, commission, hireDate } = body

    if (!name?.trim() || !email?.trim() || !password) {
      return NextResponse.json({ error: 'الاسم والبريد وكلمة المرور مطلوبون' }, { status: 400 })
    }

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim()

    // Check email uniqueness
    const existingUser = await db.user.findUnique({ where: { email: normalizedEmail } })
    if (existingUser) {
      return NextResponse.json({ error: 'البريد الإلكتروني مسجل مسبقاً' }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    const user = await db.user.create({
      data: {
        email: normalizedEmail,
        name: name.trim(),
        phone: phone?.trim() || null,
        passwordHash,
        role: 'EMPLOYEE',
      },
    })

    const employee = await db.employee.create({
      data: {
        userId: user.id,
        clinicId,
        roleId: roleId || null,
        salary: parseFloat(salary) || 0,
        commission: parseFloat(commission) || 0,
        hireDate: hireDate ? new Date(hireDate) : null,
      },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        role: { select: { name: true } },
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'employees',
        entityId: employee.id,
        details: JSON.stringify({ name: user.name }),
      },
    })

    return NextResponse.json(employee, { status: 201 })
  } catch (error) {
    console.error('Employee create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الموظف' }, { status: 500 })
  }
}
