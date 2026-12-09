import { Router } from 'express';
import { getCurrentUser, login, logout, register, updateCurrentUser } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { loginSchema, registerSchema, updateProfileSchema } from '../validators/auth.validator';

const router = Router();

router.post('/register', validateBody(registerSchema), register);
router.post('/login', validateBody(loginSchema), login);
router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getCurrentUser);
router.put('/me', authenticate, validateBody(updateProfileSchema), updateCurrentUser);

export default router;
