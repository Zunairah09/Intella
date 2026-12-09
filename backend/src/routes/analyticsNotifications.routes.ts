import { Router } from 'express';
import { UserRole } from '@prisma/client';
import { getFacultyAnalyticsHandler, getMyProgress } from '../controllers/analytics.controller';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notifications.controller';
import { authenticate, requireRole } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/students/me/progress', requireRole(UserRole.STUDENT), getMyProgress);
router.get('/faculty/analytics', requireRole(UserRole.FACULTY), getFacultyAnalyticsHandler);

router.get('/notifications', listNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);

export default router;
