import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// Lean equipment list for the Registry page. Returns the SAME equipment shape
// as /api/reports' `equipment` field (full scalars + category, ordered by code)
// so the registry is a drop-in swap — but without dragging the ~29MB of tasks
// and maintenance history the registry never reads.
export async function GET() {
  try {
    const equipment = await prisma.equipment.findMany({
      include: { category: true },
      orderBy: { code: 'asc' },
    });
    return NextResponse.json({ equipment });
  } catch (error) {
    console.error('Equipment list fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
