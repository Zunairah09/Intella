import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  assignStudentsToSubject,
  createChapter,
  createSubject,
  createTopic,
  deleteSubject,
  getSubjectById,
  getSubjectStructure,
  listSubjects,
  updateSubject,
} from '../controllers/subjects.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  assignStudentsToSubjectSchema,
  createChapterSchema,
  createSubjectSchema,
  createTopicSchema,
  updateSubjectSchema,
} from '../validators/subjects.validator';

const router = Router();

router.use(authenticate);

router.get('/subjects', listSubjects);
router.post('/subjects', requireRole(UserRole.FACULTY), validateBody(createSubjectSchema), createSubject);
router.get('/subjects/:id', getSubjectById);
router.put('/subjects/:id', requireRole(UserRole.FACULTY), validateBody(updateSubjectSchema), updateSubject);
router.delete('/subjects/:id', requireRole(UserRole.FACULTY), deleteSubject);
router.get('/subjects/:id/structure', getSubjectStructure);
router.post('/subjects/:id/chapters', requireRole(UserRole.FACULTY), validateBody(createChapterSchema), createChapter);
router.put(
  '/subjects/:id/enrollments',
  requireRole(UserRole.FACULTY),
  validateBody(assignStudentsToSubjectSchema),
  assignStudentsToSubject
);
router.post('/chapters/:id/topics', requireRole(UserRole.FACULTY), validateBody(createTopicSchema), createTopic);

export default router;
