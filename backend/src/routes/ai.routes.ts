import { Router } from 'express';
import { UserRole } from '@prisma/client';
import {
  getAiConversationById,
  getAiProviderStatus,
  listAiConversations,
  requestAiEvaluationSuggestion,
  requestAiExplanation,
  requestAiHint,
} from '../controllers/ai.controller';
import { authenticate, requireRole } from '../middleware/auth';
import { aiRateLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { aiExplainRequestSchema, aiHintRequestSchema } from '../validators/ai.validator';

const router = Router();

router.use(authenticate);

router.get('/status', getAiProviderStatus);
router.post('/hints', requireRole(UserRole.STUDENT), aiRateLimiter, validateBody(aiHintRequestSchema), requestAiHint);
router.post('/explanations', requireRole(UserRole.STUDENT), aiRateLimiter, validateBody(aiExplainRequestSchema), requestAiExplanation);
router.post('/evaluate', requireRole(UserRole.FACULTY), aiRateLimiter, requestAiEvaluationSuggestion);
router.get('/conversations', requireRole(UserRole.STUDENT), listAiConversations);
router.get('/conversations/:id', requireRole(UserRole.STUDENT), getAiConversationById);

export default router;
