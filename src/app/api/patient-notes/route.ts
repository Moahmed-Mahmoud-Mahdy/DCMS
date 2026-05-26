import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getAuthUser } from '@/lib/auth'

// GET /api/patient-notes?patientId=xxx
export async function GET(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const patientId = searchParams.get('patientId')

  if (!patientId) {
    return NextResponse.json({ error: 'معرف المريض مطلوب' }, { status: 400 })
  }

  try {
    const notes = await db.patientNote.findMany({
      where: { patientId },
      orderBy: [
        { isPinned: 'desc' },
        { createdAt: 'desc' },
      ],
    })
    return NextResponse.json(notes)
  } catch (error) {
    console.error('Patient notes list error:', error)
    return NextResponse.json({ error: 'فشل تحميل الملاحظات' }, { status: 500 })
  }
}

// POST /api/patient-notes
export async function POST(request: NextRequest) {
  const authUser = await getAuthUser(request)
  if (!authUser) {
    return NextResponse.json({ error: 'غير مصرح' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { patientId, content, color } = body

    if (!patientId || !content) {
      return NextResponse.json({ error: 'معرف المريض والمحتوى مطلوبان' }, { status: 400 })
    }

    const validColors = ['yellow', 'green', 'blue', 'pink', 'purple']
    const noteColor = validColors.includes(color) ? color : 'yellow'

    const note = await db.patientNote.create({
      data: {
        patientId,
        content,
        color: noteColor,
      },
    })

    await db.auditLog.create({
      data: {
        userId: authUser.userId,
        action: 'CREATE',
        module: 'patient_notes',
        entityId: note.id,
        details: JSON.stringify({ patientId, color: noteColor }),
      },
    })

    return NextResponse.json(note, { status: 201 })
  } catch (error) {
    console.error('Patient note create error:', error)
    return NextResponse.json({ error: 'فشل إنشاء الملاحظة' }, { status: 500 })
  }
}
