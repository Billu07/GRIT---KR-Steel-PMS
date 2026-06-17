import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Force dynamic and clear cache
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // Basic data fetching (independent queries run in parallel)
    const [tasks, equipment, maintenanceHistory] = await Promise.all([
      prisma.task.findMany({ orderBy: { updatedAt: 'desc' } }),
      prisma.equipment.findMany({ include: { category: true }, orderBy: { code: 'asc' } }),
      prisma.maintenanceHistory.findMany({
        include: {
          // Trim nested relations to only the fields the report UI + exports read
          // (full maintenance-row scalars unchanged). Cuts ~10MB off the payload.
          equipment: {
            select: {
              id: true,
              code: true,
              name: true,
              categoryId: true,
              model: true,
              serialNumber: true,
              capacity: true,
              category: { select: { id: true, name: true } },
            },
          },
          task: {
            select: {
              id: true,
              taskId: true,
              taskName: true,
              taskDetail: true,
              frequency: true,
              nextDueDate: true,
            },
          },
        },
        orderBy: { performedAt: 'desc' },
      }),
    ]);

    let inventory: any[] = [];
    
    // Safely check for inventory model existence
    const p = prisma as any;
    if (p['inventory'] && typeof p['inventory'].findMany === 'function') {
      inventory = await p['inventory'].findMany({ orderBy: { id: 'asc' } });
    } else {
      console.warn('Inventory model not yet available in Prisma Client');
    }

    return NextResponse.json({
      tasks,
      equipment,
      maintenanceHistory,
      inventory,
    });
  } catch (error: any) {
    console.error('Failed to fetch report data:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
