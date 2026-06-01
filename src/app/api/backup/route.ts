import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyToken } from '@/lib/auth'

// GET /api/backup - Export all data as JSON (SUPER_ADMIN only)
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const token = authHeader.substring(7)
  const decoded = verifyToken(token)
  if (!decoded || decoded.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'صلاحيات غير كافية — يتطلب مدير النظام' }, { status: 403 })
  }

  try {
    // Fetch all data from each table
    const [
      users,
      sessions,
      doctors,
      clinics,
      employees,
      roles,
      permissions,
      rolePermissions,
      patients,
      appointments,
      services,
      treatments,
      payments,
      expenses,
      cashboxes,
      inventoryItems,
      attendance,
      payrolls,
      notifications,
      auditLogs,
    ] = await Promise.all([
      db.user.findMany(),
      db.session.findMany(),
      db.doctor.findMany(),
      db.clinic.findMany(),
      db.employee.findMany(),
      db.role.findMany(),
      db.permission.findMany(),
      db.rolePermission.findMany(),
      db.patient.findMany(),
      db.appointment.findMany(),
      db.service.findMany(),
      db.treatment.findMany(),
      db.payment.findMany(),
      db.expense.findMany(),
      db.cashbox.findMany(),
      db.inventoryItem.findMany(),
      db.attendance.findMany(),
      db.payroll.findMany(),
      db.notification.findMany(),
      db.auditLog.findMany(),
    ])

    const exportData = {
      exportDate: new Date().toISOString(),
      version: '1.0',
      data: {
        users,
        sessions,
        doctors,
        clinics,
        employees,
        roles,
        permissions,
        rolePermissions,
        patients,
        appointments,
        services,
        treatments,
        payments,
        expenses,
        cashboxes,
        inventoryItems,
        attendance,
        payrolls,
        notifications,
        auditLogs,
      },
    }

    return NextResponse.json(exportData)
  } catch (error) {
    console.error('Backup export error:', error)
    return NextResponse.json({ error: 'فشل تصدير البيانات' }, { status: 500 })
  }
}

// POST /api/backup - Import/restore data from JSON (SUPER_ADMIN only)
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('Authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const token = authHeader.substring(7)
  const decoded = verifyToken(token)
  if (!decoded || decoded.role !== 'SUPER_ADMIN') {
    return NextResponse.json({ error: 'صلاحيات غير كافية — يتطلب مدير النظام' }, { status: 403 })
  }

  try {
    const body = await request.json()

    // Validate structure
    if (!body.version || !body.data || typeof body.data !== 'object') {
      return NextResponse.json(
        { error: 'هيكل الملف غير صالح — يجب أن يحتوي على version و data' },
        { status: 400 }
      )
    }

    const data = body.data
    const requiredTables = ['users', 'clinics', 'patients', 'appointments']
    for (const table of requiredTables) {
      if (!Array.isArray(data[table])) {
        return NextResponse.json(
          { error: `الجدول "${table}" مفقود أو ليس مصفوفة` },
          { status: 400 }
        )
      }
    }

    const counts: Record<string, number> = {}

    // Delete in reverse dependency order (children first)
    // Order matters due to foreign key constraints
    await db.payment.deleteMany()
    await db.expense.deleteMany()
    await db.cashbox.deleteMany()
    await db.treatment.deleteMany()
    await db.appointment.deleteMany()
    await db.notification.deleteMany()
    await db.attendance.deleteMany()
    await db.payroll.deleteMany()
    await db.inventoryItem.deleteMany()
    await db.service.deleteMany()
    await db.patient.deleteMany()
    await db.rolePermission.deleteMany()
    await db.employee.deleteMany()
    await db.role.deleteMany()
    await db.clinic.deleteMany()
    await db.doctor.deleteMany()
    await db.auditLog.deleteMany()
    await db.session.deleteMany()
    await db.permission.deleteMany()
    await db.user.deleteMany()

    // Import in dependency order (parents first)
    // 1. Users (no FK dependencies)
    if (Array.isArray(data.users)) {
      for (const record of data.users) {
        await db.user.create({ data: record })
      }
      counts.users = data.users.length
    }

    // 2. Sessions (depends on users)
    if (Array.isArray(data.sessions)) {
      for (const record of data.sessions) {
        await db.session.create({ data: record })
      }
      counts.sessions = data.sessions.length
    }

    // 3. Doctors (depends on users)
    if (Array.isArray(data.doctors)) {
      for (const record of data.doctors) {
        await db.doctor.create({ data: record })
      }
      counts.doctors = data.doctors.length
    }

    // 4. Clinics (depends on doctors)
    if (Array.isArray(data.clinics)) {
      for (const record of data.clinics) {
        await db.clinic.create({ data: record })
      }
      counts.clinics = data.clinics.length
    }

    // 5. Permissions (no FK)
    if (Array.isArray(data.permissions)) {
      for (const record of data.permissions) {
        await db.permission.create({ data: record })
      }
      counts.permissions = data.permissions.length
    }

    // 6. Roles (depends on clinics)
    if (Array.isArray(data.roles)) {
      for (const record of data.roles) {
        await db.role.create({ data: record })
      }
      counts.roles = data.roles.length
    }

    // 7. Employees (depends on users, clinics, roles)
    if (Array.isArray(data.employees)) {
      for (const record of data.employees) {
        await db.employee.create({ data: record })
      }
      counts.employees = data.employees.length
    }

    // 8. Role Permissions (depends on roles, permissions)
    if (Array.isArray(data.rolePermissions)) {
      for (const record of data.rolePermissions) {
        await db.rolePermission.create({ data: record })
      }
      counts.rolePermissions = data.rolePermissions.length
    }

    // 9. Patients (depends on clinics)
    if (Array.isArray(data.patients)) {
      for (const record of data.patients) {
        await db.patient.create({ data: record })
      }
      counts.patients = data.patients.length
    }

    // 10. Services (depends on clinics)
    if (Array.isArray(data.services)) {
      for (const record of data.services) {
        await db.service.create({ data: record })
      }
      counts.services = data.services.length
    }

    // 11. Inventory (depends on clinics)
    if (Array.isArray(data.inventoryItems)) {
      for (const record of data.inventoryItems) {
        await db.inventoryItem.create({ data: record })
      }
      counts.inventoryItems = data.inventoryItems.length
    }

    // 12. Appointments (depends on clinics, patients, services, employees)
    if (Array.isArray(data.appointments)) {
      for (const record of data.appointments) {
        await db.appointment.create({ data: record })
      }
      counts.appointments = data.appointments.length
    }

    // 13. Treatments (depends on patients, services, clinics, employees)
    if (Array.isArray(data.treatments)) {
      for (const record of data.treatments) {
        await db.treatment.create({ data: record })
      }
      counts.treatments = data.treatments.length
    }

    // 14. Payments (depends on clinics, patients, appointments)
    if (Array.isArray(data.payments)) {
      for (const record of data.payments) {
        await db.payment.create({ data: record })
      }
      counts.payments = data.payments.length
    }

    // 15. Expenses (depends on clinics)
    if (Array.isArray(data.expenses)) {
      for (const record of data.expenses) {
        await db.expense.create({ data: record })
      }
      counts.expenses = data.expenses.length
    }

    // 16. Cashboxes (depends on clinics)
    if (Array.isArray(data.cashboxes)) {
      for (const record of data.cashboxes) {
        await db.cashbox.create({ data: record })
      }
      counts.cashboxes = data.cashboxes.length
    }

    // 17. Attendance (depends on employees, clinics)
    if (Array.isArray(data.attendance)) {
      for (const record of data.attendance) {
        await db.attendance.create({ data: record })
      }
      counts.attendance = data.attendance.length
    }

    // 18. Payrolls (depends on employees, clinics)
    if (Array.isArray(data.payrolls)) {
      for (const record of data.payrolls) {
        await db.payroll.create({ data: record })
      }
      counts.payrolls = data.payrolls.length
    }

    // 19. Notifications (depends on clinics)
    if (Array.isArray(data.notifications)) {
      for (const record of data.notifications) {
        await db.notification.create({ data: record })
      }
      counts.notifications = data.notifications.length
    }

    // 20. Audit Logs (depends on users)
    if (Array.isArray(data.auditLogs)) {
      for (const record of data.auditLogs) {
        await db.auditLog.create({ data: record })
      }
      counts.auditLogs = data.auditLogs.length
    }

    return NextResponse.json({
      message: 'تم استعادة البيانات بنجاح',
      counts,
    })
  } catch (error) {
    console.error('Backup restore error:', error)
    const message = error instanceof Error ? error.message : 'فشل استعادة البيانات'
    return NextResponse.json({ error: `فشل استعادة البيانات: ${message}` }, { status: 500 })
  }
}
