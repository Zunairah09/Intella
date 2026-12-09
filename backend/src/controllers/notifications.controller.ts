import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function listNotifications(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { userId, isRead: false },
      }),
    ]);

    return sendSuccess(res, notifications, 200, undefined, { unreadCount });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.notification.findUnique({ where: { id } });
    if (!existing) return next(new NotFoundError('Notification not found'));
    if (existing.userId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });

    return sendSuccess(res, updated);
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req: Request, res: Response, next: NextFunction) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return sendSuccess(res, { markedAllRead: true }, 200, 'All notifications marked as read');
  } catch (err) {
    return next(err);
  }
}
