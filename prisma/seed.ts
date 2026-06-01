import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database (Egyptian localization)...')

  // ============================================
  // 1. Create Users (upsert with force-update)
  // ============================================
  const adminPasswordHash = await bcrypt.hash('admin123', 12)

  const admin = await prisma.user.upsert({
    where: { email: 'admin@dcms.com' },
    update: {
      passwordHash: adminPasswordHash,
      name: 'مدير النظام',
    },
    create: {
      email: 'admin@dcms.com',
      passwordHash: adminPasswordHash,
      name: 'مدير النظام',
      role: 'SUPER_ADMIN',
      isActive: true,
    },
  })
  console.log(`✅ SUPER_ADMIN: ${admin.email}`)

  const doctorPasswordHash = await bcrypt.hash('doctor123', 12)

  const doctor = await prisma.user.upsert({
    where: { email: 'doctor@dcms.com' },
    update: {
      passwordHash: doctorPasswordHash,
      name: 'د. أحمد محمد',
      phone: '01012345678',
    },
    create: {
      email: 'doctor@dcms.com',
      passwordHash: doctorPasswordHash,
      name: 'د. أحمد محمد',
      phone: '01012345678',
      role: 'DOCTOR',
      isActive: true,
    },
  })
  console.log(`✅ DOCTOR: ${doctor.email}`)

  const doctorRecord = await prisma.doctor.upsert({
    where: { userId: doctor.id },
    update: {
      specialty: 'طب الأسنان العام',
      licenseNo: 'DEN-EG-2024-001',
    },
    create: {
      userId: doctor.id,
      specialty: 'طب الأسنان العام',
      licenseNo: 'DEN-EG-2024-001',
    },
  })

  const employeePasswordHash = await bcrypt.hash('employee123', 12)

  const employeeUser = await prisma.user.upsert({
    where: { email: 'receptionist@dcms.com' },
    update: {
      passwordHash: employeePasswordHash,
      name: 'سارة أحمد',
      phone: '01098765432',
    },
    create: {
      email: 'receptionist@dcms.com',
      passwordHash: employeePasswordHash,
      name: 'سارة أحمد',
      phone: '01098765432',
      role: 'EMPLOYEE',
      isActive: true,
    },
  })
  console.log(`✅ EMPLOYEE: ${employeeUser.email}`)

  // ============================================
  // 2. Create Clinics (Egyptian locations)
  // ============================================
  const clinic1 = await prisma.clinic.upsert({
    where: { id: 'clinic-default-001' },
    update: {
      name: 'عيادة النور لطب الأسنان',
      nameEn: 'Al Noor Dental Clinic',
      address: 'القاهرة، حي المعادي، شارع 9',
      phone: '0223456789',
      email: 'info@alnourdental.eg',
      workingHours: JSON.stringify({
        sunday: { open: '09:00', close: '17:00' },
        monday: { open: '09:00', close: '17:00' },
        tuesday: { open: '09:00', close: '17:00' },
        wednesday: { open: '09:00', close: '17:00' },
        thursday: { open: '09:00', close: '14:00' },
        friday: { closed: true },
        saturday: { open: '10:00', close: '15:00' },
      }),
    },
    create: {
      id: 'clinic-default-001',
      doctorId: doctorRecord.id,
      name: 'عيادة النور لطب الأسنان',
      nameEn: 'Al Noor Dental Clinic',
      address: 'القاهرة، حي المعادي، شارع 9',
      phone: '0223456789',
      email: 'info@alnourdental.eg',
      isActive: true,
      workingHours: JSON.stringify({
        sunday: { open: '09:00', close: '17:00' },
        monday: { open: '09:00', close: '17:00' },
        tuesday: { open: '09:00', close: '17:00' },
        wednesday: { open: '09:00', close: '17:00' },
        thursday: { open: '09:00', close: '14:00' },
        friday: { closed: true },
        saturday: { open: '10:00', close: '15:00' },
      }),
    },
  })
  console.log(`✅ Clinic 1: ${clinic1.name}`)

  const clinic2 = await prisma.clinic.upsert({
    where: { id: 'clinic-default-002' },
    update: {
      name: 'عيادة الابتسامة لطب الأسنان',
      nameEn: 'Smile Dental Clinic',
      address: 'الإسكندرية، سموحة، شارع فوزي معاذ',
      phone: '0323456789',
      email: 'info@smiledental.eg',
      workingHours: JSON.stringify({
        sunday: { open: '10:00', close: '18:00' },
        monday: { open: '10:00', close: '18:00' },
        tuesday: { open: '10:00', close: '18:00' },
        wednesday: { open: '10:00', close: '18:00' },
        thursday: { open: '10:00', close: '15:00' },
        friday: { closed: true },
        saturday: { open: '10:00', close: '14:00' },
      }),
    },
    create: {
      id: 'clinic-default-002',
      doctorId: doctorRecord.id,
      name: 'عيادة الابتسامة لطب الأسنان',
      nameEn: 'Smile Dental Clinic',
      address: 'الإسكندرية، سموحة، شارع فوزي معاذ',
      phone: '0323456789',
      email: 'info@smiledental.eg',
      isActive: true,
      workingHours: JSON.stringify({
        sunday: { open: '10:00', close: '18:00' },
        monday: { open: '10:00', close: '18:00' },
        tuesday: { open: '10:00', close: '18:00' },
        wednesday: { open: '10:00', close: '18:00' },
        thursday: { open: '10:00', close: '15:00' },
        friday: { closed: true },
        saturday: { open: '10:00', close: '14:00' },
      }),
    },
  })
  console.log(`✅ Clinic 2: ${clinic2.name}`)

  // ============================================
  // 3. Create Permissions
  // ============================================
  const permissionDefinitions = [
    { name: 'patients.create', module: 'patients', description: 'إنشاء مريض جديد' },
    { name: 'patients.read', module: 'patients', description: 'عرض بيانات المرضى' },
    { name: 'patients.update', module: 'patients', description: 'تحديث بيانات المريض' },
    { name: 'patients.delete', module: 'patients', description: 'حذف مريض' },
    { name: 'patients.archive', module: 'patients', description: 'أرشفة مريض' },
    { name: 'appointments.create', module: 'appointments', description: 'إنشاء موعد جديد' },
    { name: 'appointments.read', module: 'appointments', description: 'عرض المواعيد' },
    { name: 'appointments.update', module: 'appointments', description: 'تحديث موعد' },
    { name: 'appointments.delete', module: 'appointments', description: 'حذف موعد' },
    { name: 'appointments.cancel', module: 'appointments', description: 'إلغاء موعد' },
    { name: 'finance.create', module: 'finance', description: 'إنشاء عملية مالية' },
    { name: 'finance.read', module: 'finance', description: 'عرض البيانات المالية' },
    { name: 'finance.update', module: 'finance', description: 'تحديث بيانات مالية' },
    { name: 'finance.delete', module: 'finance', description: 'حذف عملية مالية' },
    { name: 'inventory.create', module: 'inventory', description: 'إضافة عنصر للمخزون' },
    { name: 'inventory.read', module: 'inventory', description: 'عرض المخزون' },
    { name: 'inventory.update', module: 'inventory', description: 'تحديث المخزون' },
    { name: 'inventory.delete', module: 'inventory', description: 'حذف من المخزون' },
    { name: 'employees.create', module: 'employees', description: 'إنشاء موظف جديد' },
    { name: 'employees.read', module: 'employees', description: 'عرض بيانات الموظفين' },
    { name: 'employees.update', module: 'employees', description: 'تحديث بيانات موظف' },
    { name: 'employees.delete', module: 'employees', description: 'حذف موظف' },
    { name: 'clinics.create', module: 'clinics', description: 'إنشاء عيادة جديدة' },
    { name: 'clinics.read', module: 'clinics', description: 'عرض بيانات العيادات' },
    { name: 'clinics.update', module: 'clinics', description: 'تحديث بيانات العيادة' },
    { name: 'clinics.delete', module: 'clinics', description: 'حذف عيادة' },
    { name: 'services.create', module: 'services', description: 'إنشاء خدمة جديدة' },
    { name: 'services.read', module: 'services', description: 'عرض الخدمات' },
    { name: 'services.update', module: 'services', description: 'تحديث خدمة' },
    { name: 'services.delete', module: 'services', description: 'حذف خدمة' },
    { name: 'reports.read', module: 'reports', description: 'عرض التقارير' },
    { name: 'reports.export', module: 'reports', description: 'تصدير التقارير' },
    { name: 'settings.read', module: 'settings', description: 'عرض الإعدادات' },
    { name: 'settings.update', module: 'settings', description: 'تحديث الإعدادات' },
  ]

  for (const perm of permissionDefinitions) {
    await prisma.permission.upsert({
      where: { name: perm.name },
      update: {},
      create: perm,
    })
  }
  console.log(`✅ ${permissionDefinitions.length} permissions`)

  // ============================================
  // 4. Create Roles with Permissions
  // ============================================

  // مدير (Admin) role for clinic 1
  const adminRole = await prisma.role.upsert({
    where: { clinicId_name: { clinicId: clinic1.id, name: 'مدير' } },
    update: {},
    create: {
      clinicId: clinic1.id,
      name: 'مدير',
      nameEn: 'Admin',
      description: 'مدير العيادة - صلاحيات كاملة',
      isDefault: false,
    },
  })

  // طبيب (Doctor) role for clinic 1
  const doctorRole = await prisma.role.upsert({
    where: { clinicId_name: { clinicId: clinic1.id, name: 'طبيب' } },
    update: {},
    create: {
      clinicId: clinic1.id,
      name: 'طبيب',
      nameEn: 'Doctor',
      description: 'طبيب الأسنان - إدارة المرضى والمواعيد والعلاجات',
      isDefault: false,
    },
  })

  // موظف استقبال (Receptionist) role for clinic 1
  const receptionistRole = await prisma.role.upsert({
    where: { clinicId_name: { clinicId: clinic1.id, name: 'موظف استقبال' } },
    update: {},
    create: {
      clinicId: clinic1.id,
      name: 'موظف استقبال',
      nameEn: 'Receptionist',
      description: 'موظف الاستقبال - إدارة المواعيد والمرضى',
      isDefault: false,
    },
  })

  // محاسب (Accountant) role for clinic 1
  const accountantRole = await prisma.role.upsert({
    where: { clinicId_name: { clinicId: clinic1.id, name: 'محاسب' } },
    update: {},
    create: {
      clinicId: clinic1.id,
      name: 'محاسب',
      nameEn: 'Accountant',
      description: 'محاسب - إدارة الشؤون المالية والمدفوعات',
      isDefault: false,
    },
  })

  console.log('📋 Assigning role permissions...')

  // Admin role: all permissions
  const adminPerms = permissionDefinitions.map(p => p.name)
  for (const permName of adminPerms) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: adminRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: adminRole.id, permissionId: permission.id },
      })
    }
  }

  // Doctor role: patients, appointments, services, inventory, reports
  const doctorPerms = [
    'patients.create', 'patients.read', 'patients.update', 'patients.archive',
    'appointments.create', 'appointments.read', 'appointments.update', 'appointments.cancel',
    'services.read',
    'inventory.read', 'inventory.update',
    'finance.read',
    'reports.read', 'reports.export',
  ]
  for (const permName of doctorPerms) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: doctorRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: doctorRole.id, permissionId: permission.id },
      })
    }
  }

  // Receptionist role: patients, appointments, services, finance
  const receptionistPerms = [
    'patients.create', 'patients.read', 'patients.update',
    'appointments.create', 'appointments.read', 'appointments.update', 'appointments.cancel',
    'services.read',
    'finance.read', 'finance.create',
  ]
  for (const permName of receptionistPerms) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: receptionistRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: receptionistRole.id, permissionId: permission.id },
      })
    }
  }

  // Accountant role: finance, reports, inventory
  const accountantPerms = [
    'finance.create', 'finance.read', 'finance.update', 'finance.delete',
    'inventory.read', 'inventory.create', 'inventory.update',
    'reports.read', 'reports.export',
    'patients.read',
    'appointments.read',
  ]
  for (const permName of accountantPerms) {
    const permission = await prisma.permission.findUnique({ where: { name: permName } })
    if (permission) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: accountantRole.id, permissionId: permission.id } },
        update: {},
        create: { roleId: accountantRole.id, permissionId: permission.id },
      })
    }
  }

  console.log('✅ 4 roles created with permissions')

  // ============================================
  // 5. Create Employee for receptionist
  // ============================================
  const employeeRecord = await prisma.employee.upsert({
    where: { userId: employeeUser.id },
    update: {
      salary: 8000,
      commission: 0,
    },
    create: {
      userId: employeeUser.id,
      clinicId: clinic1.id,
      roleId: receptionistRole.id,
      salary: 8000,
      commission: 0,
      hireDate: new Date('2024-01-15'),
      isActive: true,
    },
  })
  console.log(`✅ Employee: ${employeeUser.name}`)

  // ============================================
  // 6. Create Services (Egyptian pricing in EGP)
  // ============================================
  const existingServicesCount = await prisma.service.count({ where: { clinicId: clinic1.id } })

  if (existingServicesCount === 0) {
    const services = [
      { name: 'تنظيف الأسنان', nameEn: 'Teeth Cleaning', price: 300, duration: 45, description: 'تنظيف أسنان احترافي مع إزالة الجير والتصبغات' },
      { name: 'حشو الأسنان', nameEn: 'Dental Filling', price: 500, duration: 60, description: 'حشو ضوئي أو ملغم للأسنان المتسوسة' },
      { name: 'خلع ضرس', nameEn: 'Tooth Extraction', price: 400, duration: 30, description: 'خلع ضرس عادي أو جراحي' },
      { name: 'تبييض الأسنان', nameEn: 'Teeth Whitening', price: 1500, duration: 45, description: 'تبييض أسنان احترافي بتقنية الليزر' },
      { name: 'تركيبات', nameEn: 'Crowns & Bridges', price: 3000, duration: 90, description: 'تركيبات أسنان ثابتة ومتحركة' },
      { name: 'تقويم الأسنان', nameEn: 'Orthodontics', price: 12000, duration: 60, description: 'تقويم أسنان معدني أو شفاف' },
      { name: 'علاج جذور', nameEn: 'Root Canal', price: 1500, duration: 90, description: 'علاج عصب الأسنان وحشو الجذور' },
      { name: 'فحص دوري', nameEn: 'Regular Checkup', price: 200, duration: 30, description: 'فحص دوري شامل للأسنان واللثة' },
    ]

    for (const service of services) {
      await prisma.service.create({
        data: {
          clinicId: clinic1.id,
          name: service.name,
          nameEn: service.nameEn,
          price: service.price,
          duration: service.duration,
          description: service.description,
          isActive: true,
        },
      })
    }
    console.log(`✅ ${services.length} services created`)
  } else {
    console.log(`⏭️  Services already exist (${existingServicesCount}), skipping`)
  }

  // ============================================
  // 7. Create Patients (Egyptian names & addresses)
  // ============================================
  const existingPatientsCount = await prisma.patient.count({ where: { clinicId: clinic1.id } })

  if (existingPatientsCount < 10) {
    const patients = [
      { name: 'محمد أحمد حسن', phone: '01012345678', gender: 'male', dateOfBirth: new Date('1985-03-15'), address: 'القاهرة، المعادي', email: 'mohammed@email.com', allergies: 'حساسية بنسلين', medicalNotes: 'ضغط دم مرتفع' },
      { name: 'فاطمة محمد علي', phone: '01123456789', gender: 'female', dateOfBirth: new Date('1990-07-22'), address: 'القاهرة، مدينة نصر', email: 'fatima@email.com', allergies: '', medicalNotes: '' },
      { name: 'عبدالله سعيد إبراهيم', phone: '01234567890', gender: 'male', dateOfBirth: new Date('1978-11-08'), address: 'القاهرة، مصر الجديدة', email: '', allergies: 'حساسية لاترومايسين', medicalNotes: 'سكري نوع 2' },
      { name: 'نورة خالد عبدالرحمن', phone: '01512345678', gender: 'female', dateOfBirth: new Date('1995-01-30'), address: 'القاهرة، الدقي', email: 'noura@email.com', allergies: '', medicalNotes: '' },
      { name: 'خالد مصطفى حسين', phone: '01023456789', gender: 'male', dateOfBirth: new Date('1982-05-17'), address: 'القاهرة، المهندسين', email: '', allergies: '', medicalNotes: 'تاريخ أمراض قلبية' },
      { name: 'سارة يوسف أحمد', phone: '01134567890', gender: 'female', dateOfBirth: new Date('1988-09-04'), address: 'القاهرة، الزمالك', email: 'sara@email.com', allergies: 'حساسية لليود', medicalNotes: '' },
      { name: 'أحمد ناصر محمد', phone: '01245678901', gender: 'male', dateOfBirth: new Date('1975-12-25'), address: 'القاهرة، مصر القديمة', email: '', allergies: '', medicalNotes: '' },
      { name: 'هند إبراهيم سعيد', phone: '01523456789', gender: 'female', dateOfBirth: new Date('1992-04-11'), address: 'القاهرة، شبرا', email: 'hind@email.com', allergies: '', medicalNotes: 'حامل - الشهر السادس' },
      { name: 'يوسف علي حسن', phone: '01034567890', gender: 'male', dateOfBirth: new Date('1980-08-19'), address: 'القاهرة، عين شمس', email: '', allergies: 'حساسية أسبرين', medicalNotes: '' },
      { name: 'ريم عبدالعزيز خالد', phone: '01145678901', gender: 'female', dateOfBirth: new Date('1997-02-14'), address: 'القاهرة، حلوان', email: 'reem@email.com', allergies: '', medicalNotes: '' },
      { name: 'عمر حسن محمد', phone: '01256789012', gender: 'male', dateOfBirth: new Date('1987-06-28'), address: 'الإسكندرية، سموحة', email: '', allergies: '', medicalNotes: '' },
      { name: 'لمى أحمد مصطفى', phone: '01534567890', gender: 'female', dateOfBirth: new Date('1993-10-05'), address: 'المنصورة، الجامعة', email: 'lama@email.com', allergies: '', medicalNotes: 'ربو' },
      { name: 'فيصل طارق إبراهيم', phone: '01045678901', gender: 'male', dateOfBirth: new Date('1970-04-22'), address: 'طنطا، أول المحلة', email: '', allergies: '', medicalNotes: 'ضغط دم منخفض' },
      { name: 'أميرة وائل سعيد', phone: '01156789012', gender: 'female', dateOfBirth: new Date('1999-12-01'), address: 'أسيوط، الوليدية', email: 'amira@email.com', allergies: '', medicalNotes: '' },
      { name: 'سلطان فهد عبدالرحمن', phone: '01267890123', gender: 'male', dateOfBirth: new Date('1983-03-09'), address: 'القاهرة، المعادي', email: '', allergies: 'حساسية لاتروفين', medicalNotes: '' },
    ]

    for (const patient of patients) {
      // Check if patient with this phone already exists in this clinic
      const existing = await prisma.patient.findUnique({
        where: { clinicId_phone: { clinicId: clinic1.id, phone: patient.phone } },
      })
      if (!existing) {
        await prisma.patient.create({
          data: {
            clinicId: clinic1.id,
            name: patient.name,
            phone: patient.phone,
            gender: patient.gender,
            dateOfBirth: patient.dateOfBirth,
            address: patient.address,
            email: patient.email || null,
            allergies: patient.allergies || null,
            medicalNotes: patient.medicalNotes || null,
            isArchived: false,
          },
        })
      }
    }
    console.log(`✅ Patients created`)
  } else {
    console.log(`⏭️  Patients already exist (${existingPatientsCount}), skipping`)
  }

  // ============================================
  // 8. Create Appointments (idempotent)
  // ============================================
  const existingAppointmentsCount = await prisma.appointment.count({ where: { clinicId: clinic1.id } })

  if (existingAppointmentsCount < 5) {
    // Get patients and services for creating appointments
    const patients = await prisma.patient.findMany({ where: { clinicId: clinic1.id }, take: 15 })
    const services = await prisma.service.findMany({ where: { clinicId: clinic1.id } })

    if (patients.length > 0 && services.length > 0) {
      const appointmentStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'NO_SHOW', 'ARRIVED', 'IN_TREATMENT']
      const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '13:00', '14:00', '14:30', '15:00', '15:30', '16:00']

      const today = new Date()
      const appointments = [
        // Today's appointments
        { dayOffset: 0, patientIdx: 0, serviceIdx: 0, status: 'COMPLETED', startTime: '09:00', endTime: '09:45' },
        { dayOffset: 0, patientIdx: 1, serviceIdx: 1, status: 'IN_TREATMENT', startTime: '10:00', endTime: '11:00' },
        { dayOffset: 0, patientIdx: 2, serviceIdx: 2, status: 'CONFIRMED', startTime: '11:00', endTime: '11:30' },
        { dayOffset: 0, patientIdx: 3, serviceIdx: 7, status: 'PENDING', startTime: '12:00', endTime: '12:30' },
        { dayOffset: 0, patientIdx: 4, serviceIdx: 3, status: 'ARRIVED', startTime: '14:00', endTime: '14:45' },
        // Past appointments
        { dayOffset: -1, patientIdx: 5, serviceIdx: 4, status: 'COMPLETED', startTime: '09:00', endTime: '10:30' },
        { dayOffset: -1, patientIdx: 6, serviceIdx: 0, status: 'COMPLETED', startTime: '11:00', endTime: '11:45' },
        { dayOffset: -2, patientIdx: 7, serviceIdx: 5, status: 'CANCELLED', startTime: '10:00', endTime: '11:00' },
        { dayOffset: -3, patientIdx: 8, serviceIdx: 6, status: 'COMPLETED', startTime: '09:30', endTime: '11:00' },
        { dayOffset: -5, patientIdx: 9, serviceIdx: 1, status: 'NO_SHOW', startTime: '14:00', endTime: '15:00' },
        // Future appointments
        { dayOffset: 1, patientIdx: 10, serviceIdx: 7, status: 'CONFIRMED', startTime: '09:00', endTime: '09:30' },
        { dayOffset: 1, patientIdx: 11, serviceIdx: 2, status: 'PENDING', startTime: '10:00', endTime: '10:30' },
        { dayOffset: 2, patientIdx: 12, serviceIdx: 3, status: 'PENDING', startTime: '11:00', endTime: '11:45' },
        { dayOffset: 3, patientIdx: 13, serviceIdx: 0, status: 'CONFIRMED', startTime: '09:00', endTime: '09:45' },
        { dayOffset: 5, patientIdx: 14, serviceIdx: 4, status: 'PENDING', startTime: '13:00', endTime: '14:30' },
        // More varied past appointments
        { dayOffset: -7, patientIdx: 0, serviceIdx: 7, status: 'COMPLETED', startTime: '15:00', endTime: '15:30' },
        { dayOffset: -10, patientIdx: 3, serviceIdx: 1, status: 'COMPLETED', startTime: '10:00', endTime: '11:00' },
        { dayOffset: -14, patientIdx: 6, serviceIdx: 6, status: 'COMPLETED', startTime: '09:00', endTime: '10:30' },
        { dayOffset: -4, patientIdx: 9, serviceIdx: 5, status: 'CANCELLED', startTime: '16:00', endTime: '17:00' },
        { dayOffset: 7, patientIdx: 1, serviceIdx: 3, status: 'PENDING', startTime: '14:00', endTime: '14:45' },
        { dayOffset: 4, patientIdx: 4, serviceIdx: 7, status: 'CONFIRMED', startTime: '10:30', endTime: '11:00' },
        { dayOffset: -6, patientIdx: 2, serviceIdx: 4, status: 'COMPLETED', startTime: '13:00', endTime: '14:30' },
        { dayOffset: 10, patientIdx: 7, serviceIdx: 1, status: 'PENDING', startTime: '09:30', endTime: '10:30' },
        { dayOffset: -20, patientIdx: 11, serviceIdx: 0, status: 'COMPLETED', startTime: '11:00', endTime: '11:45' },
      ]

      for (const apt of appointments) {
        const patient = patients[apt.patientIdx % patients.length]
        const service = services[apt.serviceIdx % services.length]
        if (!patient || !service) continue

        const aptDate = new Date(today)
        aptDate.setDate(aptDate.getDate() + apt.dayOffset)
        // Set the date part only (strip time)
        const dateOnly = new Date(aptDate.getFullYear(), aptDate.getMonth(), aptDate.getDate())

        await prisma.appointment.create({
          data: {
            clinicId: clinic1.id,
            patientId: patient.id,
            serviceId: service.id,
            employeeId: employeeRecord.id,
            date: dateOnly,
            startTime: apt.startTime,
            endTime: apt.endTime,
            status: apt.status,
            notes: '',
          },
        })
      }
      console.log(`✅ ${appointments.length} appointments created`)
    }
  } else {
    console.log(`⏭️  Appointments already exist (${existingAppointmentsCount}), skipping`)
  }

  // ============================================
  // 9. Create Payments (EGP values)
  // ============================================
  const existingPaymentsCount = await prisma.payment.count({ where: { clinicId: clinic1.id } })

  if (existingPaymentsCount < 3) {
    const patients = await prisma.patient.findMany({ where: { clinicId: clinic1.id }, take: 10 })
    const appointments = await prisma.appointment.findMany({
      where: { clinicId: clinic1.id, status: 'COMPLETED' },
      take: 10,
    })

    const payments = [
      { patientIdx: 0, amount: 300, paid: 300, remaining: 0, method: 'cash', status: 'PAID' },
      { patientIdx: 1, amount: 500, paid: 250, remaining: 250, method: 'cash', status: 'PARTIAL' },
      { patientIdx: 2, amount: 400, paid: 0, remaining: 400, method: null, status: 'PENDING' },
      { patientIdx: 3, amount: 200, paid: 200, remaining: 0, method: 'card', status: 'PAID' },
      { patientIdx: 4, amount: 1500, paid: 1500, remaining: 0, method: 'transfer', status: 'PAID' },
      { patientIdx: 5, amount: 3000, paid: 1000, remaining: 2000, method: 'cash', status: 'PARTIAL' },
      { patientIdx: 6, amount: 300, paid: 300, remaining: 0, method: 'card', status: 'PAID' },
      { patientIdx: 7, amount: 1500, paid: 1500, remaining: 0, method: 'cash', status: 'PAID' },
      { patientIdx: 8, amount: 12000, paid: 4000, remaining: 8000, method: 'transfer', status: 'PARTIAL' },
      { patientIdx: 9, amount: 500, paid: 0, remaining: 500, method: null, status: 'PENDING' },
    ]

    for (let i = 0; i < payments.length; i++) {
      const pay = payments[i]
      const patient = patients[pay.patientIdx % patients.length]
      if (!patient) continue

      // Each payment gets a unique appointment (if available), or none
      const appointment = i < appointments.length ? appointments[i] : null

      const paidAt = pay.status === 'PAID' ? new Date() : pay.status === 'PARTIAL' ? new Date() : null

      await prisma.payment.create({
        data: {
          clinicId: clinic1.id,
          patientId: patient.id,
          appointmentId: appointment?.id || null,
          amount: pay.amount,
          paid: pay.paid,
          remaining: pay.remaining,
          method: pay.method,
          status: pay.status,
          paidAt,
          notes: '',
        },
      })
    }
    console.log(`✅ ${payments.length} payments created`)
  } else {
    console.log(`⏭️  Payments already exist (${existingPaymentsCount}), skipping`)
  }

  // ============================================
  // 10. Create Expenses (EGP values)
  // ============================================
  const existingExpensesCount = await prisma.expense.count({ where: { clinicId: clinic1.id } })

  if (existingExpensesCount === 0) {
    const expenses = [
      { amount: 15000, category: 'rent', description: 'إيجار العيادة الشهري' },
      { amount: 25000, category: 'salary', description: 'رواتب الموظفين - شهر يناير' },
      { amount: 8000, category: 'supplies', description: 'مواد طبية وحشوات' },
      { amount: 2000, category: 'maintenance', description: 'صيانة أجهزة الأشعة' },
      { amount: 1500, category: 'utilities', description: 'فواتير كهرباء وماء' },
    ]

    for (const expense of expenses) {
      const date = new Date()
      date.setDate(date.getDate() - Math.floor(Math.random() * 15))
      await prisma.expense.create({
        data: {
          clinicId: clinic1.id,
          amount: expense.amount,
          category: expense.category,
          description: expense.description,
          date,
        },
      })
    }
    console.log(`✅ ${expenses.length} expenses created`)
  } else {
    console.log(`⏭️  Expenses already exist (${existingExpensesCount}), skipping`)
  }

  // ============================================
  // 11. Create Inventory Items (Egyptian suppliers, EGP prices)
  // ============================================
  const existingInventoryCount = await prisma.inventoryItem.count({ where: { clinicId: clinic1.id } })

  if (existingInventoryCount === 0) {
    const items = [
      { name: 'مخدر موضعي', nameEn: 'Local Anesthetic', category: 'medication', quantity: 50, minQuantity: 10, unitPrice: 25, supplier: 'شركة النيل للأدوية', unit: 'أمبول' },
      { name: 'قفازات طبية', nameEn: 'Medical Gloves', category: 'consumable', quantity: 200, minQuantity: 50, unitPrice: 2, supplier: 'شركة القاهرة الطبية', unit: 'قطعة' },
      { name: 'كمامات طبية', nameEn: 'Face Masks', category: 'consumable', quantity: 150, minQuantity: 30, unitPrice: 3, supplier: 'شركة القاهرة الطبية', unit: 'قطعة' },
      { name: 'حشو ضوئي', nameEn: 'Composite Filling', category: 'supplies', quantity: 30, minQuantity: 5, unitPrice: 80, supplier: '3M', unit: 'كبسولة' },
      { name: 'أدوات تعقيم', nameEn: 'Sterilization Pouches', category: 'consumable', quantity: 100, minQuantity: 20, unitPrice: 5, supplier: 'مستودعات مصر الطبية', unit: 'كيس' },
      { name: 'إبر تخدير', nameEn: 'Anesthetic Needles', category: 'medication', quantity: 8, minQuantity: 15, unitPrice: 10, supplier: 'شركة النيل للأدوية', unit: 'إبرة' },
      { name: 'مادة طبع', nameEn: 'Impression Material', category: 'supplies', quantity: 20, minQuantity: 5, unitPrice: 120, supplier: 'كولتين', unit: 'علبة' },
      { name: 'معجون تنظيف', nameEn: 'Prophy Paste', category: 'consumable', quantity: 40, minQuantity: 10, unitPrice: 15, supplier: 'مستودعات مصر الطبية', unit: 'علبة' },
      { name: 'أسلاك تقويم', nameEn: 'Orthodontic Wires', category: 'supplies', quantity: 3, minQuantity: 5, unitPrice: 200, supplier: 'أورثودنكس', unit: 'بكرة' },
      { name: 'مادة حشو مؤقت', nameEn: 'Temporary Filling', category: 'supplies', quantity: 25, minQuantity: 5, unitPrice: 35, supplier: 'مستودعات مصر الطبية', unit: 'أنبوب' },
    ]

    for (const item of items) {
      await prisma.inventoryItem.create({
        data: {
          clinicId: clinic1.id,
          name: item.name,
          nameEn: item.nameEn,
          category: item.category,
          quantity: item.quantity,
          minQuantity: item.minQuantity,
          unitPrice: item.unitPrice,
          supplier: item.supplier,
          unit: item.unit,
          lastRestocked: new Date(),
        },
      })
    }
    console.log(`✅ ${items.length} inventory items created`)
  } else {
    console.log(`⏭️  Inventory already exist (${existingInventoryCount}), skipping`)
  }

  // ============================================
  // 12. Create Notifications (Egyptian context, جنيه instead of ريال)
  // ============================================
  const existingNotifCount = await prisma.notification.count({ where: { clinicId: clinic1.id } })

  if (existingNotifCount === 0) {
    const notifications = [
      { title: 'موعد جديد محجوز', message: 'تم حجز موعد تنظيف أسنان للمريض محمد أحمد ليوم غدًا الساعة 9:00', type: 'APPOINTMENT', isRead: false },
      { title: 'مخزون منخفض', message: 'إبر التخدير وصلت للحد الأدنى - الكمية المتبقية: 8 إبر', type: 'INVENTORY', isRead: false },
      { title: 'دفعة مستلمة', message: 'تم استلام دفعة بقيمة 300 جنيه من المريضة فاطمة محمد', type: 'PAYMENT', isRead: false },
      { title: 'تحديث النظام', message: 'تم تحديث نظام إدارة العيادة إلى الإصدار الجديد 2.5', type: 'SYSTEM', isRead: true },
      { title: 'تذكير موعد', message: 'لدى المريض خالد مصطفى موعد غدًا الساعة 2:00 مساءً', type: 'APPOINTMENT', isRead: false },
      { title: 'مخزون منخفض', message: 'أسلاك التقويم وصلت للحد الأدنى - الكمية المتبقية: 3 بكرات', type: 'INVENTORY', isRead: false },
      { title: 'دفعة متأخرة', message: 'المريضة نورة خالد لديها مبلغ متبقي قدره 2000 جنيه مستحق منذ 15 يوم', type: 'PAYMENT', isRead: true },
      { title: 'صيانة مجدولة', message: 'صيانة أجهزة الأشعة مجدولة يوم الخميس القادم', type: 'SYSTEM', isRead: false },
    ]

    for (const notif of notifications) {
      const createdAt = new Date()
      createdAt.setHours(createdAt.getHours() - Math.floor(Math.random() * 72))
      await prisma.notification.create({
        data: {
          clinicId: clinic1.id,
          title: notif.title,
          message: notif.message,
          type: notif.type,
          isRead: notif.isRead,
          createdAt,
        },
      })
    }
    console.log(`✅ ${notifications.length} notifications created`)
  } else {
    console.log(`⏭️  Notifications already exist (${existingNotifCount}), skipping`)
  }

  // ============================================
  // 13. Create Audit Logs (idempotent)
  // ============================================
  const existingAuditCount = await prisma.auditLog.count()

  if (existingAuditCount === 0) {
    const auditLogs = [
      { action: 'CREATE', module: 'patients', details: JSON.stringify({ name: 'محمد أحمد حسن' }) },
      { action: 'UPDATE', module: 'appointments', details: JSON.stringify({ status: 'مكتمل' }) },
      { action: 'CREATE', module: 'payments', details: JSON.stringify({ amount: 300 }) },
      { action: 'LOGIN', module: 'auth', details: null },
      { action: 'UPDATE', module: 'inventory', details: JSON.stringify({ item: 'مخدر موضعي', quantity: 50 }) },
    ]

    for (const log of auditLogs) {
      const createdAt = new Date()
      createdAt.setHours(createdAt.getHours() - Math.floor(Math.random() * 48))
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          action: log.action,
          module: log.module,
          details: log.details,
          createdAt,
        },
      })
    }
    console.log(`✅ ${auditLogs.length} audit logs created`)
  } else {
    console.log(`⏭️  Audit logs already exist (${existingAuditCount}), skipping`)
  }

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
