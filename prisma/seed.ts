import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ============================================
  // 1. Create SUPER_ADMIN user
  // ============================================
  const adminPasswordHash = await bcrypt.hash('admin123', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@dcms.com' },
    update: {},
    create: {
      email: 'admin@dcms.com',
      passwordHash: adminPasswordHash,
      name: 'مدير النظام',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  })

  console.log(`✅ SUPER_ADMIN created: ${admin.email}`)

  // ============================================
  // 2. Create default permissions
  // ============================================
  const permissionDefinitions = [
    // Patients module
    { name: 'patients.create', module: 'patients', description: 'إنشاء مريض جديد' },
    { name: 'patients.read', module: 'patients', description: 'عرض بيانات المرضى' },
    { name: 'patients.update', module: 'patients', description: 'تحديث بيانات المريض' },
    { name: 'patients.delete', module: 'patients', description: 'حذف مريض' },
    { name: 'patients.archive', module: 'patients', description: 'أرشفة مريض' },

    // Appointments module
    { name: 'appointments.create', module: 'appointments', description: 'إنشاء موعد جديد' },
    { name: 'appointments.read', module: 'appointments', description: 'عرض المواعيد' },
    { name: 'appointments.update', module: 'appointments', description: 'تحديث موعد' },
    { name: 'appointments.delete', module: 'appointments', description: 'حذف موعد' },
    { name: 'appointments.cancel', module: 'appointments', description: 'إلغاء موعد' },

    // Finance module
    { name: 'finance.create', module: 'finance', description: 'إنشاء عملية مالية' },
    { name: 'finance.read', module: 'finance', description: 'عرض البيانات المالية' },
    { name: 'finance.update', module: 'finance', description: 'تحديث بيانات مالية' },
    { name: 'finance.delete', module: 'finance', description: 'حذف عملية مالية' },

    // Inventory module
    { name: 'inventory.create', module: 'inventory', description: 'إضافة عنصر للمخزون' },
    { name: 'inventory.read', module: 'inventory', description: 'عرض المخزون' },
    { name: 'inventory.update', module: 'inventory', description: 'تحديث المخزون' },
    { name: 'inventory.delete', module: 'inventory', description: 'حذف من المخزون' },

    // Employees module
    { name: 'employees.create', module: 'employees', description: 'إنشاء موظف جديد' },
    { name: 'employees.read', module: 'employees', description: 'عرض بيانات الموظفين' },
    { name: 'employees.update', module: 'employees', description: 'تحديث بيانات موظف' },
    { name: 'employees.delete', module: 'employees', description: 'حذف موظف' },

    // Clinics module
    { name: 'clinics.create', module: 'clinics', description: 'إنشاء عيادة جديدة' },
    { name: 'clinics.read', module: 'clinics', description: 'عرض بيانات العيادات' },
    { name: 'clinics.update', module: 'clinics', description: 'تحديث بيانات العيادة' },
    { name: 'clinics.delete', module: 'clinics', description: 'حذف عيادة' },

    // Services module
    { name: 'services.create', module: 'services', description: 'إنشاء خدمة جديدة' },
    { name: 'services.read', module: 'services', description: 'عرض الخدمات' },
    { name: 'services.update', module: 'services', description: 'تحديث خدمة' },
    { name: 'services.delete', module: 'services', description: 'حذف خدمة' },

    // Reports module
    { name: 'reports.read', module: 'reports', description: 'عرض التقارير' },
    { name: 'reports.export', module: 'reports', description: 'تصدير التقارير' },

    // Settings module
    { name: 'settings.read', module: 'settings', description: 'عرض الإعدادات' },
    { name: 'settings.update', module: 'settings', description: 'تحديث الإعدادات' },
  ]

  console.log('📋 Creating permissions...')

  for (const perm of permissionDefinitions) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    })
  }

  console.log(`✅ ${permissionDefinitions.length} permissions created`)

  // ============================================
  // 3. Create a demo doctor with a clinic
  // ============================================
  const doctorPasswordHash = await bcrypt.hash('doctor123', 12)

  const doctor = await prisma.user.upsert({
    where: { email: 'doctor@dcms.com' },
    update: {},
    create: {
      email: 'doctor@dcms.com',
      passwordHash: doctorPasswordHash,
      name: 'د. أحمد محمد',
      phone: '0501234567',
      role: 'DOCTOR',
      isActive: true,
    },
  })

  const doctorRecord = await prisma.doctor.upsert({
    where: { userId: doctor.id },
    update: {},
    create: {
      userId: doctor.id,
      specialty: 'طب الأسنان العام',
      licenseNo: 'DEN-2024-001',
    },
  })

  // Create default clinic for the doctor
  const clinic = await prisma.clinic.upsert({
    where: { id: 'clinic-default-001' },
    update: {},
    create: {
      id: 'clinic-default-001',
      doctorId: doctorRecord.id,
      name: 'عيادة الابتسامة لطب الأسنان',
      nameEn: 'Smile Dental Clinic',
      address: 'الرياض، حي النخيل، شارع الملك فهد',
      phone: '0112345678',
      email: 'info@smiledental.com',
      isActive: true,
      workingHours: JSON.stringify({
        saturday: { open: '09:00', close: '17:00' },
        sunday: { open: '09:00', close: '17:00' },
        monday: { open: '09:00', close: '17:00' },
        tuesday: { open: '09:00', close: '17:00' },
        wednesday: { open: '09:00', close: '17:00' },
        thursday: { open: '09:00', close: '14:00' },
        friday: { closed: true },
      }),
    },
  })

  console.log(`✅ Doctor created: ${doctor.email} with clinic: ${clinic.name}`)

  // ============================================
  // 4. Create roles for the clinic
  // ============================================

  // Receptionist role
  const receptionistRole = await prisma.role.upsert({
    where: {
      clinicId_name: { clinicId: clinic.id, name: 'موظف استقبال' },
    },
    update: {},
    create: {
      clinicId: clinic.id,
      name: 'موظف استقبال',
      nameEn: 'Receptionist',
      description: 'موظف الاستقبال - إدارة المواعيد والمرضى',
      isDefault: false,
    },
  })

  // Assistant role
  const assistantRole = await prisma.role.upsert({
    where: {
      clinicId_name: { clinicId: clinic.id, name: 'مساعد طبي' },
    },
    update: {},
    create: {
      clinicId: clinic.id,
      name: 'مساعد طبي',
      nameEn: 'Assistant',
      description: 'مساعد طبي - مساعدة الطبيب في العلاج',
      isDefault: false,
    },
  })

  console.log('👥 Creating role permissions...')

  // Assign permissions to Receptionist role
  const receptionistPermissions = [
    'patients.create', 'patients.read', 'patients.update',
    'appointments.create', 'appointments.read', 'appointments.update', 'appointments.cancel',
    'services.read',
    'finance.read', 'finance.create',
  ]

  for (const permName of receptionistPermissions) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: receptionistRole.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: receptionistRole.id,
          permissionId: permission.id,
        },
      })
    }
  }

  // Assign permissions to Assistant role
  const assistantPermissions = [
    'patients.read', 'patients.update',
    'appointments.read', 'appointments.update',
    'services.read',
    'inventory.read', 'inventory.update',
    'treatments.read',
  ]

  for (const permName of assistantPermissions) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: assistantRole.id,
            permissionId: permission.id,
          },
        },
        update: {},
        create: {
          roleId: assistantRole.id,
          permissionId: permission.id,
        },
      })
    }
  }

  console.log(`✅ Receptionist role with ${receptionistPermissions.length} permissions`)
  console.log(`✅ Assistant role with ${assistantPermissions.length} permissions`)

  // ============================================
  // 5. Create demo employee (receptionist)
  // ============================================
  const employeePasswordHash = await bcrypt.hash('employee123', 12)

  const employeeUser = await prisma.user.upsert({
    where: { email: 'receptionist@dcms.com' },
    update: {},
    create: {
      email: 'receptionist@dcms.com',
      passwordHash: employeePasswordHash,
      name: 'سارة أحمد',
      phone: '0509876543',
      role: 'EMPLOYEE',
      isActive: true,
    },
  })

  await prisma.employee.upsert({
    where: { userId: employeeUser.id },
    update: {},
    create: {
      userId: employeeUser.id,
      clinicId: clinic.id,
      roleId: receptionistRole.id,
      salary: 5000,
      commission: 0,
      hireDate: new Date(),
      isActive: true,
    },
  })

  console.log(`✅ Demo employee created: ${employeeUser.email}`)

  // ============================================
  // 6. Create default services for the clinic
  // ============================================
  const defaultServices = [
    { name: 'فحص أسنان عام', nameEn: 'General Dental Exam', price: 100, duration: 30 },
    { name: 'تنظيف الأسنان', nameEn: 'Teeth Cleaning', price: 200, duration: 45 },
    { name: 'حشوة أسنان', nameEn: 'Dental Filling', price: 300, duration: 60 },
    { name: 'خلع ضرس', nameEn: 'Tooth Extraction', price: 250, duration: 30 },
    { name: 'علاج عصب', nameEn: 'Root Canal Treatment', price: 800, duration: 90 },
    { name: 'تاج أسنان', nameEn: 'Dental Crown', price: 1200, duration: 60 },
    { name: 'تبييض أسنان', nameEn: 'Teeth Whitening', price: 600, duration: 45 },
    { name: 'تركيبات أسنان', nameEn: 'Dentures', price: 2000, duration: 120 },
    { name: 'تقويم أسنان', nameEn: 'Orthodontics', price: 5000, duration: 60 },
    { name: 'أشعة أسنان', nameEn: 'Dental X-Ray', price: 150, duration: 15 },
  ]

  for (const service of defaultServices) {
    await prisma.service.upsert({
      where: {
        id: `service-${service.nameEn.toLowerCase().replace(/\s+/g, '-')}`,
      },
      update: {},
      create: {
        id: `service-${service.nameEn.toLowerCase().replace(/\s+/g, '-')}`,
        clinicId: clinic.id,
        name: service.name,
        nameEn: service.nameEn,
        price: service.price,
        duration: service.duration,
        isActive: true,
      },
    })
  }

  console.log(`✅ ${defaultServices.length} default services created`)

  console.log('\n🎉 Seeding completed successfully!')
  console.log('\n📧 Default accounts:')
  console.log('  SUPER_ADMIN: admin@dcms.com / admin123')
  console.log('  DOCTOR:      doctor@dcms.com / doctor123')
  console.log('  EMPLOYEE:    receptionist@dcms.com / employee123')
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
