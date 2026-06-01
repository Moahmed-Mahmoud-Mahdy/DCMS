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
    const patient = await db.patient.update({
      where: { id },
      data: {
        ...(body.name !== undefined && { name: body.name }),
        ...(body.phone !== undefined && { phone: body.phone }),
        ...(body.phone2 !== undefined && { phone2: body.phone2 || null }),
        ...(body.email !== undefined && { email: body.email || null }),
        ...(body.dateOfBirth !== undefined && { dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null }),
        ...(body.gender !== undefined && { gender: body.gender || null }),
        ...(body.address !== undefined && { address: body.address || null }),
        ...(body.medicalNotes !== undefined && { medicalNotes: body.medicalNotes || null }),
        ...(body.allergies !== undefined && { allergies: body.allergies || null }),
        ...(body.isArchived !== undefined && { isArchived: body.isArchived }),
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'patients',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(patient)
  } catch (error) {
    console.error('Patient update error:', error)
    return NextResponse.json({ error: 'فشل تحديث المريض' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.patient.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'patients',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Patient delete error:', error)
    return NextResponse.json({ error: 'فشل حذف المريض' }, { status: 500 })
  }
}
