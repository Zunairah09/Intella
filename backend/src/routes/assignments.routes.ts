import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  approveAssignment,
  createAssignment,
  deletePersonalizedQuestion,
  generateQuestions,
  getAssignmentById,
  getAssignmentQuestionSets,
  listAssignments,
  publishAssignment,
  regeneratePersonalizedQuestionHandler,
  updateAssignment,
  updatePersonalizedQuestion,
} from '../controllers/assignments.controller';
import { getMyAssignmentDetail, listMyAssignments } from '../controllers/studentAssignments.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createAssignmentSchema,
  updateAssignmentSchema,
  updatePersonalizedQuestionSchema,
} from '../validators/assignments.validator';

const router = Router();

router.use(authenticate);

// Student assignment endpoints
router.get('/students/me/assignments', requireRole(UserRole.STUDENT), listMyAssignments);
router.get('/students/me/assignments/:id', requireRole(UserRole.STUDENT), getMyAssignmentDetail);

// Faculty assignment endpoints
router.post('/assignments', requireRole(UserRole.FACULTY), validateBody(createAssignmentSchema), createAssignment);
router.get('/assignments', requireRole(UserRole.FACULTY), listAssignments);
router.get('/assignments/:id', requireRole(UserRole.FACULTY), getAssignmentById);
router.put('/assignments/:id', requireRole(UserRole.FACULTY), validateBody(updateAssignmentSchema), updateAssignment);
router.post('/assignments/:id/generate-questions', requireRole(UserRole.FACULTY), generateQuestions);
router.get('/assignments/:id/question-sets', requireRole(UserRole.FACULTY), getAssignmentQuestionSets);
router.post('/assignments/:id/approve', requireRole(UserRole.FACULTY), approveAssignment);
router.post('/assignments/:id/publish', requireRole(UserRole.FACULTY), publishAssignment);

// Faculty personalized question review & editing
router.put(
  '/personalized-questions/:questionId',
  requireRole(UserRole.FACULTY),
  validateBody(updatePersonalizedQuestionSchema),
  updatePersonalizedQuestion
);
router.post(
  '/personalized-questions/:questionId/regenerate',
  requireRole(UserRole.FACULTY),
  regeneratePersonalizedQuestionHandler
);
router.delete('/personalized-questions/:questionId', requireRole(UserRole.FACULTY), deletePersonalizedQuestion);

export default router;
