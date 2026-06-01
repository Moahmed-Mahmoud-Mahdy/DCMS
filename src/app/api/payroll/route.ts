import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/payroll
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const month = searchParams.get('month')
  const year = searchParams.get('year')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const where: any = { clinicId }
    if (month) where.month = parseInt(month)
    if (year) where.year = parseInt(year)

    const payrolls = await db.payroll.findMany({
      where,
      include: {
        employee: {
          include: { user: { select: { name: true } } },
        },
      },
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
    })
    return NextResponse.json(payrolls)
  } catch (error) {
    console.error('Payroll list error:', error)
    return NextResponse.json({ error: 'فشل تحميل كشوف الرواتب' }, { status: 500 })
  }
}

// POST /api/payroll - Generate payroll for all employees
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { clinicId, month, year } = body

    if (!clinicId || !month || !year) {
      return NextResponse.json({ error: 'الحقول المطلوبة ناقصة' }, { status: 400 })
    }

    const employees = await db.employee.findMany({
      where: { clinicId, isActive: true },
    })

    const payrolls = []
    for (const emp of employees) {
      // Check if payroll already exists
      const existing = await db.payroll.findUnique({
        where: {
          employeeId_month_year: {
            employeeId: emp.id,
            month: parseInt(month),
            year: parseInt(year),
          },
        },
      })

      if (!existing) {
        const baseSalary = emp.salary
        const commission = emp.commission
        const netSalary = baseSalary + commission

        const payroll = await db.payroll.create({
          data: {
            employeeId: emp.id,
            clinicId,
            month: parseInt(month),
            year: parseInt(year),
            baseSalary,
            commission,
            deductions: 0,
            netSalary,
            status: 'PENDING',
          },
        })
        payrolls.push(payroll)
      }
    }

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'employees',
        details: JSON.stringify({ month, year, count: payrolls.length }),
      },
    })

    return NextResponse.json(payrolls, { status: 201 })
  } catch (error) {
    console.error('Payroll create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء كشف الرواتب' }, { status: 500 })
  }
}
