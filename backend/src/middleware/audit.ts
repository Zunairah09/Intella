import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export async function recordAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Prisma.InputJsonValue;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        metadata: params.metadata,
      },
    });
  } catch (error) {
    console.error('[AuditLog] Failed to record audit log:', error);
  }
}
