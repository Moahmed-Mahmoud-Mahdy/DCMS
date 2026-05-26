import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/reports
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const clinicId = searchParams.get('clinicId')
  const type = searchParams.get('type') || 'revenue'
  const startDate = searchParams.get('startDate')
  const endDate = searchParams.get('endDate')

  if (!clinicId) {
    return NextResponse.json({ error: 'معرف العيادة مطلوب' }, { status: 400 })
  }

  try {
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const end = endDate ? new Date(endDate) : new Date()

    switch (type) {
      case 'financial': {
        const [payments, expenses] = await Promise.all([
          db.payment.findMany({
            where: {
              clinicId,
              paidAt: { gte: start, lte: end },
            },
          }),
          db.expense.findMany({
            where: {
              clinicId,
              date: { gte: start, lte: end },
            },
          }),
        ])

        const dayMap = new Map<string, { income: number; expenses: number }>()

        payments.forEach((p) => {
          if (p.paidAt) {
            const day = p.paidAt.toISOString().split('T')[0]
            const existing = dayMap.get(day) || { income: 0, expenses: 0 }
            existing.income += p.paid
            dayMap.set(day, existing)
          }
        })

        expenses.forEach((e) => {
          const day = e.date.toISOString().split('T')[0]
          const existing = dayMap.get(day) || { income: 0, expenses: 0 }
          existing.expenses += e.amount
          dayMap.set(day, existing)
        })

        const totalIncome = payments.reduce((sum, p) => sum + (p.paid || 0), 0)
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

        const chartData = Array.from(dayMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, data]) => ({
            name,
            income: data.income,
            expenses: data.expenses,
            revenue: data.income - data.expenses,
          }))

        return NextResponse.json({
          chartData,
          summary: {
            'إجمالي الإيرادات': totalIncome.toLocaleString() + ' ر.س',
            'إجمالي المصروفات': totalExpenses.toLocaleString() + ' ر.س',
            'صافي الربح': (totalIncome - totalExpenses).toLocaleString() + ' ر.س',
            'عدد المدفوعات': payments.length,
          },
        })
      }

      case 'revenue': {
        const [payments, expenses] = await Promise.all([
          db.payment.findMany({
            where: {
              clinicId,
              paidAt: { gte: start, lte: end },
            },
          }),
          db.expense.findMany({
            where: {
              clinicId,
              date: { gte: start, lte: end },
            },
          }),
        ])

        const dayMap = new Map<string, { income: number; expenses: number }>()

        payments.forEach((p) => {
          if (p.paidAt) {
            const day = p.paidAt.toISOString().split('T')[0]
            const existing = dayMap.get(day) || { income: 0, expenses: 0 }
            existing.income += p.paid
            dayMap.set(day, existing)
          }
        })

        expenses.forEach((e) => {
          const day = e.date.toISOString().split('T')[0]
          const existing = dayMap.get(day) || { income: 0, expenses: 0 }
          existing.expenses += e.amount
          dayMap.set(day, existing)
        })

        const totalIncome = payments.reduce((sum, p) => sum + (p.paid || 0), 0)
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0)

        const chartData = Array.from(dayMap.entries())
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, data]) => ({
            name,
            income: data.income,
            expenses: data.expenses,
          }))

        return NextResponse.json({
          chartData,
          summary: {
            'إجمالي الإيرادات': totalIncome.toLocaleString() + ' ر.س',
            'إجمالي المصروفات': totalExpenses.toLocaleString() + ' ر.س',
            'صافي الربح': (totalIncome - totalExpenses).toLocaleString() + ' ر.س',
            'عدد المدفوعات': payments.length,
          },
        })
      }

      case 'appointments': {
        const appointments = await db.appointment.findMany({
          where: {
            clinicId,
            date: { gte: start, lte: end },
          },
        })

        const statusMap = new Map<string, number>()
        appointments.forEach((a) => {
          statusMap.set(a.status, (statusMap.get(a.status) || 0) + 1)
        })

        const statusLabels: Record<string, string> = {
          PENDING: 'بانتظار التأكيد',
          CONFIRMED: 'مؤكد',
          ARRIVED: 'حضر',
          IN_TREATMENT: 'تحت العلاج',
          COMPLETED: 'مكتمل',
          CANCELLED: 'ملغي',
          NO_SHOW: 'لم يحضر',
        }

        const chartData = Array.from(statusMap.entries()).map(([status, count]) => ({
          name: statusLabels[status] || status,
          value: count,
        }))

        return NextResponse.json({
          chartData,
          summary: {
            'إجمالي المواعيد': appointments.length,
            'مكتمل': appointments.filter((a) => a.status === 'COMPLETED').length,
            'ملغي': appointments.filter((a) => a.status === 'CANCELLED').length,
          },
        })
      }

      case 'expenses': {
        const expenses = await db.expense.findMany({
          where: {
            clinicId,
            date: { gte: start, lte: end },
          },
        })

        const categoryMap = new Map<string, number>()
        let totalExpenses = 0
        const categoryLabels: Record<string, string> = {
          supplies: 'مستلزمات',
          salary: 'رواتب',
          rent: 'إيجار',
          utilities: 'خدمات',
          other: 'أخرى',
        }

        expenses.forEach((e) => {
          totalExpenses += e.amount
          categoryMap.set(e.category, (categoryMap.get(e.category) || 0) + e.amount)
        })

        const chartData = Array.from(categoryMap.entries()).map(([cat, amount]) => ({
          name: categoryLabels[cat] || cat,
          value: amount,
        }))

        return NextResponse.json({
          chartData,
          summary: {
            'إجمالي المصروفات': totalExpenses.toLocaleString() + ' ر.س',
            'عدد المعاملات': expenses.length,
          },
        })
      }

      case 'services': {
        const services = await db.service.findMany({
          where: { clinicId },
          include: {
            _count: { select: { appointments: true } },
          },
        })

        const chartData = services.map((s) => ({
          name: s.name,
          value: s._count.appointments,
        }))

        return NextResponse.json({
          chartData,
          summary: {
            'عدد الخدمات': services.length,
            'أكثر خدمة طلباً': services.sort((a, b) => b._count.appointments - a._count.appointments)[0]?.name || '-',
          },
        })
      }

      case 'patients': {
        const patients = await db.patient.findMany({
          where: {
            clinicId,
            isArchived: false,
          },
        })

        const genderMap = new Map<string, number>()
        patients.forEach((p) => {
          const g = p.gender === 'male' ? 'ذكر' : p.gender === 'female' ? 'أنثى' : 'غير محدد'
          genderMap.set(g, (genderMap.get(g) || 0) + 1)
        })

        const chartData = Array.from(genderMap.entries()).map(([name, value]) => ({
          name,
          value,
        }))

        return NextResponse.json({
          chartData,
          summary: {
            'إجمالي المرضى': patients.length,
          },
        })
      }

      default:
        return NextResponse.json({ chartData: [], summary: {} })
    }
  } catch (error) {
    console.error('Reports error:', error)
    return NextResponse.json({ error: 'فشل تحميل التقرير' }, { status: 500 })
  }
}
