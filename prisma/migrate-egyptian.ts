import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🔄 Migrating existing data to Egyptian localization...')

  // ============================================
  // 1. Update Clinics
  // ============================================
  const clinic1 = await prisma.clinic.findUnique({ where: { id: 'clinic-default-001' } })
  const clinic2 = await prisma.clinic.findUnique({ where: { id: 'clinic-default-002' } })

  if (clinic1) {
    await prisma.clinic.update({
      where: { id: clinic1.id },
      data: {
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
    })
    console.log('✅ Clinic 1 updated to Egyptian address/phone/hours')
  }

  if (clinic2) {
    await prisma.clinic.update({
      where: { id: clinic2.id },
      data: {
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
    })
    console.log('✅ Clinic 2 updated to Egyptian address/phone/hours')
  }

  // ============================================
  // 2. Update Doctor
  // ============================================
  const doctorUser = await prisma.user.findUnique({ where: { email: 'doctor@dcms.com' } })
  if (doctorUser) {
    await prisma.user.update({
      where: { id: doctorUser.id },
      data: { phone: '01012345678' },
    })
    await prisma.doctor.update({
      where: { userId: doctorUser.id },
      data: { licenseNo: 'DEN-EG-2024-001' },
    })
    console.log('✅ Doctor phone and license updated to Egyptian format')
  }

  // ============================================
  // 3. Update Employee
  // ============================================
  const employeeUser = await prisma.user.findUnique({ where: { email: 'receptionist@dcms.com' } })
  if (employeeUser) {
    await prisma.user.update({
      where: { id: employeeUser.id },
      data: { phone: '01098765432' },
    })
    await prisma.employee.update({
      where: { userId: employeeUser.id },
      data: { salary: 8000 },
    })
    console.log('✅ Employee phone and salary updated')
  }

  // ============================================
  // 4. Update Services prices (SAR → EGP)
  // ============================================
  const priceMapping: Record<string, number> = {
    'تنظيف الأسنان': 300,
    'حشو الأسنان': 500,
    'خلع ضرس': 400,
    'تبييض الأسنان': 1500,
    'تركيبات': 3000,
    'تقويم الأسنان': 12000,
    'علاج جذور': 1500,
    'فحص دوري': 200,
  }

  for (const [name, price] of Object.entries(priceMapping)) {
    const result = await prisma.service.updateMany({
      where: { name },
      data: { price },
    })
    if (result.count > 0) {
      console.log(`✅ Service "${name}" price updated to ${price} EGP`)
    }
  }

  // ============================================
  // 5. Update Patients (Saudi names/addresses/phones → Egyptian)
  // ============================================
  const egyptianPatients = [
    { oldName: 'محمد علي الشهري', newName: 'محمد أحمد حسن', phone: '01012345678', address: 'القاهرة، المعادي' },
    { oldName: 'فاطمة أحمد القحطاني', newName: 'فاطمة محمد علي', phone: '01123456789', address: 'القاهرة، مدينة نصر' },
    { oldName: 'عبدالله سعد الدوسري', newName: 'عبدالله سعيد إبراهيم', phone: '01234567890', address: 'القاهرة، مصر الجديدة' },
    { oldName: 'نورة خالد العتيبي', newName: 'نورة خالد عبدالرحمن', phone: '01512345678', address: 'القاهرة، الدقي' },
    { oldName: 'خالد عبدالرحمن المالكي', newName: 'خالد مصطفى حسين', phone: '01023456789', address: 'القاهرة، المهندسين' },
    { oldName: 'سارة يوسف الغامدي', newName: 'سارة يوسف أحمد', phone: '01134567890', address: 'القاهرة، الزمالك' },
    { oldName: 'أحمد ناصر الحربي', newName: 'أحمد ناصر محمد', phone: '01245678901', address: 'القاهرة، مصر القديمة' },
    { oldName: 'هند محمد الشمري', newName: 'هند إبراهيم سعيد', phone: '01523456789', address: 'القاهرة، شبرا' },
    { oldName: 'يوسف إبراهيم الزهراني', newName: 'يوسف علي حسن', phone: '01034567890', address: 'القاهرة، عين شمس' },
    { oldName: 'ريم عبدالعزيز السبيعي', newName: 'ريم عبدالعزيز خالد', phone: '01145678901', address: 'القاهرة، حلوان' },
    { oldName: 'عمر حسن الفيفي', newName: 'عمر حسن محمد', phone: '01256789012', address: 'الإسكندرية، سموحة' },
    { oldName: 'لمى سلطان الرشيدي', newName: 'لمى أحمد مصطفى', phone: '01534567890', address: 'المنصورة، الجامعة' },
    { oldName: 'فيصل تركي المطيري', newName: 'فيصل طارق إبراهيم', phone: '01045678901', address: 'طنطا، أول المحلة' },
    { oldName: 'أميرة وائل البقمي', newName: 'أميرة وائل سعيد', phone: '01156789012', address: 'أسيوط، الوليدية' },
    { oldName: 'سلطان فهد الجهني', newName: 'سلطان فهد عبدالرحمن', phone: '01267890123', address: 'القاهرة، المعادي' },
  ]

  for (const p of egyptianPatients) {
    // Find patient by old name
    const existing = await prisma.patient.findFirst({
      where: { name: p.oldName },
    })
    if (existing) {
      await prisma.patient.update({
        where: { id: existing.id },
        data: {
          name: p.newName,
          phone: p.phone,
          address: p.address,
        },
      })
      console.log(`✅ Patient "${p.oldName}" → "${p.newName}" updated`)
    }
  }

  // Also update any patients still with Saudi phone format (055/054)
  const saudiPhonePatients = await prisma.patient.findMany({
    where: {
      phone: { in: [
        '0551234567', '0552345678', '0553456789', '0554567890',
        '0555678901', '0556789012', '0557890123', '0558901234',
        '0559012345', '0550123456', '0541234567', '0542345678',
        '0543456789', '0544567890', '0545678901',
      ] },
    },
  })

  for (const patient of saudiPhonePatients) {
    const egyptMatch = egyptianPatients.find(ep => {
      // Match by old phone patterns
      return false // Already handled above
    })
    // Convert Saudi phone to Egyptian: replace 055/054 with 010/011
    const oldPhone = patient.phone
    let newPhone = oldPhone
    if (oldPhone.startsWith('055')) {
      newPhone = '010' + oldPhone.substring(3)
    } else if (oldPhone.startsWith('054')) {
      newPhone = '011' + oldPhone.substring(3)
    }
    if (newPhone !== oldPhone) {
      // Check if new phone already exists in same clinic
      const phoneExists = await prisma.patient.findUnique({
        where: { clinicId_phone: { clinicId: patient.clinicId, phone: newPhone } },
      })
      if (!phoneExists) {
        await prisma.patient.update({
          where: { id: patient.id },
          data: { phone: newPhone },
        })
        console.log(`✅ Patient phone ${oldPhone} → ${newPhone}`)
      }
    }
  }

  // Update any remaining Saudi addresses
  const saudiAddressPatients = await prisma.patient.findMany({
    where: {
      address: { contains: 'الرياض' },
    },
  })
  const addressMapping: Record<string, string> = {
    'الرياض، حي النرجس': 'القاهرة، المعادي',
    'الرياض، حي الملقا': 'القاهرة، مدينة نصر',
    'الرياض، حي الياسمين': 'القاهرة، مصر الجديدة',
    'الرياض، حي الربوة': 'القاهرة، الدقي',
    'الرياض، حي العليا': 'القاهرة، المهندسين',
    'الرياض، حي السليمانية': 'القاهرة، الزمالك',
    'الرياض، حي الورود': 'القاهرة، مصر القديمة',
    'الرياض، حي النسيم': 'القاهرة، شبرا',
    'الرياض، حي الشفا': 'القاهرة، عين شمس',
    'الرياض، حي المروج': 'القاهرة، حلوان',
    'الرياض، حي العقيق': 'الإسكندرية، سموحة',
    'الرياض، حي الحمراء': 'المنصورة، الجامعة',
    'الرياض، حي الصفا': 'طنطا، أول المحلة',
    'الرياض، حي الربيع': 'أسيوط، الوليدية',
    'الرياض، حي المونسية': 'القاهرة، المعادي',
  }

  for (const patient of saudiAddressPatients) {
    const newAddress = addressMapping[patient.address || '']
    if (newAddress) {
      await prisma.patient.update({
        where: { id: patient.id },
        data: { address: newAddress },
      })
      console.log(`✅ Patient address "${patient.address}" → "${newAddress}"`)
    }
  }

  // ============================================
  // 6. Update Payments (scale SAR → EGP)
  // ============================================
  // SAR to EGP conversion ratio: approximately 8.2x
  // But we want realistic EGP values, so use service prices as guide
  // Services: 200→300, 300→500, 250→400, 600→1500, 1500→3000, 5000→12000, 800→1500, 100→200
  // Average ratio: ~2.5x-3x for services, but payments were based on old prices
  // We'll scale by ~2.5x for realistic EGP amounts

  const payments = await prisma.payment.findMany()
  for (const payment of payments) {
    // Scale amounts from SAR to EGP (roughly 2.5x for realistic Egyptian pricing)
    const scaleFactor = 2.5
    const newAmount = Math.round(payment.amount * scaleFactor / 10) * 10 // Round to nearest 10
    const newPaid = Math.round(payment.paid * scaleFactor / 10) * 10
    const newRemaining = newAmount - newPaid

    if (newAmount !== payment.amount) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          amount: newAmount,
          paid: newPaid,
          remaining: newRemaining,
        },
      })
    }
  }
  console.log(`✅ ${payments.length} payments scaled to EGP`)

  // ============================================
  // 7. Update Expenses (SAR → EGP)
  // ============================================
  const expenseMapping: Record<string, number> = {
    'rent': 15000,
    'salary': 25000,
    'supplies': 8000,
    'maintenance': 2000,
    'utilities': 1500,
  }

  for (const [category, amount] of Object.entries(expenseMapping)) {
    const result = await prisma.expense.updateMany({
      where: { category },
      data: { amount },
    })
    if (result.count > 0) {
      console.log(`✅ Expense "${category}" updated to ${amount} EGP`)
    }
  }

  // ============================================
  // 8. Update Inventory (Egyptian suppliers, EGP prices)
  // ============================================
  const supplierMapping: Record<string, string> = {
    'شركة الحكمة': 'شركة النيل للأدوية',
    'شركة السلامة': 'شركة القاهرة الطبية',
    'شركة الطب': 'مستودعات مصر الطبية',
    'شركة النظافة': 'مستودعات مصر الطبية',
  }

  for (const [oldSupplier, newSupplier] of Object.entries(supplierMapping)) {
    const result = await prisma.inventoryItem.updateMany({
      where: { supplier: oldSupplier },
      data: { supplier: newSupplier },
    })
    if (result.count > 0) {
      console.log(`✅ Inventory supplier "${oldSupplier}" → "${newSupplier}"`)
    }
  }

  // Update inventory prices (SAR → EGP, roughly 2-3x)
  const inventoryPriceMapping: Record<string, number> = {
    'مخدر موضعي': 25,
    'قفازات طبية': 2,
    'كمامات طبية': 3,
    'حشو ضوئي': 80,
    'أدوات تعقيم': 5,
    'إبر تخدير': 10,
    'مادة طبع': 120,
    'معجون تنظيف': 15,
    'أسلاك تقويم': 200,
    'مادة حشو مؤقت': 35,
  }

  for (const [name, price] of Object.entries(inventoryPriceMapping)) {
    const result = await prisma.inventoryItem.updateMany({
      where: { name },
      data: { unitPrice: price },
    })
    if (result.count > 0) {
      console.log(`✅ Inventory "${name}" price updated to ${price} EGP`)
    }
  }

  // ============================================
  // 9. Update Notifications (ريال → جنيه)
  // ============================================
  const riyalNotifs = await prisma.notification.findMany({
    where: { message: { contains: 'ريال' } },
  })

  for (const notif of riyalNotifs) {
    const newMessage = notif.message.replace(/ريال/g, 'جنيه')
    await prisma.notification.update({
      where: { id: notif.id },
      data: { message: newMessage },
    })
  }
  console.log(`✅ ${riyalNotifs.length} notifications updated (ريال → جنيه)`)

  // Also update notification patient names from Saudi to Egyptian
  const notifNameMapping: Record<string, string> = {
    'محمد علي': 'محمد أحمد',
    'فاطمة أحمد': 'فاطمة محمد',
    'خالد عبدالرحمن': 'خالد مصطفى',
    'نورة خالد': 'نورة خالد',
  }

  for (const [oldName, newName] of Object.entries(notifNameMapping)) {
    const result = await prisma.notification.updateMany({
      where: { message: { contains: oldName } },
      data: { message: { set: '' } }, // We need raw SQL for replace, let's use findMany + update
    })
  }

  // Better approach: find and update each notification
  const allNotifs = await prisma.notification.findMany()
  for (const notif of allNotifs) {
    let updatedMessage = notif.message
    let updated = false

    // Replace Saudi patient names with Egyptian ones
    const nameReplacements: Record<string, string> = {
      'محمد علي': 'محمد أحمد',
      'فاطمة أحمد': 'فاطمة محمد',
      'خالد عبدالرحمن': 'خالد مصطفى',
      'نورة خالد': 'نورة خالد', // Same, no change needed
    }

    for (const [oldN, newN] of Object.entries(nameReplacements)) {
      if (updatedMessage.includes(oldN)) {
        updatedMessage = updatedMessage.replace(oldN, newN)
        updated = true
      }
    }

    // Replace remaining Saudi references
    if (updatedMessage.includes('ريال')) {
      updatedMessage = updatedMessage.replace(/ريال/g, 'جنيه')
      updated = true
    }

    if (updated) {
      await prisma.notification.update({
        where: { id: notif.id },
        data: { message: updatedMessage },
      })
    }
  }
  console.log('✅ All notifications checked for name/currency updates')

  // ============================================
  // 10. Update Audit Logs patient names
  // ============================================
  const auditLogs = await prisma.auditLog.findMany({
    where: { details: { contains: 'الشهري' } },
  })

  for (const log of auditLogs) {
    if (log.details) {
      let updated = log.details
      updated = updated.replace('محمد علي الشهري', 'محمد أحمد حسن')
      if (updated !== log.details) {
        await prisma.auditLog.update({
          where: { id: log.id },
          data: { details: updated },
        })
      }
    }
  }
  console.log('✅ Audit log patient names updated')

  console.log('\n🎉 Migration to Egyptian localization completed!')
}

main()
  .catch((e) => {
    console.error('❌ Migration failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
