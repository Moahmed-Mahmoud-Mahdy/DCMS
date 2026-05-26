import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// PUT /api/patient-notes/[id]
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    const body = await request.json()

    const validColors = ['yellow', 'green', 'blue', 'pink', 'purple']
    const updateData: Record<string, unknown> = {}

    if (body.content !== undefined) updateData.content = body.content
    if (body.color !== undefined && validColors.includes(body.color)) updateData.color = body.color
    if (body.isPinned !== undefined) updateData.isPinned = body.isPinned

    const note = await db.patientNote.update({
      where: { id },
      data: updateData,
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'UPDATE',
        module: 'patient_notes',
        entityId: id,
        details: JSON.stringify(body),
      },
    })

    return NextResponse.json(note)
  } catch (error) {
    console.error('Patient note update error:', error)
    return NextResponse.json({ error: 'فشل تحديث الملاحظة' }, { status: 500 })
  }
}

// DELETE /api/patient-notes/[id]
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { id } = await params

  try {
    await db.patientNote.delete({ where: { id } })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'DELETE',
        module: 'patient_notes',
        entityId: id,
      },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Patient note delete error:', error)
    return NextResponse.json({ error: 'فشل حذف الملاحظة' }, { status: 500 })
  }
}
