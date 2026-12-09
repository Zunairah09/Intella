import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  evaluateSubmission,
  getSubmissionById,
  getSubmissionEvaluation,
  listFacultySubmissions,
  reopenSubmission,
  saveDraft,
  saveDraftBySubmissionId,
  submitAssignment,
  updateAiFlag,
} from '../controllers/submissions.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  evaluateSubmissionSchema,
  saveDraftSchema,
  submitAssignmentSchema,
  updateAiFlagSchema,
} from '../validators/submissions.validator';

const router = Router();

router.use(authenticate);

router.put('/assignments/:id/draft', requireRole(UserRole.STUDENT), validateBody(saveDraftSchema), saveDraft);
router.post('/assignments/:id/submissions', requireRole(UserRole.STUDENT), validateBody(submitAssignmentSchema), submitAssignment);
router.put('/submissions/:id/draft', requireRole(UserRole.STUDENT), validateBody(saveDraftSchema), saveDraftBySubmissionId);
router.get('/submissions/:id', getSubmissionById);
router.get('/faculty/submissions', requireRole(UserRole.FACULTY), listFacultySubmissions);
router.post('/submissions/:id/evaluate', requireRole(UserRole.FACULTY), validateBody(evaluateSubmissionSchema), evaluateSubmission);
router.get('/submissions/:id/evaluation', getSubmissionEvaluation);
router.post('/submissions/:id/reopen', requireRole(UserRole.FACULTY), reopenSubmission);
router.patch('/ai-flags/:flagId', requireRole(UserRole.FACULTY), validateBody(updateAiFlagSchema), updateAiFlag);

export default router;
